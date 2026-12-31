import { render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { MainNav } from "./main-nav";

let pathname = "/";
vi.mock("next/navigation", () => ({ usePathname: () => pathname }));

test.each([
  ["/", "Songs"],
  ["/learn", "Learn"],
  ["/known", "Known"],
  ["/settings", "Settings"],
])("on %s only %s is marked as the current page", (path, name) => {
  pathname = path;
  render(<MainNav />);

  const current = screen
    .getAllByRole("link")
    .filter((link) => link.getAttribute("aria-current") === "page");

  expect(current).toEqual([screen.getByRole("link", { name })]);
});
