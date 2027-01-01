import type { CSSProperties, ReactNode } from "react";

/**
 * The page around everything the owner sees after signing in, with the title in a header
 * on the theme color.
 */
export function MainPage({
  title,
  above,
  cover,
  player,
  beside,
  below,
  aside,
  style,
  children,
}: {
  title: ReactNode;
  above?: ReactNode;
  /** A song's picture, above its title on a phone and next to it on a computer. */
  cover?: ReactNode;
  /**
   * A video. It stays at the top while the page scrolls, on a computer in a column of its
   * own, left of the page.
   */
  player?: ReactNode;
  /** Shown next to the title on a phone. */
  beside?: ReactNode;
  below?: ReactNode;
  /** Below the title on a phone, at the right end of the header on a computer. */
  aside?: ReactNode;
  /** Changes the colors of the page, see `coverStyle`. */
  style?: CSSProperties;
  children: ReactNode;
}) {
  const titleSize = below
    ? "wide:line-clamp-2 wide:text-[clamp(26px,min(4.5vw,6.2dvh),72px)]"
    : "wide:text-[clamp(36px,min(6.2vw,8dvh),110px)]";

  return (
    <div
      style={style}
      // `contents` lets `MainLayout` put the tabs between the header and the page.
      className={`min-h-dvh ${player ? "wide:grid wide:grid-cols-[36%_minmax(0,1fr)] wide:grid-rows-[auto_1fr]" : "wide:contents"}`}
    >
      {/* Takes the page's color to `body`, which shows above a pulled-down page. */}
      {style && "--cover" in style && (
        <style>{`:root { --above: ${style["--cover"]} }`}</style>
      )}
      {player && (
        // `contents` lets the player stay at the top of the whole page on a phone.
        <div className="contents wide:col-start-1 wide:row-start-2 wide:block wide:border-r wide:border-line">
          <div className="contents wide:sticky wide:top-0 wide:block">
            {player}
          </div>
        </div>
      )}
      {/* With the tabs, a header on top takes at most a quarter of the window's height. */}
      <header
        className={`bg-cover px-5 pt-7 pb-6 text-on-cover wide:flex wide:items-center wide:justify-between wide:gap-10 wide:px-10 wide:pt-[2.5dvh] wide:pb-[2dvh] ${player ? "wide:col-span-2 wide:row-start-1" : "wide:order-first"}`}
      >
        <div className="min-w-0 wide:flex wide:items-center wide:gap-7">
          {above && <div className="wide:contents">{above}</div>}
          {cover}
          <div className="min-w-0">
            <div className="flex items-start justify-between gap-4">
              <h1
                className={`min-w-0 font-ja text-[40px] leading-tight font-semibold text-balance wrap-anywhere ${titleSize}`}
              >
                {title}
              </h1>
              {beside}
            </div>
            {below}
          </div>
        </div>
        {aside}
      </header>
      <main
        className={`px-5 pt-5 pb-30 wide:pr-10 wide:pb-10 wide:text-[clamp(18px,1.45vw,26px)] ${player ? "wide:col-start-2 wide:pl-6" : "wide:pt-7 wide:pl-10"}`}
      >
        {children}
      </main>
    </div>
  );
}
