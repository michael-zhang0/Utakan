import { execFileSync } from "node:child_process";

// The browser tests use the temporary Supabase that `npx supabase start` runs on this
// computer. They delete every account in it, so they refuse any other address.

function isLocal(url: string) {
  return ["127.0.0.1", "localhost"].includes(new URL(url).hostname);
}

function readStatus() {
  const output = execFileSync("npx", ["supabase", "status", "-o", "env"], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  });
  return Object.fromEntries(
    [...output.matchAll(/^(\w+)="?(.*?)"?$/gm)].map((match) => [
      match[1],
      match[2],
    ]),
  );
}

function setting(name: string, statusName: string) {
  // Playwright's workers inherit these, so the status is read only once.
  process.env[name] ??= readStatus()[statusName];
  const value = process.env[name];
  if (!value) throw new Error(`The local Supabase did not give ${statusName}.`);
  return value;
}

export const supabaseUrl = setting("TEST_SUPABASE_URL", "API_URL");
export const mailboxUrl = setting("TEST_MAILBOX_URL", "MAILPIT_URL");
export const publishableKey = setting(
  "TEST_SUPABASE_PUBLISHABLE_KEY",
  "PUBLISHABLE_KEY",
);
export const secretKey = setting("TEST_SUPABASE_SECRET_KEY", "SECRET_KEY");

for (const url of [supabaseUrl, mailboxUrl]) {
  if (!isLocal(url))
    throw new Error("The browser tests need a local Supabase.");
}

export const ownerEmail = "owner@example.com";

export const appUrl = "http://127.0.0.1:3100";
/** The same app, pointed at a Supabase that never answers. */
export const unreachableUrl = "http://127.0.0.1:3101";
/** The same app, without its secret key. */
export const incompleteUrl = "http://127.0.0.1:3102";
