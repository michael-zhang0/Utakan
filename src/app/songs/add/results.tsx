import Link from "next/link";
import { outlinedButton } from "@/components/button";
import { Cover } from "@/components/cover";
import { formatLength, isSameSong, type SearchResult } from "@/lib/song-search";
import { searchSongs } from "@/server/music";
import type { SongCard } from "@/server/songs";

export async function Results({
  query,
  saved,
}: {
  query: string;
  saved: SongCard[];
}) {
  const { results, coversFailed, lyricsFailed } = await searchSongs(query);
  const count =
    results.length === 0
      ? "No songs"
      : results.length === 1
        ? "1 song"
        : `${results.length} songs`;

  return (
    <>
      <div role="status" className="mb-2 space-y-2 text-ink-soft">
        {!(coversFailed && lyricsFailed) && (
          <p>
            {count} for “<span lang="ja">{query}</span>”
          </p>
        )}
        {lyricsFailed && (
          <p>
            LRCLIB did not answer, so lyrics may be missing. Try again in a
            minute, or paste them.
          </p>
        )}
        {coversFailed && (
          <p>Deezer did not answer, so covers and some songs are missing.</p>
        )}
      </div>
      <ul>
        {results.map((result) => (
          <Row
            key={`${result.track}-${result.lyrics?.id}-${result.seconds}-${result.title}`}
            query={query}
            result={result}
            lyricsFailed={lyricsFailed}
            savedAs={saved.find((song) => isSameSong(song, result))?.id}
          />
        ))}
      </ul>
    </>
  );
}

function Row({
  query,
  result,
  savedAs,
  lyricsFailed,
}: {
  query: string;
  result: SearchResult;
  savedAs?: string;
  lyricsFailed: boolean;
}) {
  const { title, artist, album, seconds, cover, track, lyrics } = result;
  const missing = result.instrumental
    ? ", instrumental"
    : !lyrics
      ? lyricsFailed
        ? ""
        : ", no lyrics found"
      : lyrics.timed
        ? ""
        : ", no line timing";

  const action = savedAs
    ? { name: "Open", href: `/songs/${savedAs}` }
    : result.instrumental
      ? null
      : lyrics
        ? {
            name: "Add",
            href: `/songs/add/check?${new URLSearchParams({
              q: query,
              lyrics: String(lyrics.id),
              ...(track && { track: String(track) }),
            })}`,
          }
        : { name: "Paste", href: `/songs/paste?track=${track}` };

  return (
    <li className="flex min-h-17 items-center gap-3.5 border-t border-line py-2.5 wide:gap-5 wide:py-4">
      <div className="size-16 shrink-0 bg-cover wide:size-30">
        {cover && <Cover cover={cover} size={250} className="size-full" />}
      </div>
      <div className="min-w-0 grow">
        <p
          lang="ja"
          className="font-ja text-[22px] leading-tight font-semibold wrap-anywhere wide:text-[1.6em]"
        >
          {title}
        </p>
        <p className="text-[15px] text-ink-soft wrap-anywhere wide:text-[1em]">
          <span lang="ja" className="font-ja font-semibold">
            {artist}
          </span>{" "}
          <span className="tabular-nums">
            {formatLength(seconds)}
            {missing}
          </span>
        </p>
        {album && album !== title && (
          <p
            lang="ja"
            className="truncate font-ja text-[15px] font-semibold text-ink-soft wide:text-[1em]"
          >
            {album}
          </p>
        )}
      </div>
      {action && (
        <Link
          href={action.href}
          aria-label={`${action.name} ${title}`}
          className={`${outlinedButton} shrink-0 px-4`}
        >
          {action.name}
        </Link>
      )}
    </li>
  );
}
