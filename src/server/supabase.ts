import "server-only";
import {
  createServerClient,
  type CookieMethodsServer,
  type CookieOptions,
} from "@supabase/ssr";
import {
  AuthRetryableFetchError,
  createClient,
  isAuthRetryableFetchError,
} from "@supabase/supabase-js";
import { getSettings } from "./settings";

export const sessionCookie = "utakan-session";

const cookieOptions: CookieOptions & { name: string } = {
  name: sessionCookie,
  path: "/",
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  // The longest that browsers allow. Every renewal starts it again.
  maxAge: 400 * 24 * 60 * 60,
};

/**
 * A paused or broken Supabase can answer with an error page. Treating that as "no
 * answer" stops the library from taking it as "signed out" and deleting the session.
 */
const fetchOrFail: typeof fetch = async (input, init) => {
  const response = await fetch(input, {
    ...init,
    signal: AbortSignal.timeout(5000),
  });
  if (response.status >= 500) {
    throw new TypeError(`Supabase answered with status ${response.status}`);
  }
  return response;
};

export function isUnreachable(error: unknown) {
  return isAuthRetryableFetchError(error);
}

/** Works with the session in the visitor's cookie. */
export function sessionClient(cookies: CookieMethodsServer) {
  const { url, publishableKey } = getSettings();
  return createServerClient(url, publishableKey, {
    cookieOptions,
    cookies,
    // `fetchOrFail` decides how long to wait. Trying again would add up to half a minute.
    db: { retry: false },
    global: { fetch: fetchOrFail },
  });
}

function clientWithoutCookies(key: string) {
  return createClient(getSettings().url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
      // The other choice, PKCE, makes emailed links work only in the browser that
      // asked for them. Email apps often open links in a browser of their own.
      flowType: "implicit",
    },
    global: { fetch: fetchOrFail },
  });
}

/** Never touches the visitor's cookie. */
export function plainClient() {
  return clientWithoutCookies(getSettings().publishableKey);
}

/** Can read and change everything in the database. Only for creating the account. */
export function adminClient() {
  return clientWithoutCookies(getSettings().secretKey).auth.admin;
}

/** Throws the same error as any other call when Supabase does not answer. */
export async function checkSupabase() {
  const { url, publishableKey } = getSettings();
  try {
    await fetchOrFail(new URL("/auth/v1/health", url), {
      headers: { apikey: publishableKey },
    });
  } catch {
    throw new AuthRetryableFetchError("Supabase did not answer", 0);
  }
}
