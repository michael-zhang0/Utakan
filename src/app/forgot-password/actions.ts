"use server";

import type { EmailLinkState } from "@/components/email-link-form";
import { answerWithLink } from "@/server/emails";
import { getSettings } from "@/server/settings";
import { checkSupabase, plainClient } from "@/server/supabase";

export async function sendResetLink(
  _state: EmailLinkState,
  form: FormData,
): Promise<EmailLinkState> {
  return answerWithLink(form, checkSupabase, (redirectTo) =>
    plainClient().auth.resetPasswordForEmail(getSettings().ownerEmail, {
      redirectTo,
    }),
  );
}
