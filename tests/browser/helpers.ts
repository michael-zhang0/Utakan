import { expect, type BrowserContext, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import {
  appUrl,
  mailboxUrl,
  ownerEmail,
  publishableKey,
  secretKey,
  supabaseUrl,
} from "./local-supabase";

export const password = "correct horse battery";

const options = { auth: { persistSession: false, autoRefreshToken: false } };
export const admin = createClient(supabaseUrl, secretKey, options).auth.admin;
/** What a stranger could do if they knew the Supabase address and publishable key. */
export const stranger = createClient(supabaseUrl, publishableKey, options);

export async function accounts() {
  const { data, error } = await admin.listUsers();
  if (error) throw error;
  return data.users;
}

export async function startFresh() {
  for (const { id } of await accounts()) {
    const { error } = await admin.deleteUser(id);
    if (error) throw error;
  }
  await fetch(`${mailboxUrl}/api/v1/messages`, { method: "DELETE" });
}

export async function createAccount(email = ownerEmail) {
  const { error } = await admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (error) throw error;
}

type Message = { ID: string; To: { Address: string }[] };

export async function emails(): Promise<Message[]> {
  const response = await fetch(`${mailboxUrl}/api/v1/messages`);
  return (await response.json()).messages;
}

/** Waits for the newest email and returns the link in it. */
export async function linkFromEmail() {
  await expect.poll(async () => (await emails()).length).toBeGreaterThan(0);
  const [newest] = await emails();
  const response = await fetch(`${mailboxUrl}/api/v1/message/${newest!.ID}`);
  const { HTML } = await response.json();
  const link = /href="([^"]+)"/.exec(HTML)?.[1];
  if (!link) throw new Error("The email has no link.");
  await fetch(`${mailboxUrl}/api/v1/messages`, { method: "DELETE" });
  return link.replaceAll("&amp;", "&");
}

export async function signIn(
  page: Page,
  { email = ownerEmail, using = password } = {},
) {
  // Readings add text to each line, so only the tests about them show them.
  await page
    .context()
    .addCookies([
      { name: "utakan-readings", value: "none", url: appUrl, httpOnly: true },
    ]);
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(using);
  await page.getByRole("button", { name: "Sign in" }).click();
}

export async function expectSignedIn(page: Page) {
  await expect(page.getByRole("heading", { name: "Songs" })).toBeVisible();
  await expect(page).toHaveURL("/");
}

export async function expectSignInPage(page: Page) {
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
}

export async function choosePassword(page: Page, chosen: string) {
  await page.getByLabel("New password").fill(chosen);
  await page.getByLabel("Type it again").fill(chosen);
  await page.getByRole("button", { name: "Save password" }).click();
}

export async function sessionCookies(context: BrowserContext) {
  const cookies = await context.cookies();
  return cookies.filter(({ name }) => name.startsWith("utakan-session"));
}

/** Makes the app believe its one-hour pass has run out, so it must renew it. */
export async function expirePass(context: BrowserContext) {
  const cookies = await sessionCookies(context);
  const joined = cookies
    .sort((a, b) => a.name.localeCompare(b.name))
    .map(({ value }) => value)
    .join("");
  const session = JSON.parse(
    Buffer.from(joined.replace("base64-", ""), "base64url").toString(),
  );
  session.expires_at = 1;
  const value = `base64-${Buffer.from(JSON.stringify(session)).toString("base64url")}`;
  const [first] = cookies;
  await context.clearCookies();
  const size = 3000;
  for (let i = 0; i * size < value.length; i++) {
    await context.addCookies([
      {
        ...first!,
        name: `utakan-session.${i}`,
        value: value.slice(i * size, (i + 1) * size),
      },
    ]);
  }
  return session.refresh_token as string;
}

/** The message inside the form. Next.js has an alert of its own outside it. */
export const formAlert = (page: Page) => page.locator('form [role="alert"]');

export async function pasteSong(
  page: Page,
  song: { title: string; artist: string; lyrics: string; youtube?: string },
  { taps = 1 } = {},
) {
  await page.getByLabel("Title", { exact: true }).fill(song.title);
  await page.getByLabel("Artist", { exact: true }).fill(song.artist);
  await page.getByLabel("YouTube link").fill(song.youtube ?? "");
  await page.getByLabel("Lyrics").fill(song.lyrics);
  await page
    .getByRole("button", { name: "Add to my songs" })
    .click({ clickCount: taps });
}

/** Answers the page's own requests for covers, so that it never contacts Deezer. */
export const showCovers = (page: Page) =>
  page.route("https://cdn-images.dzcdn.net/**", (route) =>
    route.fulfill({
      contentType: "image/svg+xml",
      body: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><path fill="#2140c4" d="M0 0h10v10H0z"/><path fill="#ffe08a" d="M0 7h10v3H0z"/></svg>',
    }),
  );
