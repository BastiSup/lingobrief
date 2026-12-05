import "server-only";
import { pinyin } from "pinyin-pro";
import { romanize as romanizeHangul } from "es-hangul";
import { romanizeGreek, romanizeIndic, romanizeRussian, romanizeUkrainian } from "./tables";

/**
 * Romanizes a finished translation with deterministic libraries instead of
 * asking the model: it's instant, and always matches the text exactly.
 * Returns null for languages without a supported system.
 */
export async function romanize(lang: string, text: string): Promise<string | null> {
  switch (lang) {
    case "zh":
    case "zh-TW":
      return romanizeChinese(text);
    case "ja":
      return romanizeJapanese(text);
    case "ko":
      return text.replace(/[가-힣]+/g, (w) => romanizeHangul(w));
    case "ru":
      return romanizeRussian(text);
    case "uk":
      return romanizeUkrainian(text);
    case "el":
      return romanizeGreek(text);
    case "hi":
    case "bn":
    case "ta":
      return romanizeIndic(text, lang);
    default:
      return null;
  }
}

const CJK_PUNCT: Record<string, string> = {
  "，": ",", "。": ".", "！": "!", "？": "?", "：": ":", "；": ";", "、": ",", "（": "(", "）": ")",
  "「": "\"", "」": "\"", "『": "\"", "』": "\"", "“": "\"", "”": "\"", "《": "\"", "》": "\"", "…": "...", "～": "~",
};
const fixPunct = (s: string) =>
  s
    .replace(/[，。！？：；、（）「」『』“”《》…～]/g, (c) => CJK_PUNCT[c])
    .replace(/\s+([,.!?:;)"])/g, "$1")
    .replace(/([(])\s+/g, "$1")
    .replace(/[ \t]{2,}/g, " ");

function romanizeChinese(text: string) {
  return text
    .split("\n")
    .map((line) => fixPunct(pinyin(line, { toneType: "symbol", nonZh: "consecutive", separator: " " })))
    .join("\n");
}

// Kuroshiro loads a ~20 MB dictionary, so it's initialized once and reused.
type Converter = { convert: (s: string, o: object) => Promise<string> };
let japanese: Promise<Converter> | undefined;

function getJapanese() {
  japanese ??= (async () => {
    const [{ default: KuroshiroMod }, { default: AnalyzerMod }] = await Promise.all([
      import("kuroshiro"),
      import("kuroshiro-analyzer-kuromoji"),
    ]);
    // Both packages are CommonJS with a nested default export.
    const Kuroshiro = (KuroshiroMod as { default?: unknown }).default ?? KuroshiroMod;
    const Analyzer = (AnalyzerMod as { default?: unknown }).default ?? AnalyzerMod;
    const k = new (Kuroshiro as new () => Converter & { init: (a: unknown) => Promise<void> })();
    await k.init(new (Analyzer as new () => unknown)());
    return k;
  })();
  return japanese;
}

// Hepburn writes the particles は/へ/を as wa/e/o; kuroshiro spells them literally.
const PARTICLES: [RegExp, string][] = [
  [/(^|\s)ha(?=\s|[,.!?]|$)/g, "$1wa"],
  [/(^|\s)he(?=\s|[,.!?]|$)/g, "$1e"],
  [/(^|\s)wo(?=\s|[,.!?]|$)/g, "$1o"],
  [/\bkonnichiha\b/g, "konnichiwa"],
  [/\bkonbanha\b/g, "konbanwa"],
  // The tokenizer splits the volitional ending (ましょ + う): "masho u" -> "mashō".
  [/(sh|ch|j|[kgsztdnhbpmyrw])o u\b/g, "$1ō"],
  // Re-attach polite verb endings that the tokenizer splits off.
  [/ (masu|mashita|masen|mashō|mashou|desu|deshita|tai|te|ta)\b/g, "$1"],
];

async function romanizeJapanese(text: string) {
  const k = await getJapanese();
  const lines = await Promise.all(
    text.split("\n").map((l) => (l.trim() ? k.convert(l, { to: "romaji", mode: "spaced", romajiSystem: "hepburn" }) : l)),
  );
  return lines
    .map((l) => {
      let s = fixPunct(l);
      for (const [re, rep] of PARTICLES) s = s.replace(re, rep);
      // Capitalize the start of each sentence.
      return s.replace(/(^|[.!?]\s+)(\p{Ll})/gu, (_, pre: string, ch: string) => pre + ch.toUpperCase());
    })
    .join("\n");
}

/** Pre-loads the Japanese dictionary so the first request doesn't pay for it. */
export function warmRomanizers() {
  void getJapanese().catch(() => {
    japanese = undefined;
  });
}
