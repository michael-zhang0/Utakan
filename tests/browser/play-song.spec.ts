import { expect, test, type Page } from "@playwright/test";
import {
  createAccount,
  expectSignedIn,
  pasteSong,
  showCovers,
  signIn,
  startFresh,
} from "./helpers";

// The app talks to music-stand-in.mjs instead of YouTube, and the page gets this player.
// A video in `broken` cannot be played on other sites.
const fakePlayer = (broken: string[]) => `
  window.YT = { Player: class {
    constructor(place, { videoId, events }) {
      this.frame = document.createElement("iframe");
      this.frame.title = "Video " + videoId;
      this.frame.width = this.frame.height = "100%";
      place.replaceWith(this.frame);
      if (${JSON.stringify(broken)}.includes(videoId)) {
        setTimeout(() => events.onError({ data: 150 }));
      }
    }
    destroy() { this.frame.remove(); }
  } };
  window.onYouTubeIframeAPIReady();
`;
const showPlayer = (page: Page, broken: string[] = []) =>
  page.route("https://www.youtube.com/iframe_api", (route) =>
    route.fulfill({
      contentType: "text/javascript",
      body: fakePlayer(broken),
    }),
  );
const player = (page: Page, video: string) =>
  page.locator(`iframe[title="Video ${video}"]`);
const play = (page: Page) =>
  page.getByRole("button", { name: "Play", exact: true }).click();

test.beforeEach(async ({ page }) => {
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
async function paste(page: Page, title: string, youtube?: string) {
  await page.goto("/songs/paste");
  const song = { title, artist: "駅前合唱団", lyrics: "駅まで歩く" };
  await pasteSong(page, { ...song, youtube });
  await expect(page.getByRole("link", { name: "Edit" })).toBeVisible();
}

test("a sure match plays at once and is remembered", async ({ page }) => {
  const toYouTube: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("youtube")) toYouTube.push(request.url());
  });
  await showPlayer(page);
  await add(page, 1, 11);
  // On a phone, the player takes the place of the cover above the title.
  await page.setViewportSize({ width: 390, height: 844 });
  const cover = page.getByRole("banner").locator("img");
  await expect(cover).toBeVisible();
  expect(toYouTube).toEqual([]);

  await play(page);
  await expect(player(page, "toomawari01")).toBeVisible();
  await expect(cover).toBeHidden();

  await page.getByRole("button", { name: "Close video" }).click();
  await expect(player(page, "toomawari01")).toHaveCount(0);
  await expect(cover).toBeVisible();
  await page.reload();
  await play(page);
  await expect(player(page, "toomawari01")).toBeVisible();
});

test("the player stays at the top, large enough and uncovered", async ({
  page,
}) => {
  await showPlayer(page);
  await add(page, 1, 11);
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [844, 390],
    [1280, 720],
  ] as const) {
    await page.setViewportSize({ width, height });
    await page.reload();
    await play(page);
    const frame = player(page, "toomawari01");
    await expect(frame).toBeVisible();
    await page.addStyleTag({ content: "main { min-height: 3000px }" });
    await page.mouse.wheel(0, 900);
    await expect
      .poll(() => page.evaluate(() => window.scrollY))
      .toBeGreaterThan(500);

    const box = (await frame.boundingBox())!;
    expect(box.y, `${width}`).toBe(0);
    expect(box.height, `${width}`).toBeGreaterThanOrEqual(200);
    expect(box.width, `${width}`).toBeGreaterThanOrEqual(200);
    const uncovered = await frame.evaluate((element) => {
      const { left, top, right, bottom } = element.getBoundingClientRect();
      return [
        [left + 4, top + 4],
        [right - 4, bottom - 4],
        [(left + right) / 2, (top + bottom) / 2],
      ].every(([x, y]) => document.elementFromPoint(x!, y!) === element);
    });
    expect(uncovered, `${width}`).toBe(true);
    const wide = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(wide, `${width}`).toBe(false);
  }
});

test("on a computer the header is on top, with the video left of the lyrics", async ({
  page,
}) => {
  await showPlayer(page);
  const boxes = async () => ({
    header: (await page.getByRole("banner").boundingBox())!,
    lyrics: (await page.getByRole("main").boundingBox())!,
    play: (await page
      .getByRole("button", { name: /^(Play|Close video)$/ })
      .boundingBox())!,
  });
  const expectLayout = async () => {
    for (const [width, height] of [
      [900, 700],
      [1280, 600],
      [1280, 720],
      [1920, 1080],
    ] as const) {
      await page.setViewportSize({ width, height });
      const { header, lyrics, play } = await boxes();
      const at = `${width} by ${height}`;
      expect(header, at).toMatchObject({ x: 0, y: 0, width });
      expect(header.height, at).toBeLessThanOrEqual(height / 4);
      expect(lyrics.y, at).toBeCloseTo(header.height, 0);
      expect(play.y, at).toBeGreaterThan(header.height);
      expect(play.x + play.width, at).toBeLessThan(lyrics.x);
    }
  };

  await page.setViewportSize({ width: 1280, height: 720 });
  await paste(page, "散歩の歌", "https://youtu.be/pasted56789");
  await expectLayout();
  await add(page, 1, 11);
  const inHeader = page.getByRole("banner").locator("img");
  const inColumn = page.locator("img:not(header img)");
  await expect(inColumn).toBeVisible();
  const waiting = (await inColumn.boundingBox())!;
  expect(waiting.width).toBeCloseTo(waiting.height, 0);
  await expectLayout();

  await play(page);
  const frame = player(page, "toomawari01");
  await expect(frame).toBeVisible();
  await expect(inColumn).toHaveCount(0);
  await expect(inHeader).toBeVisible();
  await expectLayout();
  const video = (await frame.boundingBox())!;
  const { header, lyrics } = await boxes();
  expect(video.y).toBeCloseTo(header.height, 0);
  expect(video.x + video.width).toBeLessThanOrEqual(lyrics.x);

  await page
    .getByRole("heading", { level: 1 })
    .evaluate((title) => (title.textContent = "遠回りの帰り道".repeat(12)));
  await expectLayout();
});

