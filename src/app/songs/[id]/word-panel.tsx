"use client";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  useTransition,
} from "react";
import { createPortal } from "react-dom";
import { Problem, TextField } from "@/components/form";
import { toRomaji, type Word } from "@/lib/words";
import { usePlayback } from "./playback";
import { findOtherReadings } from "./word-actions";

// The same width as `wide:`.
const wide = "(min-width: 56.25rem)";
const button =
  "min-h-11 rounded-full border-[1.5px] border-ink px-4 font-bold disabled:opacity-60";

function useIsWide() {
  return useSyncExternalStore(
    (changed) => {
      const query = matchMedia(wide);
      query.addEventListener("change", changed);
      return () => query.removeEventListener("change", changed);
    },
    () => matchMedia(wide).matches,
    () => false,
  );
}

/** Where the panel goes on a computer. */
export function WordPanelPlace() {
  const { setPlace } = usePlayback();
  return (
    <div
      ref={setPlace}
      className="hidden max-h-[calc(100dvh-max(200px,min(50dvh,20.25vw)))] overflow-y-auto wide:block"
    />
  );
}

type PanelProps = {
  /** With the reading that the song uses. */
  word: Word;
  isKnown: boolean;
  isCorrected: boolean;
  problem: string | undefined;
  onKnown: () => void;
  /** With null, the dictionary's reading comes back. */
  onReading: (reading: string | null) => void;
  /** Missing if the song has no times or no video. */
  onPlay?: () => void;
  onClose: () => void;
};

/** What can be done with a word: below the player on a computer, a sheet on a phone. */
export function WordPanel({
  word,
  ...rest
}: Omit<PanelProps, "word"> & { word: Word | null }) {
  const { place } = usePlayback();
  const isWide = useIsWide();
  if (isWide) {
    if (!place) return null;
    return createPortal(
      word ? (
        <Panel word={word} {...rest} className="px-6 pt-2 pb-6" />
      ) : (
        <p className="px-6 py-2 text-ink-soft">
          Click a word in the lyrics to see its reading.
        </p>
      ),
      place,
    );
  }
  if (!word) return null;
  return (
    <>
      {/* Lets the last lines scroll to above the sheet. */}
      <div className="h-[45dvh]" />
      <Panel
        word={word}
        {...rest}
        isSheet
        // Leaves the player free, because YouTube does not allow covering it.
        className="fixed inset-x-0 bottom-0 z-20 max-h-[calc(100dvh-max(200px,min(50dvh,56.25vw)))] overflow-y-auto border-t border-ink bg-paper px-5 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]"
      />
    </>
  );
}

function Panel({
  word,
  isKnown,
  isCorrected,
  problem,
  onKnown,
  onReading,
  onPlay,
  onClose,
  isSheet = false,
  className,
}: PanelProps & { isSheet?: boolean; className: string }) {
  const { text, reading, base } = word;
  const [changing, setChanging] = useState(reading === null);
  const panel = useRef<HTMLElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    heading.current!.focus({ preventScroll: true });
    if (isSheet) return;
    // At the top of the page, the header pushes it partly below the window.
    const element = panel.current!;
    const reveal = () => element.scrollIntoView({ block: "nearest" });
    reveal();
    const observer = new ResizeObserver(reveal);
    observer.observe(element);
    return () => observer.disconnect();
  }, [isSheet]);

  return (
    <section
      ref={panel}
      aria-label="Word"
      data-sheet={isSheet || undefined}
      onKeyDown={({ key }) => key === "Escape" && onClose()}
      className={`${className} space-y-3`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2
            ref={heading}
            tabIndex={-1}
            lang="ja"
            className="font-ja text-[32px] leading-tight font-semibold wrap-anywhere outline-none"
          >
            {text}
          </h2>
          <p className="mt-1">
            {reading ? (
              <>
                <span lang="ja" className="font-ja font-semibold">
                  {reading}
                </span>{" "}
                <span lang="ja-Latn" className="text-ink-soft">
                  {toRomaji(reading)}
                </span>
              </>
            ) : (
              "The dictionary does not know this word."
            )}
          </p>
          {base !== text && (
            <p className="text-ink-soft">
              Form of{" "}
              <span lang="ja" className="font-ja font-semibold">
                {base}
              </span>
            </p>
          )}
        </div>
        <button
          aria-label="Close"
          onClick={onClose}
          className="-mt-1.5 -mr-3 grid size-11 shrink-0 place-items-center"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden>
            <path
              d="M2 2 14 14M14 2 2 14"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            />
          </svg>
        </button>
      </div>
      <div className="flex flex-wrap gap-2">
        <button
          aria-pressed={isKnown}
          onClick={onKnown}
          className={`${button} ${isKnown ? "border-cover bg-cover text-on-cover" : ""}`}
        >
          I know this word
        </button>
        <button
          aria-expanded={changing}
          onClick={() => setChanging(!changing)}
          className={button}
        >
          Change reading
        </button>
        {onPlay && (
          <button onClick={onPlay} className={button}>
            Play this line
          </button>
        )}
      </div>
      {problem && <Problem>{problem}</Problem>}
      {changing && (
        <ChangeReading
          word={word}
          isCorrected={isCorrected}
          onReading={onReading}
        />
      )}
    </section>
  );
}

function ChangeReading({
  word: { text, reading },
  isCorrected,
  onReading,
}: Pick<PanelProps, "word" | "isCorrected" | "onReading">) {
  const [found, setFound] = useState<string[]>();
  const [, startTransition] = useTransition();

  useEffect(() => {
    let closed = false;
    startTransition(async () => {
      // Without an answer, a reading can still be typed.
      const readings = await findOtherReadings(text).catch(() => []);
      if (!closed) startTransition(() => setFound(readings));
    });
    return () => {
      closed = true;
    };
  }, [text]);

  const others = found?.filter((other) => other !== reading);
  return (
    <div className="space-y-3 border-t border-line pt-3">
      <p role="status" className="text-ink-soft">
        {!others
          ? "Looking for other readings."
          : others.length > 0
            ? "Other readings, the most common first. Your choice counts in this song."
            : "The dictionary has no other reading. You can type the one you hear."}
      </p>
      {others && others.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {others.map((other) => (
            <button
              key={other}
              lang="ja"
              onClick={() => onReading(other)}
              className={`${button} font-ja font-semibold`}
            >
              {other}
            </button>
          ))}
        </div>
      )}
      <form
        onSubmit={(event) => {
          event.preventDefault();
          const typed = new FormData(event.currentTarget).get("reading");
          onReading(String(typed));
        }}
        className="flex items-end gap-2"
      >
        <div className="min-w-0 flex-1">
          <TextField
            label="Or type it in kana"
            name="reading"
            lang="ja"
            autoComplete="off"
            maxLength={50}
          />
        </div>
        <button className={`${button} min-h-12.5`}>Save</button>
      </form>
      {isCorrected && (
        <button onClick={() => onReading(null)} className={button}>
          Use the original
        </button>
      )}
    </div>
  );
}
