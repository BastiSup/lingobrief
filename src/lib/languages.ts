export type Language = {
  code: string;
  name: string;
  native: string;
  /** Romanization system shown in the UI. Omitted when none is offered. */
  romanization?: string;
  /** Written in a non-Latin script (even if we can't romanize it). */
  nonLatin?: boolean;
};

export const LANGUAGES: Language[] = [
  { code: "en", name: "English", native: "English" },
  { code: "es", name: "Spanish", native: "Español" },
  { code: "fr", name: "French", native: "Français" },
  { code: "de", name: "German", native: "Deutsch" },
  { code: "it", name: "Italian", native: "Italiano" },
  { code: "pt", name: "Portuguese", native: "Português" },
  { code: "nl", name: "Dutch", native: "Nederlands" },
  { code: "pl", name: "Polish", native: "Polski" },
  { code: "tr", name: "Turkish", native: "Türkçe" },
  { code: "vi", name: "Vietnamese", native: "Tiếng Việt" },
  { code: "id", name: "Indonesian", native: "Bahasa Indonesia" },
  { code: "tl", name: "Filipino", native: "Filipino" },
  { code: "sw", name: "Swahili", native: "Kiswahili" },
  { code: "sv", name: "Swedish", native: "Svenska" },
  { code: "ro", name: "Romanian", native: "Română" },
  { code: "ja", name: "Japanese", native: "日本語", romanization: "Hepburn", nonLatin: true },
  { code: "zh", name: "Chinese (Simplified)", native: "简体中文", romanization: "Pinyin", nonLatin: true },
  { code: "zh-TW", name: "Chinese (Traditional)", native: "繁體中文", romanization: "Pinyin", nonLatin: true },
  { code: "ko", name: "Korean", native: "한국어", romanization: "Revised Romanization", nonLatin: true },
  { code: "ar", name: "Arabic", native: "العربية", nonLatin: true },
  { code: "he", name: "Hebrew", native: "עברית", nonLatin: true },
  { code: "fa", name: "Persian", native: "فارسی", nonLatin: true },
  { code: "ur", name: "Urdu", native: "اردو", nonLatin: true },
  { code: "hi", name: "Hindi", native: "हिन्दी", romanization: "ISO 15919", nonLatin: true },
  { code: "bn", name: "Bengali", native: "বাংলা", romanization: "ISO 15919", nonLatin: true },
  { code: "ta", name: "Tamil", native: "தமிழ்", romanization: "ISO 15919", nonLatin: true },
  { code: "th", name: "Thai", native: "ไทย", nonLatin: true },
  { code: "ru", name: "Russian", native: "Русский", romanization: "BGN/PCGN", nonLatin: true },
  { code: "uk", name: "Ukrainian", native: "Українська", romanization: "Ukrainian national system", nonLatin: true },
  { code: "el", name: "Greek", native: "Ελληνικά", romanization: "ELOT 743", nonLatin: true },
];

const byCode = new Map(LANGUAGES.map((l) => [l.code, l]));

export function getLanguage(code: string): Language | undefined {
  return byCode.get(code);
}
