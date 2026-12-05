"use client";

import { useCallback, useRef, useState } from "react";
import { ERROR_MARKER } from "./stream-protocol";
import { getMode } from "./mode";

export class RunError extends Error {}

/**
 * Calls /api/run for a feature and streams the text back through onText
 * (at most once per animation frame, so long outputs don't thrash React).
 * Resolves with the full text; rejects with RunError on a user-facing error.
 */
export async function runStream(
  feature: string,
  input: unknown,
  opts: { signal?: AbortSignal; onText: (fullText: string) => void },
): Promise<string> {
  const res = await fetch("/api/run", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ feature, input, mode: getMode() }),
    signal: opts.signal,
  });

  if (!res.ok || !res.body) {
    const data = await res.json().catch(() => null);
    throw new RunError(data?.error ?? `The server answered with an error (${res.status}).`);
  }

  let full = "";
  let frame = 0;
  const flush = () => {
    frame = 0;
    opts.onText(full);
  };

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      full += decoder.decode(value, { stream: true });
      const errAt = full.indexOf(ERROR_MARKER);
      if (errAt !== -1) {
        // Drain the rest so the whole error message arrives.
        for (let r = await reader.read(); !r.done; r = await reader.read()) full += decoder.decode(r.value, { stream: true });
        const message = full.slice(errAt + ERROR_MARKER.length);
        full = full.slice(0, errAt);
        throw new RunError(message || "Something broke on the server. Try again.");
      }
      frame ||= requestAnimationFrame(flush);
    }
    full += decoder.decode();
    return full;
  } finally {
    if (frame) cancelAnimationFrame(frame);
    opts.onText(full);
  }
}

export type RunStatus = "idle" | "running" | "done" | "error";

/** State wrapper around runStream for a single output. */
export function useRun(feature: string) {
  const [text, setText] = useState("");
  const [status, setStatus] = useState<RunStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const run = useCallback(
    async (input: unknown) => {
      abortRef.current?.abort();
      const ac = new AbortController();
      abortRef.current = ac;
      setText("");
      setError(null);
      setStatus("running");
      try {
        await runStream(feature, input, { signal: ac.signal, onText: setText });
        setStatus("done");
      } catch (e) {
        if (ac.signal.aborted) return setStatus("idle");
        setError(e instanceof RunError ? e.message : "Can't reach the app's server. Is it still running?");
        setStatus("error");
      }
    },
    [feature],
  );

  const stop = useCallback(() => abortRef.current?.abort(), []);

  return { text, status, error, run, stop };
}
