"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useTransition,
  type ReactNode,
  type RefObject,
} from "react";
import { Problem } from "@/components/form";
import { formatLength } from "@/lib/song-search";
import type { Video } from "@/lib/video-search";
import {
  cannotPlayHere,
  loadYouTube,
  type YouTubePlayer,
} from "@/lib/youtube-player";
import {
  chooseVideo,
  findVideoToPlay,
  type VideoAnswer,
} from "./video-actions";
import { VideoList } from "./video-list";

type Playback = {
  video: string | null;
  choices: Video[];
  problem: string | null;
  pending: boolean;
  play: () => void;
  /** Goes to a time in this video, and opens it first if needed. */
  playFrom: (video: string, ms: number) => void;
  /** Null until the player takes commands. */
  player: RefObject<YouTubePlayer | null>;
  /** The area that the player takes up. */
  screen: RefObject<HTMLDivElement | null>;
  /** Below the player on a computer, for what belongs to the lyrics. */
  place: HTMLElement | null;
  setPlace: (place: HTMLElement | null) => void;
  takeStart: (video: string) => number | null;
  close: () => void;
  choose: (id: string) => void;
  onError: (code: number) => void;
};

const Context = createContext<Playback | null>(null);
export function usePlayback() {
  const playback = useContext(Context);
  if (!playback) throw new Error("Only for pages inside Playback");
  return playback;
}

const noAnswer = "Utakan did not answer. Try again in a minute.";

/** Lets the parts of a song's page share one player. */
export function Playback({
  song,
  ready,
  children,
}: {
  song: string;
  /** The saved video, if it can be played without asking the server first. */
  ready: string | null;
  children: ReactNode;
}) {
  const [video, setVideo] = useState<string | null>(null);
  const [choices, setChoices] = useState<Video[]>([]);
  const [problem, setProblem] = useState<string | null>(null);
  const [broken, setBroken] = useState<string[]>([]);
  const [place, setPlace] = useState<HTMLElement | null>(null);
  const [pending, startTransition] = useTransition();
  const player = useRef<YouTubePlayer>(null);
  const screen = useRef<HTMLDivElement>(null);
  const start = useRef<{ video: string; ms: number }>(null);

  function show(answer: VideoAnswer) {
    setVideo(answer.video ?? null);
    setChoices(answer.choices ?? []);
    setProblem(answer.problem ?? null);
  }
  const ask = (question: () => Promise<VideoAnswer>) =>
    startTransition(async () => {
      let answer: VideoAnswer;
      try {
        answer = await question();
      } catch {
        answer = { problem: noAnswer };
      }
      startTransition(() => show(answer));
    });

  function play() {
    if (ready && !broken.includes(ready)) show({ video: ready });
    else ask(() => findVideoToPlay(song, broken));
  }

  const playback: Playback = {
    video,
    choices,
    problem,
    pending,
    player,
    screen,
    place,
    setPlace,
    play() {
      start.current = null;
      play();
    },
    playFrom(from, ms) {
      if (player.current && video === from) {
        player.current.seekTo(ms / 1000, true);
        player.current.playVideo();
        return;
      }
      start.current = { video: from, ms };
      if (!video) play();
    },
    takeStart(opened) {
      const from = start.current;
      start.current = null;
      return from?.video === opened ? from.ms : null;
    },
    close: () => setVideo(null),
    choose: (id) => ask(() => chooseVideo(song, id)),
    onError(code) {
      if (!video) return;
      if (!cannotPlayHere(code)) {
        show({ problem: "YouTube could not play the video. Try again." });
        return;
      }
      const without = [...broken, video];
      setBroken(without);
      setVideo(null);
      ask(() => findVideoToPlay(song, without));
    },
  };
  return <Context value={playback}>{children}</Context>;
}

/** YouTube's own player. Its rules say that nothing may cover it or make it smaller. */
export function Player() {
  const { video, onError, takeStart, player: ready, screen } = usePlayback();
  const latest = useRef({ onError, takeStart });
  useEffect(() => {
    latest.current = { onError, takeStart };
  });

  useEffect(() => {
    if (!video) return;
    let closed = false;
    let player: YouTubePlayer | undefined;
    // YouTube replaces this element, so React must not know it.
    const frame = document.createElement("div");
    screen.current!.replaceChildren(frame);
    loadYouTube().then(
      (youtube) => {
        if (closed) return;
        player = new youtube.Player(frame, {
          videoId: video,
          width: "100%",
          height: "100%",
          // Without `playsinline`, iPhones play every video in full screen.
          playerVars: { autoplay: 1, playsinline: 1, rel: 0 },
          events: {
            onReady() {
              if (closed || !player) return;
              ready.current = player;
              const from = latest.current.takeStart(video);
              if (from !== null) player.seekTo(from / 1000, true);
            },
            onError: ({ data }) => {
              if (!closed) latest.current.onError(data);
            },
          },
        });
      },
      () => {
        if (!closed) latest.current.onError(0);
      },
    );
    return () => {
      closed = true;
      ready.current = null;
      player?.destroy();
    };
  }, [video, ready, screen]);

  if (!video) return null;
  return (
    <div
      ref={screen}
      className="sticky top-0 z-10 aspect-video max-h-[50dvh] min-h-[200px] w-full bg-bar wide:static"
    />
  );
}

/** Shows the cover until the player takes its place. */
export function UntilPlaying({ children }: { children: ReactNode }) {
  return usePlayback().video ? null : children;
}

/** For the cover in the header, which the player replaces only on a phone. */
export function HiddenWhilePlayingOnPhone({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div
      className={`wide:shrink-0 ${usePlayback().video ? "max-wide:hidden" : ""}`}
    >
      {children}
    </div>
  );
}

export function PlayButton({ className }: { className: string }) {
  const { video, pending, play, close } = usePlayback();
  return (
    <button
      disabled={pending}
      className={`${className} disabled:opacity-60`}
      onClick={video ? close : play}
    >
      {pending ? "Looking for the video" : video ? "Close video" : "Play"}
    </button>
  );
}

/** What the owner has to know or pick before a song plays. */
export function PlaybackQuestion({ seconds }: { seconds: number | null }) {
  const { choices, problem, pending, choose } = usePlayback();
  if (problem) {
    return (
      <div className="mb-8">
        <Problem>{problem}</Problem>
      </div>
    );
  }
  if (choices.length === 0) return null;
  return (
    <section role="status" className="mb-10">
      <h2 className="font-ja text-2xl leading-tight font-semibold wide:text-[1.6em]">
        Which video is this song?
      </h2>
      <p className="mt-1 text-ink-soft">
        {seconds
          ? `None is a sure match. The song is ${formatLength(seconds)} long. `
          : "None is a sure match. "}
        Utakan remembers your choice, and you can change it on the Edit page.
      </p>
      <VideoList
        videos={choices}
        action="Play"
        disabled={pending}
        onChoose={choose}
      />
    </section>
  );
}
