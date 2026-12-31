import "server-only";
import { isAuthApiError } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getSettings, tidyEmail } from "./settings";
import { adminClient, isUnreachable, sessionClient } from "./supabase";

export function isOwner(email: unknown) {
  return (
    typeof email === "string" && tidyEmail(email) === getSettings().ownerEmail
  );
}

export async function sessionFromCookies() {
  const store = await cookies();
  return sessionClient({
    getAll: () => store.getAll(),
    setAll(changes) {
      try {
        for (const { name, value, options } of changes) {
          store.set(name, value, options);
        }
      } catch {
        // Pages cannot set cookies. `src/proxy.ts` has already renewed the session.
      }
    },
  });
}

/**
 * Call this first in every page and action that belongs to the owner. `src/proxy.ts`
 * already asked Supabase whether the session is still valid. This second check verifies
 * the signature, so a page stays locked even if a request ever gets past the first one.
 */
export const requireOwner = cache(async () => {
  const supabase = await sessionFromCookies();
  const { data } = await supabase.auth.getClaims();
  if (!isOwner(data?.claims.email)) redirect("/sign-in");
});

/** Whether the owner's account exists and its email is confirmed. */
export async function ownerHasAccount() {
  const { data, error } = await adminClient().listUsers({ perPage: 1000 });
  if (error) throw error;
  return data.users.some(
    ({ email, email_confirmed_at }) => isOwner(email) && email_confirmed_at,
  );
}

/** The same answer for a page to show, including what can be wrong with the setup. */
export async function ownerAccountState() {
  try {
    return (await ownerHasAccount()) ? "confirmed" : "none";
  } catch (error) {
    if (isUnreachable(error)) return "unreachable";
    if (isAuthApiError(error) && [401, 403].includes(error.status)) {
      return "key refused";
    }
    throw error;
  }
}
