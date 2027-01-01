"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { outlinedButton } from "@/components/button";
import { Problem } from "@/components/form";
import { currentLine, isTimed } from "@/lib/follow";
import { setFirstLine, switchKaraoke } from "./follow-actions";
import { usePlayback } from "./playback";

type Line = {
  id: string;
  text: string;
  start_ms: number | null;
  new_verse: boolean;
};

const pill =
  "pointer-events-auto min-h-12 rounded-full border-[1.5px] border-paper px-5 wide:min-h-14 wide:px-7";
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
  offset,
  startWasSet,
  karaoke: karaokeBefore,
}: {
  song: string;
  lines: Line[];
  /** The video that `offset` is for. */
  video: string | null;
  /** See `lyricsOffset`. */
  offset: number | null;
  startWasSet: boolean;
  karaoke: boolean;
}) {
  const { video, player, screen, playFrom } = usePlayback();
  const [sung, setSung] = useState<number | null>(null);
  const [karaoke, setKaraoke] = useState(karaokeBefore);
  const [scrolledAway, setScrolledAway] = useState(false);
  const [, startTransition] = useTransition();
  const currentItem = useRef<HTMLLIElement>(null);
  const bar = useRef<HTMLDivElement>(null);

  const follows = video !== null && video === saved && offset !== null;
  const current = follows ? sung : null;
  const moves = follows && karaoke;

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
    }, 100);
    return () => {
      clearInterval(timer);
      setSung(null);
    };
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
  }, [moves, scrolledAway, current, screen]);

  function flipKaraoke() {
    setKaraoke(!karaoke);
    startTransition(async () => {
      // If this fails, the button still works until the page is left.
      await switchKaraoke(!karaoke).catch(() => undefined);
    });
  }

  return (
    <>
      {video !== null && video === saved && isTimed(lines) && (
        <FirstLine
          key={video}
          song={song}
          video={video}
          text={lines[0]!.text}
          isNeeded={offset === null}
          wasSet={startWasSet}
        />
      )}
      <ol className="space-y-3.5 wide:space-y-0">
        {lines.map(({ id, text, start_ms, new_verse }, index) => {
          const isCurrent = index === current;
          const number = (
            <span
              className={`grid size-8 place-items-center rounded-full wide:size-11 ${isCurrent ? "bg-cover text-on-cover" : ""}`}
            >
              {index + 1}
            </span>
          );
          return (
            <li
              key={id}
              ref={isCurrent ? currentItem : undefined}
              aria-current={isCurrent || undefined}
              className={`grid grid-cols-[38px_minmax(0,1fr)] items-baseline wide:grid-cols-[64px_minmax(0,1fr)] wide:border-b wide:border-line wide:py-4 ${new_verse ? "mt-11" : ""}`}
            >
              <div className="-my-1.5 -ml-3 font-ja text-sm font-semibold text-ink-soft select-none wide:-ml-2 wide:text-xl">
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
                className={`font-ja text-[23px] leading-normal font-semibold wrap-anywhere wide:text-[clamp(24px,2.2vw,44px)] ${moves && current !== null ? (isCurrent ? "text-cover-text" : "text-ink-soft") : ""}`}
              >
                {text}
              </span>
            </li>
          );
        })}
      </ol>
      {isTimed(lines) && (
        <div
          ref={bar}
          // The negative margin lets it rest near the end of the page.
          className="pointer-events-none sticky bottom-0 z-5 mt-6 -mb-26 flex flex-wrap justify-center gap-2 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))] wide:-mb-10"
        >
          {moves && scrolledAway && current !== null && (
            <button
              onClick={() => setScrolledAway(false)}
              className={`${pill} bg-bar font-bold text-on-bar`}
            >
              Back to current line
            </button>
          )}
          <button
            aria-pressed={karaoke}
            onClick={flipKaraoke}
            className={`${pill} ${karaoke ? "bg-cover text-on-cover" : "bg-bar text-on-bar"}`}
          >
            Karaoke <b>{karaoke ? "On" : "Off"}</b>
          </button>
        </div>
      )}
    </>
  );
}

/** Asks when the first line is sung, for a video that may start unlike the recording. */
function FirstLine({
  song,
  video,
  text,
  isNeeded,
  wasSet,
}: {
  song: string;
  video: string;
  text: string;
  isNeeded: boolean;
  wasSet: boolean;
}) {
  const { player } = usePlayback();
  const [again, setAgain] = useState(false);
  const [problem, setProblem] = useState<string>();
  const [pending, startTransition] = useTransition();

  function set() {
    const ms = Math.round((player.current?.getCurrentTime() ?? 0) * 1000);
    if (ms === 0) {
      setProblem("The video has not started yet.");
      return;
    }
    startTransition(async () => {
      let problem: string | undefined;
      try {
        ({ problem } = await setFirstLine(song, video, ms));
      } catch {
        problem = "Utakan did not answer. Try again in a minute.";
      }
      startTransition(() => {
        setProblem(problem);
        if (!problem) setAgain(false);
      });
    });
  }

  if (!isNeeded && !again) {
    return wasSet ? (
      <button
        onClick={() => setAgain(true)}
        className="mb-4 min-h-11 text-left text-ink-soft underline underline-offset-4"
      >
        Set the first line again
      </button>
    ) : null;
  }
  return (
    <section className="mb-8 space-y-3">
      <p>
        This video may start differently from the recording. To let the lyrics
        follow it, tap the button when you hear{" "}
        <span lang="ja" className="font-ja font-semibold">
          {text}
        </span>
      </p>
      <button disabled={pending} onClick={set} className={outlinedButton}>
        The first line is sung now
      </button>
      {problem && <Problem>{problem}</Problem>}
    </section>
  );
}
