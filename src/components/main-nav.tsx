"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const pages = [
  { href: "/", name: "Songs" },
  { href: "/learn", name: "Learn" },
  { href: "/known", name: "Known" },
];

const tab =
  "wide:h-15 wide:min-w-[clamp(150px,15vw,280px)] wide:rounded-t-[18px] wide:rounded-b-none wide:border-[1.5px] wide:border-b-0 wide:text-[clamp(20px,1.6vw,28px)] wide:font-bold";

/**
 * On a phone, a pill with a bubble that slides to the current page. On a computer, tabs on
 * the lower edge of the header, with Settings at the right end. A phone opens Settings from
 * Songs instead.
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
      className={`fixed bottom-4.5 left-1/2 z-10 grid h-16 w-[min(350px,calc(100%-40px))] -translate-x-1/2 grid-cols-3 rounded-full bg-bar p-1.5 wide:sticky wide:inset-auto wide:top-0 wide:flex wide:h-17 wide:w-full wide:shrink-0 wide:translate-none wide:items-end wide:gap-2 wide:rounded-none wide:bg-cover wide:px-10 wide:py-0 ${pathname === "/settings" ? "max-wide:hidden" : ""}`}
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
          className={`relative grid place-items-center rounded-full transition-colors focus-visible:-outline-offset-5 focus-visible:outline-current motion-reduce:transition-none ${index === bubble ? "font-bold text-on-bubble" : "text-on-bar"} ${tab} ${href === pathname ? "wide:border-paper wide:bg-paper wide:text-ink" : "wide:border-on-cover wide:text-on-cover"}`}
        >
          {name}
        </Link>
      ))}
      <Link
        href="/settings"
        aria-label="Settings"
        aria-current={pathname === "/settings" ? "page" : undefined}
        className={`mb-2 ml-auto hidden size-13 place-items-center rounded-full border-[1.5px] border-on-cover focus-visible:outline-on-cover wide:grid ${pathname === "/settings" ? "bg-on-cover text-cover" : "text-on-cover"}`}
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
