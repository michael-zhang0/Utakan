import "server-only";
import type { KnownWord, ReadingFix } from "@/lib/words";
import { sessionFromCookies } from "./account";
import { isId, read, type Answer } from "./songs";

/** The words of a song that the owner knows. */
export async function findKnownWords(
  song: string,
): Promise<Answer<KnownWord[]>> {
  const supabase = await sessionFromCookies();
  return read(await supabase.rpc("known_in_song", { song }));
}

export async function saveKnownWord(
  { word, reading }: KnownWord,
  known: boolean,
): Promise<Answer<null>> {
  const supabase = await sessionFromCookies();
  const table = supabase.from("known_words");
  return read(
    known
      ? await table.upsert({ word, reading }, { ignoreDuplicates: true })
      : await table.delete().eq("word", word).eq("reading", reading),
  );
}

/** Saves how a word is read in one song, or with null that the dictionary was right. */
export async function saveReadingFix(
  song: string,
  { text, reading }: Omit<ReadingFix, "reading"> & { reading: string | null },
): Promise<Answer<null>> {
  if (!isId(song)) return { data: null };
  const supabase = await sessionFromCookies();
  const table = supabase.from("reading_fixes");
  return read(
    reading
      ? await table.upsert({ song_id: song, text, reading })
      : await table.delete().eq("song_id", song).eq("text", text),
  );
}
