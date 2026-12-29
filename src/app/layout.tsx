import type { Metadata, Viewport } from "next";
import { Shippori_Mincho, Zen_Kaku_Gothic_New } from "next/font/google";
import type { ReactNode } from "react";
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
  weight: "400",
  preload: false,
  variable: "--font-zen-kaku",
});

export const metadata: Metadata = {
  title: "Utakan",
  description: "Learn kanji from Japanese songs you love.",
};

export const viewport: Viewport = {
  themeColor: "#f5f6f6",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${shippori.variable} ${zenKaku.variable}`}>
      <body>{children}</body>
    </html>
  );
}
