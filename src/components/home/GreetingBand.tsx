const GREETINGS: { text: string; lang: string; name: string }[] = [
  { text: "Hello", lang: "en", name: "English" },
  { text: "こんにちは", lang: "ja", name: "Japanese" },
  { text: "Hola", lang: "es", name: "Spanish" },
  { text: "مرحبا", lang: "ar", name: "Arabic" },
  { text: "你好", lang: "zh", name: "Chinese" },
  { text: "नमस्ते", lang: "hi", name: "Hindi" },
  { text: "Bonjour", lang: "fr", name: "French" },
  { text: "안녕하세요", lang: "ko", name: "Korean" },
  { text: "Привет", lang: "ru", name: "Russian" },
  { text: "Olá", lang: "pt", name: "Portuguese" },
  { text: "שלום", lang: "he", name: "Hebrew" },
  { text: "สวัสดี", lang: "th", name: "Thai" },
  { text: "Γειά σου", lang: "el", name: "Greek" },
  { text: "Merhaba", lang: "tr", name: "Turkish" },
  { text: "வணக்கம்", lang: "ta", name: "Tamil" },
  { text: "Xin chào", lang: "vi", name: "Vietnamese" },
  { text: "سلام", lang: "fa", name: "Persian" },
  { text: "Jambo", lang: "sw", name: "Swahili" },
  { text: "নমস্কার", lang: "bn", name: "Bengali" },
  { text: "Привіт", lang: "uk", name: "Ukrainian" },
];

/** A slow, endless band of greetings in many scripts. Pure CSS, no JS. */
export function GreetingBand() {
  const row = (hidden: boolean) => (
    <ul className="band-row" aria-hidden={hidden || undefined}>
      {GREETINGS.map((g, i) => (
        <li key={g.lang} className={`band-item tone-${i % 4}`} lang={g.lang} title={g.name}>
          {g.text}
        </li>
      ))}
    </ul>
  );

  return (
    <section className="band" aria-label="Hello in 20 languages">
      <div className="band-track">
        {row(false)}
        {row(true)}
      </div>
    </section>
  );
}
