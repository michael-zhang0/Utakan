type Rgb = [number, number, number];

const white = "#ffffff";
const ink = "#15171c";
const paper = "#f5f6f6";
const darkPaper = "#16181d";
const readable = 4.5;
const mostColors = 3;

const toRgb = (color: string) =>
  [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16) / 255) as Rgb;
const toHex = (rgb: Rgb) =>
  `#${rgb
    .map((part) =>
      Math.round(Math.min(1, Math.max(0, part)) * 255)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;

/** Hue, saturation and lightness, each from 0 to 1. */
function toHsl([r, g, b]: Rgb): Rgb {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const range = max - min;
  const lightness = (max + min) / 2;
  if (range === 0) return [0, 0, lightness];
  const sector =
    max === r
      ? (g - b) / range + 6
      : max === g
        ? (b - r) / range + 2
        : (r - g) / range + 4;
  return [
    (sector / 6) % 1,
    range / (1 - Math.abs(2 * lightness - 1)),
    lightness,
  ];
}

function fromHsl([hue, saturation, lightness]: Rgb): Rgb {
  const reach = saturation * Math.min(lightness, 1 - lightness);
  return [0, 8, 4].map((start) => {
    const at = (start + hue * 12) % 12;
    return lightness - reach * Math.max(-1, Math.min(at - 3, 9 - at, 1));
  }) as Rgb;
}

/** How different two colors look, as WCAG measures it. Text needs 4.5. */
export function contrast(a: string, b: string) {
  const [dark, light] = [a, b]
    .map((color) => {
      const [r, g, blue] = toRgb(color).map((part) =>
        part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4,
      ) as Rgb;
      return 0.2126 * r + 0.7152 * g + 0.0722 * blue;
    })
    .sort((x, y) => x - y);
  return (light! + 0.05) / (dark! + 0.05);
}

/** Makes a color lighter or darker, only as far as needed. */
function shift(
  color: string,
  step: number,
  isEnough: (color: string) => boolean,
) {
  const [hue, saturation, lightness] = toHsl(toRgb(color));
  let shifted = color;
  for (let l = lightness; !isEnough(shifted) && l >= 0 && l <= 1; l += step) {
    shifted = toHex(fromHsl([hue, saturation, l]));
  }
  return shifted;
}

/** The colors that `globals.css` needs, made from one color of a cover. */
export function coverShades(color: string) {
  const canHoldText = (area: string) =>
    Math.max(contrast(area, white), contrast(area, ink)) >= readable;
  const cover = shift(color, -0.01, canHoldText);
  return {
    cover,
    onCover: contrast(cover, white) >= readable ? white : ink,
    onLight: shift(color, -0.01, (text) => contrast(text, paper) >= readable),
    onDark: shift(color, 0.01, (text) => contrast(text, darkPaper) >= readable),
  };
}

function areAlike(a: string, b: string) {
  const [hueA, , lightA] = toHsl(toRgb(a));
  const [hueB, , lightB] = toHsl(toRgb(b));
  const turn = Math.abs(hueA - hueB);
  return Math.min(turn, 1 - turn) < 0.09 && Math.abs(lightA - lightB) < 0.3;
}

/**
 * Up to three colors of a picture, the most common one first. Greys do not count, and a
 * nearly grey picture gives none. `pixels` has red, green and blue, one after the other.
 */
export function pickColors(pixels: Uint8Array) {
  const groups = new Map<string, { count: number; sum: Rgb }>();
  const all = pixels.length / 3;
  let colorful = 0;
  for (let at = 0; at < pixels.length; at += 3) {
    const rgb = [0, 1, 2].map((part) => pixels[at + part]! / 255) as Rgb;
    if (Math.max(...rgb) - Math.min(...rgb) <= 0.18) continue;
    colorful++;
    const name = rgb.map((part) => Math.floor(part * 10)).join();
    const group = groups.get(name) ?? { count: 0, sum: [0, 0, 0] };
    group.count++;
    rgb.forEach((part, index) => (group.sum[index]! += part));
    groups.set(name, group);
  }
  if (colorful < all * 0.12) return [];

  const colors: string[] = [];
  const byCount = [...groups.values()].sort((a, b) => b.count - a.count);
  for (const { count, sum } of byCount) {
    if (colors.length === mostColors || (colors[0] && count < all * 0.01))
      break;
    const color = toHex(sum.map((part) => part / count) as Rgb);
    if (!colors.some((other) => areAlike(other, color))) colors.push(color);
  }
  return colors;
}

const hues = [
  [0.045, "Red"],
  [0.11, "Orange"],
  [0.18, "Yellow"],
  [0.44, "Green"],
  [0.53, "Teal"],
  [0.69, "Blue"],
  [0.8, "Purple"],
  [0.94, "Pink"],
  [1, "Red"],
] as const;

export function colorName(color: string) {
  const [hue, , lightness] = toHsl(toRgb(color));
  const [, name] = hues.find(([end]) => hue <= end)!;
  if (lightness > 0.7) return `Light ${name.toLowerCase()}`;
  if (lightness < 0.25) return `Dark ${name.toLowerCase()}`;
  return name;
}
