"use server";

import { revalidatePath } from "next/cache";
import { requireOwner } from "@/server/account";
import { readColors } from "@/server/cover";
import { outdated, unreachable } from "@/server/messages";
import { findFoundSong } from "@/server/music";
import { addFoundSong } from "@/server/songs";

/** Fetches the song again, so that nothing is saved that only the request claims. */
export async function saveFoundSong(request: {
  lyrics: string;
  track: string;
  color: string | null;
}): Promise<{ id: string; problem?: never } | { id?: never; problem: string }> {
  await requireOwner();
  const song = await findFoundSong(
    String(request.lyrics),
    String(request.track),
  );
  if (!song) return { problem: "LRCLIB does not have these lyrics any more." };
  const colors = await readColors(song.cover);
  const color =
    colors.find((color) => color === request.color) ?? colors[0] ?? null;

  const { data: id, problem } = await addFoundSong(song, { colors, color });
  if (problem) {
    return { problem: problem === "unreachable" ? unreachable : outdated };
  }
  revalidatePath("/");
  return { id };
}
