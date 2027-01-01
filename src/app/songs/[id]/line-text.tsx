import { Fragment } from "react";
import { furigana, toRomaji, type ReadingsMode, type Word } from "@/lib/words";

// Copying a line copies only its words.
const above = "text-[0.52em] leading-none select-none";

/** A lyric line with its readings above the words. */
export function LineText({
  text,
  words,
  readings,
}: {
  text: string;
  words: Word[] | null;
  readings: ReadingsMode;
}) {
  if (!words || readings === "none") return text;
  return words.map((word, i) => {
    if (!word.reading) return word.text;
    // A word and its reading stay on one row, unless it could be too long for a phone.
    const whole = word.text.length <= 6 ? "whitespace-nowrap" : "";
    if (readings === "romaji") {
      const next = words[i + 1];
      const gap = next && /^[\p{P}\p{S}]/u.test(next.text) ? "" : "mr-[0.25em]";
      return (
        <ruby key={i} className={`${whole} ${gap}`}>
          {word.text}
          <rt lang="ja-Latn" className={`${above} font-ui font-normal`}>
            {toRomaji(word.reading)}
          </rt>
        </ruby>
      );
    }
    return (
      <span key={i} className={whole}>
        {furigana(word).map((part, j) => (
          <Fragment key={j}>
            {part.above ? (
              <ruby>
                {part.text}
                <rt className={above}>{part.above}</rt>
              </ruby>
            ) : (
              part.text
            )}
          </Fragment>
        ))}
      </span>
    );
  });
}
