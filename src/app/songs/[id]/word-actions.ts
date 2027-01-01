"use server";

import { revalidatePath } from "next/cache";
import { toReading, type KnownWord } from "@/lib/words";
import { requireOwner } from "@/server/account";
import { saveKnownWord, saveReadingFix } from "@/server/known-words";
import { outdated, unreachable } from "@/server/messages";
import type { DatabaseProblem } from "@/server/songs";
import { otherReadings } from "@/server/words";

const longest = 100;
const explain = (problem: DatabaseProblem | undefined) => ({
  problem: problem && (problem === "unreachable" ? unreachable : outdated),
});

export async function findOtherReadings(text: string) {
  await requireOwner();
  return otherReadings(String(text).slice(0, longest));
}

export async function setKnown(
  song: string,
  { word, reading }: KnownWord,
  known: boolean,
) {
  await requireOwner();
  const { problem } = await saveKnownWord(
    { word: String(word), reading: String(reading) },
    Boolean(known),
  );
  revalidatePath(`/songs/${String(song)}`);
  return explain(problem);
}

/** With null as the reading, the word gets the dictionary's reading back. */
export async function setReading(
  song: string,
  text: string,
  typed: string | null,
): Promise<{ problem?: string }> {
  await requireOwner();
  const reading = typed === null ? null : toReading(String(typed));
  if (typed !== null && !reading) {
    return { problem: "Type the reading in kana, such as そら." };
  }
  const { problem } = await saveReadingFix(String(song), {
    text: String(text),
    reading,
  });
  revalidatePath(`/songs/${String(song)}`);
  return explain(problem);
}
