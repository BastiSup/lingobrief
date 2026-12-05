"use client";

import { useEffect, useRef, useState } from "react";
import { RunError, runStream, type RunStatus } from "@/lib/run-stream";
import { usePersistentState } from "@/lib/use-persistent-state";
import { getLanguage } from "@/lib/languages";
import { LIMITS, TOKEN_LIMITS } from "@/lib/limits";
import { detectLanguage, estimateTokens } from "@/lib/text";
import { recordUsage } from "@/lib/stats";
import { TRANSLATE_EXAMPLE } from "@/lib/examples";
import { ROMANIZATION_MARKER } from "@/features/translate-marker";
import { Icon } from "../Icon";
import { CopyButton } from "../CopyButton";
import { Segmented } from "../ui/Segmented";
import { LanguageSelect } from "../ui/LanguageSelect";
import { LanguagePicker } from "../ui/LanguagePicker";

type Tone = "natural" | "formal" | "casual" | "slang";
type Result = { text: string; status: RunStatus; error?: string; seconds?: number };

const MAX_TARGETS = 10;
/** Translations requested at once; the rest wait their turn in the browser. */
const PARALLEL_REQUESTS = 2;
const MAX_CHARS = LIMITS.translate;
const RTL = new Set(["ar", "he", "fa", "ur"]);

/**
 * Slang reads like a text message: no ¿ ¡, no commas, periods or "!" (numbers
 * like 4.2 or 1,000 are left alone), and at most one "?" in a row.
 * Done in code because small models keep adding formal punctuation.
 */
function textingPunctuation(s: string) {
  return s
    .replace(/[¿¡]/g, "")
    .replace(/(?<!\d)[.,!]+|[.,!]+(?!\d)/g, "")
    .replace(/[?？]{2,}/g, "?")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/[ \t]+$/gm, "");
}

function split(raw: string) {
  const i = raw.indexOf(ROMANIZATION_MARKER);
  if (i === -1) return { translation: raw.trim(), romanization: "" };
  return {
    translation: raw.slice(0, i).trim(),
    romanization: raw.slice(i + ROMANIZATION_MARKER.length).trim(),
  };
}

