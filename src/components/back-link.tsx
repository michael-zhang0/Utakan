import Link from "next/link";
import type { ReactNode } from "react";

/** For the `above` part of `MainPage`. */
export function BackLink({
  href,
  className = "wide:min-h-12 wide:max-w-[28vw] wide:shrink-0 wide:rounded-full wide:border-[1.5px] wide:border-on-cover wide:pr-6.5 wide:pl-5 wide:text-xl wide:font-bold",
  children,
}: {
  href: string;
  /** How it looks on a computer. By default it is a button. */
  className?: string;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      className={`inline-flex min-h-11 max-w-full items-center gap-2 focus-visible:outline-on-cover ${className}`}
    >
      <svg
        width="10"
        height="16"
        viewBox="0 0 10 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        className="shrink-0"
        aria-hidden
      >
        <path d="M9 1 L2 8 L9 15" />
      </svg>
      {children}
    </Link>
  );
}
