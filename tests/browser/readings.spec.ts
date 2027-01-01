import { expect, test, type Page } from "@playwright/test";
import {
  createAccount,
  expectSignedIn,
  pasteSong,
  signIn,
  startFresh,
} from "./helpers";

const lyrics = [
  "二人で夜道を歩いた",
  "昏い空を見上げる",
  "Hello 20歳",
  "承る承る承る承る承る承る承る承る承る承る",
  ...Array.from({ length: 30 }, () => "いつもの角を曲がって駅まで歩いていく"),
];

test.beforeEach(async ({ page }) => {
  await startFresh();
  await createAccount();
  await signIn(page);
  await expectSignedIn(page);
  // As on a new device.
  await page.context().clearCookies({ name: "utakan-readings" });
  await page.goto("/songs/paste");
  await pasteSong(page, {
    title: "散歩の歌",
    artist: "駅前合唱団",
    lyrics: lyrics.map((line, i) => `[00:${i + 10}.00]${line}`).join("\n"),
  });
  await expect(page.getByRole("link", { name: "Edit" })).toBeVisible();
});

const button = (page: Page) => page.getByRole("button", { name: /^Readings/ });
/** Each word that has a reading, such as 夜道(よみち). */
const readings = (page: Page, line: number) =>
  page
    .getByRole("listitem")
    .nth(line)
    .locator("ruby")
    .evaluateAll((words) =>
      words.map(
        (word) =>
          `${word.firstChild!.textContent}(${word.querySelector("rt")!.textContent})`,
      ),
    );

test("the button goes from smart to romaji, none and all, and is remembered", async ({
  page,
}) => {
  await expect(button(page)).toHaveText("Readings Smart");
  expect(await readings(page, 0)).toEqual([
    "二人(ふたり)",
    "夜道(よみち)",
    "歩(ある)",
  ]);
  // 昏 is not in the dictionary.
  expect(await readings(page, 1)).toEqual(["空(そら)", "見上(みあ)"]);
  expect(await readings(page, 2)).toEqual(["歳(さい)"]);

  await button(page).click();
  await expect(button(page)).toHaveText("Readings Romaji");
  expect(await readings(page, 0)).toEqual([
    "二人(futari)",
    "で(de)",
    "夜道(yomichi)",
    "を(o)",
    "歩いた(aruita)",
  ]);

  const saved = page.waitForResponse((r) => r.request().method() === "POST");
  await button(page).click();
  await (await saved).finished();
  await expect(button(page)).toHaveText("Readings None");
  await expect(page.locator("ruby")).toHaveCount(0);
  await page.reload();
  await expect(button(page)).toHaveText("Readings None");
  await button(page).click();
  await expect(button(page)).toHaveText("Readings All");
  expect(await readings(page, 0)).toHaveLength(3);
});

test("readings fit on every screen, and switching them keeps the line in place", async ({
  page,
}) => {
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [1280, 720],
  ] as const) {
    await page.setViewportSize({ width, height });
    const line = page.getByRole("listitem").nth(20);
    await line.evaluate((line) => line.scrollIntoView({ block: "center" }));
    const top = async () => (await line.boundingBox())!.y;
    const before = await top();
    for (let i = 0; i < 4; i++) {
      await button(page).click();
      const moved = Math.abs((await top()) - before);
      expect(moved, `${width}`).toBeLessThan(height / 8);
      const problems = await page.evaluate(() => {
        const box = (e: Element) => e.getBoundingClientRect();
        const rts = [...document.querySelectorAll("rt")].map(box);
        const overlaps = rts.filter((a, i) => {
          const b = rts[i + 1];
          return b && Math.abs(a.top - b.top) < 4 && a.right > b.left + 1;
        }).length;
        const wide = document.documentElement.scrollWidth > innerWidth;
        return { overlaps, wide };
      });
      expect(problems, `${width}`).toEqual({ overlaps: 0, wide: false });
    }
  }
});

test("Settings names the source of the readings", async ({ page }) => {
  await page.goto("/settings");
  await expect(
    page.getByText("Nara Institute of Science and Technology"),
  ).toBeVisible();
});

const word = (page: Page, line: number, name: string) =>
  page
    .getByRole("listitem")
    .nth(line)
    .getByRole("button")
    .filter({ hasText: new RegExp(`^${name}`) })
    .first();
const panel = (page: Page) => page.getByRole("region", { name: "Word" });
const inPanel = (page: Page, name: string) =>
  panel(page).getByRole("button", { name, exact: true });
/** Waits until a change in the panel is saved. */
async function save(page: Page, change: () => Promise<void>) {
  const saved = page.waitForResponse((r) => r.request().method() === "POST");
  await change();
  await (await saved).finished();
}

