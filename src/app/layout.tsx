import type { Metadata, Viewport } from "next";
import { Shippori_Mincho, Zen_Kaku_Gothic_New } from "next/font/google";
import type { ReactNode } from "react";
import { readLook } from "@/server/look";
import "./globals.css";

// Next.js downloads the fonts at build time and serves them itself, so visitors'
// browsers never contact Google. Preload is off because Japanese fonts are split into
// many small files and a page needs only some of them.
const shippori = Shippori_Mincho({
  weight: "600",
  preload: false,
  variable: "--font-shippori",
});

const zenKaku = Zen_Kaku_Gothic_New({
  weight: ["400", "700"],
  preload: false,
  variable: "--font-zen-kaku",
});

export const metadata: Metadata = {
  title: "Utakan",
  description: "Learn kanji from Japanese songs you love.",
};

/** Colors the browser's own bars like the paper in `globals.css`. */
export async function generateViewport(): Promise<Viewport> {
  const { dark } = await readLook();
  return {
    themeColor: dark
      ? [
          { media: "(prefers-color-scheme: light)", color: "#f5f6f6" },
          { media: "(prefers-color-scheme: dark)", color: "#16181d" },
        ]
      : "#f5f6f6",
  };
}

export default async function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  const { theme, dark } = await readLook();
  return (
    <html
      lang="en"
      data-theme={theme}
      data-dark={dark ? "device" : "off"}
      className={`${shippori.variable} ${zenKaku.variable}`}
    >
      <body>{children}</body>
    </html>
  );
}
