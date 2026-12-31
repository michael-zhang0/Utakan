import { expect, test } from "vitest";
import { colorName, contrast, coverShades, pickColors } from "./cover-color";

const paper = "#f5f6f6";
const darkPaper = "#16181d";

/** Pixels as red, green and blue, one after the other. */
const pixels = (...areas: [number, [number, number, number]][]) =>
  Uint8Array.from(
    areas.flatMap(([count, color]) => Array(count).fill(color).flat()),
  );

test("the most common color that is not grey comes first", () => {
  const colors = pickColors(
    pixels(
      [500, [30, 30, 32]],
      [300, [33, 64, 196]],
      [100, [255, 224, 138]],
      [60, [232, 67, 46]],
    ),
  );
  expect(colors).toEqual(["#2140c4", "#ffe08a", "#e8432e"]);
});

test("shades of one color are offered once, and specks not at all", () => {
  const colors = pickColors(
    pixels(
      [500, [33, 64, 196]],
      [300, [38, 72, 205]],
      [5, [232, 67, 46]],
      [195, [240, 240, 240]],
    ),
  );
  expect(colors).toHaveLength(1);
});

test("a nearly grey cover gives no color", () => {
  expect(pickColors(pixels([900, [90, 92, 95]], [100, [200, 30, 30]]))).toEqual(
    [],
  );
  expect(pickColors(new Uint8Array())).toEqual([]);
});

test("text stays readable on and in any color, in light and dark", () => {
  const steps = [0, 36, 73, 109, 146, 182, 219, 255];
  for (const r of steps) {
    for (const g of steps) {
      for (const b of steps) {
        const color = `#${[r, g, b].map((part) => part.toString(16).padStart(2, "0")).join("")}`;
        const { cover, onCover, onLight, onDark } = coverShades(color);
        expect(contrast(cover, onCover), color).toBeGreaterThanOrEqual(4.5);
        expect(contrast(onLight, paper), color).toBeGreaterThanOrEqual(4.5);
        expect(contrast(onDark, darkPaper), color).toBeGreaterThanOrEqual(4.5);
      }
    }
  }
});

test("colors have names, for people who cannot see them", () => {
  expect(colorName("#2140c4")).toBe("Blue");
  expect(colorName("#ffe08a")).toBe("Light yellow");
  expect(colorName("#e8432e")).toBe("Red");
  expect(colorName("#123f1a")).toBe("Dark green");
});
