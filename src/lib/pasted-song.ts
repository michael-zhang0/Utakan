import { parseLyrics, type Line } from "./lyrics";

/** What was typed, before any check. */
export type PastedFields = Record<
  "title" | "artist" | "lyrics" | "youtube",
  string
>;

export type Song = {
  title: string;
  artist: string;
  youtubeId: string | null;
  lines: Line[];
};

// The database refuses longer ones too.
const longestName = 200;
const longestLine = 500;
const mostLines = 500;

/** Whether the database would refuse these lines. */
export const tooLong = (lines: Line[]) =>
  lines.length > mostLines ||
  lines.some(({ text }) => [...text].length > longestLine);

/** Finds the video in a YouTube link, without opening the link. */
export function youtubeId(link: string) {
  const address = /^https?:\/\//i.test(link) ? link : `https://${link}`;
  if (!URL.canParse(address)) return null;
  const { hostname, pathname, searchParams } = new URL(address);
  const [, first, second] = pathname.split("/");
  let id: string | null | undefined;
  if (hostname === "youtu.be") {
    id = first;
  } else if (/^(www\.|m\.|music\.)?youtube\.com$/.test(hostname)) {
    id = ["shorts", "live", "embed"].includes(first ?? "")
      ? second
      : searchParams.get("v");
  }
  return id && /^[\w-]{11}$/.test(id) ? id : null;
}

/** Runs in the page, to answer at once, and again on the server. */
export function checkPastedSong(
  fields: PastedFields,
): { song: Song; problem?: never } | { song?: never; problem: string } {
  const title = fields.title.normalize("NFC").trim();
  const artist = fields.artist.normalize("NFC").trim();
  const link = fields.youtube.trim();

  if (!title) return { problem: "Enter the song’s title." };
  if (!artist) return { problem: "Enter the song’s artist." };
  if (Math.max([...title].length, [...artist].length) > longestName) {
    return {
      problem: `The title and the artist can each have up to ${longestName} characters.`,
    };
  }
  const lines = parseLyrics(fields.lyrics);
  if (lines.length === 0) return { problem: "Paste the lyrics." };
  if (lines.length > mostLines) {
    return {
      problem: `These lyrics have ${lines.length} lines. A song can have up to ${mostLines} lines.`,
    };
  }
  const longLine = lines.findIndex(
    ({ text }) => [...text].length > longestLine,
  );
  if (longLine >= 0) {
    return {
      problem: `Split line ${longLine + 1}. A line can have up to ${longestLine} characters.`,
    };
  }
  const id = link ? youtubeId(link) : null;
  if (link && !id) return { problem: "That link is not a YouTube video." };
  return { song: { title, artist, youtubeId: id, lines } };
}
