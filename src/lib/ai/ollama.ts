import "server-only";
import { InputTooLongError, type Mode, type Provider } from "./types";
import { estimateTokens } from "@/lib/text";

/**
 * Local, free models via Ollama (https://ollama.com). Nothing leaves this machine.
 *
 * Speed notes (measured on an RTX 4050 Laptop, 4 GB):
 * - qwen3:4b-instruct fits fully on the GPU: ~50 tokens/s.
 * - qwen3:8b doesn't fit, so ~40% runs on the CPU: ~13-15 tokens/s, but better
 *   translations for Arabic, Hindi, Russian and Korean.
 * - Every request uses the SAME num_ctx: Ollama reloads the model (4-10 s)
 *   whenever num_ctx changes between requests.
 * - Set OLLAMA_FLASH_ATTENTION=1 and OLLAMA_KV_CACHE_TYPE=q8_0 for Ollama itself:
 *   halves the context memory, so the 4B model stays entirely on the GPU.
 */
const BASE_URL = process.env.OLLAMA_URL || "http://localhost:11434";
const MODELS: Record<Mode, string> = {
  fast: process.env.OLLAMA_FAST_MODEL || "qwen3:4b-instruct",
  quality: process.env.OLLAMA_QUALITY_MODEL || "qwen3:8b",
};
const NUM_CTX = Number(process.env.OLLAMA_NUM_CTX) || 16384;
const KEEP_ALIVE = "2h";

const FIRST_TOKEN_MS = 90_000;
const STALL_MS = 45_000;

class OllamaError extends Error {}

const baseOptions = { num_ctx: NUM_CTX, temperature: 0.3 };

export const ollama: Provider = {
  name: "ollama",

  async *stream(req, mode, signal) {
    const model = MODELS[mode];
    const inputTokens = estimateTokens(req.system + req.user) + 32;
    const room = NUM_CTX - inputTokens;
    if (room < 256) {
      throw new InputTooLongError("That's more text than one run can handle. Split it in half and try each part.");
    }

    // Watchdog: if Ollama produces nothing for too long (a frozen GPU runner,
    // or a queue that will never clear in time), give up with a clear error
    // instead of hanging. The first-token limit stays under Cloudflare's 100 s.
    const watchdog = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const arm = (ms: number) => {
      clearTimeout(timer);
      timer = setTimeout(() => watchdog.abort(), ms);
    };
    arm(FIRST_TOKEN_MS);
    const combined = AbortSignal.any([signal, watchdog.signal]);
    const stalled = () => watchdog.signal.aborted && !signal.aborted;

    let res: Response;
    try {
      res = await fetch(`${BASE_URL}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: combined,
        body: JSON.stringify({
          model,
          stream: true,
          think: false, // answer directly: faster, and nothing to strip
          keep_alive: KEEP_ALIVE,
          options: { ...baseOptions, num_predict: Math.min(req.maxTokens, room) },
          messages: [
            { role: "system", content: req.system },
            { role: "user", content: req.user },
          ],
        }),
      });
    } catch (err) {
      clearTimeout(timer);
      if (stalled()) throw new OllamaError("stalled");
      if (signal.aborted) throw err;
      throw new OllamaError("unreachable");
    }

    if (!res.ok || !res.body) {
      clearTimeout(timer);
      const body = await res.text().catch(() => "");
      throw new OllamaError(res.status === 404 ? `missing:${model}` : `http ${res.status}: ${body.slice(0, 200)}`);
    }

    // Ollama streams newline-delimited JSON objects.
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let doneReason = "stop";
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let nl: number;
        while ((nl = buffer.indexOf("\n")) !== -1) {
          const line = buffer.slice(0, nl).trim();
          buffer = buffer.slice(nl + 1);
          if (!line) continue;
          const chunk = JSON.parse(line) as {
            message?: { content?: string };
            done?: boolean;
            done_reason?: string;
            error?: string;
          };
          if (chunk.error) throw new OllamaError(chunk.error);
          if (chunk.message?.content) {
            arm(STALL_MS);
            yield chunk.message.content;
          }
          if (chunk.done) doneReason = chunk.done_reason ?? "stop";
        }
      }
    } catch (err) {
      if (stalled()) throw new OllamaError("stalled");
      throw err;
    } finally {
      clearTimeout(timer);
    }
    return doneReason === "length" ? "length" : "done";
  },

  async warm(mode) {
    // An empty prompt loads the model with our exact options and returns.
    await fetch(`${BASE_URL}/api/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model: MODELS[mode], keep_alive: KEEP_ALIVE, options: baseOptions }),
    }).catch(() => {});
  },

  describeError(err) {
    if (err instanceof InputTooLongError) return err.message;
    if (err instanceof OllamaError) {
      if (err.message === "unreachable") return "The local AI isn't running. Open the Ollama app, then try again.";
      if (err.message === "stalled") return "The AI is busy or stuck right now. Try again in a minute. (Host: if this keeps happening, restart Ollama.)";
      if (err.message.startsWith("missing:")) {
        const model = err.message.slice(8);
        return `The model ${model} isn't downloaded yet. Run "ollama pull ${model}" in a terminal.`;
      }
    }
    return "The local AI stopped unexpectedly. Try again.";
  },
};