test("without a sure match, the owner picks one once", async ({ page }) => {
  await showPlayer(page);
  await add(page, 2, 13);
  await play(page);

  await expect(
    page.getByRole("heading", { name: "Which video is this song?" }),
  ).toBeVisible();
  await expect(page.getByText("The song is 4:05 long")).toBeVisible();
  const offers = page.getByRole("button", { name: /^Play / });
  await expect(offers).toHaveCount(2);
  await page.getByRole("button", { name: /帰り道.*4:31/ }).click();
  await expect(player(page, "kaerimichi1")).toBeVisible();

  await page.reload();
  await play(page);
  await expect(player(page, "kaerimichi1")).toBeVisible();
});

test("a video that cannot be played makes way for another", async ({
  page,
}) => {
  await showPlayer(page, ["toomawari01"]);
  await add(page, 1, 11);
  await play(page);
  await expect(page.getByRole("button", { name: /^Play / })).toHaveCount(1);
  await page.getByRole("button", { name: /遠回り.*4:10/ }).click();
  await expect(player(page, "toomawari02")).toBeVisible();
});

test("says what to do when no video can be found", async ({ page }) => {
  await showPlayer(page);
  await paste(page, "散歩");
  await play(page);
  await expect(page.getByText(/No video by this artist/)).toBeVisible();

  await paste(page, "used up");
  await play(page);
  await expect(page.getByText(/100 searches a day/)).toBeVisible();

  // The link that came with a song still plays, and a removed one does not.
  await paste(page, "散歩の歌", "https://youtu.be/pasted56789");
  await play(page);
  await expect(player(page, "pasted56789")).toBeVisible();
  await paste(page, "散歩の続き", "https://youtu.be/removed6789");
  await play(page);
  await expect(page.getByText(/No video by this artist/)).toBeVisible();
});

test("a search is not repeated", async ({ page }) => {
  // The stand-in refuses every search for this song after the first two.
  await showPlayer(page);
  await paste(page, "一度だけ");
  const offer = page.getByRole("button", { name: /^(Play|Use) 一度だけ MV/ });
  await play(page);
  await expect(offer).toBeVisible();
  await page.reload();
  await play(page);
  await expect(offer).toBeVisible();

  await page.getByRole("link", { name: "Edit" }).click();
  await page.getByRole("button", { name: "Find other videos" }).click();
  await expect(offer).toBeVisible();
});

test("after the daily limit, YouTube's own search and a link still work", async ({
  page,
}) => {
  await showPlayer(page);
  await paste(page, "used up");
  await play(page);
  await expect(page.getByText(/100 searches a day/)).toBeVisible();
  const search = page.getByRole("link", { name: "Search YouTube" });
  const address =
    "https://www.youtube.com/results?search_query=used+up+%E9%A7%85%E5%89%8D%E5%90%88%E5%94%B1%E5%9B%A3";
  await expect(search).toHaveAttribute("href", address);

  await page.getByRole("link", { name: "Edit" }).click();
  await expect(page.getByLabel("Or paste a YouTube link")).toBeVisible();
  await expect(search).toHaveAttribute("href", address);
  await page
    .getByLabel("Or paste a YouTube link")
    .fill("https://youtu.be/pasted56789");
  await page.getByRole("button", { name: "Use this link" }).click();
  await expect(page.getByText(/^Saved/)).toBeVisible();
  await page.getByRole("link", { name: "used up" }).click();
  await play(page);
  await expect(player(page, "pasted56789")).toBeVisible();
});

test("the video can be changed on the Edit page", async ({ page }) => {
  await showPlayer(page);
  await add(page, 1, 11);
  await play(page);
  await expect(player(page, "toomawari01")).toBeVisible();

  await page.getByRole("link", { name: "Edit" }).click();
  await page.getByRole("button", { name: "Find other videos" }).click();
  await page.getByRole("button", { name: /^Use 夜道の会「遠回り」/ }).click();
  await expect(page.getByText(/^Saved/)).toBeVisible();
  const current = page.getByRole("link", { name: /current video/ });
  await expect(current).toHaveAttribute("href", /toomawari02$/);

  const link = page.getByLabel("Or paste a YouTube link");
  const use = page.getByRole("button", { name: "Use this link" });
  await link.fill("https://example.com/watch?v=pasted56789");
  await use.click();
  await expect(page.getByText(/not a YouTube video/)).toBeVisible();
  await link.fill("https://youtu.be/removed6789");
  await use.click();
  await expect(page.getByText(/cannot be played here/)).toBeVisible();
  await link.fill("https://youtu.be/pasted56789");
  await use.click();
  await expect(current).toHaveAttribute("href", /pasted56789$/);
});

test("a signed-out visitor cannot look for videos", async ({
  page,
  context,
}) => {
  await showPlayer(page);
  await add(page, 1, 11);
  await context.clearCookies();
  await play(page);
  await expect(page.locator("iframe")).toHaveCount(0);
  await expect(page.getByText(/did not answer|Sign in/).first()).toBeVisible();
});
