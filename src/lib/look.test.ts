import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { defaultLook, lookFromCookie, lookToCookie, themes } from "./look";

const css = readFileSync("src/app/globals.css", "utf8");

/** The two colors of `light-dark(one, other)`, or the same one twice. */
function colorPair(name: string, within = css) {
  const value = new RegExp(`--${name}:\\s*([^;]+);`).exec(within)?.[1];
  const colors = value?.match(/#[0-9a-f]{6}/g);
  if (!colors) throw new Error(`globals.css has no color for --${name}`);
  return { light: colors[0]!, dark: colors[1] ?? colors[0]! };
}

function themeColor(theme: string, name: string) {
  const block = new RegExp(`\\[data-theme="${theme}"\\][^{]*{([^}]+)}`).exec(
    css,
  )?.[1];
  if (!block) throw new Error(`globals.css has no theme ${theme}`);
  return colorPair(name, block).light;
}

/** How far apart two colors are, from 1 to 21, as defined by WCAG. */
function contrast(one: string, other: string) {
  const [dark, light] = [one, other]
    .map((color) => {
      const [r, g, b] = [1, 3, 5].map((start) => {
        const part = parseInt(color.slice(start, start + 2), 16) / 255;
        return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
    })
    .sort((a, b) => a - b);
  return (light! + 0.05) / (dark! + 0.05);
}

const readable = 4.5;

test("there are ten themes", () => {
  expect(new Set(themes).size).toBe(10);
});

test.each(themes)("text is readable in the %s theme", (theme) => {
  const paper = colorPair("paper");
  const cover = themeColor(theme, "cover");

  expect(
    contrast(cover, colorPair("on-cover").light),
    "on a filled area",
  ).toBeGreaterThanOrEqual(readable);
  expect(
    contrast(themeColor(theme, "cover-deep"), paper.light),
    "colored text, light",
  ).toBeGreaterThanOrEqual(readable);
  expect(
    contrast(cover, paper.dark),
    "colored text, dark",
  ).toBeGreaterThanOrEqual(readable);
});

test.each([
  ["ink", "paper"],
  ["ink-soft", "paper"],
  ["on-bar", "bar"],
  ["on-bubble", "bubble"],
])("%s is readable on %s, light and dark", (text, background) => {
  for (const mode of ["light", "dark"] as const) {
    expect(
      contrast(colorPair(text)[mode], colorPair(background)[mode]),
      mode,
    ).toBeGreaterThanOrEqual(readable);
  }
});

test("a new device is blue and follows its own dark mode", () => {
  expect(lookFromCookie(undefined)).toEqual({ theme: "blue", dark: true });
});

test("a saved look is read back the same", () => {
  for (const theme of themes) {
    for (const dark of [true, false]) {
      expect(lookFromCookie(lookToCookie({ theme, dark }))).toEqual({
        theme,
        dark,
      });
    }
  }
});

test.each(["", "beige", "beige.light", "mint.sideways", "toString", "mint"])(
  "the broken cookie %j gives the look of a new device",
  (cookie) => {
    expect(lookFromCookie(cookie)).toEqual(defaultLook);
  },
);
