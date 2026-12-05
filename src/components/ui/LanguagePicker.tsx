"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { LANGUAGES, getLanguage } from "@/lib/languages";
import { Icon } from "../Icon";

const QUICK_PICKS = ["es", "fr", "ja", "zh", "ko", "ar", "hi", "de"];

/** Multi-select for target languages: chips, quick picks and a searchable popover. */
export function LanguagePicker({
  value,
  onChange,
  max,
}: {
  value: string[];
  onChange: (codes: string[]) => void;
  max: number;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    searchRef.current?.focus();
    const onDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return LANGUAGES;
    return LANGUAGES.filter(
      (l) => l.name.toLowerCase().includes(q) || l.native.toLowerCase().includes(q) || l.code.toLowerCase() === q,
    );
  }, [query]);

  const toggle = (code: string) => {
    if (value.includes(code)) onChange(value.filter((c) => c !== code));
    else if (value.length < max) onChange([...value, code]);
  };

  const suggestions = QUICK_PICKS.filter((c) => !value.includes(c)).slice(0, 4);

  return (
    <div className="field" ref={rootRef}>
      <span className="field-label">
        Translate into <span className="field-hint">{value.length} of {max} chosen</span>
      </span>
      <div className="chips">
        {value.map((code, i) => {
          const l = getLanguage(code);
          if (!l) return null;
          return (
            <span key={code} className={`chip tone-${i % 4}`}>
              <span lang={code}>{l.native}</span>
              <button type="button" onClick={() => toggle(code)} aria-label={`Remove ${l.name}`}>
                <Icon name="x" size={13} />
              </button>
            </span>
          );
        })}

        {value.length < max &&
          suggestions.map((code) => {
            const l = getLanguage(code)!;
            return (
              <button key={code} type="button" className="chip chip-suggest" onClick={() => toggle(code)}>
                <Icon name="plus" size={13} /> {l.name}
              </button>
            );
          })}

        <div className="popover-anchor">
          <button
            type="button"
            className="chip chip-add"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            disabled={value.length >= max && !open}
          >
            All languages
          </button>
          {open && (
            <div className="popover" role="dialog" aria-label="Choose languages">
              <input
                ref={searchRef}
                className="input"
                placeholder="Search, e.g. Korean or 한국어"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <ul className="option-list" role="listbox" aria-multiselectable="true">
                {filtered.map((l) => {
                  const on = value.includes(l.code);
                  const blocked = !on && value.length >= max;
                  return (
                    <li key={l.code}>
                      <button
                        type="button"
                        role="option"
                        aria-selected={on}
                        className={`option${on ? " is-on" : ""}`}
                        disabled={blocked}
                        onClick={() => toggle(l.code)}
                      >
                        <span className="option-check">{on && <Icon name="check" size={14} />}</span>
                        <span>{l.name}</span>
                        <span className="option-native" lang={l.code}>
                          {l.native}
                        </span>
                      </button>
                    </li>
                  );
                })}
                {filtered.length === 0 && <li className="option-empty">No language matches “{query}”.</li>}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
