import type { CSSProperties, ReactNode } from "react";

/**
 * The page around everything the owner sees after signing in, with the title in a header
 * on the theme color.
 */
export function MainPage({
  title,
  above,
  cover,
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
  return (
    <div
      style={style}
      // `contents` lets `MainLayout` put the tabs between the header and the page.
      className={`min-h-dvh ${twoColumns ? "wide:grid wide:grid-cols-[calc(100%/3)_minmax(0,1fr)]" : "wide:contents"}`}
    >
      <header
        className={`bg-cover px-5 pt-7 pb-6 text-on-cover ${twoColumns ? "" : "wide:order-first wide:flex wide:items-end wide:justify-between wide:gap-12 wide:px-10"}`}
      >
        <div className={twoColumns ? "wide:sticky wide:top-7" : "min-w-0"}>
          {above}
          <div
            className={twoColumns ? "" : "wide:flex wide:items-end wide:gap-8"}
          >
            {cover}
            <div className="min-w-0">
              <div className="flex items-start justify-between gap-4">
                <h1 className="min-w-0 font-ja text-[40px] leading-tight font-semibold text-balance wrap-anywhere wide:text-[clamp(60px,6.2vw,120px)]">
                  {title}
                </h1>
                {beside}
              </div>
              {below}
            </div>
          </div>
        </div>
        {aside && <div className="wide:w-[45%] wide:shrink-0">{aside}</div>}
      </header>
      <main
        className={`px-5 pt-5 pb-30 wide:text-[clamp(18px,1.45vw,26px)] ${twoColumns ? "" : "wide:px-10 wide:pt-7 wide:pb-10"}`}
      >
        {children}
      </main>
    </div>
  );
}