export default function TranslateTool() {
  const [text, setText] = useState("");
  const [source, setSource] = usePersistentState("tr.source", "auto");
  const [targets, setTargets] = usePersistentState<string[]>("tr.targets", ["es", "ja", "zh"]);
  const [tone, setTone] = usePersistentState<Tone>("tr.tone", "natural");
  const [romanize, setRomanize] = usePersistentState("tr.romanize", true);
  const [results, setResults] = useState<Record<string, Result>>({});
  const [order, setOrder] = useState<string[]>([]);
  const [batch, setBatch] = useState<{ count: number; seconds: number } | null>(null);
  const [ranSlang, setRanSlang] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const startedAt = useRef(0);

  const running = order.some((c) => results[c]?.status === "running");
  const tooLong = text.length > MAX_CHARS || estimateTokens(text) > TOKEN_LIMITS.translate;
  const detected = getLanguage(detectLanguage(text) ?? "");
  // Translating into the language the text is already in is skipped.
  const fromCode = source === "auto" ? detected?.code : source;
  const codes = targets.filter((c) => c !== fromCode);
  const canRun = text.trim().length > 0 && !tooLong && codes.length > 0 && !running;

  // Once every card has settled, show the batch summary and count it.
  useEffect(() => {
    if (!order.length || running || batch || !startedAt.current) return;
    const ok = order.filter((c) => results[c]?.status === "done" && results[c]?.text).length;
    const seconds = (performance.now() - startedAt.current) / 1000;
    startedAt.current = 0;
    setBatch({ count: ok, seconds });
    if (ok) recordUsage({ translations: ok });
  }, [order, running, results, batch]);

  function update(code: string, patch: Partial<Result>) {
    setResults((prev) => ({ ...prev, [code]: { ...prev[code], ...patch } as Result }));
  }

  function submit() {
    if (!canRun) return;
    abortRef.current?.abort();
    const ac = new AbortController();
    abortRef.current = ac;
    startedAt.current = performance.now();
    setBatch(null);
    setRanSlang(tone === "slang");
    setOrder(codes);
    setResults(Object.fromEntries(codes.map((c) => [c, { text: "", status: "running" as const }])));

    // One request per language, but only a few at a time: the local AI works
    // through them one by one, and requests left waiting in its queue would
    // hit the server's "no answer in 90 s" watchdog when many languages are picked.
    const queue = [...codes];
    const translateOne = async (target: string) => {
      const t0 = performance.now();
      try {
        await runStream(
          "translate",
          { text, source, target, tone, romanize },
          { signal: ac.signal, onText: (t) => update(target, { text: t }) },
        );
        update(target, { status: "done", seconds: (performance.now() - t0) / 1000 });
      } catch (e) {
        if (ac.signal.aborted) return update(target, { status: "done" });
        update(target, {
          status: "error",
          error: e instanceof RunError ? e.message : "Can't reach the app's server. Is it still running?",
        });
      }
    };
    const worker = async () => {
      for (let next = queue.shift(); next; next = queue.shift()) {
        if (ac.signal.aborted) update(next, { status: "done" });
        else await translateOne(next);
      }
    };
    for (let i = 0; i < Math.min(PARALLEL_REQUESTS, codes.length); i++) void worker();
  }

  return (
    <div className="stack">
      <section className="panel panel-input">
        <div className="panel-head">
          <h2>Your message</h2>
          <div className="panel-actions">
            {!text && (
              <button type="button" className="btn btn-soft btn-sm" onClick={() => setText(TRANSLATE_EXAMPLE)}>
                <Icon name="sparkle" size={15} /> Load a sample
              </button>
            )}
            {text && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setText("")}>
                Clear
              </button>
            )}
          </div>
        </div>

        <div className="translate-grid">
          <textarea
            className="textarea textarea-sm"
            placeholder="Write it the way you'd say it. Grammar, accents and alphabets are our problem now."
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) submit();
            }}
            aria-label="Text to translate"
          />

          <div className="translate-options">
            <LanguagePicker value={targets} onChange={setTargets} max={MAX_TARGETS} />
            <div className="options">
              <LanguageSelect
                label="From"
                value={source}
                onChange={setSource}
                extra={{ value: "auto", label: "Figure it out" }}
                hint={source === "auto" && detected ? `Looks like ${detected.native}` : undefined}
              />
              <Segmented
                label="Tone"
                value={tone}
                onChange={setTone}
                options={[
                  { value: "natural", label: "Natural" },
                  { value: "formal", label: "Formal" },
                  { value: "casual", label: "Casual" },
                  { value: "slang", label: "Slang" },
                ]}
              />
            </div>
            <label className="switch">
              <input type="checkbox" checked={romanize} onChange={(e) => setRomanize(e.target.checked)} />
              <span className="switch-track" />
              <span>Spell out how to say it (for scripts like 日本語, 한국어, हिन्दी)</span>
            </label>
          </div>
        </div>

        <div className="panel-foot">
          <span className={`counter${tooLong ? " is-over" : ""}`}>
            <span>
              <strong>{text.length.toLocaleString()}</strong> characters
            </span>
            {tooLong && <span>Too long for one run. Split it in two.</span>}
            {!tooLong && text.trim() && targets.length > 0 && codes.length === 0 && (
              <span>Your text is already in that language. Pick another one.</span>
            )}
          </span>
          {running ? (
            <button type="button" className="btn btn-secondary" onClick={() => abortRef.current?.abort()}>
              <Icon name="stop" size={15} /> Stop
            </button>
          ) : (
            <button type="button" className="btn btn-primary btn-lg" onClick={submit} disabled={!canRun}>
              <Icon name="translate" />
              {codes.length > 1 ? `Send it in ${codes.length} languages` : "Translate"}
              <kbd>Ctrl Enter</kbd>
            </button>
          )}
        </div>
      </section>

      {batch && batch.count > 0 && (
        <p className="batch-banner">
          <span className="marker marker-quick">
            {batch.count} {batch.count === 1 ? "language" : "languages"}, {batch.seconds.toFixed(1)} seconds. Not bad.
          </span>
        </p>
      )}

      {order.length > 0 ? (
        <div className="result-grid" aria-live="polite">
          {order.map((code, i) => (
            <TranslationCard key={code} code={code} tone={i % 4} result={results[code]} romanize={romanize} slang={ranSlang} />
          ))}
        </div>
      ) : (
        <div className="result-grid is-preview" aria-label="Selected languages">
          {targets.map((code, i) => {
            const l = getLanguage(code);
            if (!l) return null;
            return (
              <div key={code} className={`lang-card is-ghost tone-${i % 4}`}>
                <span className="lang-native" lang={code}>
                  {l.native}
                </span>
                <span className="lang-name">{l.name}</span>
                <span className="ghost-line" style={{ width: "86%" }} />
                <span className="ghost-line" style={{ width: "58%" }} />
              </div>
            );
          })}
          {targets.length === 0 && (
            <div className="panel empty-state">Pick at least one language above. Any one. They're all good.</div>
          )}
        </div>
      )}
    </div>
  );
}

function TranslationCard({
  code,
  tone,
  result,
  romanize,
  slang,
}: {
  code: string;
  tone: number;
  result?: Result;
  romanize: boolean;
  slang: boolean;
}) {
  const lang = getLanguage(code);
  if (!lang || !result) return null;
  const parts = split(result.text);
  const translation = slang ? textingPunctuation(parts.translation) : parts.translation;
  const romanization = slang ? textingPunctuation(parts.romanization) : parts.romanization;
  const running = result.status === "running";

  return (
    <article className={`lang-card tone-${tone}${result.status === "done" && translation ? " is-done" : ""}`} aria-busy={running}>
      <div className="lang-card-head">
        <div>
          <span className="lang-native" lang={code}>
            {lang.native}
          </span>
          <span className="lang-name">{lang.name}</span>
        </div>
        <div className="panel-actions">
          {running && <span className="spinner" aria-label="Translating" />}
          {result.seconds !== undefined && translation && <span className="time-chip">{result.seconds.toFixed(1)}s</span>}
          <CopyButton text={translation} />
        </div>
      </div>

      {result.error && <div className="alert">{result.error}</div>}

      {translation ? (
        <p className="translation" dir={RTL.has(code) ? "rtl" : "auto"} lang={code}>
          {translation}
          {running && !romanization && <span className="caret" />}
        </p>
      ) : (
        running && (
          <>
            <span className="ghost-line shimmer" style={{ width: "88%" }} />
            <span className="ghost-line shimmer" style={{ width: "62%" }} />
          </>
        )
      )}

      {result.status === "done" && translation && romanize && lang.nonLatin && !lang.romanization && (
        <p className="no-guide">No pronunciation guide for this script yet.</p>
      )}

      {romanization && (
        <div className="romanization">
          <div className="romanization-head">
            <span>Say it like this ({lang.romanization})</span>
            <CopyButton text={romanization} />
          </div>
          <p>
            {romanization}
            {running && <span className="caret" />}
          </p>
        </div>
      )}
    </article>
  );
}
