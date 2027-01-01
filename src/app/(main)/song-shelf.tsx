"use client";

import Link from "next/link";
import { useState } from "react";
import { Cover } from "@/components/cover";
import { Problem } from "@/components/form";
import { coverStyle } from "@/lib/cover";
import { formatLength } from "@/lib/song-search";
import type { SongCard } from "@/server/songs";
import type { SongsView } from "@/server/songs-view";
import { saveSongsView } from "./actions";
import { AddLink, Plus } from "./add-link";

const views = [
  { view: "grid", name: "Grid" },
  { view: "list", name: "List" },
] as const;

const row =
  "flex min-h-19 items-center gap-3.5 rounded-[14px] py-2 wide:-ml-2 wide:min-h-22 wide:gap-4.5 wide:px-2 wide:hover:bg-line/45";
const rowCover =
  "grid size-15 shrink-0 place-items-center rounded-lg wide:size-18";

export function SongShelf({
  songs,
  savedView,
}: {
  songs: SongCard[];
  savedView: SongsView;
}) {
  const [view, setView] = useState(savedView);
  const [failed, setFailed] = useState(false);

  async function change(next: SongsView) {
    setView(next);
    setFailed(false);
    try {
      await saveSongsView(next);
    } catch {
      setView(view);
      setFailed(true);
    }
  }

  return (
    <>
      <div className="mb-4.5 flex items-center justify-between gap-3 wide:mb-7">
        <p className="wide:hidden">
          {songs.length} {songs.length === 1 ? "song" : "songs"}
        </p>
        <div
          role="group"
          aria-label="Show songs as"
          className="relative grid h-13.5 w-42 grid-cols-2 rounded-full border-[1.5px] border-ink p-0.75 wide:flex wide:h-auto wide:w-auto wide:gap-3 wide:border-0 wide:p-0"
        >
          <span
            aria-hidden
            className={`absolute inset-y-0.75 left-0.75 w-[calc((100%-6px)/2)] rounded-full bg-ink transition-transform duration-300 ease-[cubic-bezier(.3,.9,.3,1)] motion-reduce:transition-none wide:hidden ${view === "list" ? "translate-x-full" : ""}`}
          />
          {views.map(({ view: option, name }) => (
            <button
              key={option}
              aria-pressed={option === view}
              onClick={() => change(option)}
              className="relative rounded-full transition-colors aria-pressed:font-bold aria-pressed:text-paper motion-reduce:transition-none wide:min-h-15 wide:min-w-30 wide:border-[1.5px] wide:border-ink wide:font-bold wide:aria-pressed:bg-ink"
            >
              {name}
            </button>
          ))}
        </div>
      </div>
      {failed && (
        <div className="mb-4">
          <Problem>
            Your choice could not be saved. Reload the page and try again.
          </Problem>
        </div>
      )}
      {view === "grid" ? <Grid songs={songs} /> : <List songs={songs} />}
    </>
  );
}

const styleOf = ({ color, use_app_color }: SongCard) =>
  coverStyle(use_app_color ? null : color);

function Grid({ songs }: { songs: SongCard[] }) {
  return (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(124px,1fr))] gap-4 wide:grid-cols-4">
      <li>
        <AddLink className="h-full min-h-50">Add a song</AddLink>
      </li>
      {songs.map((song) => (
        <li key={song.id}>
          <Link
            href={`/songs/${song.id}`}
            lang="ja"
            style={styleOf(song)}
            className={`flex h-full flex-col overflow-hidden rounded-[18px] bg-cover font-ja font-semibold text-on-cover ${song.cover ? "" : "aspect-5/7 justify-between gap-2 p-3.5"}`}
          >
            {song.cover ? (
              <>
                <Cover cover={song.cover} size={500} className="w-full" />
                <span className="px-3.5 pt-2 pb-3">
                  <span className="block truncate text-[21px] leading-tight wide:text-[1.4em]">
                    {song.title}
                  </span>
                  <span className="block truncate text-sm wide:text-[0.85em]">
                    {song.artist}
                  </span>
                </span>
              </>
            ) : (
              <>
                <span className="line-clamp-4 text-[26px] leading-tight wrap-anywhere wide:text-[clamp(22px,1.9vw,38px)]">
                  {song.title}
                </span>
                <span className="line-clamp-2 text-sm wrap-anywhere wide:text-[0.85em]">
                  {song.artist}
                </span>
              </>
            )}
          </Link>
        </li>
      ))}
    </ul>
  );
}

function List({ songs }: { songs: SongCard[] }) {
  return (
    <ul className="-mt-1">
      <li>
        <Link href="/songs/add" className={`${row} font-bold`}>
          <span className={`${rowCover} border-[1.5px] border-ink`}>
            <Plus />
          </span>
          Add a song
        </Link>
      </li>
      {songs.map((song) => (
        <li key={song.id}>
          <Link href={`/songs/${song.id}`} className={row}>
            {song.cover ? (
              <Cover cover={song.cover} size={250} className={rowCover} />
            ) : (
              <span
                lang="ja"
                aria-hidden
                className={`${rowCover} bg-cover font-ja text-[26px] font-semibold text-on-cover wide:text-4xl`}
              >
                {[...song.title][0]}
              </span>
            )}
            <span lang="ja" className="min-w-0 grow font-ja font-semibold">
              <span className="block truncate text-xl wide:text-[1.4em]">
                {song.title}
              </span>
              <span className="block truncate text-sm text-ink-soft wide:text-[0.9em]">
                {song.artist}
              </span>
            </span>
            {song.length_seconds && (
              <span className="hidden text-ink-soft tabular-nums wide:block">
                {formatLength(song.length_seconds)}
              </span>
            )}
          </Link>
        </li>
      ))}
    </ul>
  );
}
