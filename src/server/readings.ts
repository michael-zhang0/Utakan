import "server-only";
import { cookies } from "next/headers";
import { readingsModes, type ReadingsMode, type Word } from "@/lib/words";
import { saveWords, type SavedSong } from "./songs";
import { splitLines } from "./words";

const readingsCookie = "utakan-readings";

const toMode = (value: unknown): ReadingsMode =>
  readingsModes.find((mode) => mode === value) ?? "smart";

/** What this device shows above the words. */
export async function readReadings() {
  return toMode((await cookies()).get(readingsCookie)?.value);
}

export async function writeReadings(mode: ReadingsMode) {
  (await cookies()).set(readingsCookie, toMode(mode), {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    // The longest that browsers allow.
    maxAge: 400 * 24 * 60 * 60,
  });
}

/** The words of each line. The first time a song is opened, they are worked out and saved. */
export async function findWords({
  id,
  lines,
}: SavedSong): Promise<(Word[] | null)[]> {
  const saved = lines.map(({ words }) => words);
  if (saved.every(Boolean)) return saved;
  try {
    const words = await splitLines(lines.map(({ text }) => text));
    // If this fails, they are worked out again the next time.
    await saveWords(id, words);
    return words;
  } catch {
    // Lyrics without readings are better than no lyrics. The error could quote them.
    console.error("The readings of a song could not be worked out.");
    return saved;
  }
}
