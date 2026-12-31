import type { ReactNode } from "react";

/** The page around a short form or message. */
export function Screen({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <main className="max-w-lg px-5 py-10 sm:px-16 sm:py-20">
      <p className="font-ja text-2xl font-semibold">Utakan</p>
      <h1 className="mt-10 font-ja text-4xl font-semibold text-balance">
        {title}
      </h1>
      {children}
    </main>
  );
}
