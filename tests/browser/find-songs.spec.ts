import { expect, test, type Page } from "@playwright/test";
import {
  createAccount,
  expectSignedIn,
  expectSignInPage,
  pasteSong,
  showCovers,
  signIn,
  startFresh,
} from "./helpers";

// The app talks to music-stand-in.mjs instead of Deezer and LRCLIB.

const blue = "rgb(33, 64, 196)";
const yellow = "rgb(255, 224, 138)";
const appBlue = "rgb(159, 184, 242)";

test.beforeEach(async ({ page }) => {
  await startFresh();
  await showCovers(page);
  await createAccount();
  await signIn(page);
  await expectSignedIn(page);
});

async function search(page: Page, words: string) {
  await page.goto("/songs/add");
  await page.getByLabel("Title or artist").fill(words);
  await page.getByRole("button", { name: "Search" }).click();
}
const row = (page: Page, title: string) =>
  page
    .getByRole("main")
    .getByRole("listitem")
    .filter({ has: page.getByText(title, { exact: true }) });
async function addFound(page: Page) {
  await page.goto("/songs/add/check?q=夜道&track=1&lyrics=11");
  await page.getByRole("button", { name: "Add to my songs" }).click();
  await expect(page.getByRole("link", { name: "Edit" })).toBeVisible();
}
const headerColor = (page: Page) =>
  expect(page.getByRole("banner")).toHaveCSS.bind(
    expect(page.getByRole("banner")),
    "background-color",
  );

test("a song can be found, checked, saved and read", async ({ page }) => {
  await page.getByRole("link", { name: "Add your first song" }).click();
  await page.getByLabel("Title or artist").fill("夜道の会");
  await page.getByRole("button", { name: "Search" }).click();

  await expect(row(page, "遠回り")).toContainText("夜道の会");
  await expect(row(page, "遠回り")).toContainText("3:42");
  await expect(row(page, "帰り道")).toContainText("4:05");
  await row(page, "遠回り").getByRole("link", { name: "Add" }).click();

  await expect(page.getByRole("heading", { level: 1 })).toHaveText("遠回り");
  await expect(page.getByText("4 lines, timed to the recording")).toBeVisible();
  await expect(page.getByText("改札をぬけていつもの道")).toBeVisible();
  await headerColor(page)(blue);
  await page.getByRole("button", { name: "Add to my songs" }).click();

  await expect(page).toHaveURL(/\/songs\/[0-9a-f-]{36}$/);
  await expect(page.getByRole("listitem")).toHaveCount(4);
  await headerColor(page)(blue);
  await expect(page.getByRole("banner").locator("img")).toHaveAttribute(
    "src",
    /^https:\/\/cdn-images\.dzcdn\.net\//,
  );

  await search(page, "夜道の会");
  await row(page, "遠回り").getByRole("link", { name: "Open" }).click();
  await expect(page.getByRole("link", { name: "Edit" })).toBeVisible();
});

test("results say what is missing", async ({ page }) => {
  await search(page, "夜道");
  await expect(page.getByText("水槽ラジオ 3:18, no line timing")).toBeVisible();
  await expect(row(page, "夜道 (Live)")).toContainText("no lyrics found");
  await expect(
    row(page, "夜道 (Live)").getByRole("link", { name: "Paste" }),
  ).toBeVisible();
  await expect(row(page, "夜道を歩く猫")).toContainText("instrumental");
  await expect(row(page, "夜道を歩く猫").getByRole("link")).toHaveCount(0);

  await search(page, "zzz");
  await expect(page.getByText("No songs for “zzz”")).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Paste the lyrics" }),
  ).toBeVisible();
});

test("results appear while typing, after a short pause", async ({ page }) => {
  const searches: string[] = [];
  page.on("request", (request) => {
    const query = new URL(request.url()).searchParams.get("q");
    if (query !== null) searches.push(query);
  });
  await page.goto("/songs/add");
  const field = page.getByLabel("Title or artist");
  await field.pressSequentially("水槽ラジオ", { delay: 60 });
  await expect(page.getByText("songs for “水槽ラジオ”")).toBeVisible();
  expect(new Set(searches)).toEqual(new Set(["水槽ラジオ"]));

  // Typing goes on in the same place, and the newest search wins.
  await expect(field).toBeFocused();
  await field.press("End");
  for (let i = 0; i < 5; i++) await field.press("Backspace");
  await field.pressSequentially("遠回り", { delay: 60 });
  await expect(page.getByText("for “遠回り”")).toBeVisible();
  await expect(field).toHaveValue("遠回り");
  await expect(row(page, "遠回り")).toBeVisible();

  await row(page, "遠回り").getByRole("link", { name: "Add" }).click();
  await page.getByRole("link", { name: "Search" }).click();
  await expect(field).toHaveValue("遠回り");
  await expect(row(page, "遠回り")).toBeVisible();

  await field.fill("");
  await expect(row(page, "遠回り")).toHaveCount(0);
});

test("one letter is not enough to search while typing, but one kanji is", async ({
  page,
}) => {
  await page.goto("/songs/add");
  const field = page.getByLabel("Title or artist");
  await field.fill("y");
  await page.waitForTimeout(900);
  await expect(page).toHaveURL("/songs/add");
  await field.fill("猫");
  await expect(page.getByText("for “猫”")).toBeVisible();
});

