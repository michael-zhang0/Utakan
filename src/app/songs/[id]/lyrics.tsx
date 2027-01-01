"use client";

import {
  useEffect,
  useLayoutEffect,
  useOptimistic,
  useRef,
  useState,
  useTransition,
} from "react";
import { outlinedButton } from "@/components/button";
import { Problem } from "@/components/form";
import { currentLine, isTimed } from "@/lib/follow";
import {
  readingsModes,
  type KnownWord,
  type ReadingFix,
  type ReadingsMode,
  type Word,
} from "@/lib/words";
import { setFirstLine, switchKaraoke, switchReadings } from "./follow-actions";
import { LineText } from "./line-text";
import { usePlayback } from "./playback";
import { useWords } from "./use-words";
import { WordPanel } from "./word-panel";

type Line = {
  id: string;
  text: string;
  start_ms: number | null;
  new_verse: boolean;
  words: Word[] | null;
};

const pill =
  "pointer-events-auto min-h-12 rounded-full border-[1.5px] border-paper px-5 wide:min-h-14 wide:px-7";
const smallPill =
  "min-h-11 rounded-full border-[1.5px] border-ink px-4 wide:min-h-12 wide:px-5";
const columns =
  "grid-cols-[38px_minmax(0,1fr)] wide:grid-cols-[64px_minmax(0,1fr)]";
// For karaoke. The line being sung grows from 20 parts to 23, over the empty last column,
// so it fits and no line wraps differently when the song moves on. On a phone it may use
// most of the page's 20 pixel margin, which often fits one more character.
const narrowColumns =
  "-mr-3.5 grid-cols-[38px_minmax(0,20fr)_minmax(0,3fr)] wide:mr-0 wide:grid-cols-[64px_minmax(0,20fr)_minmax(0,3fr)]";
const lineLook =
  "origin-left font-ja text-[23px] font-semibold wrap-anywhere transition-[color,scale] duration-300 ease-out motion-reduce:transition-none wide:text-[clamp(24px,2.2vw,44px)]";
const readingsNames = {
  none: "None",
  all: "All",
  smart: "Smart",
  romaji: "Romaji",
};
const scrollKeys = [
  "ArrowUp",
  "ArrowDown",
  "PageUp",
  "PageDown",
  "Home",
  "End",
];

