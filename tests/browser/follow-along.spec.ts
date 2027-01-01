import { expect, test, type Page } from "@playwright/test";
import {
  createAccount,
  expectSignedIn,
  pasteSong,
  showCovers,
  signIn,
  startFresh,
} from "./helpers";

// Instead of YouTube's player. The tests move its time by themselves.
const fakePlayer = `
  window.seconds = 0;
  window.YT = { Player: class {
    constructor(place, { videoId, events }) {
      this.frame = document.createElement("iframe");
      this.frame.title = "Video " + videoId;
      this.frame.width = this.frame.height = "100%";
      place.replaceWith(this.frame);
      window.seconds = 0;
      setTimeout(() => events.onReady());
    }
    getCurrentTime() { return window.seconds; }
    seekTo(seconds) { window.seconds = seconds; }
    playVideo() {}
    destroy() { this.frame.remove(); }
  } };
  window.onYouTubeIframeAPIReady();
`;

test.beforeEach(async ({ page }) => {
  await page.route("https://www.youtube.com/iframe_api", (route) =>
    route.fulfill({ contentType: "text/javascript", body: fakePlayer }),
  );
  await startFresh();
  await showCovers(page);
  await createAccount();
  await signIn(page);
  await expectSignedIn(page);
});

async function add(page: Page, track: number, lyrics: number) {
  await page.goto(`/songs/add/check?track=${track}&lyrics=${lyrics}`);
  await page.getByRole("button", { name: "Add to my songs" }).click();
  await expect(page.getByRole("link", { name: "Edit" })).toBeVisible();
}
async function paste(page: Page, lyrics: string) {
  await page.goto("/songs/paste");
  await pasteSong(page, {
    title: "散歩の歌",
    artist: "駅前合唱団",
    lyrics,
    youtube: "https://youtu.be/pasted56789",
  });
  await expect(page.getByRole("link", { name: "Edit" })).toBeVisible();
}
/** Forty lines, one every ten seconds from 0:10 on. */
const longSong = Array.from({ length: 40 }, (_, i) => {
  const time = (i + 1) * 10;
  const two = (n: number) => String(n).padStart(2, "0");
  return `[${two(Math.floor(time / 60))}:${two(time % 60)}.00] ${i + 1}番目の角を曲がる`;
}).join("\n");

const play = async (page: Page) => {
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await expect(page.locator("iframe")).toBeVisible();
};
const moveTo = (page: Page, seconds: number) =>
  page.evaluate((seconds) => Object.assign(window, { seconds }), seconds);
const time = (page: Page) =>
  page.evaluate(() => (window as unknown as { seconds: number }).seconds);
const current = (page: Page) => page.locator("main li[aria-current]");
const karaoke = (page: Page) => page.getByRole("button", { name: /^Karaoke/ });
const back = (page: Page) =>
  page.getByRole("button", { name: "Back to current line" });
const firstLine = (page: Page) =>
  page.getByRole("button", { name: "The first line is sung now" });

test("the current line is marked, and a line's number plays from it", async ({
  page,
}) => {
  await add(page, 1, 11);
  await play(page);
  await moveTo(page, 5);
  await expect(current(page)).toHaveCount(0);
  await moveTo(page, 10.6);
  await expect(current(page)).toHaveText(/改札をぬけていつもの道/);
  await moveTo(page, 13.6);
  await expect(current(page)).toHaveText(/猫がいる/);
  await moveTo(page, 11.6);
  await expect(current(page)).toHaveText(/今日は少し遠回り/);

  await page.getByRole("button", { name: "Play from line 3" }).click();
  expect(await time(page)).toBe(12.5);
  await expect(current(page)).toHaveText(/空が青い/);

  await page.getByRole("button", { name: "Close video" }).click();
  await expect(current(page)).toHaveCount(0);
  // Also starts the video.
  await page.getByRole("button", { name: "Play from line 4" }).click();
  await expect(current(page)).toHaveText(/猫がいる/);
  expect(await time(page)).toBe(13.5);
});

test("lyrics without times play without following", async ({ page }) => {
  await paste(page, "駅まで歩く\n猫がいる");
  await play(page);
  await expect(karaoke(page)).toHaveCount(0);
  await expect(firstLine(page)).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^Play from/ })).toHaveCount(0);
});

