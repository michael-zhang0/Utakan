import type { ReactNode } from "react";
import {
  furigana,
  isJapanese,
  toRomaji,
  type ReadingsMode,
  type Word,
} from "@/lib/words";

// Copying a line copies only its words.
const above = "text-[0.52em] leading-none select-none";

/** A lyric line whose words can be picked, with the readings above them. */
export function LineText({
  words,
  readings,
  isKnown,
  picked,
  onPick,
}: {
  words: Word[];
  readings: ReadingsMode;
  isKnown: (word: Word) => boolean;
  /** The position of the word that is picked now. */
  picked: number | null;
  onPick: (position: number, element: HTMLElement) => void;
}) {
  return words.map((word, i) => {
    if (!isJapanese(word)) return word.text;
    const next = words[i + 1];
    const gap =
      readings === "romaji" && next && !/^[\p{P}\p{S}]/u.test(next.text)
        ? "mr-[0.25em]"
        : "";
    // A word and its reading stay on one row, unless it could be too long for a phone.
    const whole =
      readings !== "none" && word.text.length <= 6 ? "whitespace-nowrap" : "";
    return (
      // A real button cannot continue on the next row.
      <span
        key={i}
        role="button"
        tabIndex={0}
        aria-pressed={i === picked}
        onClick={({ currentTarget }) => onPick(i, currentTarget)}
        onKeyDown={(event) => {
          if (event.key !== "Enter" && event.key !== " ") return;
          event.preventDefault();
          onPick(i, event.currentTarget);
        }}
        className={`cursor-pointer rounded-sm ${whole} ${gap} ${i === picked ? `bg-cover text-on-cover ${readings === "none" ? "" : "pt-[0.45em]"}` : ""}`}
      >
        <WordText
          word={word}
          readings={readings === "smart" && isKnown(word) ? "none" : readings}
        />
      </span>
    );
  });
}

function WordText({
  word,
  readings,
}: {
  word: Word;
  readings: ReadingsMode;
}): ReactNode {
  if (!word.reading || readings === "none") return word.text;
  if (readings === "romaji") {
    return (
      <ruby>
        {word.text}
        <rt lang="ja-Latn" className={`${above} font-ui font-normal`}>
          {toRomaji(word.reading)}
        </rt>
      </ruby>
    );
  }
  return furigana(word).map((part, i) =>
    part.above ? (
      <ruby key={i}>
        {part.text}
        <rt className={above}>{part.above}</rt>
      </ruby>
    ) : (
      part.text
    ),
  );
}
