import type { ReactNode } from "react";

const panel = "wide:grid wide:grid-cols-[calc(100%/3)_minmax(0,1fr)]";
const layouts = {
  /** Leaves room for the Settings button of `MainNav`. */
  mainPage: { page: panel, main: "wide:pt-28" },
  subpage: { page: panel, main: "" },
  fullWidth: { page: "", main: "" },
};

/**
 * The page around everything the owner sees after signing in. The title is on the theme
 * color, above the page on a phone. On a computer it is in a panel one third wide, so
 * that its edge falls between the first two buttons of `MainNav`, or above a page that
 * needs the whole width.
 */
export function MainPage({
  title,
  above,
  beside,
  below,
  onComputer = "mainPage",
  children,
}: {
  title: ReactNode;
  above?: ReactNode;
  /** Shown next to the title on a phone. */
  beside?: ReactNode;
  below?: ReactNode;
  onComputer?: keyof typeof layouts;
  children: ReactNode;
}) {
  const layout = layouts[onComputer];
  return (
    <div className={`min-h-dvh ${layout.page}`}>
      <header className="bg-cover px-5 pt-7 pb-6 text-on-cover">
        <div className="wide:sticky wide:top-7">
          {above}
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
        className={`px-5 pt-5 pb-30 wide:text-[clamp(18px,1.45vw,26px)] ${layout.main}`}
      >
        {children}
      </main>
    </div>
  );
}
