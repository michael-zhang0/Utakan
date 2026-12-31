import type { ReactNode } from "react";

/** The page around a short form or message, with a cover beside or above it. */
export function Screen({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="min-h-dvh wide:grid wide:grid-cols-[42%_minmax(0,1fr)]">
      <header className="relative flex h-59 justify-between bg-cover px-5 pt-6 pb-6 text-on-cover wide:h-auto wide:p-12">
        <p className="self-end font-ja text-[34px] leading-none font-semibold wide:text-[min(6vw,16vh,96px)]">
          Utakan
        </p>
        <p
          lang="ja"
          className="font-ja text-[23px] leading-tight font-semibold tracking-wider [writing-mode:vertical-rl] wide:absolute wide:top-12 wide:right-12 wide:text-[min(3vw,6vh,48px)]"
        >
          歌で漢字を
          <br />
          覚える
        </p>
      </header>
      <main className="px-5 pt-7 pb-10 text-pretty wide:w-full wide:max-w-lg wide:place-self-center wide:px-10 wide:py-6">
        <h1 className="font-ja text-[34px] leading-tight font-semibold text-balance wide:text-[40px]">
          {title}
        </h1>
        {children}
      </main>
    </div>
  );
}
