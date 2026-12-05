/**
 * A scripted preview of what the app does: key phrases get highlighted,
 * then condense into a summary and fan out into translations.
 * Plays once on load with CSS only; reduced-motion users see the end state.
 */
export function HeroDemo() {
  return (
    <figure className="demo" aria-label="Example: a news paragraph summarized and translated">
      <div className="demo-source">
        <p>
          The city council voted 7-2 on Tuesday to <mark className="hl hl-1">approve a $4.2 million library expansion</mark>{" "}
          on Main Street. The plan adds <mark className="hl hl-2">a children&apos;s wing, a maker space and 40 study seats</mark>.
          Construction <mark className="hl hl-3">starts in March 2027 and ends by summer 2028</mark>, and the library stays
          open with reduced hours in the meantime.
        </p>
      </div>

      <div className="demo-result">
        <p className="demo-tldr">
          <strong>TL;DR</strong> The council approved a $4.2M library expansion, opening summer 2028.
        </p>
        <ul className="demo-langs">
          <li lang="ja">
            <span className="demo-tag">日本語</span>市議会は420万ドルの図書館拡張計画を承認しました。
          </li>
          <li lang="es">
            <span className="demo-tag">Español</span>El concejo aprobó la ampliación de la biblioteca.
          </li>
          <li lang="ar" dir="rtl">
            <span className="demo-tag">العربية</span>وافق المجلس على توسيع المكتبة.
          </li>
        </ul>
      </div>

      <figcaption className="demo-caption">51 words in. One line out. Three languages, zero dictionaries.</figcaption>
    </figure>
  );
}
