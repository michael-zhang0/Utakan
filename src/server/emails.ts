import "server-only";
import { headers } from "next/headers";
import { after } from "next/server";
import type { EmailLinkState } from "@/components/email-link-form";
import { isOwner } from "./account";
import { notAnEmail, unreachable } from "./messages";
import { isUnreachable } from "./supabase";

/** Where emailed links lead. Supabase refuses addresses that are not on its list. */
async function choosePasswordUrl() {
  const list = await headers();
  const host = list.get("x-forwarded-host") ?? list.get("host");
  const protocol = list.get("x-forwarded-proto") ?? "http";
  return `${protocol}://${host}/choose-password`;
}

/**
 * Sends a link if the email is the owner's. Every other email gets the same answer, just
 * as fast, because the email is sent only after the answer. So nobody can use this to
 * find out whose copy it is.
 */
export async function answerWithLink(
  form: FormData,
  checkDatabase: () => Promise<unknown>,
  send: (redirectTo: string) => Promise<{ error: Error | null }>,
): Promise<EmailLinkState> {
  const email = String(form.get("email") ?? "").trim();
  if (!/^\S+@\S+$/.test(email)) return { email, problem: notAnEmail };

  try {
    await checkDatabase();
  } catch (error) {
    if (isUnreachable(error)) return { email, problem: unreachable };
    throw error;
  }

  if (isOwner(email)) {
    const redirectTo = await choosePasswordUrl();
    after(async () => {
      const { error } = await send(redirectTo);
      if (error) {
        const reason = "code" in error ? error.code : error.name;
        console.error(`Supabase did not send the email: ${reason}`);
      }
    });
  }
  return { sent: true };
}