test("one tap sets the start of a video with another length", async ({
  page,
}) => {
  await add(page, 2, 13);
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await page.getByRole("button", { name: /帰り道.*4:31/ }).click();
  await expect(page.locator("iframe")).toBeVisible();
  await moveTo(page, 30);
  await expect(firstLine(page)).toBeVisible();
  await expect(current(page)).toHaveCount(0);

  // A tap lands a little after the line has started.
  await firstLine(page).click();
  await expect(current(page)).toHaveText(/改札をぬけていつもの道/);
  await moveTo(page, 29.8);
  await expect(current(page)).toHaveText(/改札をぬけていつもの道/);
  await moveTo(page, 29.7);
  await expect(current(page)).toHaveCount(0);
  await moveTo(page, 32.1);
  await expect(current(page)).toHaveText(/空が青い/);

  await page.reload();
  await play(page);
  await moveTo(page, 31.1);
  await expect(current(page)).toHaveText(/今日は少し遠回り/);
  await page.getByRole("button", { name: "Set the first line again" }).click();
  await moveTo(page, 40);
  await firstLine(page).click();
  await expect(current(page)).toHaveText(/改札をぬけていつもの道/);

  // The start belongs to one video only.
  await page.getByRole("link", { name: "Edit" }).click();
  await page
    .getByLabel("Or paste a YouTube link")
    .fill("https://youtu.be/pasted56789");
  await page.getByRole("button", { name: "Use this link" }).click();
  await expect(page.getByText(/^Saved/)).toBeVisible();
  await page.getByRole("link", { name: "帰り道" }).click();
  await play(page);
  await expect(firstLine(page)).toBeVisible();
});

test("lines that are early or late can be shifted", async ({ page }) => {
  await add(page, 1, 11);
  const earlier = page.getByRole("button", {
    name: "-0.2s, show lines earlier",
  });
  const later = page.getByRole("button", { name: "+0.2s, show lines later" });
  await expect(earlier).toHaveCount(0);
  await play(page);
  // The first line is at 0:10.5.
  await moveTo(page, 10.2);
  await expect(current(page)).toHaveCount(0);
  await earlier.click();
  await earlier.click();
  await expect(page.getByText("0.4 seconds earlier")).toBeVisible();
  await expect(current(page)).toHaveText(/改札をぬけていつもの道/);
  await later.click();
  await expect(page.getByText("0.2 seconds earlier")).toBeVisible();
  await expect(current(page)).toHaveCount(0);

  await page.reload();
  await play(page);
  await moveTo(page, 10.25);
  await expect(earlier).toBeVisible();
  await expect(current(page)).toHaveCount(0);
  await moveTo(page, 10.35);
  await expect(current(page)).toHaveText(/改札をぬけていつもの道/);
});

test("karaoke keeps the line in view until the page is scrolled by hand", async ({
  page,
}) => {
  await paste(page, longSong);
  await play(page);
  await moveTo(page, 10);
  await firstLine(page).click();
  await moveTo(page, 200);
  await expect(current(page)).toHaveText(/20番目/);
  expect(await page.evaluate(() => scrollY)).toBe(0);

  await expect(karaoke(page)).toHaveAttribute("aria-pressed", "false");
  const size = (await current(page).boundingBox())!.height;
  await karaoke(page).click();
  await expect(karaoke(page)).toHaveAttribute("aria-pressed", "true");

  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [1280, 720],
  ] as const) {
    await page.setViewportSize({ width, height });
    await moveTo(page, 50);
    await expect(current(page)).toHaveText(/^5/);
    await moveTo(page, 300);
    await expect(current(page)).toHaveText(/30番目/);
    await expect
      .poll(
        () =>
          current(page).evaluate((line) => {
            const { left, top, bottom } = line.getBoundingClientRect();
            return [top + 2, bottom - 2].every((y) =>
              line.contains(document.elementFromPoint(left + 60, y)),
            );
          }),
        { message: `${width}` },
      )
      .toBe(true);
  }
  await page.setViewportSize({ width: 1280, height: 720 });
  expect((await current(page).boundingBox())!.height).toBe(size);

  await expect(back(page)).toHaveCount(0);
  // Lets the last automatic scroll end.
  let before = -1;
  await expect
    .poll(async () => {
      const last = before;
      before = await page.evaluate(() => scrollY);
      return before === last;
    })
    .toBe(true);
  await page.mouse.move(900, 500);
  await page.mouse.wheel(0, -4000);
  await expect(back(page)).toBeVisible();
  await expect.poll(() => page.evaluate(() => scrollY)).toBeLessThan(50);
  await moveTo(page, 310);
  await expect(current(page)).toHaveText(/31番目/);
  await expect(current(page)).not.toBeInViewport();
  await back(page).click();
  await expect(current(page)).toBeInViewport();
  await expect(back(page)).toHaveCount(0);

  await page.reload();
  await expect(karaoke(page)).toHaveAttribute("aria-pressed", "true");
});

