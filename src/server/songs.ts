import "server-only";
import { createHash } from "node:crypto";
import type { Song } from "@/lib/pasted-song";
import type { Video } from "@/lib/video-search";
import type { ReadingFix, Word } from "@/lib/words";
import { sessionFromCookies } from "./account";
import type { FoundSong } from "./music";

/** `outdated` means that the newest tables were never added, see docs/setup.md. */
export type DatabaseProblem = "unreachable" | "outdated";
export type Answer<T> =
  { data: T; problem?: never } | { data?: never; problem: DatabaseProblem };

export type SongCard = {
  id: string;
  title: string;
  artist: string;
  length_seconds: number | null;
  cover: string | null;
  /** The cover's color for this song, or null if it has none. */
  color: string | null;
  use_app_color: boolean;
};
export type SavedSong = SongCard & {
  colors: string[];
  youtube_id: string | null;
  youtube_seconds: number | null;
  youtube_checked_at: string | null;
  /** When the first line is sung, if the owner set it for this video. */
  first_line_ms: number | null;
  found_videos: Video[];
  videos_searched_at: string | null;
  lines: {
    id: string;
    text: string;
    start_ms: number | null;
    new_verse: boolean;
    /** Null until the readings have been worked out. */
    words: Word[] | null;
  }[];
  reading_fixes: ReadingFix[];
};

/** A cover, and the colors found in it. */
export type CoverColors = {
  cover: string | null;
  colors: string[];
  color: string | null;
};

const cardColumns =
  "id, title, artist, length_seconds, cover, color, use_app_color";

// What the database answers when it does not know a table, a function or a column.
const unknownNames = ["PGRST202", "PGRST205", "42P01", "42883", "42703"];

export function read<T>({
  data,
  error,
}: {
  data: unknown;
  error: { code: string } | null;
}): Answer<T> {
  if (!error) return { data: data as T };
  if (unknownNames.includes(error.code)) return { problem: "outdated" };
  // There is only a code if the database answered.
  if (!error.code) return { problem: "unreachable" };
  // Its message can contain lyrics, and errors end up in the logs.
  throw new Error(`The database refused with code ${error.code}`);
}

export const isId = (text: string) =>
  /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(text);

export async function listSongs() {
  const supabase = await sessionFromCookies();
  return read<SongCard[]>(
    await supabase
      .from("songs")
      .select(cardColumns)
      .order("added_at", { ascending: false }),
  );
}

/** Null if there is no such song. */
export async function findSong(id: string): Promise<Answer<SavedSong | null>> {
  if (!isId(id)) return { data: null };
  const supabase = await sessionFromCookies();
  return read(
    await supabase
      .from("songs")
      .select(
        `${cardColumns}, colors, youtube_id, youtube_seconds, youtube_checked_at, first_line_ms, found_videos, videos_searched_at, lines(id, text, start_ms, new_verse, words), reading_fixes(text, reading)`,
      )
      .eq("id", id)
      .order("position", { referencedTable: "lines" })
      .maybeSingle(),
  );
}

const toRows = (lines: Song["lines"]) =>
  lines.map(({ text, startMs, newVerse }) => ({
    text,
    start_ms: startMs,
    new_verse: newVerse,
  }));

/** Gives the id of the new song, or of the same one if it was pasted before. */
export async function addPastedSong(
  { title, artist, youtubeId, lines }: Song,
  found?: { album: string; seconds: number } & CoverColors,
) {
  const supabase = await sessionFromCookies();
  return read<string>(
    await supabase.rpc("add_song", {
      title,
      artist,
      source: "pasted",
      source_id: createHash("sha256")
        .update(JSON.stringify([title, artist, lines]))
        .digest("hex"),
      youtube_id: youtubeId,
      lines: toRows(lines),
      ...(found && {
        album: found.album || null,
        length_seconds: found.seconds,
        cover: found.cover,
        colors: found.colors,
        color: found.color,
      }),
    }),
  );
}

/** Gives the id of the new song, or of the same one if it was added before. */
export async function addFoundSong(
  song: FoundSong,
  { colors, color }: Omit<CoverColors, "cover">,
) {
  const supabase = await sessionFromCookies();
  return read<string>(
    await supabase.rpc("add_song", {
      title: song.title,
      artist: song.artist,
      source: "lrclib",
      source_id: String(song.lyricsId),
      youtube_id: null,
      lines: toRows(song.lines),
      album: song.album || null,
      length_seconds: Math.round(song.seconds),
      cover: song.cover,
      colors,
      color,
    }),
  );
}

/** Changes which color a song uses. */
export async function changeColor(
  id: string,
  change: { color?: string; use_app_color: boolean },
): Promise<Answer<null>> {
  if (!isId(id)) return { data: null };
  const supabase = await sessionFromCookies();
  return read(await supabase.from("songs").update(change).eq("id", id));
}

/** Saves which video a song plays, or with null that it has none. */
export async function changeVideo(
  id: string,
  video: { id: string; seconds: number | null } | null,
): Promise<Answer<null>> {
  if (!isId(id)) return { data: null };
  const supabase = await sessionFromCookies();
  return read(
    await supabase
      .from("songs")
      .update({
        youtube_id: video?.id ?? null,
        youtube_seconds: video?.seconds ?? null,
        youtube_checked_at: video?.seconds ? new Date().toISOString() : null,
        // It belonged to the video from before.
        first_line_ms: null,
      })
      .eq("id", id),
  );
}

/** Saves when a video gets to the first line, unless the song has another video by now. */
export async function changeFirstLine(
  id: string,
  video: string,
  ms: number,
): Promise<Answer<null>> {
  if (!isId(id)) return { data: null };
  const supabase = await sessionFromCookies();
  return read(
    await supabase
      .from("songs")
      .update({ first_line_ms: ms })
      .eq("id", id)
      .eq("youtube_id", video),
  );
}

const mostFound = 10;

/** Remembers what a search found, so that it is not repeated. */
export async function rememberVideos(
  id: string,
  videos: Video[],
): Promise<Answer<null>> {
  const supabase = await sessionFromCookies();
  return read(
    await supabase
      .from("songs")
      .update({
        found_videos: videos.slice(0, mostFound),
        videos_searched_at: new Date().toISOString(),
      })
      .eq("id", id),
  );
}

const day = 24 * 60 * 60 * 1000;
const isNewer = (time: string | null, days: number) =>
  time !== null && Date.now() - Date.parse(time) < days * day;

/** YouTube's data may be kept for 30 days. After that, the video is looked up again. */
export const isVideoFresh = (song: SavedSong) =>
  isNewer(song.youtube_checked_at, 30);

/** What the last search found, or null if it is time for a new one. */
export const rememberedVideos = (song: SavedSong) =>
  // A song without any video may get one soon.
  isNewer(song.videos_searched_at, song.found_videos.length > 0 ? 30 : 1)
    ? song.found_videos
    : null;

/** Saves the words of each line, in the order of the lines. */
export async function saveWords(
  id: string,
  words: Word[][],
): Promise<Answer<null>> {
  const supabase = await sessionFromCookies();
  return read(await supabase.rpc("save_words", { song: id, words }));
}

export async function deleteSong(id: string): Promise<Answer<null>> {
  if (!isId(id)) return { data: null };
  const supabase = await sessionFromCookies();
  return read(await supabase.from("songs").delete().eq("id", id));
}
