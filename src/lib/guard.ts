import "server-only";

/**
 * Protection for when the app is shared publicly (e.g. through a Cloudflare
 * tunnel): every AI request runs on this computer's GPU, so limit how much
 * one visitor can ask for and how much can run at once.
 * In-memory: limits reset when the server restarts, which is fine here.
 */

const RUN_LIMIT = Number(process.env.RUN_LIMIT_PER_10_MIN) || 60; // a 10-language translation is 10 requests
const WARM_LIMIT = 10; // per minute
const MAX_IN_FLIGHT = Number(process.env.MAX_IN_FLIGHT) || 12;

const hits = new Map<string, number[]>();
let inFlight = 0;

/** Best guess at who is asking. Cloudflare sets cf-connecting-ip; local requests share one bucket. */
export function clientId(request: Request) {
  return (
    request.headers.get("cf-connecting-ip") ||
    request.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    "local"
  );
}

/** Sliding-window limiter. Returns seconds to wait, or 0 if allowed. */
function check(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  const list = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (list.length >= limit) {
    hits.set(key, list);
    return Math.ceil((windowMs - (now - list[0])) / 1000);
  }
  list.push(now);
  hits.set(key, list);
  return 0;
}

// Drop old entries now and then so the map can't grow forever.
setInterval(() => {
  const now = Date.now();
  for (const [k, list] of hits) if (!list.some((t) => now - t < 10 * 60_000)) hits.delete(k);
}, 60_000).unref?.();

export function limitRun(request: Request) {
  return check(`run:${clientId(request)}`, RUN_LIMIT, 10 * 60_000);
}

export function limitWarm(request: Request) {
  return check(`warm:${clientId(request)}`, WARM_LIMIT, 60_000);
}

/** Reserves a slot for one AI request; returns a release function, or null when full. */
export function acquireSlot(): (() => void) | null {
  if (inFlight >= MAX_IN_FLIGHT) return null;
  inFlight++;
  let released = false;
  return () => {
    if (!released) {
      released = true;
      inFlight--;
    }
  };
}
