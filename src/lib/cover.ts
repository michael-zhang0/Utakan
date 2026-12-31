import type { CSSProperties } from "react";
import { coverShades } from "./cover-color";

/** Deezer has every cover in any size, and the size is part of its link. */
export const coverAt = (cover: string, size: 250 | 500) =>
  cover.replace(/\/\d+x\d+/, `/${size}x${size}`);

/** Turns everything inside into a color from the cover. Null keeps the app's color. */
export function coverStyle(color: string | null): CSSProperties | undefined {
  if (!color) return undefined;
  const { cover, onCover, onLight, onDark } = coverShades(color);
  return {
    "--cover": cover,
    "--on-cover": onCover,
    "--cover-text": `light-dark(${onLight}, ${onDark})`,
  } as CSSProperties;
}
