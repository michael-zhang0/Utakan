"use server";

import { requireOwner } from "@/server/account";
import { writeSongsView, type SongsView } from "@/server/songs-view";

export async function saveSongsView(view: SongsView) {
  await requireOwner();
  await writeSongsView(view);
}
