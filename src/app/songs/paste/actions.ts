"use server";

import { revalidatePath } from "next/cache";
import { checkPastedSong, type PastedFields } from "@/lib/pasted-song";
import { requireOwner } from "@/server/account";
import { readColors } from "@/server/cover";
import { outdated, unreachable } from "@/server/messages";
import { findTrack } from "@/server/music";
import { addPastedSong } from "@/server/songs";

export async function savePastedSong(
  fields: PastedFields,
  /** The song on Deezer whose cover to use. */
  trackId: string | null,
): Promise<{ id: string; problem?: never } | { id?: never; problem: string }> {
  await requireOwner();
  // A request can hold anything, whatever the page's own check said.
  const { title, artist, lyrics, youtube } = fields;
  const checked = checkPastedSong({
    title: String(title),
    artist: String(artist),
    lyrics: String(lyrics),
    youtube: String(youtube),
  });
  if (!checked.song) return { problem: checked.problem };

  const track = trackId ? await findTrack(String(trackId)) : null;
  const colors = await readColors(track?.cover ?? null);
  const { data: id, problem } = await addPastedSong(
    checked.song,
    track ? { ...track, colors, color: colors[0] ?? null } : undefined,
  );
  if (problem) {
    return { problem: problem === "unreachable" ? unreachable : outdated };
  }
  revalidatePath("/");
  return { id };
}
