/** The parts of YouTube's player that the app uses. */
export type YouTubePlayer = {
  destroy: () => void;
  getCurrentTime: () => number;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  playVideo: () => void;
};

type YouTube = {
  Player: new (
    place: HTMLElement,
    options: {
      videoId: string;
      width: string;
      height: string;
      playerVars: Record<string, number>;
      events: {
        onReady: () => void;
        onError: (event: { data: number }) => void;
      };
    },
  ) => YouTubePlayer;
};

declare global {
  interface Window {
    YT?: Partial<YouTube>;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let loading: Promise<YouTube> | undefined;

/** Loads YouTube's script the first time that something is played, and never before. */
export function loadYouTube() {
  loading ??= new Promise<YouTube>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    window.onYouTubeIframeAPIReady = () => resolve(window.YT as YouTube);
    script.onerror = () => {
      loading = undefined;
      script.remove();
      reject(new Error("YouTube's player did not load"));
    };
    document.head.append(script);
  });
  return loading;
}

/** The video was removed, is private, or may not be played on other sites. */
export const cannotPlayHere = (code: number) => [100, 101, 150].includes(code);
