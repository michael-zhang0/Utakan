"use server";

import type { EmailLinkState } from "@/components/email-link-form";
import { ownerHasAccount } from "@/server/account";
import { answerWithLink } from "@/server/emails";
import { getSettings } from "@/server/settings";
import { adminClient } from "@/server/supabase";

export async function signUp(
  _state: EmailLinkState,
  form: FormData,
): Promise<EmailLinkState> {
  // Supabase itself refuses to invite an email that is already confirmed.
  return answerWithLink(form, ownerHasAccount, (redirectTo) =>
    adminClient().inviteUserByEmail(getSettings().ownerEmail, { redirectTo }),
  );
}
