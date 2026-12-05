import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import type { Provider } from "./types";

/**
 * OPTIONAL, PAID: the Claude API is billed per use and is NOT covered by a
 * Claude Pro subscription. Only used when AI_PROVIDER=claude.
 */
const MODEL = process.env.CLAUDE_MODEL || "claude-opus-5-5";

let client: Anthropic | undefined;

export const claude: Provider = {
  name: "claude",

  async *stream(req, mode, signal) {
    client ??= new Anthropic(); // reads ANTHROPIC_API_KEY
    const stream = client.beta.messages.stream(
      {
        model: MODEL,
        // Thinking is always on for this model and counts toward max_tokens, so
        // the small caps tuned for Ollama would cut answers off. Length is set
        // by the prompt; this is only a safety ceiling (billing is per token used).
        max_tokens: Math.max(req.maxTokens, 32000),
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        // "fast" trades some depth for speed by lowering effort.
        output_config: { effort: mode === "fast" ? "low" : req.effort },
        system: req.system,
        messages: [{ role: "user", content: req.user }],
      },
      { signal },
    );
    for await (const event of stream) {
      if (event.type === "content_block_delta" && event.delta.type === "text_delta") yield event.delta.text;
    }
    const final = await stream.finalMessage();
    if (final.stop_reason === "refusal") return "refusal";
    if (final.stop_reason === "max_tokens") return "length";
    return "done";
  },

  async warm() {},

  describeError(err) {
    if (err instanceof Anthropic.AuthenticationError) return "The API key was rejected. Check ANTHROPIC_API_KEY.";
    if (err instanceof Anthropic.RateLimitError) return "Too many requests at once. Wait a few seconds and try again.";
    if (err instanceof Anthropic.BadRequestError) return "The request was rejected. Try shorter text.";
    if (err instanceof Anthropic.APIError) return "The Claude API is unavailable right now. Try again shortly.";
    if (err instanceof Anthropic.AnthropicError && /authentication method/i.test(err.message)) {
      return "No API key set. Add ANTHROPIC_API_KEY to .env.local and restart the server.";
    }
    return "Something broke on the server. Try again.";
  },
};
