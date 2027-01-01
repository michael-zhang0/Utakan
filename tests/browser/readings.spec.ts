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

test("the button goes from all readings to romaji to none, and is remembered", async ({
  page,
}) => {
  await expect(button(page)).toHaveText("Readings All");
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
    for (let i = 0; i < 3; i++) {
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
