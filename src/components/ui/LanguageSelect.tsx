"use client";

import { LANGUAGES } from "@/lib/languages";

export function LanguageSelect({
  label,
  value,
  onChange,
  extra,
  hint,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  /** Extra option shown first, e.g. Auto-detect. */
  extra?: { value: string; label: string };
  /** Small note shown next to the label, e.g. the detected language. */
  hint?: string;
}) {
  return (
    <label className="field">
      <span className="field-label">
        {label}
        {hint && <span className="field-hint">{hint}</span>}
      </span>
      <select className="select" value={value} onChange={(e) => onChange(e.target.value)}>
        {extra && <option value={extra.value}>{extra.label}</option>}
        {LANGUAGES.map((l) => (
          <option key={l.code} value={l.code}>
            {l.name === l.native ? l.name : `${l.name} (${l.native})`}
          </option>
        ))}
      </select>
    </label>
  );
}
