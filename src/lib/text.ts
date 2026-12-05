/**
 * Language-aware text helpers, shared by the browser and the server.
 * Japanese, Chinese and Thai don't put spaces between words, so "words"
 * are measured in characters there.
 */

const RE = {
  kana: /[぀-ヿ]/g,
  han: /[㐀-鿿豈-﫿]/g,
  hangul: /[가-힣]/g,
  arabic: /[؀-ۿݐ-ݿ]/g,
  hebrew: /[֐-׿]/g,
  devanagari: /[ऀ-ॿ]/g,
  bengali: /[ঀ-৿]/g,
  tamil: /[஀-௿]/g,
  thai: /[฀-๿]/g,
  greek: /[Ͱ-Ͽ]/g,
  cyrillic: /[Ѐ-ӿ]/g,
  latin: /[a-zA-ZÀ-ɏḀ-ỿ]/g,
};
const count = (s: string, re: RegExp) => s.match(re)?.length ?? 0;

/** Languages written without spaces, and roughly how many characters make one English word. */
export const CHARS_PER_WORD: Record<string, number> = { ja: 2.5, zh: 1.7, "zh-TW": 1.7, th: 5 };

/** Size of a text in English-word equivalents (for budgets, reading time and "% shorter"). */
export function wordEquivalents(text: string) {
  const ja = count(text, RE.kana);
  const han = count(text, RE.han);
  const thai = count(text, RE.thai);
  const dense = (ja + han) / (ja > han * 0.2 ? 2.5 : 1.7) + thai / 5;
  const rest = text.replace(RE.kana, " ").replace(RE.han, " ").replace(RE.thai, " ");
  const spaced = rest.split(/\s+/).filter((w) => /\p{L}|\p{N}/u.test(w)).length;
  return Math.round(dense + spaced);
}

/** What to show people: characters for Japanese/Chinese/Thai text, words otherwise. */
export function displayCount(text: string): { n: number; unit: "words" | "characters" } {
  const dense = count(text, RE.kana) + count(text, RE.han) + count(text, RE.thai);
  const letters = text.replace(/[\s\p{P}\p{N}]/gu, "").length;
  if (letters > 0 && dense / letters > 0.5) return { n: text.replace(/\s/g, "").length, unit: "characters" };
  return { n: text.split(/\s+/).filter((w) => /\p{L}|\p{N}/u.test(w)).length, unit: "words" };
}

/** Rough model-token estimate (dense scripts ~1 token per character). */
export function estimateTokens(text: string) {
  const dense = count(text, RE.kana) + count(text, RE.han) + count(text, RE.hangul) + count(text, RE.thai);
  return Math.ceil(dense + (text.length - dense) / 3.2);
}

