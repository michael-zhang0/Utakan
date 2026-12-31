"use server";

import { revalidatePath } from "next/cache";
import { requireOwner } from "@/server/account";
import { changeColor } from "@/server/songs";

async function change(id: string, change: Parameters<typeof changeColor>[1]) {
  await requireOwner();
  const { problem } = await changeColor(String(id), change);
  // The song's color is also on its card in Songs.
  revalidatePath("/", "layout");
  return { problem };
}

/** Switches a song between the app's color and its cover's. */
export async function switchColor(id: string, toAppColor: boolean) {
  return change(id, { use_app_color: Boolean(toAppColor) });
}

/** The database refuses a color that is not from the song's cover. */
export async function chooseColor(id: string, color: string) {
  return change(id, { color: String(color), use_app_color: false });
}
