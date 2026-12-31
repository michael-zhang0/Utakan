"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Look } from "@/lib/look";
import { requireOwner, sessionFromCookies } from "@/server/account";
import { writeLook } from "@/server/look";
import { sessionCookie } from "@/server/supabase";

export async function saveLook(look: Look) {
  await requireOwner();
  await writeLook(look);
}

/** Signs out this device only. */
export async function signOut() {
  const supabase = await sessionFromCookies();
  await supabase.auth.signOut({ scope: "local" });

  // Also when Supabase did not answer, so this device is signed out either way.
  const store = await cookies();
  for (const { name } of store.getAll()) {
    if (name.startsWith(sessionCookie)) store.delete(name);
  }
  redirect("/sign-in");
}
