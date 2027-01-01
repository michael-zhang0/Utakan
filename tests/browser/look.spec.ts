import { expect, test, type Page } from "@playwright/test";
import {
  createAccount,
  expectSignedIn,
  expectSignInPage,
  signIn,
  startFresh,
  showCovers,
} from "./helpers";

const paper = { light: "rgb(245, 246, 246)", dark: "rgb(22, 24, 29)" };
const mint = "rgb(147, 211, 203)";
const blue = "rgb(159, 184, 242)";

const expectPaper = (page: Page, mode: keyof typeof paper) =>
  expect(page.locator("body")).toHaveCSS("background-color", paper[mode]);
const expectPanel = (page: Page, color: string) =>
  expect(page.getByRole("banner")).toHaveCSS("background-color", color);

/** Waits until the server has answered, so that a reload shows what was saved. */
async function clickAndSave(
  page: Page,
  role: "button" | "switch",
  name: string,
) {
  const saved = page.waitForResponse(
    (response) => response.request().method() === "POST",
  );
  await page.getByRole(role, { name }).click();
  await (await saved).finished();
}

test.beforeEach(async () => {
  await startFresh();
  await createAccount();
});

test("a color is still there after a reload and after signing out", async ({
  page,
}) => {
  await signIn(page);
  await expectSignedIn(page);
  await page.goto("/settings");
  await clickAndSave(page, "button", "Mint");
  await expect(page.getByRole("button", { name: "Mint" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );

  await page.reload();
  await expect(page.getByRole("button", { name: "Mint" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  // Already in the page that the server sends, so no other color flashes first.
  expect(await (await page.request.get("/settings")).text()).toMatch(
    /<html[^>]*data-theme="mint"/,
  );

  await page.getByRole("button", { name: "Sign out" }).click();
  await expectSignInPage(page);
  await expectPanel(page, mint);
});

test("dark mode follows the device until it is turned off", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await signIn(page);
  await expectSignedIn(page);
  await expectPaper(page, "dark");
  await page.emulateMedia({ colorScheme: "light" });
  await expectPaper(page, "light");

  await page.goto("/settings");
  await page.emulateMedia({ colorScheme: "dark" });
  await clickAndSave(page, "switch", "Dark mode");
  await expectPaper(page, "light");
  await page.reload();
  await expectPaper(page, "light");
  await expect(page.getByRole("switch", { name: "Dark mode" })).toHaveAttribute(
    "aria-checked",
    "false",
  );
});

test("a look that could not be saved goes back and says so", async ({
  page,
}) => {
  await signIn(page);
  await expectSignedIn(page);
  await page.goto("/settings");
  await page.route("/settings", (route) =>
    route.request().method() === "POST" ? route.abort() : route.continue(),
  );

  await page.getByRole("button", { name: "Mint" }).click();

  await expect(page.getByText(/could not be saved/)).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "blue");
  await expect(page.getByRole("button", { name: "Blue" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

test("someone who is signed out cannot change the look", async ({
  page,
  context,
}) => {
  await signIn(page);
  await expectSignedIn(page);
  await page.goto("/settings");
  await context.clearCookies();

  await page.getByRole("button", { name: "Mint" }).click();

  await expect(page.getByText(/could not be saved/)).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "blue");
  await page.reload();
  await expectSignInPage(page);
  expect(await context.cookies()).toHaveLength(0);
});

test("an edited look cookie gives the look of a new device", async ({
  page,
  context,
}) => {
  await context.addCookies([
    {
      name: "utakan-look",
      value: 'beige"><script>.light',
      domain: "localhost",
      path: "/",
    },
  ]);
  await page.goto("/sign-in");

  await expectPanel(page, blue);
  await expect(page.locator("html")).toHaveAttribute("data-theme", "blue");
});

test("the navigation opens each page, on a phone and on a computer", async ({
  page,
}) => {
  await signIn(page);
  await expectSignedIn(page);
  const titles = {
    Learn: "Learn",
    Known: "Words you know",
    Settings: "Settings",
    Songs: "Songs",
  };
  for (const [width, names] of [
    [390, ["Learn", "Known", "Songs"]],
    [1280, ["Learn", "Known", "Settings", "Songs"]],
  ] as const) {
    await page.setViewportSize({ width, height: 844 });
    for (const name of names) {
      const link = page
        .getByRole("navigation", { name: "Main" })
        .getByRole("link", { name });
      await link.click();
      await expect(link).toHaveAttribute("aria-current", "page");
      await expect(
        page.getByRole("heading", { level: 1, name: titles[name] }),
      ).toBeVisible();
    }
  }
});

test("Settings opens from Songs on a phone, and leads back", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await signIn(page);
  await expectSignedIn(page);

  await page.getByRole("link", { name: "Settings" }).click();
  await expect(page.getByRole("heading", { name: "Settings" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Main" })).toBeHidden();
  await page.getByRole("link", { name: "Songs" }).click();
  await expectSignedIn(page);
});

test("on a computer the header is across the top of every page", async ({
  page,
}) => {
  await page.goto("/sign-in");
  const expectHeader = async (path: string) => {
    const header = (await page.getByRole("banner").boundingBox())!;
    expect(header, path).toMatchObject({ x: 0, y: 0, width: 1280 });
    expect(header.height, path).toBeLessThan(300);
  };
  await expectHeader("/sign-in");

  await signIn(page);
  await expectSignedIn(page);
  for (const path of [
    "/",
    "/learn",
    "/known",
    "/settings",
    "/songs/add",
    "/songs/paste",
  ]) {
    await page.goto(path);
    await expectHeader(path);
  }
});

test("on a computer the tabs sit under the title and stay when scrolling", async ({
  page,
}) => {
  await signIn(page);
  await expectSignedIn(page);
  await page.setViewportSize({ width: 1280, height: 300 });
  await page.goto("/settings");
  const tabs = page.getByRole("navigation", { name: "Main" });
  const top = async () => (await tabs.boundingBox())!.y;

  const header = (await page.getByRole("banner").boundingBox())!;
  const main = (await page.getByRole("main").boundingBox())!;
  expect(await top()).toBeCloseTo(header.height, 0);
  expect(main.y).toBeGreaterThan(header.height);
  await expect(tabs).toHaveCSS("background-color", blue);

  await page.mouse.move(600, 250);
  await page.mouse.wheel(0, 1000);
  await expect.poll(top).toBe(0);
});

test("on a computer the header and tabs take at most a quarter of the height", async ({
  page,
}) => {
  await showCovers(page);
  await signIn(page);
  await expectSignedIn(page);
  const expectShort = async () => {
    for (const height of [600, 720, 1080]) {
      await page.setViewportSize({ width: 1280, height });
      const main = (await page.getByRole("main").boundingBox())!;
      expect(main.y, `${page.url()} at ${height}`).toBeLessThanOrEqual(
        height / 4,
      );
    }
  };
  for (const path of [
    "/",
    "/learn",
    "/known",
    "/settings",
    "/songs/add",
    "/songs/paste",
  ]) {
    await page.goto(path);
    await expectShort();
  }

  await page.goto("/songs/add/check?q=夜道&track=1&lyrics=11");
  await expectShort();
  await page.getByRole("button", { name: "Add to my songs" }).click();
  await page.getByRole("link", { name: "Edit" }).click();
  await expect(page.getByRole("heading", { name: "Edit song" })).toBeVisible();
  await expectShort();

  await page.goto("/songs/add/check?q=夜道&track=1&lyrics=11");
  await page
    .getByRole("heading", { level: 1 })
    .evaluate((title) => (title.textContent = "遠回りの帰り道".repeat(12)));
  await expectShort();
});

test("on a computer Settings is a tab like the others, on the right", async ({
  page,
}) => {
  await signIn(page);
  await expectSignedIn(page);
  await page.goto("/settings");
  const tab = (name: string) =>
    page
      .getByRole("navigation", { name: "Main" })
      .getByRole("link", { name, exact: true });
  await expect(tab("Settings")).toHaveText("Settings");

  const title = page.getByRole("heading", { level: 1 });
  expect((await title.boundingBox())!.x).toBe(40);
  const known = (await tab("Known").boundingBox())!;
  const settings = (await tab("Settings").boundingBox())!;
  expect(settings).toMatchObject({
    y: known.y,
    width: known.width,
    height: known.height,
  });
  expect(settings.x + settings.width).toBeCloseTo(1280 - 40, 0);
});

test("on a phone the theme color is behind the title of every page", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await signIn(page);
  await expectSignedIn(page);

  for (const path of ["/", "/learn", "/known", "/settings"]) {
    await page.goto(path);
    await expectPanel(page, blue);
    const panel = await page.getByRole("banner").boundingBox();
    expect(panel, path).toMatchObject({ x: 0, y: 0, width: 390 });
  }
});

// Safari fills what shows above a pulled-down page with the color of `body`.
test("on a phone the color above the header is the header's own", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await showCovers(page);
  const above = (color: string) =>
    expect(page.locator("body")).toHaveCSS("background-color", color);
  const expectPaperAt = async (y: number, color: string) => {
    const shot = await page.screenshot({
      clip: { x: 2, y, width: 1, height: 1 },
    });
    const seen = await page.evaluate(async (data) => {
      const image = new Image();
      image.src = `data:image/png;base64,${data}`;
      await image.decode();
      const canvas = document.createElement("canvas").getContext("2d")!;
      canvas.drawImage(image, 0, 0);
      return canvas.getImageData(0, 0, 1, 1).data.slice(0, 3).join(", ");
    }, shot.toString("base64"));
    expect(`rgb(${seen})`).toBe(color);
  };
  await page.goto("/sign-in");
  await above(blue);
  await expectPaperAt(843, paper.light);

  await signIn(page);
  await expectSignedIn(page);
  await page.goto("/settings");
  await clickAndSave(page, "button", "Mint");
  await above(mint);
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/known");
  await above(mint);
  await expectPaperAt(600, paper.dark);
  await expectPaperAt(843, paper.dark);

  await page.goto("/songs/add/check?q=夜道&track=1&lyrics=11");
  await page.getByRole("button", { name: "Add to my songs" }).click();
  await page.getByRole("link", { name: "Edit" }).click();
  const header = page.getByRole("banner");
  await expect(page.getByRole("heading", { name: "Edit song" })).toBeVisible();
  const cover = await header.evaluate(
    (element) => getComputedStyle(element).backgroundColor,
  );
  expect(cover).not.toBe(mint);
  await above(cover);
  await page.getByRole("button", { name: /yellow/i }).click();
  await expect(header).not.toHaveCSS("background-color", cover);
  await above(
    await header.evaluate(
      (element) => getComputedStyle(element).backgroundColor,
    ),
  );

  await page.goto("/");
  await above(mint);
  await page.setViewportSize({ width: 1280, height: 720 });
  await expectPaper(page, "dark");
});
