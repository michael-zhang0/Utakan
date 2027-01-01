"use server";

import { revalidatePath } from "next/cache";
import type { ReadingsMode } from "@/lib/words";
import { requireOwner } from "@/server/account";
import { writeKaraoke } from "@/server/karaoke";
import { outdated, unreachable } from "@/server/messages";
import { writeReadings } from "@/server/readings";
import { changeFirstLine } from "@/server/songs";

const longestMs = 12 * 60 * 60 * 1000;

/** Saves when a song's video gets to the first line. */
export async function setFirstLine(id: string, video: string, ms: number) {
  await requireOwner();
  if (!Number.isInteger(ms) || ms < 0 || ms > longestMs) {
    return { problem: "That is not a time in the video." };
  }
  const { problem } = await changeFirstLine(String(id), String(video), ms);
  revalidatePath(`/songs/${String(id)}`);
  return {
    problem: problem && (problem === "unreachable" ? unreachable : outdated),
  };
}

export async function switchKaraoke(on: boolean) {
  await requireOwner();
  await writeKaraoke(Boolean(on));
}

export async function switchReadings(mode: ReadingsMode) {
  await requireOwner();
  await writeReadings(mode);
}
