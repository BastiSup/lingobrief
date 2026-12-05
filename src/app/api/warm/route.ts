import { getProvider, parseMode } from "@/lib/ai";
import { warmRomanizers } from "@/lib/romanize";
import { limitWarm } from "@/lib/guard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Called when someone opens a tool: loads the model (and the Japanese
 * dictionary) while they're still typing, so their first run starts instantly.
 * Rate-limited because switching models makes the GPU reload them.
 */
export async function POST(request: Request) {
  if (limitWarm(request)) return new Response(null, { status: 429 });
  const { mode } = (await request.json().catch(() => ({}))) as { mode?: unknown };
  warmRomanizers();
  void getProvider().warm(parseMode(mode));
  return new Response(null, { status: 204 });
}
