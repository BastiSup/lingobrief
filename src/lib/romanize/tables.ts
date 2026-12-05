/** Table-based romanization for alphabetic scripts. No dependencies. */

const VOWELS_CYR = "аеёиоуыэюяіїєАЕЁИОУЫЭЮЯІЇЄ";
const isLetter = (ch: string | undefined) => !!ch && /\p{L}/u.test(ch);

function matchCase(src: string, out: string) {
  if (!out || src.toLowerCase() === src) return out;
  return out[0].toUpperCase() + out.slice(1);
}

/** Russian, simplified BGN/PCGN (soft and hard signs dropped for readability). */
const RU: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "yo", ж: "zh", з: "z", и: "i", й: "y",
  к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f",
  х: "kh", ц: "ts", ч: "ch", ш: "sh", щ: "shch", ъ: "", ы: "y", ь: "", э: "e", ю: "yu", я: "ya",
};

export function romanizeRussian(text: string) {
  const chars = [...text];
  return chars
    .map((ch, i) => {
      const lower = ch.toLowerCase();
      if (!(lower in RU)) return ch;
      const prev = chars[i - 1];
      // "е" is pronounced "ye" at the start of a word and after vowels or signs.
      if (lower === "е" && (!isLetter(prev) || VOWELS_CYR.includes(prev!) || "ъьЪЬ".includes(prev!))) {
        return matchCase(ch, "ye");
      }
      return matchCase(ch, RU[lower]);
    })
    .join("");
}

/** Ukrainian national transliteration (2010). */
const UK: Record<string, [start: string, inner: string]> = {
  а: ["a", "a"], б: ["b", "b"], в: ["v", "v"], г: ["h", "h"], ґ: ["g", "g"], д: ["d", "d"], е: ["e", "e"],
  є: ["ye", "ie"], ж: ["zh", "zh"], з: ["z", "z"], и: ["y", "y"], і: ["i", "i"], ї: ["yi", "i"], й: ["y", "i"],
  к: ["k", "k"], л: ["l", "l"], м: ["m", "m"], н: ["n", "n"], о: ["o", "o"], п: ["p", "p"], р: ["r", "r"],
  с: ["s", "s"], т: ["t", "t"], у: ["u", "u"], ф: ["f", "f"], х: ["kh", "kh"], ц: ["ts", "ts"], ч: ["ch", "ch"],
  ш: ["sh", "sh"], щ: ["shch", "shch"], ь: ["", ""], ю: ["yu", "iu"], я: ["ya", "ia"], "'": ["", ""], "’": ["", ""],
};

export function romanizeUkrainian(text: string) {
  const chars = [...text];
  return chars
    .map((ch, i) => {
      const lower = ch.toLowerCase();
      const pair = UK[lower];
      if (!pair) return ch;
      // "зг" is written "zgh" so it isn't read as "zh".
      if (lower === "г" && chars[i - 1]?.toLowerCase() === "з") return matchCase(ch, "gh");
      const atStart = !isLetter(chars[i - 1]);
      return matchCase(ch, pair[atStart ? 0 : 1]);
    })
    .join("");
}

/** Greek, simplified ELOT 743. */
const EL_DIGRAPHS: [RegExp, string][] = [
  [/ου/g, "ou"], [/αι/g, "ai"], [/ει/g, "ei"], [/οι/g, "oi"], [/υι/g, "yi"],
  [/γγ/g, "ng"], [/γκ/g, "gk"], [/γξ/g, "nx"], [/γχ/g, "nch"],
  [/(^|[^\p{L}])μπ/gu, "$1b"], [/μπ/g, "mp"], [/(^|[^\p{L}])ντ/gu, "$1d"], [/ντ/g, "nt"],
  [/αυ(?=[θκξπσςτφχψ]|$|[^\p{L}])/gu, "af"], [/αυ/g, "av"],
  [/ευ(?=[θκξπσςτφχψ]|$|[^\p{L}])/gu, "ef"], [/ευ/g, "ev"],
];
const EL: Record<string, string> = {
  α: "a", β: "v", γ: "g", δ: "d", ε: "e", ζ: "z", η: "i", θ: "th", ι: "i", κ: "k", λ: "l", μ: "m",
  ν: "n", ξ: "x", ο: "o", π: "p", ρ: "r", σ: "s", ς: "s", τ: "t", υ: "y", φ: "f", χ: "ch", ψ: "ps", ω: "o",
  ";": "?",
};

export function romanizeGreek(text: string) {
  // Work word by word so we can restore capitalization.
  return text.replace(/[\p{Script=Greek}]+|;/gu, (word) => {
    const capital = word[0] !== word[0].toLowerCase();
    let s = word.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
    for (const [re, rep] of EL_DIGRAPHS) s = s.replace(re, rep);
    s = [...s].map((c) => EL[c] ?? c).join("");
    return capital ? s[0].toUpperCase() + s.slice(1) : s;
  });
}

