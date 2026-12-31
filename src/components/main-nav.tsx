"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const pages = [
  { href: "/", name: "Songs" },
  { href: "/learn", name: "Learn" },
  { href: "/known", name: "Known" },
];

const button =
  "wide:min-h-15 wide:rounded-full wide:border-[1.5px] wide:border-ink wide:text-[clamp(20px,1.6vw,28px)] wide:font-bold";
const buttonColors = (isCurrent: boolean) =>
  isCurrent ? "wide:bg-ink wide:text-paper" : "wide:bg-paper wide:text-ink";

/**
 * On a phone, a pill with a bubble that slides to the current page. On a computer, three
 * buttons that each fill a third of the width, and Settings in the top right corner. A
 * phone opens Settings from Songs instead.
 */
export function MainNav() {
  const pathname = usePathname();
  // The bubble moves on tap, before the next page has arrived.
  const [tapped, setTapped] = useState({ on: pathname, href: pathname });
  if (tapped.on !== pathname) setTapped({ on: pathname, href: pathname });
  const bubble = Math.max(
    0,
    pages.findIndex(({ href }) => href === tapped.href),
  );

  return (
    <nav
      aria-label="Main"
      className={`fixed bottom-4.5 left-1/2 z-10 grid h-16 w-[min(350px,calc(100%-40px))] -translate-x-1/2 grid-cols-3 rounded-full bg-bar p-1.5 wide:pointer-events-none wide:bottom-5 wide:left-0 wide:h-auto wide:w-full wide:translate-none wide:bg-transparent wide:p-0 ${pathname === "/settings" ? "max-wide:hidden" : ""}`}
    >
      <span
        aria-hidden
        className="absolute inset-y-1.5 left-1.5 w-[calc((100%-12px)/3)] rounded-full bg-bubble transition-transform duration-300 ease-[cubic-bezier(.3,.9,.3,1)] motion-reduce:transition-none wide:hidden"
        style={{ transform: `translateX(${bubble * 100}%)` }}
      />
      {pages.map(({ href, name }, index) => (
        <Link
          key={href}
          href={href}
          onNavigate={() => setTapped({ on: pathname, href })}
          aria-current={href === pathname ? "page" : undefined}
          className={`relative grid place-items-center rounded-full transition-colors wide:mx-5 focus-visible:-outline-offset-5 focus-visible:outline-current motion-reduce:transition-none wide:pointer-events-auto wide:focus-visible:outline-offset-2 wide:focus-visible:outline-ink ${index === bubble ? "font-bold text-on-bubble" : "text-on-bar"} ${button} ${buttonColors(href === pathname)}`}
        >
          {name}
        </Link>
      ))}
      <Link
        href="/settings"
        aria-label="Settings"
        aria-current={pathname === "/settings" ? "page" : undefined}
        className={`fixed top-5 right-5 hidden size-15 place-items-center wide:pointer-events-auto wide:grid ${button} ${buttonColors(pathname === "/settings")}`}
      >
        <svg
          width="34"
          height="34"
          viewBox="0 0 32 32"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
          aria-hidden
        >
          <path d="M13.3 6.2 L13.7 2.8 L18.3 2.8 L18.7 6.2 L21.0 7.1 L23.7 5.1 L26.9 8.3 L24.9 11.0 L25.8 13.3 L29.2 13.7 L29.2 18.3 L25.8 18.7 L24.9 21.0 L26.9 23.7 L23.7 26.9 L21.0 24.9 L18.7 25.8 L18.3 29.2 L13.7 29.2 L13.3 25.8 L11.0 24.9 L8.3 26.9 L5.1 23.7 L7.1 21.0 L6.2 18.7 L2.8 18.3 L2.8 13.7 L6.2 13.3 L7.1 11.0 L5.1 8.3 L8.3 5.1 L11.0 7.1Z" />
          <circle cx="16" cy="16" r="4.4" />
        </svg>
      </Link>
    </nav>
  );
}
