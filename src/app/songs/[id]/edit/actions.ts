"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireOwner } from "@/server/account";
import { deleteSong } from "@/server/songs";

export async function removeSong(id: string) {
  await requireOwner();
  const { problem } = await deleteSong(String(id));
  if (problem) return { problem };
  revalidatePath("/");
  redirect("/");
}