test("Smart hides the reading of a known word in all its forms and songs", async ({
  page,
}) => {
  await word(page, 0, "歩").click();
  await expect(panel(page)).toContainText("あるいた");
  await expect(panel(page)).toContainText("Form of 歩く");
  await save(page, () => inPanel(page, "I know this word").click());
  expect(await readings(page, 0)).toEqual(["二人(ふたり)", "夜道(よみち)"]);
  // 歩いて in another line. The dictionary reads 角 wrongly here.
  expect(await readings(page, 5)).toEqual(["角(かく)", "曲(ま)", "駅(えき)"]);

  await page.goto("/songs/paste");
  await pasteSong(page, {
    title: "別の歌",
    artist: "駅前合唱団",
    lyrics: "駅まで歩く",
  });
  await expect(page.getByRole("heading", { name: "別の歌" })).toBeVisible();
  expect(await readings(page, 0)).toEqual(["駅(えき)"]);

  await word(page, 0, "歩").click();
  await expect(inPanel(page, "I know this word")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await save(page, () => inPanel(page, "I know this word").click());
  await page.reload();
  expect(await readings(page, 0)).toEqual(["駅(えき)", "歩(ある)"]);
});

test("a wrong reading can be replaced by another one from the dictionary", async ({
  page,
}) => {
  await word(page, 1, "空").click();
  await save(page, () => inPanel(page, "I know this word").click());
  expect(await readings(page, 1)).toEqual(["見上(みあ)"]);

  await inPanel(page, "Change reading").click();
  await expect(inPanel(page, "から")).toBeVisible();
  await expect(inPanel(page, "そら")).toHaveCount(0);
  await save(page, () => inPanel(page, "から").click());
  // Knowing そら is not knowing から.
  await page.reload();
  expect(await readings(page, 1)).toEqual(["空(から)", "見上(みあ)"]);

  await word(page, 1, "空").click();
  await inPanel(page, "Change reading").click();
  await save(page, () => inPanel(page, "Use the original").click());
  await expect(inPanel(page, "Use the original")).toHaveCount(0);
  expect(await readings(page, 1)).toEqual(["見上(みあ)"]);
});

test("a word without a reading can be given one in kana", async ({ page }) => {
  await word(page, 1, "昏").click();
  await expect(panel(page)).toContainText("does not know this word");
  await expect(panel(page)).toContainText("no other reading");
  const field = panel(page).getByLabel("Or type it in kana");
  await field.fill("kura");
  await inPanel(page, "Save").click();
  await expect(panel(page).getByRole("alert")).toContainText("in kana");
  await field.fill("クラ");
  await save(page, () => inPanel(page, "Save").click());
  await page.reload();
  expect(await readings(page, 1)).toEqual([
    "昏(くら)",
    "空(そら)",
    "見上(みあ)",
  ]);
});

test("a change that cannot be saved is taken back", async ({ page }) => {
  await page.route("/songs/*", (route) =>
    route.request().method() === "POST" ? route.abort() : route.continue(),
  );
  await word(page, 1, "空").click();
  await inPanel(page, "I know this word").click();
  await expect(panel(page).getByRole("alert")).toContainText("did not answer");
  expect(await readings(page, 1)).toContain("空(そら)");
});

test("the panel shows next to the picked word and works with the keyboard", async ({
  page,
}) => {
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [844, 390],
    [1280, 720],
  ] as const) {
    await page.setViewportSize({ width, height });
    for (const line of [0, 33]) {
      const picked = word(page, line, "歩");
      await picked.focus();
      await page.keyboard.press("Enter");
      await expect(panel(page), `${width}`).toBeInViewport();
      await inPanel(page, "Change reading").click();
      await expect(panel(page)).toContainText("dictionary has no other");
      const box = (await picked.boundingBox())!;
      const sheet = (await panel(page).boundingBox())!;
      const name = `${width}, line ${line}`;
      expect(box.y, name).toBeGreaterThanOrEqual(0);
      if (width < 900) {
        expect(box.y + box.height, name).toBeLessThanOrEqual(sheet.y);
        // Room for a player, which nothing may cover.
        expect(sheet.y, name).toBeGreaterThanOrEqual(200);
      } else {
        expect(sheet.x + sheet.width, name).toBeLessThanOrEqual(box.x);
      }
      for (const target of await panel(page).getByRole("button").all()) {
        const { height } = (await target.boundingBox())!;
        expect(height, name).toBeGreaterThanOrEqual(44);
      }
      const wide = await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      );
      expect(wide, name).toBe(false);
      await page.keyboard.press("Escape");
      await expect(panel(page)).toHaveCount(0);
      await expect(picked).toBeFocused();
    }
  }
});
