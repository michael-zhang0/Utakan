"use client";

import Form from "next/form";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useTransition } from "react";
import { filledButton } from "@/components/button";
import { TextField } from "@/components/form";

// Every search asks Deezer and LRCLIB several times, so not every letter starts one.
const pause = 500;

/** One letter or kana is the start of a word, but one kanji can be a whole title. */
const isEnough = (query: string) =>
  query.length !== 1 || /\p{Script=Han}/u.test(query);

export function SearchForm({
  query,
  longest,
}: {
  query: string;
  longest: number;
}) {
  const router = useRouter();
  const [searching, startSearch] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  // The newest search, which may not have answered yet.
  const asked = useRef(query);
  const stop = () => clearTimeout(timer.current);

  useEffect(() => {
    // A search that starts after a link is tapped would replace the page it opens.
    function stopForLink({ target }: MouseEvent) {
      if (target instanceof Element && target.closest("a")) stop();
    }
    document.addEventListener("click", stopForLink, true);
    return () => {
      document.removeEventListener("click", stopForLink, true);
      stop();
    };
  }, []);

  function searchSoon(typed: string) {
    stop();
    const next = typed.trim();
    if (next === asked.current || !isEnough(next)) return;
    timer.current = setTimeout(() => {
      asked.current = next;
      startSearch(() => {
        // Replaces, so that going back does not step through every word typed.
        router.replace(
          next
            ? `/songs/add?${new URLSearchParams({ q: next })}`
            : "/songs/add",
          { scroll: false },
        );
      });
    }, pause);
  }

  return (
    <Form
      action="/songs/add"
      replace
      onSubmit={(event) => {
        stop();
        const typed = new FormData(event.currentTarget).get("q");
        asked.current = String(typed).trim();
      }}
      className="mt-5 flex items-end gap-2.5 wide:mt-0 wide:w-[38%] wide:shrink-0 wide:text-lg"
    >
      <div className="min-w-0 grow">
        <TextField
          label="Title or artist, in Japanese or romaji"
          name="q"
          type="search"
          lang="ja"
          autoComplete="off"
          maxLength={longest}
          onCover
          defaultValue={query}
          onChange={(event) => searchSoon(event.target.value)}
        />
      </div>
      <button
        className={`${filledButton} min-w-32 border-on-cover! px-4! focus-visible:outline-on-cover`}
      >
        {searching ? "Searching…" : "Search"}
      </button>
    </Form>
  );
}
