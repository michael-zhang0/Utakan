import { expect, test } from "@playwright/test";

const widths = [
  { name: "narrowest phone", width: 320, height: 568 },
  { name: "common phone", width: 390, height: 844 },
  { name: "computer", width: 1280, height: 800 },
];

for (const { name, width, height } of widths) {
  test(`home page fits a ${name} (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/");

    await expect(
      page.getByRole("heading", { level: 1, name: "Utakan" }),
    ).toBeVisible();
    const pageWidth = await page.evaluate(
      () => document.documentElement.scrollWidth,
    );
    expect(pageWidth).toBeLessThanOrEqual(width);
  });
}

test("Japanese text uses the booklet font at weight 600", async ({ page }) => {
  await page.goto("/");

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
