import type { ReactNode } from "react";

/** The page around a short form or message, with a cover above it. */
export function Screen({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div data-screen className="min-h-dvh">
      <header className="flex h-59 justify-between bg-cover px-5 pt-6 pb-6 text-on-cover wide:h-auto wide:items-end wide:px-10 wide:py-4">
        <p className="self-end font-ja text-[34px] leading-none font-semibold wide:text-[clamp(48px,4.6vw,90px)]">
          Utakan
        </p>
        <p
          lang="ja"
          className="font-ja text-[23px] leading-tight font-semibold tracking-wider [writing-mode:vertical-rl] wide:text-[26px] wide:[writing-mode:horizontal-tb]"
        >
          歌で漢字を
          <br className="wide:hidden" />
          覚える
        </p>
      </header>
      <main className="px-5 pt-7 pb-10 text-pretty wide:mx-auto wide:max-w-lg wide:px-10 wide:py-4">
        <h1 className="font-ja text-[34px] leading-tight font-semibold text-balance wide:text-[32px]">
          {title}
        </h1>
        {children}
      </main>
    </div>
  );
}