test("in karaoke mode the current line grows, the next one is grey and the others fade", async ({
  page,
}) => {
  const words = "いつもの角を曲がって駅までゆっくり歩いていく".repeat(3);
  await paste(
    page,
    Array.from({ length: 6 }, (_, i) => `[00:${i + 1}0.00]${words}`).join("\n"),
  );
  const look = () =>
    page.locator("main li > [lang=ja]").evaluateAll((lines) =>
      lines.map((line) => ({
        color: getComputedStyle(line).color,
        // Without what makes it bigger on the screen.
        height: (line as HTMLElement).offsetHeight,
        right: line.getBoundingClientRect().right,
        scale:
          line.getBoundingClientRect().height /
          (line as HTMLElement).offsetHeight,
      })),
    );
  const size = () => page.evaluate(() => document.body.scrollHeight);

  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [844, 390],
    [1280, 720],
  ] as const) {
    await page.setViewportSize({ width, height });
    await page.reload();
    await play(page);
    if (await firstLine(page).isVisible()) {
      await moveTo(page, 10);
      await firstLine(page).click();
    }
    await moveTo(page, 30);
    await expect(current(page)).toHaveText(/^3/);
    if ((await karaoke(page).getAttribute("aria-pressed")) === "true") {
      await karaoke(page).click();
    }
    const plain = await look();
    expect(new Set(plain.map(({ color }) => color)).size).toBe(1);
    for (const { scale } of plain) expect(scale).toBeCloseTo(1, 1);

    await karaoke(page).click();
    await expect(karaoke(page)).toHaveAttribute("aria-pressed", "true");
    const before = await size();
    const narrow = await look();
    for (const sung of [2, 3]) {
      await moveTo(page, (sung + 1) * 10);
      await expect(current(page)).toHaveText(new RegExp(`^${sung + 1}`));
      const lines = await look();
      lines.forEach(({ scale }, i) =>
        expect(scale, `${width}`).toBeCloseTo(i === sung ? 1.15 : 1, 1),
      );
      const faded = lines[0]!.color;
      // Four looks: plain, sung, next and faded.
      const looks = [plain[0], lines[sung], lines[sung + 1], lines[0]];
      expect(new Set(looks.map((line) => line!.color)).size).toBe(4);
      expect(lines[5]!.color).toBe(faded);
      expect(lines.map((l) => l.height)).toEqual(narrow.map((l) => l.height));
      expect(await size()).toBe(before);
      // Close to the edge at most, never over it.
      expect(lines[sung]!.right, `${width}`).toBeLessThanOrEqual(width - 5);
      expect(lines[0]!.right).toBeLessThan(plain[0]!.right - 10);
      const sideways = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(sideways, `${width}`).toBe(false);
    }

    // The other lines come back for whoever scrolls away.
    await page.mouse.move(width - 40, height - 60);
    await page.mouse.wheel(0, -200);
    await expect(back(page)).toBeVisible();
    expect((await look())[0]!.color).toBe(plain[0]!.color);
    await back(page).click();
    await expect
      .poll(async () => (await look())[0]!.color)
      .not.toBe(plain[0]!.color);
  }
});

test("readings fit above the line that grows in karaoke mode", async ({
  page,
}) => {
  await paste(
    page,
    Array.from(
      { length: 4 },
      (_, i) =>
        `[00:${i + 1}0.00]承る承る承るいつもの角を曲がって駅まで歩いていく`,
    ).join("\n"),
  );
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 320, height: 568 });
  await play(page);
  await moveTo(page, 10);
  await firstLine(page).click();
  await karaoke(page).click();
  for (const mode of ["All", "Smart", "Romaji"]) {
    await page.getByRole("button", { name: /^Readings/ }).click();
    await expect(
      page.getByRole("button", { name: `Readings ${mode}` }),
    ).toBeVisible();
    await expect(current(page).locator("rt").first()).toBeVisible();
    const right = await current(page)
      .locator("rt, ruby")
      .evaluateAll((all) =>
        Math.max(...all.map((e) => e.getBoundingClientRect().right)),
      );
    expect(right, mode).toBeLessThanOrEqual(320);
  }
});

test("a word's line can be played from its panel", async ({ page }) => {
  await add(page, 1, 11);
  // Finds the video.
  await play(page);
  await page.getByRole("button", { name: "空", exact: true }).click();
  await page.getByRole("button", { name: "Play this line" }).click();
  await expect(current(page)).toHaveText(/空が青い/);
  expect(await time(page)).toBe(12.5);
  await moveTo(page, 20);
  await page.getByRole("button", { name: "Play this line" }).click();
  expect(await time(page)).toBe(12.5);
});
