import type { CSSProperties, ReactNode } from "react";

/**
 * The page around everything the owner sees after signing in. The title is on the theme
 * color, above the page on a phone. On a computer it is in a panel one third wide, so
 * that its edge falls between the first two buttons of `MainNav`.
 */
export function MainPage({
  title,
  above,
  cover,
  beside,
  below,
  style,
  roomForSettings = false,
  children,
}: {
  title: ReactNode;
  above?: ReactNode;
  /** A song's picture, above its title. */
  cover?: ReactNode;
  /** Shown next to the title on a phone. */
  beside?: ReactNode;
  below?: ReactNode;
  /** Changes the colors of the page, see `coverStyle`. */
  style?: CSSProperties;
  /** Keeps the content below the Settings button that `MainNav` shows on a computer. */
  roomForSettings?: boolean;
  children: ReactNode;
}) {
  return (
    <div
      style={style}
      className="min-h-dvh wide:grid wide:grid-cols-[calc(100%/3)_minmax(0,1fr)]"
    >
      <header className="bg-cover px-5 pt-7 pb-6 text-on-cover">
        <div className="wide:sticky wide:top-7">
          {above}
          {cover}
          <div className="flex items-start justify-between gap-4">
            <h1 className="min-w-0 font-ja text-[40px] leading-tight font-semibold text-balance wrap-anywhere wide:text-[clamp(60px,6.2vw,120px)]">
              {title}
            </h1>
            {beside}
          </div>
          {below}
        </div>
      </header>
      <main
        className={`px-5 pt-5 pb-30 wide:text-[clamp(18px,1.45vw,26px)] ${roomForSettings ? "wide:pt-28" : ""}`}
      >
        {children}
      </main>
    </div>
  );
}
