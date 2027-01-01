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
  twoColumns = false,
  children,
}: {
  title: ReactNode;
  above?: ReactNode;
  /** A song's picture, above its title on a phone and next to it on a computer. */
  cover?: ReactNode;
  /** A video. With two columns only: stays at the top while the page scrolls. */
  player?: ReactNode;
  /** Shown next to the title on a phone. */
  beside?: ReactNode;
  below?: ReactNode;
  /** Below the title on a phone, at the right end of the header on a computer. */
  aside?: ReactNode;
  /** Changes the colors of the page, see `coverStyle`. */
  style?: CSSProperties;
  /** On a computer, puts the header in a column on the left instead of on top. */
  twoColumns?: boolean;
  children: ReactNode;
}) {
  const titleSize = twoColumns
    ? "wide:text-[clamp(60px,6.2vw,120px)]"
    : below
      ? "wide:line-clamp-2 wide:text-[clamp(26px,min(4.5vw,5.5dvh),64px)]"
      : "wide:text-[clamp(36px,min(6.2vw,8dvh),110px)]";

  // With the tabs, a header on top takes at most a quarter of the window's height.
  const header = (
    <header
      className={`bg-cover px-5 pt-7 pb-6 text-on-cover ${twoColumns ? "" : "wide:order-first wide:flex wide:items-center wide:justify-between wide:gap-10 wide:px-10 wide:pt-[2.5dvh] wide:pb-[2dvh]"}`}
    >
      <div
        className={
          twoColumns
            ? undefined
            : "min-w-0 wide:flex wide:items-center wide:gap-7"
        }
      >
        {above && (
          <div className={twoColumns ? "wide:mb-4" : "wide:contents"}>
            {above}
          </div>
        )}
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
      {aside && <div className="wide:w-[38%] wide:shrink-0">{aside}</div>}
    </header>
  );

  return (
    <div
      style={style}
      // `contents` lets `MainLayout` put the tabs between the header and the page.
      className={`min-h-dvh ${twoColumns ? "wide:grid wide:grid-cols-[calc(100%/3)_minmax(0,1fr)]" : "wide:contents"}`}
    >
      {/* Takes the page's color to `body`, which shows above a pulled-down page. */}
      {style && "--cover" in style && (
        <style>{`:root { --above: ${style["--cover"]} }`}</style>
      )}
      {twoColumns ? (
        // `contents` lets the player stay at the top of the whole page on a phone. On a
        // computer, it stays in the left column together with the title.
        <div className="contents wide:block wide:bg-cover">
          <div className="contents wide:sticky wide:top-0 wide:block">
            {player}
            {header}
          </div>
        </div>
      ) : (
        header
      )}
      <main
        className={`px-5 pt-5 pb-30 wide:text-[clamp(18px,1.45vw,26px)] ${twoColumns ? "" : "wide:px-10 wide:pt-7 wide:pb-10"}`}
      >
        {children}
      </main>
    </div>
  );
}
