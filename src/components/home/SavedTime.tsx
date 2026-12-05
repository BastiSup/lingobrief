"use client";

import { formatMinutes, useUsageStats } from "@/lib/stats";

/** This browser's running total, once there is one. */
export function SavedTime() {
  const stats = useUsageStats();
  if (!stats || (stats.summaries === 0 && stats.translations === 0)) return null;

  const parts: React.ReactNode[] = [];
  if (stats.wordsSaved > 0) {
    parts.push(
      <span key="r">
        skipped <strong>{formatMinutes(stats.wordsSaved)}</strong> of reading
      </span>,
    );
  }
  if (stats.translations > 0) {
    parts.push(
      <span key="t">
        sent <strong>{stats.translations.toLocaleString()}</strong> translation{stats.translations === 1 ? "" : "s"}
      </span>,
    );
  }

  return (
    <p className="saved-time">
      Your tally so far: you&apos;ve {parts[0]}
      {parts[1] && <> and {parts[1]}</>}.
    </p>
  );
}
