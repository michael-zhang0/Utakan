"use client";

import { useRouter } from "next/navigation";
import { useActionState, useState } from "react";
import { BackLink } from "@/components/back-link";
import { filledButton } from "@/components/button";
import { ColorDots } from "@/components/color-dots";
import { Cover } from "@/components/cover";
import { Problem, TextLink } from "@/components/form";
import { MainPage } from "@/components/main-page";
import { coverStyle } from "@/lib/cover";
import { colorName } from "@/lib/cover-color";
import { formatLength } from "@/lib/song-search";
import type { FoundSong } from "@/server/music";
import { saveFoundSong } from "./actions";

export function CheckSong({
  song,
  lineCount,
  colors,
  track,
  query,
}: {
  /** With only its first lines. */
  song: FoundSong;
  lineCount: number;
  colors: string[];
  track: string;
  query: string;
}) {
  const router = useRouter();
  const [color, setColor] = useState(colors[0] ?? null);
  const [problem, add, pending] = useActionState(async () => {
    try {
      const { id, problem } = await saveFoundSong({
        lyrics: String(song.lyricsId),
        track,
        color,
      });
      if (problem) return problem;
      router.push(`/songs/${id}`);
      return null;
    } catch {
      return "The song could not be saved. Try again in a minute.";
    }
  }, null);
  const term = "text-ink-soft";

  return (
    <form action={add}>
      <MainPage
        style={coverStyle(color)}
        title={<span lang="ja">{song.title}</span>}
        above={
          <BackLink href={`/songs/add?${new URLSearchParams({ q: query })}`}>
            Search
          </BackLink>
        }
        cover={
          song.cover && (
            <Cover
              cover={song.cover}
              size={500}
              className="mb-3 w-37.5 shrink-0 wide:mb-0 wide:w-[16dvh] wide:rounded-[14px]"
            />
          )
        }
        below={
          <p
            lang="ja"
            className="mt-2 font-ja text-lg font-semibold wrap-anywhere wide:mt-0 wide:truncate wide:text-xl"
          >
            {song.artist}
          </p>
        }
      >
        <dl className="grid grid-cols-[64px_minmax(0,1fr)] gap-x-3.5 gap-y-4 wide:grid-cols-[120px_minmax(0,1fr)]">
          <dt className={term}>Lyrics</dt>
          <dd>
            {lineCount} {lineCount === 1 ? "line" : "lines"},{" "}
            {song.timed
              ? "timed to the recording."
              : "without timing, so karaoke will stay off."}{" "}
            <TextLink
              href={`/songs/paste${song.cover ? `?track=${track}` : ""}`}
            >
              Use my own
            </TextLink>
            <div
              lang="ja"
              className="mt-1 font-ja text-lg font-semibold wrap-anywhere wide:text-[1.2em]"
            >
              {song.lines.map(({ text }, index) => (
                <p key={index}>{text}</p>
              ))}
            </div>
          </dd>
          <dt className={term}>Length</dt>
          <dd className="tabular-nums">{formatLength(song.seconds)}</dd>
          {song.album && (
            <>
              <dt className={term}>Album</dt>
              <dd lang="ja" className="font-ja font-semibold wrap-anywhere">
                {song.album}
              </dd>
            </>
          )}
          <dt className={term}>Color</dt>
          <dd>
            {color
              ? color === colors[0]
                ? `${colorName(color)}, the most common color on the cover.`
                : `${colorName(color)}, also on the cover.`
              : song.cover
                ? "Your app color, because the cover has no clear color."
                : "Your app color, because there is no cover."}
            {colors.length > 1 && (
              <ColorDots colors={colors} chosen={color} onChoose={setColor} />
            )}
          </dd>
        </dl>
        {problem && (
          <div className="mt-5">
            <Problem>{problem}</Problem>
          </div>
        )}
        <button
          disabled={pending}
          className={`${filledButton} fixed bottom-5 left-1/2 min-h-14.5 -translate-x-1/2 px-8 whitespace-nowrap wide:static wide:mt-8 wide:w-full wide:translate-x-0`}
        >
          Add to my songs
        </button>
      </MainPage>
    </form>
  );
}
