"use server";

import { redirect } from "next/navigation";
import { returnPath } from "@/lib/return-path";
import { isOwner, sessionFromCookies } from "@/server/account";
import { unreachable } from "@/server/messages";
import { isUnreachable } from "@/server/supabase";

export type SignInState = { email?: string; problem?: string };

const noMatch = "That email and password do not match an account here.";

export async function signIn(
  _state: SignInState,
  form: FormData,
): Promise<SignInState> {
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");

  const supabase = await sessionFromCookies();
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (isUnreachable(error)) return { email, problem: unreachable };
  if (error?.status === 429) {
    return {
      email,
      problem: "Too many attempts. Wait a few minutes and try again.",
    };
  }
  // A wrong password is 400. Supabase answers 401 when it does not know the key.
  if (error?.status === 401) {
    return { email, problem: "SUPABASE_PUBLISHABLE_KEY is not correct." };
  }
  if (error) return { email, problem: noMatch };
  if (!isOwner(data.user?.email)) {
    await supabase.auth.signOut({ scope: "local" });
    return { email, problem: noMatch };
  }
  redirect(returnPath(form.get("next")));
}
