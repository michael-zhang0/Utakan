import "server-only";
import {
  isJapanese,
  joinResults,
  sameRecording,
  sameSong,
  letters,
  type FoundLyrics,
  type SearchResult,
  type Track,
} from "@/lib/song-search";
import { parseLyrics, type Line } from "@/lib/lyrics";
import { tooLong } from "@/lib/pasted-song";

// Deezer knows titles and covers, LRCLIB knows lyrics. Neither needs a key. Their answers
// can hold anything, so every field is checked before it is used.

const patience = 7000;
const coverLink =
  /^https:\/\/cdn-images\.dzcdn\.net\/images\/cover\/[0-9a-f]{32}\/\d+x\d+[\w-]*\.jpg$/;

type Fields = Record<string, unknown>;

/** Throws if the service fails or is too slow. */
async function ask(
  address: string,
  query: Record<string, string> = {},
  language = "ja",
) {
  const url = new URL(address);
  for (const [name, value] of Object.entries(query)) {
    url.searchParams.set(name, value);
  }
  const signal = AbortSignal.timeout(patience);
  const send = () =>
    fetch(url, {
      // Without this, Deezer writes many Japanese names in romaji.
      headers: { "Accept-Language": language },
      signal,
      cache: "no-store",
    });
  let response = await send();
  // Both refuse now and then when they are busy.
  if (response.status === 429 || response.status >= 500) {
    await new Promise((resolve) => setTimeout(resolve, 500));
    response = await send();
  }
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Answered with ${response.status}`);
  return (await response.json()) as unknown;
}

const isFields = (value: unknown): value is Fields =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const text = (value: unknown) =>
  typeof value === "string" ? value.trim().slice(0, 200) : "";
const number = (value: unknown) =>
  typeof value === "number" && Number.isFinite(value) ? value : 0;

function readTrack(value: unknown): Track[] {
  if (!isFields(value)) return [];
  const album = isFields(value.album) ? value.album : {};
  const artist = isFields(value.artist) ? value.artist : {};
  const track = {
    id: number(value.id),
    title: text(value.title),
    artist: text(artist.name),
    album: text(album.title),
    seconds: number(value.duration),
    cover: coverLink.test(text(album.cover_big)) ? text(album.cover_big) : null,
  };
  return track.id && track.title && track.artist && track.seconds
    ? [track]
    : [];
}

/** The words, with the times and verses that LRCLIB keeps in two separate texts. */
function readLines(entry: Fields): Line[] {
  const words = (value: unknown) =>
    typeof value === "string" ? parseLyrics(value) : [];
  const timed = words(entry.syncedLyrics);
  const plain = words(entry.plainLyrics);
  if (timed.length === 0) return plain;
  if (
    timed.length === plain.length &&
    timed.every(({ text }, index) => text === plain[index]!.text)
  ) {
    return timed.map((line, index) => ({
      ...line,
      newVerse: plain[index]!.newVerse,
    }));
  }
  return timed;
}

function readLyrics(value: unknown): (FoundLyrics & { lines: Line[] })[] {
  if (!isFields(value)) return [];
  const lines = readLines(value);
  const entry = {
    id: number(value.id),
    title: text(value.trackName),
    artist: text(value.artistName),
    album: text(value.albumName),
    seconds: number(value.duration),
    instrumental: value.instrumental === true,
    japanese: isJapanese(lines.map(({ text }) => text)),
    timed: lines.length > 0 && lines.every(({ startMs }) => startMs !== null),
    lines,
  };
  return entry.id &&
    entry.title &&
    entry.artist &&
    entry.seconds &&
    !tooLong(lines)
    ? [entry]
    : [];
}

async function findTracks(query: string) {
  const answer = await ask("https://api.deezer.com/search", {
    q: query,
    limit: "25",
  });
  if (!isFields(answer) || !Array.isArray(answer.data)) {
    throw new Error("Deezer refused");
  }
  return answer.data.flatMap(readTrack);
}

async function findLyrics(query: Record<string, string>) {
  const answer = await ask("https://lrclib.net/api/search", query);
  return Array.isArray(answer) ? answer.flatMap(readLyrics) : [];
}

/** The artist's best-known songs, with the names written in one language. */
async function topTracks(artist: number, language: string) {
  const answer = await ask(
    `https://api.deezer.com/artist/${artist}/top`,
    { limit: "100" },
    language,
  );
  return isFields(answer) && Array.isArray(answer.data)
    ? answer.data.flatMap(readTrack)
    : [];
}

/**
 * Every way that Deezer writes a song's title and artist. YouTube often uses romaji for
 * names that are Japanese here. Only the song's own names if Deezer does not help.
 */
