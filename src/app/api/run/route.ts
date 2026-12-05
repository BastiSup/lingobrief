import { getServerFeature } from "@/features/server";
import { getProvider, parseMode } from "@/lib/ai";
import { ERROR_MARKER } from "@/lib/stream-protocol";
import { acquireSlot, limitRun } from "@/lib/guard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

function jsonError(status: number, message: string) {
  return Response.json({ error: message }, { status });
}

const MAX_BODY_BYTES = 256 * 1024;

/** Reads the body as text, or returns null once it passes `limit` bytes. */
async function readLimited(request: Request, limit: number): Promise<string | null> {
  if (!request.body) return "";
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (let r = await reader.read(); !r.done; r = await reader.read()) {
    size += r.value.byteLength;
    if (size > limit) {
      await reader.cancel().catch(() => {});
      return null;
    }
    chunks.push(r.value);
  }
  return Buffer.concat(chunks).toString("utf8");
}

export async function POST(request: Request) {
  const wait = limitRun(request);
  if (wait) {
    return jsonError(429, `You've hit the limit for now. Try again in ${Math.ceil(wait / 60)} minute${wait > 60 ? "s" : ""}.`);
  }
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) {
    return jsonError(413, "That's too much text for one run. Split it in two.");
  }

  // Content-Length can be missing (chunked uploads), so count the bytes as they arrive too.
  const raw = await readLimited(request, MAX_BODY_BYTES);
  if (raw === null) return jsonError(413, "That's too much text for one run. Split it in two.");

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return jsonError(400, "Invalid JSON body.");
  }

  const { feature: featureId, input, mode } = (body ?? {}) as { feature?: string; input?: unknown; mode?: unknown };
  const feature = featureId ? getServerFeature(featureId) : undefined;
  if (!feature) return jsonError(404, "Unknown feature.");

  const parsed = feature.schema.safeParse(input);
  if (!parsed.success) {
    return jsonError(400, parsed.error.issues[0]?.message ?? "Invalid input.");
  }

  const modelRequest = feature.build(parsed.data);
  const provider = getProvider();

  // Cap how many AI requests run or wait at once, so one busy moment can't pile up.
  // Taken last, so nothing above can fail while holding a slot.
  const release = acquireSlot();
  if (!release) return jsonError(503, "LingoBrief is busy with other people's requests. Try again in a minute.");
  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    cancel() {
      release();
    },
    async start(controller) {
      const send = (s: string) => {
        try {
          controller.enqueue(encoder.encode(s));
        } catch {} // the visitor already left
      };
      request.signal.addEventListener("abort", release);
      try {
        let output = "";
        const gen = provider.stream(modelRequest, parseMode(mode), request.signal);
        let step = await gen.next();
        while (!step.done) {
          output += step.value;
          send(step.value);
          step = await gen.next();
        }
        if (step.value === "refusal") {
          send(`${ERROR_MARKER}The AI declined this text. Try rewording it.`);
        } else if (step.value === "length") {
          send(`${ERROR_MARKER}The output hit its length limit and was cut off. Split the text into smaller parts.`);
        } else if (feature.after) {
          const extra = await feature.after(parsed.data, output);
          if (extra) send(extra);
        }
      } catch (err) {
        if (!request.signal.aborted) {
          console.error(`[api/run:${featureId}:${provider.name}]`, err);
          send(`${ERROR_MARKER}${provider.describeError(err)}`);
        }
      } finally {
        release();
      }
      try {
        controller.close();
      } catch {}
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Accel-Buffering": "no",
    },
  });
}
