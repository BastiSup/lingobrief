"use client";

import { useEffect, useRef, useState } from "react";
import { useRun } from "@/lib/run-stream";
import { LIMITS, TOKEN_LIMITS } from "@/lib/limits";
import { usePersistentState } from "@/lib/use-persistent-state";
import { formatMinutes, recordUsage } from "@/lib/stats";
import { detectLanguage, displayCount, estimateTokens, wordEquivalents } from "@/lib/text";
import { getLanguage } from "@/lib/languages";
import { SUMMARY_EXAMPLE } from "@/lib/examples";
import { Icon } from "../Icon";
import { Markdown } from "../Markdown";
import { CopyButton } from "../CopyButton";
import { Segmented } from "../ui/Segmented";
import { LanguageSelect } from "../ui/LanguageSelect";

type Length = "brief" | "standard" | "detailed";
type Format = "keypoints" | "bullets" | "paragraph";
type Size = { n: number; unit: "words" | "characters" };
type RunStats = { inSize: Size; outSize: Size; inWords: number; outWords: number; seconds: number };

const MAX_CHARS = LIMITS.summarize;

export default function SummarizeTool() {
  const [text, setText] = useState("");
  const [length, setLength] = usePersistentState<Length>("sum.length", "standard");
  const [format, setFormat] = usePersistentState<Format>("sum.format", "keypoints");
  const [outLang, setOutLang] = usePersistentState("sum.lang", "source");
  const [dragging, setDragging] = useState(false);
  const [stats, setStats] = useState<RunStats | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const started = useRef<{ at: number; size: Size; words: number } | null>(null);
  const out = useRun("summarize");

  const running = out.status === "running";
  const size = displayCount(text);
  const words = wordEquivalents(text);
  const tooLong = text.length > MAX_CHARS || estimateTokens(text) > TOKEN_LIMITS.summarize;
  const detected = getLanguage(detectLanguage(text) ?? "");
  const canRun = text.trim().length >= 20 && !tooLong && !running;

  // When a run finishes cleanly, measure it once and add to the running totals.
  useEffect(() => {
    if (out.status !== "done" || !out.text || !started.current) return;
    const outWords = wordEquivalents(out.text);
    const s = {
      inSize: started.current.size,
      outSize: displayCount(out.text),
      inWords: started.current.words,
      outWords,
      seconds: (performance.now() - started.current.at) / 1000,
    };
    started.current = null;
    setStats(s);
    recordUsage({ summaries: 1, wordsSaved: Math.max(0, s.inWords - s.outWords) });
  }, [out.status, out.text]);

  function submit() {
    if (!canRun) return;
    setStats(null);
    started.current = { at: performance.now(), size, words };
    out.run({ text, length, format, outputLanguage: outLang });
  }

  async function loadFile(file: File | undefined) {
    if (!file) return;
    if (!/\.(txt|md|markdown|csv|json|html?)$/i.test(file.name) && !file.type.startsWith("text/")) {
      alert("That file isn't plain text. Use .txt, .md, .csv or .html, or paste the text in.");
      return;
    }
    setText(await file.text());
  }

  const shorter = stats && stats.inWords > 0 ? Math.round((1 - stats.outWords / stats.inWords) * 100) : 0;

  return (
    <div className="workspace">
      <section
        className={`panel panel-input${dragging ? " is-dragging" : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          loadFile(e.dataTransfer.files[0]);
        }}
      >
        <div className="panel-head">
          <h2>The long version</h2>
          <div className="panel-actions">
            {!text && (
              <button type="button" className="btn btn-soft btn-sm" onClick={() => setText(SUMMARY_EXAMPLE)}>
                <Icon name="sparkle" size={15} /> Load a sample
              </button>
            )}
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => fileRef.current?.click()}>
              <Icon name="upload" size={15} /> Open a file
            </button>
            {text && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setText("")}>
                Clear
              </button>
            )}
            <input
              ref={fileRef}
              type="file"
              hidden
              accept=".txt,.md,.markdown,.csv,.json,.html,.htm,text/*"
              onChange={(e) => {
                loadFile(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </div>
        </div>

        <textarea
          className="textarea"
          placeholder="Paste the thing you keep meaning to read. Articles, reports, reply-all threads, meeting notes. Or drop a .txt file here."
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) submit();
          }}
          aria-label="Text to summarize"
        />

        <div className="options">
          <Segmented
            label="Length"
            value={length}
            onChange={setLength}
            options={[
              { value: "brief", label: "Brief" },
              { value: "standard", label: "Standard" },
              { value: "detailed", label: "Detailed" },
            ]}
          />
          <Segmented
            label="Format"
            value={format}
            onChange={setFormat}
            options={[
              { value: "keypoints", label: "Key points" },
              { value: "bullets", label: "Bullets" },
              { value: "paragraph", label: "Paragraph" },
            ]}
          />
          <LanguageSelect
            label="Summary language"
            value={outLang}
            onChange={setOutLang}
            extra={{ value: "source", label: "Same as my text" }}
            hint={outLang === "source" && detected ? `Detected: ${detected.native}` : undefined}
          />
        </div>

        <div className="panel-foot">
          <span className={`counter${tooLong ? " is-over" : ""}`}>
            <span>
              <strong>{size.n.toLocaleString()}</strong> {size.unit}
            </span>
            {words > 0 && !tooLong && <span>{formatMinutes(words)} of your life</span>}
            {tooLong && <span>Too long for one run. Split it in two.</span>}
          </span>
          {running ? (
            <button type="button" className="btn btn-secondary" onClick={out.stop}>
              <Icon name="stop" size={15} /> Stop
            </button>
          ) : (
            <button type="button" className="btn btn-primary btn-lg" onClick={submit} disabled={!canRun}>
              <Icon name="summarize" /> Summarize
              <kbd>Ctrl Enter</kbd>
            </button>
          )}
        </div>
      </section>

      <section className="panel panel-output" aria-live="polite" aria-busy={running}>
        <div className="panel-head">
          <h2>The short version</h2>
          <div className="panel-actions">
            <CopyButton text={out.text} />
          </div>
        </div>

        {stats && (
          <div className="result-stats">
            <div>
              <strong>
                {stats.inSize.n.toLocaleString()} <span className="arrow-glyph">to</span> {stats.outSize.n.toLocaleString()}
              </strong>
              <span>{stats.inSize.unit === stats.outSize.unit ? stats.inSize.unit : `${stats.inSize.unit} to ${stats.outSize.unit}`}</span>
            </div>
            <div>
              <strong>{shorter}%</strong>
              <span>shorter</span>
            </div>
            <div>
              <strong>{formatMinutes(Math.max(0, stats.inWords - stats.outWords))}</strong>
              <span>of your life back</span>
            </div>
            <div>
              <strong>{stats.seconds.toFixed(1)}s</strong>
              <span>to write</span>
            </div>
          </div>
        )}

        <div className="output-body">
          {out.error && <div className="alert">{out.error}</div>}
          {out.text ? (
            <div className={stats ? "summary-done" : undefined}>
              <Markdown text={out.text} />
              {running && <span className="caret" />}
            </div>
          ) : running ? (
            <div className="thinking">
              <span className="thinking-dots" aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
              Reading {size.n.toLocaleString()} {size.unit} so you don't have to…
            </div>
          ) : (
            !out.error && <SummaryPreview />
          )}
        </div>
      </section>
    </div>
  );
}

/** Empty state: a faded outline of what the summary will look like. */
function SummaryPreview() {
  return (
    <div className="preview">
      <div className="preview-ghost" aria-hidden="true">
        <div className="ghost-tldr">
          <b>TL;DR</b>
          <span className="ghost-line" style={{ width: "80%" }} />
        </div>
        {[92, 70, 84, 60].map((w) => (
          <div key={w} className="ghost-bullet">
            <span className="ghost-dot" />
            <span className="ghost-line" style={{ width: `${w}%` }} />
          </div>
        ))}
      </div>
      <p className="preview-note">
        The short version lands here: one line of TL;DR, then only the points worth keeping. Names, numbers and dates come through untouched.
      </p>
      <div className="field">
        <span className="field-label">Things nobody finishes reading</span>
        <ul className="preview-tips">
          {["Terms and conditions", "Reply-all threads", "Research papers", "Meeting notes", "Quarterly reports", "Lecture transcripts", "Longreads", "Group chat backlogs"].map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
