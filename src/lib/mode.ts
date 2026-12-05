"use client";

import { useCallback, useEffect, useState } from "react";

export type Mode = "fast" | "quality";

const KEY = "lb.mode";
const EVENT = "lb-mode";

export function getMode(): Mode {
  try {
    return localStorage.getItem(KEY) === "quality" ? "quality" : "fast";
  } catch {
    return "fast";
  }
}

/** Asks the server to load the model for this mode before the user hits run. */
export function warm(mode: Mode) {
  fetch("/api/warm", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ mode }),
    keepalive: true,
  }).catch(() => {});
}

/** The speed/quality setting, shared across the page and remembered per browser. */
export function useMode() {
  const [mode, setModeState] = useState<Mode>("fast");

  useEffect(() => {
    const sync = () => setModeState(getMode());
    sync();
    window.addEventListener(EVENT, sync);
    return () => window.removeEventListener(EVENT, sync);
  }, []);

  const setMode = useCallback((m: Mode) => {
    try {
      localStorage.setItem(KEY, m);
    } catch {}
    window.dispatchEvent(new Event(EVENT));
    warm(m);
  }, []);

  return [mode, setMode] as const;
}
