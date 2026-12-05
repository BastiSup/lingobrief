"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { FEATURES } from "@/features/meta";
import { SITE } from "@/lib/site";
import { getMode, useMode, warm } from "@/lib/mode";
import { Icon } from "./Icon";
import { ThemeToggle } from "./ThemeToggle";

export function TopNav() {
  const pathname = usePathname();
  const [mode, setMode] = useMode();

  // Start loading the AI as soon as anyone lands on the site.
  useEffect(() => warm(getMode()), []);

  return (
    <header className="topnav">
      <div className="topnav-inner">
        <Link href="/" className="brand" aria-label={`${SITE.name} home`}>
          <span className="brand-mark" aria-hidden="true">
            Lb
          </span>
          <span className="brand-name">{SITE.name}</span>
        </Link>

        <nav className="tabs" aria-label="Tools">
          {FEATURES.map((f) =>
            f.comingSoon ? (
              <span key={f.id} className="tab is-soon" title={f.tagline}>
                <Icon name={f.icon} size={16} />
                <span>{f.name}</span>
                <span className="soon">soon</span>
              </span>
            ) : (
              <Link
                key={f.id}
                href={`/${f.id}`}
                className={`tab${pathname === `/${f.id}` ? " is-active" : ""}`}
                aria-current={pathname === `/${f.id}` ? "page" : undefined}
              >
                <Icon name={f.icon} size={16} />
                <span>{f.name}</span>
              </Link>
            ),
          )}
        </nav>

        <div className="topnav-end">
          <div className="speed" role="radiogroup" aria-label="AI speed">
            <button
              type="button"
              role="radio"
              aria-checked={mode === "fast"}
              className={mode === "fast" ? "is-on" : undefined}
              onClick={() => setMode("fast")}
              title="Smaller model. About 3x quicker, fine for most text."
            >
              <Icon name="bolt" size={14} /> Fast
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={mode === "quality"}
              className={mode === "quality" ? "is-on" : undefined}
              onClick={() => setMode("quality")}
              title="Bigger model. Slower, but better with Arabic, Hindi, Russian and Korean."
            >
              <Icon name="target" size={14} /> Thorough
            </button>
          </div>
          <span className="local-pill" title="The AI runs on this computer. No account, no fees, no uploads.">
            <span className="local-dot" aria-hidden="true" />
            Runs on your PC
          </span>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
