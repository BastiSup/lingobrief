import Link from "next/link";
import { Icon } from "@/components/Icon";
import { HeroDemo } from "@/components/home/HeroDemo";
import { GreetingBand } from "@/components/home/GreetingBand";
import { SavedTime } from "@/components/home/SavedTime";
import { LANGUAGES } from "@/lib/languages";

const withPronunciation = LANGUAGES.filter((l) => l.romanization).length;

export default function Home() {
  return (
    <div className="home">
      <section className="hero">
        <div className="hero-copy">
          <h1 className="hero-title">
            <span className="hero-line">Too long?</span>
            <span className="hero-line">
              <span className="marker marker-hero">We read it.</span>
            </span>
          </h1>
          <p className="hero-sub">
            The 40-page report. The reply-all thread that won&apos;t die. The terms you clicked &ldquo;I agree&rdquo; on
            without opening. Paste it in, get the three lines that matter, then send them out in Japanese, Arabic or
            Hindi before your coffee cools.
          </p>
          <div className="hero-actions">
            <Link href="/summarize" className="btn btn-primary btn-lg">
              <Icon name="summarize" /> Shrink a long text
            </Link>
            <Link href="/translate" className="btn btn-secondary btn-lg">
              <Icon name="translate" /> Translate something
            </Link>
          </div>
          <SavedTime />
        </div>
        <HeroDemo />
      </section>

      <GreetingBand />

      <section className="facts" aria-label="The short version">
        <div className="fact">
          <strong>{LANGUAGES.length}</strong>
          <span>languages, including the ones your keyboard can&apos;t type</span>
        </div>
        <div className="fact">
          <strong>{withPronunciation}</strong>
          <span>come with a guide to saying it out loud</span>
        </div>
        <div className="fact">
          <strong>$0</strong>
          <span>no trial that quietly turns into a subscription</span>
        </div>
        <div className="fact">
          <strong>0 bytes</strong>
          <span>of your text uploaded anywhere. The AI lives on this computer.</span>
        </div>
      </section>

      <section className="tiles">
        <Link href="/summarize" className="tile tile-summarize">
          <div className="tile-copy">
            <h2>Summarize</h2>
            <p>
              Brief, standard or detailed. A one-line TL;DR up top, the points that matter underneath, and every name,
              number and date left exactly as written.
            </p>
            <span className="tile-cta">Shrink a long text</span>
          </div>
          <div className="tile-art" aria-hidden="true">
            <span className="art-line w90" />
            <span className="art-line w75 art-hl" />
            <span className="art-line w85" />
            <span className="art-line w60 art-hl" />
            <span className="art-line w80" />
          </div>
        </Link>

        <Link href="/translate" className="tile tile-translate">
          <div className="tile-copy">
            <h2>Translate</h2>
            <p>
              Pick up to ten languages and watch them land one card at a time, in natural, formal or casual tone. No
              dictionary tabs, no copy-paste relay.
            </p>
            <span className="tile-cta">Translate something</span>
          </div>
          <div className="tile-art tile-art-scripts" aria-hidden="true">
            <span lang="ja">日本語</span>
            <span lang="ar">عربي</span>
            <span lang="ko">한국어</span>
            <span lang="hi">हिन्दी</span>
            <span lang="ru">Рус</span>
            <span lang="th">ไทย</span>
          </div>
        </Link>
      </section>
    </div>
  );
}
