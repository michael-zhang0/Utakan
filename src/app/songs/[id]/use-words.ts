import { useOptimistic, useState, useTransition } from "react";
import {
  kanjiReading,
  toReading,
  type KnownWord,
  type ReadingFix,
  type Word,
} from "@/lib/words";
import { setKnown, setReading } from "./word-actions";

/** What the owner knows and has corrected. Changes show at once, before they are saved. */
export function useWords(
  song: string,
  savedKnown: KnownWord[],
  savedFixes: ReadingFix[],
) {
  const [known, showKnown] = useOptimistic(savedKnown);
  const [fixes, showFixes] = useOptimistic(savedFixes);
  const [problem, setProblem] = useState<string>();
  const [, startTransition] = useTransition();

  const toKnown = (word: Word) => ({
    word: word.base,
    reading: kanjiReading(word),
  });
  const isKnown = (word: Word) => {
    const { reading } = toKnown(word);
    return known.some((k) => k.word === word.base && k.reading === reading);
  };
  const fixFor = ({ text }: Word) => fixes.find((fix) => fix.text === text);

  /** If saving fails, React takes back what was shown. */
  const change = (
    show: () => void,
    save: () => Promise<{ problem?: string }>,
  ) =>
    startTransition(async () => {
      show();
      const { problem } = await save().catch(() => ({
        problem: "Utakan did not answer. Try again in a minute.",
      }));
      startTransition(() => setProblem(problem));
    });

  return {
    problem,
    clearProblem: () => setProblem(undefined),
    isKnown,
    isCorrected: (word: Word) => fixFor(word) !== undefined,
    /** The word with the reading that this song uses. */
    inSong: (word: Word): Word => ({
      ...word,
      reading: fixFor(word)?.reading ?? word.reading,
    }),
    switchKnown(word: Word) {
      const entry = toKnown(word);
      const others = known.filter(
        (k) => k.word !== entry.word || k.reading !== entry.reading,
      );
      const knows = !isKnown(word);
      change(
        () => showKnown(knows ? [...others, entry] : others),
        () => setKnown(song, entry, knows),
      );
    },
    /** With null, the dictionary's reading comes back. */
    changeReading({ text }: Word, typed: string | null) {
      const reading = typed === null ? null : toReading(typed);
      if (typed !== null && !reading) {
        setProblem("Type the reading in kana, such as そら.");
        return;
      }
      const others = fixes.filter((fix) => fix.text !== text);
      change(
        () => showFixes(reading ? [...others, { text, reading }] : others),
        () => setReading(song, text, reading),
      );
    },
  };
}
