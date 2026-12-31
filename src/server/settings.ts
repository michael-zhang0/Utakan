export type Settings = {
  url: string;
  publishableKey: string;
  secretKey: string;
  ownerEmail: string;
};

type Result =
  { ok: true; settings: Settings } | { ok: false; problems: string[] };

export function tidyEmail(email: string) {
  return email.trim().toLowerCase();
}

/** Reads this copy's settings. Problems are named without showing any value. */
export function readSettings(
  env: Record<string, string | undefined> = process.env,
): Result {
  const read = (name: string) => env[name]?.trim() ?? "";
  const url = read("SUPABASE_URL");
  const publishableKey = read("SUPABASE_PUBLISHABLE_KEY");
  const secretKey = read("SUPABASE_SECRET_KEY");
  const ownerEmail = tidyEmail(read("OWNER_EMAIL"));

  const problems = Object.entries({
    SUPABASE_URL: /^https?:\/\//.test(url) && URL.canParse(url),
    SUPABASE_PUBLISHABLE_KEY: publishableKey,
    SUPABASE_SECRET_KEY: secretKey,
    OWNER_EMAIL: ownerEmail.includes("@"),
  })
    .filter(([, fine]) => !fine)
    .map(([name]) => name);

  return problems.length > 0
    ? { ok: false, problems }
    : { ok: true, settings: { url, publishableKey, secretKey, ownerEmail } };
}

export function getSettings(): Settings {
  const result = readSettings();
  if (!result.ok) {
    throw new Error(`Settings to fix: ${result.problems.join(", ")}`);
  }
  return result.settings;
}
