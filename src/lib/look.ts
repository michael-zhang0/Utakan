/** The names of the color themes. Their colors are in `src/app/globals.css`. */
export const themes = [
  "blue",
  "sky",
  "mint",
  "green",
  "olive",
  "yellow",
  "orange",
  "coral",
  "pink",
  "purple",
] as const;

export type Theme = (typeof themes)[number];

/** `dark` means that the page follows the device's own dark mode. */
export type Look = { theme: Theme; dark: boolean };

export const defaultLook: Look = { theme: "blue", dark: true };

export function lookToCookie({ theme, dark }: Look) {
  return `${theme}.${dark ? "device" : "light"}`;
}

/** Anything but a look that `lookToCookie` wrote gives the default. */
export function lookFromCookie(cookie: string | undefined): Look {
  for (const theme of themes) {
    for (const dark of [true, false]) {
      if (cookie === lookToCookie({ theme, dark })) return { theme, dark };
    }
  }
  return defaultLook;
}
