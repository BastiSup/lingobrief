"use client";

import { useEffect, useState } from "react";

/** Average adult silent reading speed, words per minute. */
export const READING_WPM = 238;

export type UsageStats = { wordsSaved: number; summaries: number; translations: number };

const KEY = "lb.stats";
const EVENT = "lb-stats";
const EMPTY: UsageStats = { wordsSaved: 0, summaries: 0, translations: 0 };

function read(): UsageStats {
  try {
    return { ...EMPTY, ...JSON.parse(localStorage.getItem(KEY) || "{}") };
  } catch {
    return EMPTY;
  }
}

/** Adds to this browser's running totals (never leaves the device). */
export function recordUsage(delta: Partial<UsageStats>) {
  const s = read();
  const next: UsageStats = {
    wordsSaved: s.wordsSaved + (delta.wordsSaved ?? 0),
    summaries: s.summaries + (delta.summaries ?? 0),
    translations: s.translations + (delta.translations ?? 0),
  };
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(EVENT));
  } catch {}
}

export function useUsageStats() {
  const [stats, setStats] = useState<UsageStats | null>(null);
  useEffect(() => {
    const update = () => setStats(read());
    update();
    window.addEventListener(EVENT, update);
    return () => window.removeEventListener(EVENT, update);
  }, []);
  return stats;
}


export function formatMinutes(words: number) {
  const min = words / READING_WPM;
  if (min < 1) return `${Math.max(1, Math.round(min * 60))} seconds`;
  const m = Math.round(min);
  return `${m} minute${m === 1 ? "" : "s"}`;
}
