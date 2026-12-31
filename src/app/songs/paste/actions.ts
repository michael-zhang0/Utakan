"use server";

import { revalidatePath } from "next/cache";
import { checkPastedSong, type PastedFields } from "@/lib/pasted-song";
import { requireOwner } from "@/server/account";
import { unreachable } from "@/server/messages";
import { addPastedSong } from "@/server/songs";

export async function savePastedSong(
  fields: PastedFields,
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

  const { data: id, problem } = await addPastedSong(checked.song);
  if (problem === "unreachable") return { problem: unreachable };
  if (problem) {
    return {
      problem:
        "Your database does not have the tables for songs yet. The setup guide, docs/setup.md, says how to add them.",
    };
  }
  revalidatePath("/");
  return { id };
}