// Common short words per Latin-script language. Scored by hits per text.
const STOPWORDS: Record<string, string[]> = {
  en: ["the", "and", "of", "to", "is", "that", "it", "for", "was", "with", "on", "are", "this", "have", "will", "by"],
  es: ["el", "la", "de", "que", "y", "los", "las", "del", "se", "por", "una", "con", "para", "es", "al", "más", "como"],
  fr: ["le", "la", "les", "des", "et", "est", "une", "du", "que", "qui", "pour", "dans", "pas", "sur", "au", "avec", "ce"],
  de: ["der", "die", "das", "und", "ist", "nicht", "ein", "eine", "zu", "den", "mit", "von", "sich", "auf", "für", "im", "dem"],
  it: ["il", "di", "che", "è", "e", "i", "ha", "un", "una", "per", "non", "del", "della", "con", "sono", "gli", "nel", "alla", "le"],
  pt: ["o", "de", "que", "do", "da", "em", "um", "uma", "para", "com", "não", "os", "as", "no", "na", "dos", "é", "ao", "vão"],
  nl: ["de", "het", "een", "en", "van", "is", "dat", "op", "te", "niet", "zijn", "voor", "met", "die", "er", "ook"],
  pl: ["i", "w", "na", "z", "że", "się", "nie", "do", "to", "jest", "jak", "po", "co", "ale", "dla", "od"],
  tr: ["ve", "bir", "bu", "da", "de", "için", "ile", "çok", "gibi", "daha", "olan", "ama", "ne", "var"],
  vi: ["và", "của", "là", "có", "không", "được", "cho", "một", "những", "các", "trong", "với", "này", "người"],
  id: ["yang", "dan", "di", "ini", "itu", "dengan", "untuk", "dari", "tidak", "ada", "akan", "pada", "adalah", "juga"],
  sv: ["och", "att", "det", "som", "en", "är", "på", "i", "för", "med", "av", "den", "till", "inte", "har"],
  ro: ["și", "în", "de", "la", "cu", "că", "nu", "o", "un", "pe", "este", "care", "din", "pentru", "mai"],
  sw: ["na", "ya", "wa", "kwa", "ni", "katika", "la", "za", "kuwa", "hii", "au", "cha", "watu"],
  tl: ["ang", "ng", "sa", "mga", "na", "at", "ay", "si", "ni", "ito", "para", "kung", "hindi"],
};
const DIACRITICS: Record<string, RegExp> = {
  es: /[ñ¿¡]/g,
  pt: /[ãõ]|ção|ções/g,
  fr: /[èëùûœî]|eau/g,
  it: /[ìò]/g,
  de: /[ßäöü]/g,
  ro: /[ăâșțşţ]/g,
  tr: /[ığşİ]/g,
  pl: /[ąęłśżźćń]/g,
  vi: /[đơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/g,
  sv: /[å]/g,
};

/**
 * Best-guess language code (matching LANGUAGES) for a text, or null when
 * there isn't enough to go on. Script first, then common words for Latin text.
 */
export function detectLanguage(text: string): string | null {
  const sample = text.slice(0, 4000);
  const scripts: [string, number][] = [
    ["kana", count(sample, RE.kana)],
    ["han", count(sample, RE.han)],
    ["ko", count(sample, RE.hangul)],
    ["arabic", count(sample, RE.arabic)],
    ["he", count(sample, RE.hebrew)],
    ["hi", count(sample, RE.devanagari)],
    ["bn", count(sample, RE.bengali)],
    ["ta", count(sample, RE.tamil)],
    ["th", count(sample, RE.thai)],
    ["el", count(sample, RE.greek)],
    ["cyrillic", count(sample, RE.cyrillic)],
    ["latin", count(sample, RE.latin)],
  ];
  const total = scripts.reduce((a, [, n]) => a + n, 0);
  if (total < 8) return null;

  // Japanese mixes kanji with kana; any real amount of kana means Japanese.
  const kana = scripts[0][1];
  const han = scripts[1][1];
  if (kana > 0 && kana >= (kana + han) * 0.1) return "ja";

  const [top] = [...scripts].sort((a, b) => b[1] - a[1]);
  switch (top[0]) {
    case "han": {
      const trad = count(sample, /[們這個來說會時國學書館為與開關發經過還後點變從當對動]/g);
      const simp = count(sample, /[们这个来说会时国学书馆为与开关发经过还后点变从当对动]/g);
      return trad > simp ? "zh-TW" : "zh";
    }
    case "arabic":
      if (/[ٹڈڑںےھ]/.test(sample)) return "ur";
      // Persian uses its own forms of yeh and keheh (ی ک) where Arabic uses ي ك.
      if (/[پچژگیک]/.test(sample)) return "fa";
      return "ar";
    case "cyrillic":
      return /[іїєґІЇЄҐ]/.test(sample) ? "uk" : "ru";
    case "latin":
      return detectLatin(sample);
    default:
      return top[0];
  }
}

function detectLatin(sample: string): string | null {
  const words = sample.toLowerCase().match(/\p{L}+/gu) ?? [];
  if (words.length < 4) return null;
  const freq = new Map<string, number>();
  for (const w of words) freq.set(w, (freq.get(w) ?? 0) + 1);

  let best: string | null = null;
  let bestScore = 0;
  for (const [lang, list] of Object.entries(STOPWORDS)) {
    let score = 0;
    for (const w of list) score += freq.get(w) ?? 0;
    const marks = DIACRITICS[lang];
    if (marks) score += 3 * count(sample.toLowerCase(), marks);
    if (score > bestScore) {
      bestScore = score;
      best = lang;
    }
  }
  return bestScore >= 3 ? best : null;
}

/**
 * Large-number units that only some languages use. When the output language
 * doesn't use a unit, the number is rewritten in plain digits before the
 * model sees it ("420万" -> "4,200,000"), so it never has to convert units.
 * Small models get those conversions wrong surprisingly often.
 */
const NUM = String.raw`\d+(?:[.,]\d+)*`;
const NOT_AFTER_NUMBER = String.raw`(?<![\d.,])`;

/**
 * Reads "1,234", "12,34,567" (Indian grouping), "4.2" and "1,5" (decimal comma).
 * Commas followed by groups of 3 digits (or Indian 2-digit groups) are thousands
 * separators; any other single comma is a decimal point.
 */
function parseNum(s: string): number {
  if (/^\d{1,3}(?:,\d{3})+(?:\.\d+)?$/.test(s) || /^\d{1,2}(?:,\d{2})+,\d{3}(?:\.\d+)?$/.test(s)) {
    return Number(s.replace(/,/g, ""));
  }
  if (/^\d+(?:[.,]\d+)?$/.test(s)) return Number(s.replace(",", "."));
  return NaN;
}

const CJK = new RegExp(
  `${NOT_AFTER_NUMBER}(?:(${NUM})\\s*[億亿]\\s*(?:(${NUM})\\s*[万萬](\\d{1,4})?)?|(${NUM})\\s*[万萬](\\d{1,4})?)`,
  "g",
);
const CRORE = "(?:करोड़|करोड|কোটি|கோடி|crores?|cr\\.?)(?![a-z])";
const LAKH = "(?:लाख|লাখ|இலட்சம்|lakhs?|lacs?)(?![a-z])";
const INDIAN = new RegExp(
  `${NOT_AFTER_NUMBER}(?:(${NUM})\\s*${CRORE}(?:\\s*(?:and\\s+)?(${NUM})\\s*${LAKH})?|(${NUM})\\s*${LAKH})`,
  "gi",
);

/** Sums the matched parts; returns the original text if any part can't be read. */
function toDigits(match: string, parts: [string | undefined, number][]) {
  let total = 0;
  for (const [s, factor] of parts) {
    if (s === undefined) continue;
    const n = parseNum(s);
    if (!Number.isFinite(n)) return match;
    total += n * factor;
  }
  return Math.round(total).toLocaleString("en-US");
}

export function normalizeNumbers(text: string, targetLang: string | undefined) {
  let out = text;
  if (!targetLang || !["ja", "zh", "zh-TW"].includes(targetLang)) {
    // "3億5000万" is one amount (350,000,000), so 億 and 万 are read together.
    out = out.replace(CJK, (m, oku, okuMan, okuRest, man, manRest) =>
      oku !== undefined
        ? toDigits(m, [[oku, 1e8], [okuMan, 1e4], [okuRest, 1]])
        : toDigits(m, [[man, 1e4], [manRest, 1]]),
    );
  }
  if (!targetLang || !["hi", "bn", "ta", "ur"].includes(targetLang)) {
    // "2 crore 50 lakh" is one amount (25,000,000).
    out = out.replace(INDIAN, (m, crore, croreLakh, lakh) =>
      crore !== undefined ? toDigits(m, [[crore, 1e7], [croreLakh, 1e5]]) : toDigits(m, [[lakh, 1e5]]),
    );
  }
  return out;
}

