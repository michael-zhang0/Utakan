"use server";

import { passwordProblem } from "@/lib/password";
import { isOwner } from "@/server/account";
import { unreachable } from "@/server/messages";
import { isUnreachable, plainClient } from "@/server/supabase";

export type ChoosePasswordState = {
  outcome?: "saved" | "old link";
  problem?: string;
};

export async function savePassword(
  _state: ChoosePasswordState,
  form: FormData,
): Promise<ChoosePasswordState> {
  const password = String(form.get("password") ?? "");
  const problem = passwordProblem(password, String(form.get("again") ?? ""));
  if (problem) return { problem };

  // The pass from the emailed link, which proves that the visitor can read the email.
  const { auth } = plainClient();
  const session = await auth.setSession({
    access_token: String(form.get("access_token") ?? ""),
    refresh_token: String(form.get("refresh_token") ?? ""),
  });
  if (isUnreachable(session.error)) return { problem: unreachable };
  if (session.error || !isOwner(session.data.user?.email)) {
    return { outcome: "old link" };
  }

  const { error } = await auth.updateUser({ password });
  if (isUnreachable(error)) return { problem: unreachable };
  if (error?.code === "same_password") {
    return { problem: "This is your current password. Choose a new one." };
  }
  if (error?.code === "weak_password") {
    return { problem: "Supabase finds this password too weak. Try another." };
  }
  if (error) return { outcome: "old link" };

  // Supabase has already ended every other session. This ends the link's own.
  await auth.signOut({ scope: "global" });
  return { outcome: "saved" };
}