/**
 * Brahmic scripts (Devanagari, Bengali, Tamil) share one Unicode layout, so one
 * table keyed by offset within the block covers all three. ISO 15919 style.
 */
const BLOCK = { hi: 0x0900, bn: 0x0980, ta: 0x0b80 } as const;
type Indic = keyof typeof BLOCK;

const INDEPENDENT: Record<number, string> = {
  0x05: "a", 0x06: "ā", 0x07: "i", 0x08: "ī", 0x09: "u", 0x0a: "ū", 0x0b: "ṛ", 0x0c: "ḷ",
  0x0e: "e", 0x0f: "e", 0x10: "ai", 0x12: "o", 0x13: "o", 0x14: "au",
};
const MATRA: Record<number, string> = {
  0x3e: "ā", 0x3f: "i", 0x40: "ī", 0x41: "u", 0x42: "ū", 0x43: "ṛ", 0x44: "ṝ",
  0x46: "e", 0x47: "e", 0x48: "ai", 0x4a: "o", 0x4b: "o", 0x4c: "au", 0x57: "au",
};
const CONSONANT: Record<number, string> = {
  0x15: "k", 0x16: "kh", 0x17: "g", 0x18: "gh", 0x19: "ṅ", 0x1a: "c", 0x1b: "ch", 0x1c: "j", 0x1d: "jh", 0x1e: "ñ",
  0x1f: "ṭ", 0x20: "ṭh", 0x21: "ḍ", 0x22: "ḍh", 0x23: "ṇ", 0x24: "t", 0x25: "th", 0x26: "d", 0x27: "dh", 0x28: "n",
  0x29: "ṉ", 0x2a: "p", 0x2b: "ph", 0x2c: "b", 0x2d: "bh", 0x2e: "m", 0x2f: "y", 0x30: "r", 0x31: "ṟ", 0x32: "l",
  0x33: "ḷ", 0x34: "ḻ", 0x35: "v", 0x36: "ś", 0x37: "ṣ", 0x38: "s", 0x39: "h",
  // Nukta forms (precomposed)
  0x58: "q", 0x59: "ḵh", 0x5a: "ġ", 0x5b: "z", 0x5c: "ṛ", 0x5d: "ṛh", 0x5e: "f", 0x5f: "ẏ",
};
const NUKTA_OF: Record<string, string> = { k: "q", kh: "ḵh", g: "ġ", j: "z", "ḍ": "ṛ", "ḍh": "ṛh", ph: "f", y: "ẏ" };
const SIGN: Record<number, string> = { 0x01: "m̐", 0x02: "ṁ", 0x03: "ḥ", 0x4e: "t", 0x64: ".", 0x65: "." };
// Tamil distinguishes short and long e/o.
const TAMIL_OVERRIDE: Record<number, string> = { 0x0f: "ē", 0x13: "ō", 0x47: "ē", 0x4b: "ō" };

export function romanizeIndic(text: string, lang: Indic) {
  const base = BLOCK[lang];
  const off = (ch: string | undefined) => {
    if (!ch) return -1;
    const o = ch.codePointAt(0)! - base;
    return o >= 0 && o < 0x80 ? o : -1;
  };
  // Bengali and Tamil text use the Devanagari danda as a full stop.
  const chars = [...text.replace(/[।॥]/g, ".")];
  let out = "";

  for (let i = 0; i < chars.length; i++) {
    const o = off(chars[i]);
    if (o === -1) {
      out += chars[i];
      continue;
    }
    if (o >= 0x66 && o <= 0x6f) {
      out += String(o - 0x66);
      continue;
    }
    if (lang === "ta" && TAMIL_OVERRIDE[o] && INDEPENDENT[o]) {
      out += TAMIL_OVERRIDE[o];
      continue;
    }
    if (INDEPENDENT[o]) {
      out += INDEPENDENT[o];
      continue;
    }
    if (SIGN[o]) {
      out += SIGN[o];
      continue;
    }
    if (o === 0x4d || o === 0x3c) continue; // stray virama / nukta

    let c = CONSONANT[o];
    if (c === undefined) {
      out += chars[i];
      continue;
    }
    // Combining nukta after the consonant.
    if (off(chars[i + 1]) === 0x3c) {
      c = NUKTA_OF[c] ?? c;
      i++;
    }
    out += c;

    const next = off(chars[i + 1]);
    if (next === 0x4d) {
      i++; // virama: no vowel
    } else if (MATRA[next] !== undefined) {
      out += lang === "ta" && TAMIL_OVERRIDE[next] ? TAMIL_OVERRIDE[next] : MATRA[next];
      i++;
    } else if (lang === "ta") {
      out += "a";
    } else {
      // Spoken Hindi and Bengali drop the inherent vowel at the end of a word,
      // except in one-letter words.
      const wordEnds = next === -1;
      const prevIsLetter = off(chars[i - 1]) !== -1;
      out += wordEnds && prevIsLetter ? "" : "a";
    }
  }
  return out;
}
