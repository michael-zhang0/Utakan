import type { ReactNode } from "react";

/**
 * The page around Songs, Learn, Known and Settings. On a computer the panel is one third
 * wide, so that its edge falls between the first two buttons of `MainNav`.
 */
export function MainPage({
  title,
  above,
  beside,
  children,
}: {
  title: string;
  /** Shown over the title on a phone. */
  above?: ReactNode;
  /** Shown next to the title on a phone. */
  beside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="min-h-dvh wide:grid wide:grid-cols-[calc(100%/3)_minmax(0,1fr)]">
      <header className="px-5 pt-7 wide:bg-cover wide:px-5 wide:text-on-cover">
        {above}
        <div className="flex items-start justify-between gap-4">
          <h1 className="font-ja text-[40px] leading-tight font-semibold text-balance wide:text-[clamp(60px,6.2vw,120px)]">
            {title}
          </h1>
          {beside}
        </div>
      </header>
      <main className="px-5 pt-5 pb-30 wide:px-5 wide:pt-28 wide:text-[clamp(18px,1.45vw,26px)]">
        {children}
      </main>
    </div>
  );
}
