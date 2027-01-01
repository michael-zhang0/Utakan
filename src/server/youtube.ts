import "server-only";
import { rankVideos, type Video, type WantedSong } from "@/lib/video-search";
import { findNames } from "./music";

/** Why YouTube gave no answer. `limit` ends at midnight in California. */
export type YouTubeProblem = "no key" | "bad key" | "limit" | "unreachable";

class Refused extends Error {
  constructor(readonly problem: YouTubeProblem) {
    super(`YouTube: ${problem}`);
  }
}

const patience = 7000;

type Fields = Record<string, unknown>;
const fields = (value: unknown) =>
  typeof value === "object" && value !== null ? (value as Fields) : {};
const list = (value: unknown) => (Array.isArray(value) ? value : []);
const text = (value: unknown) => (typeof value === "string" ? value : "");

/** Its errors never name the address or the key, because errors end up in the logs. */
async function ask(method: "search" | "videos", query: Record<string, string>) {
  const key = process.env.YOUTUBE_API_KEY?.trim();
  if (!key) throw new Refused("no key");
  const url = new URL(`https://youtube.googleapis.com/youtube/v3/${method}`);
  url.search = new URLSearchParams(query).toString();
  let response: Response;
  let answer: Fields;
  try {
    response = await fetch(url, {
      headers: { "X-Goog-Api-Key": key },
      signal: AbortSignal.timeout(patience),
      cache: "no-store",
    });
    answer = fields(await response.json());
  } catch {
    throw new Refused("unreachable");
  }
  if (response.ok) return list(answer.items).map(fields);
  const reasons = list(fields(answer.error).errors).map((error) =>
    text(fields(error).reason),
  );
  if (
    response.status === 429 ||
    reasons.some((reason) => /quota|limit/i.test(reason))
  ) {
    throw new Refused("limit");
  }
  throw new Refused(response.status < 500 ? "bad key" : "unreachable");
}

/** "PT4M5S" is 245 seconds. Null for a live stream. */
function readSeconds(duration: string) {
  const parts = /^P(?:(\d+)D)?T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(
    duration,
  );
  if (!parts) return null;
  const [days, hours, minutes, seconds] = parts
    .slice(1)
    .map((part) => Number(part ?? 0));
  return ((days! * 24 + hours!) * 60 + minutes!) * 60 + seconds! || null;
}

/** Leaves out videos that are gone, private or cannot be played on other sites. */
async function readVideos(ids: string[]): Promise<Video[]> {
  if (ids.length === 0) return [];
  const items = await ask("videos", {
    part: "snippet,contentDetails,status",
    id: ids.join(","),
  });
  return items.flatMap((item) => {
    const snippet = fields(item.snippet);
    const details = fields(item.contentDetails);
    const seconds = readSeconds(text(details.duration));
    const id = text(item.id);
    return /^[\w-]{11}$/.test(id) &&
      seconds &&
      fields(item.status).embeddable === true
      ? [
          {
            id,
            title: text(snippet.title),
            channel: text(snippet.channelTitle),
            seconds,
            licensed: details.licensedContent === true,
          },
        ]
      : [];
  });
}

/** Uses one of the 100 searches that YouTube allows each day. */
async function search(words: string) {
  const items = await ask("search", {
    part: "id",
    type: "video",
    videoEmbeddable: "true",
    maxResults: "25",
    q: words,
  });
  return readVideos(items.map((item) => text(fields(item.id).videoId)));
}

async function answered<T>(
  question: Promise<T>,
): Promise<
  { data: T; problem?: never } | { data?: never; problem: YouTubeProblem }
> {
  try {
    return { data: await question };
  } catch (error) {
    if (error instanceof Refused) return { problem: error.problem };
    throw error;
  }
}

/** Null if the video cannot be played any more. */
export const lookUpVideo = (id: string) =>
  answered(readVideos([id]).then(([video]) => video ?? null));

/**
 * Looks for a song's video, without the ones that turned out not to play. Takes one
 * search if the first one is enough, and otherwise two.
 */
export function findVideos(
  song: { title: string; artist: string; seconds: number | null },
  not: string[],
  /** `sure` stops at a sure match, `any` at the first ones that come close. */
  enough: "sure" | "any",
): Promise<
  | {
      data: { sure: Video | null; closest: Video[]; complete: boolean };
      problem?: never;
    }
  | { data?: never; problem: YouTubeProblem }
> {
  return answered(
    (async () => {
      if (!process.env.YOUTUBE_API_KEY?.trim()) throw new Refused("no key");
      const names = await findNames(song);
      const wanted: WantedSong = { ...names, seconds: song.seconds };
      const rank = (videos: Video[]) =>
        rankVideos(
          wanted,
          videos.filter(({ id }) => !not.includes(id)),
        );

      // YouTube writes these words below all official audio, often next to a romaji name.
      const romaji = names.artists.find((name) => /^[\x20-\x7e]+$/.test(name));
      const audio = `${song.title} ${romaji ?? song.artist} "Provided to YouTube by"`;
      const plain = `${song.artist} ${song.title}`;
      const [one, two] = enough === "sure" ? [audio, plain] : [plain, audio];

      const videos = await search(one);
      const first = rank(videos);
      if (first.sure || (enough === "any" && first.closest.length > 0)) {
        return { ...first, complete: true };
      }
      try {
        return { ...rank([...videos, ...(await search(two))]), complete: true };
      } catch (error) {
        // What the first search found is still of use, for example at the daily limit.
        if (!(error instanceof Refused) || first.closest.length === 0) {
          throw error;
        }
        return { ...first, complete: false };
      }
    })(),
  );
}
