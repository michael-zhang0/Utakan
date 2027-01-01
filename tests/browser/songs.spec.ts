import { expect, test, type Page } from "@playwright/test";
import {
  createAccount,
  expectSignedIn,
  expectSignInPage,
  formAlert,
  pasteSong,
  signIn,
  startFresh,
} from "./helpers";

const lyrics = "駅まで歩く\n空が青い\n\n猫がいる";
const cards = (page: Page) =>
  page.getByRole("main").getByRole("listitem").getByRole("link");

test.beforeEach(async ({ page }) => {
  await startFresh();
  await createAccount();
  await signIn(page);
  await expectSignedIn(page);
});

test("a pasted song opens on its own page and is first in Songs", async ({
  page,
}) => {
  await page.getByRole("link", { name: "Add your first song" }).click();
  await page.getByRole("link", { name: "Paste the lyrics" }).click();
  await pasteSong(page, { title: "散歩", artist: "駅前合唱団", lyrics });

  await expect(page).toHaveURL(/\/songs\/[0-9a-f-]{36}$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("散歩");
  await expect(page.getByText("駅前合唱団")).toBeVisible();
  await expect(page.getByRole("listitem")).toHaveText([
    /駅まで歩く/,
    /空が青い/,
    /猫がいる/,
  ]);

  await page.getByRole("link", { name: "Songs" }).click();
  await page.getByRole("link", { name: "Add a song" }).click();
  await page.getByRole("link", { name: "Paste the lyrics" }).click();
  await pasteSong(page, { title: "Lantern", artist: "駅前合唱団", lyrics });
  await page.getByRole("link", { name: "Songs" }).click();
  await expect(cards(page)).toHaveText([/Add a song/, /Lantern/, /散歩/]);
});

test("timing codes are not shown, and the YouTube link is kept", async ({
  page,
}) => {
  await page.goto("/songs/paste");
  await pasteSong(page, {
    title: "散歩",
    artist: "駅前合唱団",
    lyrics: "[00:05.00]空が青い\n[00:01.00]駅まで歩く",
    youtube: "https://youtu.be/abcdefghijk?t=3",
  });

  await expect(page.getByRole("listitem")).toHaveText([
    /駅まで歩く$/,
    /空が青い$/,
  ]);
  await expect(page.getByText("00:")).toHaveCount(0);
  await page.getByRole("link", { name: "Edit" }).click();
  await expect(
    page.getByRole("link", { name: /current video/ }),
  ).toHaveAttribute("href", "https://www.youtube.com/watch?v=abcdefghijk");
});

test("pasting the same song again opens the one that is there", async ({
  page,
}) => {
  const song = { title: "散歩", artist: "駅前合唱団", lyrics };
  await page.goto("/songs/paste");
  await pasteSong(page, song);
  await expect(page.getByRole("heading", { name: "散歩" })).toBeVisible();
  const first = page.url();

  await page.goto("/songs/paste");
  await pasteSong(page, song, { taps: 2 });
  await expect(page.getByRole("heading", { name: "散歩" })).toBeVisible();
  expect(page.url()).toBe(first);
  await page.goto("/");
  await expect(cards(page)).toHaveCount(2);
});

test("a problem is named and everything typed stays", async ({ page }) => {
  await page.goto("/songs/paste");
  const tooMany = "空が青い\n".repeat(501);
  await pasteSong(page, { title: "散歩", artist: "合唱団", lyrics: tooMany });
  await expect(formAlert(page)).toContainText("501 lines");
  await expect(page.getByLabel("Title")).toHaveValue("散歩");
  await expect(page.getByLabel("Lyrics")).toHaveValue(tooMany);

  // Also when the request never arrives.
  await page.getByLabel("Lyrics").fill(lyrics);
  await page.route("/songs/paste", (route) =>
    route.request().method() === "POST" ? route.abort() : route.continue(),
  );
  await page.getByRole("button", { name: "Add to my songs" }).click();
  await expect(formAlert(page)).toContainText("could not be saved");
  await expect(page.getByLabel("Artist")).toHaveValue("合唱団");
  await expect(page.getByLabel("Lyrics")).toHaveValue(lyrics);
});

test("lyrics are only ever text", async ({ page }) => {
  await page.goto("/songs/paste");
  const text = '<img src="x" onerror="document.title=1">';
  await pasteSong(page, { title: text, artist: text, lyrics: text });
  await expect(page.getByRole("listitem")).toContainText(text);
  await expect(page.locator("img")).toHaveCount(0);
});

test("removing a song asks first", async ({ page }) => {
  await page.goto("/songs/paste");
  await pasteSong(page, { title: "散歩", artist: "駅前合唱団", lyrics });
  await expect(page.getByRole("heading", { name: "散歩" })).toBeVisible();
  const song = page.url();
  await page.getByRole("link", { name: "Edit" }).click();

  await page.getByRole("button", { name: "Remove song" }).click();
  await page.getByRole("button", { name: "Keep it" }).click();
  await page.getByRole("button", { name: "Remove song" }).click();
  await page.getByRole("button", { name: "Yes, remove it" }).click();

  await expectSignedIn(page);
  await expect(
    page.getByRole("link", { name: "Add your first song" }),
  ).toBeVisible();
  await page.goto(song);
  await expect(
    page.getByRole("heading", { name: "No page here" }),
  ).toBeVisible();
});

test("an address that is no song says so", async ({ page }) => {
  for (const id of ["x", "00000000-0000-4000-8000-000000000000"]) {
    for (const path of [`/songs/${id}`, `/songs/${id}/edit`]) {
      await page.goto(path);
      await expect(
        page.getByRole("heading", { name: "No page here" }),
        path,
      ).toBeVisible();
    }
  }
});

test("a signed-out visitor sees no song and cannot add one", async ({
  page,
  context,
}) => {
  await page.goto("/songs/paste");
  await pasteSong(page, { title: "散歩", artist: "駅前合唱団", lyrics });
  await expect(page.getByRole("heading", { name: "散歩" })).toBeVisible();
  const song = page.url();
  await page.goto("/songs/paste");
  await context.clearCookies();

  await pasteSong(page, { title: "夜", artist: "駅前合唱団", lyrics });
  await expect(formAlert(page)).toContainText("could not be saved");
  for (const address of [song, `${song}/edit`, "/songs/paste", "/"]) {
    await page.goto(address);
    await expectSignInPage(page);
  }
});

test("Songs can be a grid or a list, and the device remembers which", async ({
  page,
}) => {
  await page.goto("/songs/paste");
  await pasteSong(page, { title: "散歩", artist: "駅前合唱団", lyrics });
  await expect(page.getByRole("heading", { name: "散歩" })).toBeVisible();
  await page.getByRole("link", { name: "Songs" }).click();
  const height = async () => (await cards(page).last().boundingBox())!.height;
  await expect(page.getByRole("button", { name: "Grid" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  expect(await height()).toBeGreaterThan(150);

  const saved = page.waitForResponse(
    (response) => response.request().method() === "POST",
  );
  await page.getByRole("button", { name: "List" }).click();
  await (await saved).finished();
  await page.reload();
  await expect(cards(page).first()).toHaveText("Add a song");

  await expect(page.getByRole("button", { name: "List" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  expect(await height()).toBeLessThan(110);
  await cards(page).last().click();
  await expect(page.getByRole("heading", { name: "散歩" })).toBeVisible();
});
