import "server-only";
import sharp from "sharp";
import { coverAt } from "@/lib/cover";
import { pickColors } from "@/lib/cover-color";

const largest = 2_000_000;

/**
 * The colors of a cover, or none if it cannot be read. The picture is only looked at and
 * never kept, because Deezer does not allow that. `cover` must come from `music.ts`,
 * which only lets addresses of Deezer's pictures through.
 */
export async function readColors(cover: string | null) {
  if (!cover) return [];
  try {
    const response = await fetch(coverAt(cover, 250), {
      signal: AbortSignal.timeout(5000),
      // A redirect could lead anywhere.
      redirect: "error",
      cache: "no-store",
    });
    if (!response.ok) return [];
    const picture = await response.arrayBuffer();
    if (picture.byteLength > largest) return [];
    const pixels = await sharp(picture, { limitInputPixels: 1_000_000 })
      .resize(64, 64, { fit: "fill" })
      .flatten()
      .toColorspace("srgb")
      .raw()
      .toBuffer({ resolveWithObject: true });
    return pixels.info.channels === 3 ? pickColors(pixels.data) : [];
  } catch {
    return [];
  }
}
