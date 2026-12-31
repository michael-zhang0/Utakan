"use client";

import { useState } from "react";
import { Problem } from "@/components/form";
import { themes, type Look, type Theme } from "@/lib/look";
import { saveLook } from "./actions";

const label = (theme: Theme) => theme[0]!.toUpperCase() + theme.slice(1);

/** Colors the page at once. The server does the same from the cookie on every load. */
function paint({ theme, dark }: Look) {
  const { dataset } = document.documentElement;
  dataset.theme = theme;
  dataset.dark = dark ? "device" : "off";
}

export function LookSettings({ saved }: { saved: Look }) {
  const [look, setLook] = useState(saved);
  const [failed, setFailed] = useState(false);

  async function change(next: Look) {
    setLook(next);
    setFailed(false);
    paint(next);
    try {
      await saveLook(next);
    } catch {
      setLook(look);
      setFailed(true);
      paint(look);
    }
  }

  return (
    <>
      <p id="theme">App theme: {label(look.theme)}</p>
      <div
        role="group"
        aria-labelledby="theme"
        className="mt-1.5 mb-4 grid grid-cols-5 justify-items-center gap-y-2"
      >
        {themes.map((theme) => (
          <button
            key={theme}
            data-theme={theme}
            aria-label={label(theme)}
            aria-pressed={theme === look.theme}
            onClick={() => change({ ...look, theme })}
            className="aspect-square w-full max-w-13 rounded-full border-2 border-transparent p-1 aria-pressed:border-ink wide:max-w-18"
          >
            <span className="block size-full rounded-full bg-cover" />
          </button>
        ))}
      </div>
      <button
        role="switch"
        aria-checked={look.dark}
        aria-labelledby="dark"
        aria-describedby="dark-hint"
        onClick={() => change({ ...look, dark: !look.dark })}
        className="group flex min-h-17 w-full items-center gap-4 border-y border-line py-3 text-left"
      >
        <span className="flex-1">
          <span id="dark" className="block">
            Dark mode
          </span>
          <span id="dark-hint" className="block text-[0.95em] text-ink-soft">
            Follows your phone or computer. Turn this off to stay light.
          </span>
        </span>
        <span
          aria-hidden
          className="h-8 w-15.5 rounded-full bg-switch-off p-0.75 transition-colors group-aria-checked:bg-cover motion-reduce:transition-none wide:hidden"
        >
          <span className="block size-6.5 rounded-full bg-paper transition-transform duration-300 ease-[cubic-bezier(.3,.9,.3,1)] group-aria-checked:translate-x-7.5 group-aria-checked:bg-on-cover motion-reduce:transition-none" />
        </span>
        <span
          aria-hidden
          className="hidden min-h-15 min-w-26 place-items-center rounded-full border-[1.5px] border-ink font-bold group-aria-checked:border-cover group-aria-checked:bg-cover group-aria-checked:text-on-cover wide:grid"
        >
          {look.dark ? "On" : "Off"}
        </span>
      </button>
      {failed && (
        <div className="mt-3">
          <Problem>
            Your choice could not be saved. Reload the page and try again.
          </Problem>
        </div>
      )}
    </>
  );
}
