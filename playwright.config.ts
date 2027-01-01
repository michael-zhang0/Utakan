import { pathToFileURL } from "node:url";
import { defineConfig, devices } from "@playwright/test";
import {
  appUrl,
  incompleteUrl,
  ownerEmail,
  publishableKey,
  secretKey,
  supabaseUrl,
  unreachableUrl,
} from "./tests/browser/local-supabase";

const settings = {
  SUPABASE_URL: supabaseUrl,
  SUPABASE_PUBLISHABLE_KEY: publishableKey,
  SUPABASE_SECRET_KEY: secretKey,
  OWNER_EMAIL: ownerEmail,
  YOUTUBE_API_KEY: "made-up-key",
  NODE_OPTIONS: `--import ${pathToFileURL("tests/browser/music-stand-in.mjs")}`,
};

// Tests the built app, so run `npm run build` first.
function server(url: string, env: Record<string, string>) {
  const { hostname, port } = new URL(url);
  return {
    command: `npm run start -- --hostname ${hostname} --port ${port}`,
    // Waits for the port only, because some of these servers answer with an error page.
    port: Number(port),
    env,
    reuseExistingServer: false,
  };
}

export default defineConfig({
  testDir: "./tests/browser",
  forbidOnly: Boolean(process.env.CI),
  reporter: "list",
  // Every test uses the same one account, so they take turns.
  workers: 1,
  use: {
    ...devices["Desktop Chrome"],
    baseURL: appUrl,
  },
  webServer: [
    server(appUrl, settings),
    server(unreachableUrl, {
      ...settings,
      SUPABASE_URL: "http://127.0.0.1:9",
    }),
    server(incompleteUrl, { ...settings, SUPABASE_SECRET_KEY: "" }),
  ],
});
