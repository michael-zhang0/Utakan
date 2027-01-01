import { expect, test, type Page } from "@playwright/test";
import {
  createAccount,
  expectSignedIn,
  linkFromEmail,
  pasteSong,
  showCovers,
  signIn,
  startFresh,
} from "./helpers";
import { incompleteUrl, ownerEmail, unreachableUrl } from "./local-supabase";

const widths = [
  { name: "narrowest phone", width: 320, height: 568 },
  { name: "common phone", width: 390, height: 844 },
  { name: "computer", width: 1280, height: 800 },
];

async function openLinkFromEmail(page: Page, path: string) {
  await page.goto(path);
  await page.getByLabel("Email").fill(ownerEmail);
  await page.getByRole("button", { name: "Email me a link" }).click();
  await page.goto(await linkFromEmail());
}

async function openAsOwner(page: Page, path: string) {
  await createAccount();
  await signIn(page);
  await expectSignedIn(page);
  await page.goto(path);
}

async function openSong(page: Page) {
  await openAsOwner(page, "/songs/paste");
  await pasteSong(page, {
    // Long words cannot be split, so they are the likeliest to be too wide.
    title: "Unbelievablylongtitlewithoutspaces",
    artist: "駅前合唱団とその仲間たちのとても長い名前",
    lyrics: `${"駅まで歩く".repeat(12)}\n${"la".repeat(60)}`,
    youtube: "https://youtu.be/abcdefghijk",
  });
  await expect(page.getByRole("link", { name: "Edit" })).toBeVisible();
}

const foundSong = "/songs/add/check?q=夜道&track=1&lyrics=11";

async function openFoundSong(page: Page) {
  await openAsOwner(page, foundSong);
  await page.getByRole("button", { name: "Add to my songs" }).click();
  await expect(page.getByRole("link", { name: "Edit" })).toBeVisible();
}

const screens: Record<string, (page: Page) => Promise<unknown>> = {
  "sign-up": (page) => page.goto("/sign-up"),
  "sign-in": (page) => page.goto("/sign-in"),
  reset: (page) => page.goto("/forgot-password"),
  "choose-password": (page) => openLinkFromEmail(page, "/sign-up"),
  songs: (page) => openAsOwner(page, "/"),
  "paste a song": (page) => openAsOwner(page, "/songs/paste"),
  "add a song": (page) => openAsOwner(page, "/songs/add"),
  "search results": (page) => openAsOwner(page, "/songs/add?q=夜道"),
  "check a song": (page) => openAsOwner(page, foundSong),
  "found song": openFoundSong,
  "edit found song": async (page) => {
    await openFoundSong(page);
    await page.getByRole("link", { name: "Edit" }).click();
    await expect(page.getByRole("heading", { name: "Color" })).toBeVisible();
  },
  "songs with a cover": async (page) => {
    await openFoundSong(page);
    await page.goto("/");
  },
  song: openSong,
  "edit song": async (page) => {
    await openSong(page);
    await page.getByRole("link", { name: "Edit" }).click();
    await page.getByRole("button", { name: "Remove song" }).click();
  },
  "songs with a card": async (page) => {
    await openSong(page);
    await page.goto("/");
  },
  "songs as a list": async (page) => {
    await openSong(page);
    await page.goto("/");
    await page.getByRole("button", { name: "List" }).click();
  },
  learn: (page) => openAsOwner(page, "/learn"),
  known: (page) => openAsOwner(page, "/known"),
  settings: (page) => openAsOwner(page, "/settings"),
  "not found": (page) => openAsOwner(page, "/no-such-page"),
  "database problem": (page) => page.goto(unreachableUrl),
  "missing setting": (page) => page.goto(incompleteUrl),
};

test.beforeEach(startFresh);
test.beforeEach(({ page }) => showCovers(page));

for (const [screen, open] of Object.entries(screens)) {
  test(`the ${screen} page fits every width`, async ({ page }) => {
    await open(page);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    for (const { name, width, height } of widths) {
      await page.setViewportSize({ width, height });
      const pageWidth = await page.evaluate(
        () => document.documentElement.scrollWidth,
      );
      expect(pageWidth, name).toBeLessThanOrEqual(width);

      // Vertical text can stick out of its panel without making the page wider.
      const panel = (await page.getByRole("banner").boundingBox())!;
      for (const text of await page
        .getByRole("banner")
        .locator("p, h1")
        .all()) {
        const box = (await text.boundingBox())!;
        expect(box.x + box.width, `${name} panel`).toBeLessThanOrEqual(
          panel.x + panel.width,
        );
      }
    }

    await page.setViewportSize({ width: 320, height: 568 });
    for (const target of await page
      .locator("button, input:not([type=hidden]), textarea, a")
      .filter({ visible: true })
      .all()) {
      const box = await target.boundingBox();
      expect(box!.height, await target.innerText()).toBeGreaterThanOrEqual(44);
    }
  });
}

test("Japanese text uses the booklet font at weight 600", async ({ page }) => {
  await page.goto("/sign-in");

  const japanese = page.locator('[lang="ja"]').first();
  await expect(japanese).toHaveCSS("font-weight", "600");
  await expect(japanese).toHaveCSS("font-family", /Shippori/);
  const loaded = await page.evaluate(async () => {
    await document.fonts.ready;
    return [...document.fonts].some(
      (font) =>
        font.family.includes("Shippori") &&
        font.weight === "600" &&
        font.status === "loaded",
    );
  });
  expect(loaded).toBe(true);
});

test("signing in needs no scrolling on a small laptop", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 600 });
  await page.goto("/sign-in");

  await expect(page.getByRole("button", { name: "Sign in" })).toBeVisible();
  const pageHeight = await page.evaluate(
    () => document.documentElement.scrollHeight,
  );
  expect(pageHeight).toBeLessThanOrEqual(600);
});