export async function findNames({
  title,
  artist,
}: {
  title: string;
  artist: string;
}): Promise<{ titles: string[]; artists: string[] }> {
  const names = { titles: new Set([title]), artists: new Set([artist]) };
  const all = () => ({
    titles: [...names.titles],
    artists: [...names.artists],
  });
  try {
    const answer = await ask("https://api.deezer.com/search/artist", {
      q: artist,
      limit: "5",
    });
    const artists =
      isFields(answer) && Array.isArray(answer.data)
        ? answer.data
            .filter(isFields)
            .map(({ id, name }) => ({ id: number(id), name: text(name) }))
            .filter(({ id, name }) => id && name)
        : [];
    const known = await Promise.all(
      artists.map(async (found) => ({
        ...found,
        tracks: await topTracks(found.id, "ja").catch(() => []),
      })),
    );
    const same = (track: Track) => letters(track.title) === letters(title);
    const isNamed = ({ name, tracks }: (typeof known)[number]) =>
      [name, ...tracks.map(({ artist }) => artist)].some(
        (name) => letters(name) === letters(artist),
      );
    // Having this song is the best sign, because several artists can share a name.
    const right =
      known.find((found) => isNamed(found) && found.tracks.some(same)) ??
      known.find((found) => found.tracks.some(same)) ??
      known.find(isNamed);
    if (!right) return all();

    names.artists.add(right.name);
    const ids = right.tracks.filter(same).map(({ id }) => id);
    if (ids.length === 0) return all();
    for (const track of await topTracks(right.id, "en")) {
      if (ids.includes(track.id)) names.titles.add(track.title);
    }
  } catch {
    // The search goes on with fewer names.
  }
  return all();
}

/** Everything that worked, and whether anything failed. */
async function gather<T>(searches: Promise<T[]>[]) {
  const answers = await Promise.allSettled(searches);
  return {
    found: answers.flatMap((answer) =>
      answer.status === "fulfilled" ? answer.value : [],
    ),
    failed: answers.some(({ status }) => status === "rejected"),
  };
}

export async function searchSongs(query: string): Promise<{
  results: SearchResult[];
  coversFailed: boolean;
  lyricsFailed: boolean;
}> {
  const [tracks, lyrics] = await Promise.all([
    gather([findTracks(query)]),
    gather([findLyrics({ q: query })]),
  ]);
  const first = joinResults(query, tracks.found, lyrics.found);

  // Deezer is better with romaji and LRCLIB with Japanese, so each is asked again for
  // what only the other one found.
  const [moreTracks, moreLyrics] = await Promise.all([
    gather(
      tracks.failed
        ? []
        : first
            .filter(({ track }) => !track)
            .slice(0, 4)
            .map(({ title, artist }) => findTracks(`${title} ${artist}`)),
    ),
    gather(
      lyrics.failed
        ? []
        : first
            .filter(({ lyrics, instrumental }) => !lyrics && !instrumental)
            .slice(0, 4)
            .map(({ title, artist }) =>
              findLyrics({ track_name: title, artist_name: artist }),
            ),
    ),
  ]);

  return {
    results: joinResults(
      query,
      [...tracks.found, ...moreTracks.found],
      [...lyrics.found, ...moreLyrics.found],
    ),
    coversFailed: tracks.failed,
    lyricsFailed: lyrics.failed || moreLyrics.failed,
  };
}

/** Null if there is no such track, or if Deezer does not answer. */
export async function findTrack(id: string): Promise<Track | null> {
  if (!/^\d{1,15}$/.test(id)) return null;
  try {
    const [track] = readTrack(await ask(`https://api.deezer.com/track/${id}`));
    return track ?? null;
  } catch {
    return null;
  }
}

export type FoundSong = Omit<Track, "id"> & {
  lyricsId: number;
  timed: boolean;
  lines: Line[];
};

/** Fetches one search result again. Null if it does not exist. Throws if LRCLIB fails. */
export async function findFoundSong(
  lyricsId: string,
  trackId: string,
): Promise<FoundSong | null> {
  if (!/^\d{1,15}$/.test(lyricsId)) return null;
  const [answer, track] = await Promise.all([
    ask(`https://lrclib.net/api/get/${lyricsId}`),
    findTrack(trackId),
  ]);
  const [entry] = readLyrics(answer);
  if (!entry || !entry.japanese) return null;
  const { id, title, artist, album, seconds, timed, lines } = entry;
  const lyrics = { lyricsId: id, timed, lines };
  if (track && sameRecording(track, entry)) return { ...track, ...lyrics };
  return {
    title,
    artist,
    album,
    seconds,
    // The address of the page could name any track, so its cover must fit the song.
    cover: track && sameSong(track, entry) ? track.cover : null,
    ...lyrics,
  };
}
