import type { ReactNode } from "react";
import { MainNav } from "@/components/main-nav";

export default function MainLayout({ children }: { children: ReactNode }) {
  return (
    // On a computer the page's header moves above the tabs. A `Screen`, which can stand in
    // for a page when the database is down, has a header of its own and no tabs.
    <div className="wide:flex wide:min-h-dvh wide:flex-col wide:has-data-screen:[&>nav]:hidden">
      <MainNav />
      {children}
    </div>
  );
}
