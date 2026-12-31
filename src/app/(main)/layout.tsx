import type { ReactNode } from "react";
import { MainNav } from "@/components/main-nav";

export default function MainLayout({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <MainNav />
    </>
  );
}
