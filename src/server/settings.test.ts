import { expect, test } from "vitest";
import { readSettings } from "./settings";

const complete = {
  SUPABASE_URL: "https://example.supabase.co",
  SUPABASE_PUBLISHABLE_KEY: "publishable-value",
  SUPABASE_SECRET_KEY: "secret-value",
  OWNER_EMAIL: " Owner@Example.com ",
};

test("reads every setting and tidies the owner's email", () => {
  expect(readSettings(complete)).toEqual({
    ok: true,
    settings: {
      url: "https://example.supabase.co",
      publishableKey: "publishable-value",
      secretKey: "secret-value",
      ownerEmail: "owner@example.com",
    },
  });
});

test("names the missing settings, and never shows a value", () => {
  const result = readSettings({
    ...complete,
    SUPABASE_SECRET_KEY: undefined,
    OWNER_EMAIL: "  ",
  });

  expect(result).toEqual({
    ok: false,
    problems: ["SUPABASE_SECRET_KEY", "OWNER_EMAIL"],
  });
  expect(JSON.stringify(result)).not.toContain("publishable-value");
});

test("treats an address that is not a web address as a problem", () => {
  expect(readSettings({ ...complete, SUPABASE_URL: "example" })).toEqual({
    ok: false,
    problems: ["SUPABASE_URL"],
  });
});