test("a slow answer never replaces a newer one", async ({ page }) => {
  await search(page, "夜道の会");
  await expect(row(page, "遠回り")).toBeVisible();
  await page.route(/q=%E6%B0%B4/, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1500));
    await route.continue();
  });
  const field = page.getByLabel("Title or artist");
  const slow = page.waitForRequest(/q=%E6%B0%B4/);
  await field.fill("水槽ラジオ");
  await slow;
  // The last results stay until the next ones arrive.
  await expect(row(page, "遠回り")).toBeVisible();
  await field.fill("夜道の会");
  await page.waitForTimeout(3000);
  await expect(page.getByText("for “夜道の会”")).toBeVisible();
  await expect(field).toHaveValue("夜道の会");
});

test("opening a result right after typing is not undone by the search", async ({
  page,
}) => {
  await search(page, "夜道の会");
  await expect(row(page, "遠回り")).toBeVisible();
  await page.getByLabel("Title or artist").fill("水槽ラジオ");
  await row(page, "遠回り").getByRole("link", { name: "Add" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("遠回り");
  await page.waitForTimeout(900);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("遠回り");
});

test("tapping Add twice saves one copy", async ({ page }) => {
  await page.goto("/songs/add/check?track=1&lyrics=11");
  await page
    .getByRole("button", { name: "Add to my songs" })
    .click({ clickCount: 2 });
  await expect(page.getByRole("link", { name: "Edit" })).toBeVisible();
  await addFound(page);
  await page.goto("/");
  await expect(page.getByText("1 song", { exact: true })).toBeAttached();
  await expect(page.getByRole("main").getByRole("listitem")).toHaveCount(2);
});

test("a song can use another color of its cover, or the app's", async ({
  page,
}) => {
  await page.goto("/songs/add/check?track=1&lyrics=11");
  await expect(page.getByText(/on the cover/)).toHaveCount(0);
  await page.getByRole("button", { name: /Light yellow/ }).click();
  await headerColor(page)(yellow);
  await page.getByRole("button", { name: "Add to my songs" }).click();
  await expect(page.getByRole("link", { name: "Edit" })).toBeVisible();
  await headerColor(page)(yellow);

  await page.getByRole("button", { name: /Page color/ }).click();
  await headerColor(page)(appBlue);
  await page.reload();
  await headerColor(page)(appBlue);

  // Picking a color of the cover also goes back to using it.
  await page.getByRole("link", { name: "Edit" }).click();
  await page.getByRole("button", { name: /^Blue/ }).click();
  await headerColor(page)(blue);
  await page.getByRole("link", { name: "遠回り" }).click();
  await expect(page.getByRole("link", { name: "Edit" })).toBeVisible();
  await headerColor(page)(blue);
});

test("a nearly grey cover uses the app's color", async ({ page }) => {
  await page.goto("/songs/add/check?track=2&lyrics=13");
  await expect(page.getByRole("banner").locator("img")).toHaveCount(1);
  await headerColor(page)(appBlue);
  await page.getByRole("button", { name: "Add to my songs" }).click();
  await expect(page.getByRole("link", { name: "Edit" })).toBeVisible();
  await headerColor(page)(appBlue);
  await expect(page.getByRole("button", { name: /Page color/ })).toHaveCount(0);
});

test("own lyrics can be used with a found cover", async ({ page }) => {
  await page.goto("/songs/add/check?track=1&lyrics=11");
  await page.getByRole("link", { name: "Use my own" }).click();
  await expect(page.getByLabel("Title")).toHaveValue("遠回り");
  await pasteSong(page, {
    title: "遠回り",
    artist: "夜道の会",
    lyrics: "駅まで歩く",
  });
  await expect(page.getByRole("listitem")).toHaveText([/駅まで歩く/]);
  await headerColor(page)(blue);
  await expect(page.getByRole("banner").locator("img")).toHaveCount(1);
});

test("if one service is down, the rest still works", async ({ page }) => {
  await search(page, "no covers 遠回り");
  await expect(page.getByText(/Deezer did not answer/)).toBeVisible();
  await row(page, "遠回り").getByRole("link", { name: "Add" }).click();
  await page.getByRole("button", { name: "Add to my songs" }).click();
  await expect(page.getByRole("link", { name: "Edit" })).toBeVisible();
  await expect(page.locator("img")).toHaveCount(0);

  await search(page, "no lyrics 帰り道");
  await expect(page.getByText(/LRCLIB did not answer/)).toBeVisible();
  await row(page, "帰り道").getByRole("link", { name: "Paste" }).click();
  await expect(page.getByLabel("Title")).toHaveValue("帰り道");
});

test("an address that names no song says so", async ({ page }) => {
  for (const query of ["", "?lyrics=99", "?lyrics=12&track=1", "?lyrics=x"]) {
    await page.goto(`/songs/add/check${query}`);
    await expect(
      page.getByRole("heading", { name: "No page here" }),
      query,
    ).toBeVisible();
  }
  // The cover of another song is not used.
  await page.goto("/songs/add/check?lyrics=11&track=3");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("遠回り");
  await expect(page.locator("img")).toHaveCount(0);
});

test("a signed-out visitor can neither search nor add", async ({
  page,
  context,
}) => {
  await page.goto("/songs/add/check?track=1&lyrics=11");
  await context.clearCookies();
  await page.getByRole("button", { name: "Add to my songs" }).click();
  await expect(page.getByText(/could not be saved/)).toBeVisible();
  await expect(page).not.toHaveURL(/\/songs\/[0-9a-f-]{36}$/);
  for (const address of [
    "/songs/add?q=夜道",
    "/songs/add/check?track=1&lyrics=11",
  ]) {
    await page.goto(address);
    await expectSignInPage(page);
  }
});
