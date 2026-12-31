"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const pages = [
  { href: "/", name: "Songs" },
  { href: "/learn", name: "Learn" },
  { href: "/known", name: "Known" },
];

const tab = (current: boolean) =>
  `wide:h-[clamp(44px,7.5dvh,60px)] wide:min-w-[clamp(150px,15vw,280px)] wide:rounded-t-[18px] wide:rounded-b-none wide:border-[1.5px] wide:border-b-0 wide:text-[clamp(20px,1.6vw,28px)] wide:font-bold ${current ? "wide:border-paper wide:bg-paper wide:text-ink" : "wide:border-on-cover wide:text-on-cover"}`;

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
      className={`fixed bottom-4.5 left-1/2 z-10 grid h-16 w-[min(350px,calc(100%-40px))] -translate-x-1/2 grid-cols-3 rounded-full bg-bar p-1.5 wide:sticky wide:inset-auto wide:top-0 wide:flex wide:h-auto wide:w-full wide:shrink-0 wide:translate-none wide:items-end wide:gap-2 wide:rounded-none wide:bg-cover wide:px-10 wide:pt-1.5 wide:pb-0 ${pathname === "/settings" ? "max-wide:hidden" : ""}`}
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
          className={`relative grid place-items-center rounded-full transition-colors focus-visible:-outline-offset-5 focus-visible:outline-current motion-reduce:transition-none ${index === bubble ? "font-bold text-on-bubble" : "text-on-bar"} ${tab(href === pathname)}`}
        >
          {name}
        </Link>
      ))}
      <Link
        href="/settings"
        aria-current={pathname === "/settings" ? "page" : undefined}
        className={`ml-auto hidden place-items-center transition-colors focus-visible:-outline-offset-5 focus-visible:outline-current motion-reduce:transition-none wide:grid ${tab(pathname === "/settings")}`}
      >
        Settings
      </Link>
    </nav>
  );
}