/** A song's lyrics, which follow its video if their times fit it. */
export function Lyrics({
  song,
  lines,
  video: saved,
  offset: savedOffset,
  startWasSet,
  karaoke: karaokeBefore,
  readings: readingsBefore,
  known: savedKnown,
  fixes: savedFixes,
}: {
  song: string;
  lines: Line[];
  /** The video that `offset` is for. */
  video: string | null;
  /** See `lyricsOffset`. */
  offset: number | null;
  startWasSet: boolean;
  karaoke: boolean;
  readings: ReadingsMode;
  known: KnownWord[];
  fixes: ReadingFix[];
}) {
  const { video, player, screen, playFrom } = usePlayback();
  const [sung, setSung] = useState<number | null>(null);
  const [karaoke, setKaraoke] = useState(karaokeBefore);
  const [readings, setReadings] = useState(readingsBefore);
  const [scrolledAway, setScrolledAway] = useState(false);
  const [, startTransition] = useTransition();
  // Lines move at once, before the server has saved it.
  const [offset, setOffset] = useOptimistic(savedOffset);
  const words = useWords(song, savedKnown, savedFixes);
  const [picked, setPicked] = useState<{ line: number; word: number } | null>(
    null,
  );
  const pickedElement = useRef<HTMLElement>(null);
  const currentItem = useRef<HTMLLIElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLOListElement>(null);
  // A line, and where it was on the screen before the readings changed.
  const keep = useRef<{ line: Element; top: number }>(null);

  const follows = video !== null && video === saved && offset !== null;
  const current = follows ? sung : null;
  const hasReadings = lines.some(({ words }) =>
    words?.some(({ reading }) => reading),
  );
  const moves = follows && karaoke;
  // Whoever scrolls away wants to read the other lines.
  const dims = moves && !scrolledAway;

  useEffect(() => {
    if (!follows) return;
    // YouTube does not say when the time changes, so it has to be asked.
    const timer = setInterval(() => {
      const seconds = player.current?.getCurrentTime();
      setSung(
        seconds === undefined
          ? null
          : currentLine(lines, Math.round(seconds * 1000) - offset),
      );
    }, 50);
    // Keeps the line, because new lines also arrive whenever the server saves something.
    return () => clearInterval(timer);
  }, [follows, lines, offset, player]);

  useEffect(() => {
    if (!moves) return;
    const pause = () => setScrolledAway(true);
    const onKey = ({ key, target }: KeyboardEvent) => {
      const scrolls =
        scrollKeys.includes(key) || (key === " " && target === document.body);
      if (scrolls) pause();
    };
    const onScrollbar = ({ clientX }: MouseEvent) => {
      if (clientX >= document.documentElement.clientWidth) pause();
    };
    window.addEventListener("wheel", pause, { passive: true });
    window.addEventListener("touchmove", pause, { passive: true });
    window.addEventListener("keydown", onKey);
    window.addEventListener("mousedown", onScrollbar);
    return () => {
      window.removeEventListener("wheel", pause);
      window.removeEventListener("touchmove", pause);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("mousedown", onScrollbar);
      setScrolledAway(false);
    };
  }, [moves]);

  useEffect(() => {
    if (!moves || scrolledAway || current === null) return;
    const line = currentItem.current!.getBoundingClientRect();
    const video = screen.current?.getBoundingClientRect();
    // On a phone the player stays above the lyrics, on a computer next to them.
    const isBelowVideo =
      video && video.left < line.right && video.right > line.left;
    const top = isBelowVideo ? video.height : 0;
    const bottom = window.innerHeight - bar.current!.offsetHeight;
    const space = Math.max(0, bottom - top - line.height);
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollBy({
      top: line.top - top - space * 0.4,
      behavior: calm ? "instant" : "smooth",
    });
  }, [moves, scrolledAway, current, screen, readings]);

  // Lines are higher with readings, so without this they would slide away.
  useLayoutEffect(() => {
    if (!keep.current) return;
    const { line, top } = keep.current;
    keep.current = null;
    window.scrollBy({
      top: line.getBoundingClientRect().top - top,
      behavior: "instant",
    });
  }, [readings]);

  function nextReadings() {
    const middle = window.innerHeight / 2;
    const line = [...list.current!.children].find(
      (line) => line.getBoundingClientRect().bottom > middle,
    );
    if (line && window.scrollY > 0) {
      keep.current = { line, top: line.getBoundingClientRect().top };
    }
    const next =
      readingsModes[
        (readingsModes.indexOf(readings) + 1) % readingsModes.length
      ]!;
    setReadings(next);
    startTransition(async () => {
      // If this fails, the button still works until the page is left.
      await switchReadings(next).catch(() => undefined);
    });
  }

  function flipKaraoke() {
    setKaraoke(!karaoke);
    startTransition(async () => {
      // If this fails, the button still works until the page is left.
      await switchKaraoke(!karaoke).catch(() => undefined);
    });
  }

  function pick(line: number, word: number, element: HTMLElement) {
    pickedElement.current = element;
    words.clearProblem();
    setPicked({ line, word });
    // So that the song does not move the line away.
    if (moves) setScrolledAway(true);
  }
  function closeWord() {
    setPicked(null);
    pickedElement.current?.focus({ preventScroll: true });
  }
  const pickedLine = picked && lines[picked.line];
  const found = pickedLine?.words?.[picked!.word];
  const pickedWord = found ? words.inSong(found) : null;
  const pickedStart = pickedLine?.start_ms ?? null;

  // On a phone, the sheet may open or grow on top of the word.
  useEffect(() => {
    const element = pickedElement.current;
    const sheet = document.querySelector("[data-sheet]");
    if (!picked || !element || !sheet) return;
    const reveal = () => {
      const hidden =
        element.getBoundingClientRect().bottom +
        12 -
        sheet.getBoundingClientRect().top;
      if (hidden > 0) window.scrollBy({ top: hidden, behavior: "instant" });
    };
    reveal();
    const observer = new ResizeObserver(reveal);
    observer.observe(sheet);
    return () => observer.disconnect();
  }, [picked]);

  return (
    <>
      {video !== null && video === saved && isTimed(lines) && (
        <Timing
          key={video}
          song={song}
          video={video}
          firstLine={lines[0]!}
          offset={offset}
          setOffset={setOffset}
          startWasSet={startWasSet}
        />
      )}
      <ol
        ref={list}
        className="space-y-3.5 [overflow-anchor:none] wide:space-y-0"
      >
        {lines.map(({ id, text, start_ms, new_verse, words: split }, index) => {
          const isCurrent = index === current;
          const isNext = index === (current ?? -1) + 1;
          const isFar = dims && !isCurrent && !isNext;
          const look =
            moves && isCurrent
              ? "scale-115 text-cover-text"
              : isFar
                ? "text-ink-soft/30"
                : dims
                  ? "text-ink-soft"
                  : "";
          const number = (
            <span
              className={`grid size-8 place-items-center rounded-full transition-colors duration-300 motion-reduce:transition-none wide:size-11 ${isCurrent ? "bg-cover text-on-cover" : ""}`}
            >
              {index + 1}
            </span>
          );
          return (
            <li
              key={id}
              ref={isCurrent ? currentItem : undefined}
              aria-current={isCurrent || undefined}
              className={`grid items-baseline ${karaoke ? narrowColumns : columns} wide:border-b wide:border-line wide:py-4 ${new_verse ? "mt-6 wide:mt-5" : ""}`}
            >
              <div
                className={`-my-1.5 -ml-3 font-ja text-sm font-semibold transition-colors duration-300 select-none motion-reduce:transition-none wide:-ml-2 wide:text-xl ${isFar ? "text-ink-soft/30" : "text-ink-soft"}`}
              >
                {saved && offset !== null ? (
                  <button
                    aria-label={`Play from line ${index + 1}`}
                    onClick={() => {
                      setScrolledAway(false);
                      playFrom(saved, Math.max(0, start_ms! + offset));
                    }}
                    className="grid size-11 place-items-center rounded-full"
                  >
                    {number}
                  </button>
                ) : (
                  <span aria-hidden className="grid size-11 place-items-center">
                    {number}
                  </span>
                )}
              </div>
              <span
                lang="ja"
                className={`${lineLook} ${readings === "none" ? "leading-normal" : "leading-[1.95]"} ${look}`}
              >
                {split ? (
                  <LineText
                    words={split.map(words.inSong)}
                    readings={readings}
                    isKnown={words.isKnown}
                    picked={picked?.line === index ? picked.word : null}
                    onPick={(word, element) => pick(index, word, element)}
                  />
                ) : (
                  text
                )}
              </span>
            </li>
          );
        })}
      </ol>
      {(isTimed(lines) || hasReadings) && (
        <div
          ref={bar}
          // The negative margin lets it rest near the end of the page.
          className={`pointer-events-none sticky bottom-0 z-5 mt-6 -mb-26 flex flex-wrap justify-center gap-2 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))] wide:-mb-10 ${picked ? "max-wide:invisible" : ""}`}
        >
          {moves && scrolledAway && current !== null && (
            <button
              onClick={() => setScrolledAway(false)}
              className={`${pill} bg-bar font-bold text-on-bar`}
            >
              Back to current line
            </button>
          )}
          {hasReadings && (
            <button
              onClick={nextReadings}
              className={`${pill} bg-bar text-on-bar`}
            >
              Readings <b>{readingsNames[readings]}</b>
            </button>
          )}
          {isTimed(lines) && (
            <button
              aria-pressed={karaoke}
              onClick={flipKaraoke}
              className={`${pill} ${karaoke ? "bg-cover text-on-cover" : "bg-bar text-on-bar"}`}
            >
              Karaoke <b>{karaoke ? "On" : "Off"}</b>
            </button>
          )}
        </div>
      )}
      {hasReadings && (
        <WordPanel
          key={picked ? `${picked.line}.${picked.word}` : "none"}
          word={pickedWord}
          isKnown={pickedWord !== null && words.isKnown(pickedWord)}
          isCorrected={pickedWord !== null && words.isCorrected(pickedWord)}
          problem={words.problem}
          onKnown={() => words.switchKnown(pickedWord!)}
          onReading={(reading) => words.changeReading(pickedWord!, reading)}
          onPlay={
            saved && offset !== null && pickedStart !== null
              ? () => playFrom(saved, Math.max(0, pickedStart + offset))
              : undefined
          }
          onClose={closeWord}
        />
      )}
    </>
  );
}

