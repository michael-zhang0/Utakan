/** A recording as Deezer lists it. */
export type Track = {
  id: number;
  title: string;
  artist: string;
  album: string;
  seconds: number;
  cover: string | null;
};

/** What LRCLIB has for a recording, without the lyrics themselves. */
export type FoundLyrics = {
  id: number;
  title: string;
  artist: string;
  album: string;
  seconds: number;
  instrumental: boolean;
  japanese: boolean;
  timed: boolean;
};

export type SearchResult = {
  title: string;
  artist: string;
  album: string;
  seconds: number;
  cover: string | null;
  track: number | null;
  lyrics: { id: number; timed: boolean } | null;
  instrumental: boolean;
};

type Named = { title: string; artist: string };
type Recording = Named & { seconds: number };

const mostResults = 10;
// LRCLIB has entries of a few seconds, and many with a wrong length.
const shortest = 60;
const mostVersions = 3;
const kana = /[\u3041-\u3096\u30a1-\u30fa]/;
const japanese = /[\u3041-\u3096\u30a1-\u30fa\u3005\u3400-\u9fff]/;
export const copies =
  /karaoke|カラオケ|オルゴール|music box|instrumental|インスト|off ?vocal|オフボーカル|tribute|made famous|originally performed|in the style of|歌っちゃ王|原曲歌手|ガイドメロディ|lullaby|8[- ]?bit/i;

/** False for lyrics that are only written in romaji or in another language. */
export function isJapanese(lines: string[]) {
  const written = lines.filter((line) => /\p{L}/u.test(line));
  return (
    written.some((line) => kana.test(line)) &&
    written.filter((line) => japanese.test(line)).length >= written.length * 0.4
  );
}

export const letters = (text: string) =>
  text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, "");

/** The bare title, without a track number, a guest or a note such as "(Remastered)". */
export function bareTitle(title: string) {
  const plain = title.normalize("NFKC");
  const bare = plain
    .replace(/^\d{1,2}\s*[-.]\s+/, "")
    .replace(/[([【「『<～~].*$/, "")
    .replace(/\s(?:-|feat\.?|ft\.?)\s.*$/i, "");
  return letters(bare) || letters(plain);
}

function sameArtist(a: string, b: string) {
  const [first, second] = [letters(a), letters(b)];
  if (first === second) return true;
  const [short, long] = [first, second].sort((x, y) => x.length - y.length);
  if (short!.length >= 2 && long!.includes(short!)) return true;
  // One service may write a name in Japanese and the other in romaji.
  return japanese.test(a) !== japanese.test(b);
}

/** Any version of a song by the same artist, such as a live one. */
export function sameSong(a: Named, b: Named) {
  return (
    bareTitle(a.title) === bareTitle(b.title) && sameArtist(a.artist, b.artist)
  );
}

/** A live version or a remix has another length, so its timing would not fit. */
export function sameRecording(a: Recording, b: Recording) {
  return Math.abs(a.seconds - b.seconds) <= 2 && sameSong(a, b);
}

/** Makes one list of what both services found, with one row for each recording. */
export function joinResults(
  query: string,
  tracks: Track[],
  lyrics: FoundLyrics[],
): SearchResult[] {
  const isCopy = ({ title, artist, album, seconds }: Track | FoundLyrics) =>
    seconds < shortest ||
    (!copies.test(query) && copies.test(`${title} ${artist} ${album}`));
  const usable = lyrics
    .filter((entry) => entry.instrumental || entry.japanese)
    .filter((entry) => !isCopy(entry))
    .sort(
      (a, b) =>
        Number(a.instrumental) - Number(b.instrumental) ||
        Number(b.timed) - Number(a.timed),
    );

  const originals = tracks.filter((track) => !isCopy(track));
  const results: (SearchResult & { entries: number })[] = [];
  const add = (recording: Track | FoundLyrics, track: Track | null) => {
    if (results.some((result) => sameRecording(result, recording))) return;
    const matching = usable.filter((entry) => sameRecording(entry, recording));
    const [best] = matching;
    results.push({
      title: recording.title,
      artist: recording.artist,
      album: recording.album,
      seconds: Math.round(recording.seconds),
      cover: track?.cover ?? null,
      track: track?.id ?? null,
      lyrics:
        best && !best.instrumental ? { id: best.id, timed: best.timed } : null,
      instrumental: Boolean(best?.instrumental),
      entries: matching.length,
    });
  };
  for (const track of originals) add(track, track);
  for (const entry of usable) {
    // Another version has the wrong length for the lyrics, but the right picture.
    add(entry, originals.find((track) => sameSong(track, entry)) ?? null);
  }

  const wanted = letters(query);
  const points = ({
    title,
    artist,
    lyrics,
    cover,
    entries,
  }: (typeof results)[number]) => {
    const names = [bareTitle(title), letters(artist)];
    return (
      (names.includes(wanted) ? 4 : 0) +
      (names.every((name) => wanted.includes(name)) ? 8 : 0) +
      (names.some((name) => name.includes(wanted)) ? 2 : 0) +
      (lyrics ? 3 : 0) +
      (cover ? 1 : 0) +
      // Many people add the lyrics of a song that many people know.
      Math.min(entries, 4) +
      (letters(title) === bareTitle(title) ? 1 : 0)
    );
  };
  // Sorting keeps the services' own order where the points are equal.
  return results
    .sort((a, b) => points(b) - points(a))
    .filter(
      (result, index, sorted) =>
        sorted.slice(0, index).filter((better) => sameSong(better, result))
          .length < mostVersions,
    )
    .slice(0, mostResults)
    .map((row) => {
      const { entries, ...result } = row;
      void entries;
      return result;
    });
}

/** Songs saved from pasted text have no length. */
export function isSameSong(
  saved: { title: string; artist: string; length_seconds: number | null },
  result: Recording,
) {
  return sameRecording(
    { ...saved, seconds: saved.length_seconds ?? result.seconds },
    result,
  );
}

export function formatLength(seconds: number) {
  const whole = Math.round(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}