// How long after a sound people tap, roughly.
const reactionMs = 250;
const stepMs = 200;

/**
 * Asks when the first line is sung, for a video that may start unlike the recording. After
 * that, and for videos that need no tap, it can show all lines a little earlier or later.
 */
function Timing({
  song,
  video,
  firstLine,
  offset,
  setOffset,
  startWasSet,
}: {
  song: string;
  video: string;
  firstLine: Line;
  offset: number | null;
  setOffset: (offset: number) => void;
  startWasSet: boolean;
}) {
  const { player } = usePlayback();
  const [again, setAgain] = useState(false);
  const [shifted, setShifted] = useState(0);
  const [problem, setProblem] = useState<string>();
  const [pending, startTransition] = useTransition();

  function save(start: number, after: () => void) {
    const ms = Math.max(0, Math.round(start));
    startTransition(async () => {
      setOffset(ms - firstLine.start_ms!);
      let problem: string | undefined;
      try {
        ({ problem } = await setFirstLine(song, video, ms));
      } catch {
        problem = "Utakan did not answer. Try again in a minute.";
      }
      startTransition(() => {
        setProblem(problem);
        if (!problem) after();
      });
    });
  }
  function tap() {
    const seconds = player.current?.getCurrentTime() ?? 0;
    if (seconds === 0) {
      setProblem("The video has not started yet.");
      return;
    }
    save(seconds * 1000 - reactionMs, () => {
      setAgain(false);
      setShifted(0);
    });
  }

  if (offset === null || again) {
    return (
      <section className="mb-8 space-y-3">
        <p>
          This video may start differently from the recording. To let the lyrics
          follow it, tap the button when you hear{" "}
          <span lang="ja" className="font-ja font-semibold">
            {firstLine.text}
          </span>
        </p>
        <button disabled={pending} onClick={tap} className={outlinedButton}>
          The first line is sung now
        </button>
        {problem && <Problem>{problem}</Problem>}
      </section>
    );
  }
  const shift = (by: number) =>
    save(firstLine.start_ms! + offset + by, () =>
      setShifted((before) => before + by),
    );
  return (
    <section className="mb-5 space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-1 text-ink-soft">Timing</span>
        <button
          aria-label="-0.2s, show lines earlier"
          onClick={() => shift(-stepMs)}
          className={smallPill}
        >
          -0.2s
        </button>
        <button
          aria-label="+0.2s, show lines later"
          onClick={() => shift(stepMs)}
          className={smallPill}
        >
          +0.2s
        </button>
        {startWasSet && (
          <button onClick={() => setAgain(true)} className={smallPill}>
            Set the first line again
          </button>
        )}
      </div>
      <p role="status" className="text-ink-soft empty:hidden">
        {shifted !== 0 &&
          `${(Math.abs(shifted) / 1000).toFixed(1)} seconds ${shifted < 0 ? "earlier" : "later"}`}
      </p>
      {problem && <Problem>{problem}</Problem>}
    </section>
  );
}
