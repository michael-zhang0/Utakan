import Link from "next/link";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/back-link";
import { Cover } from "@/components/cover";
import { DatabaseProblem } from "@/components/database-problem";
import { MainPage } from "@/components/main-page";
import { coverStyle } from "@/lib/cover";
import { requireOwner } from "@/server/account";
import { findSong, isVideoFresh } from "@/server/songs";
import { ColorButton } from "./color-button";
import {
  Playback,
  PlaybackQuestion,
  PlayButton,
  Player,
  UntilPlaying,
} from "./playback";

const button =
  "inline-flex min-h-11 items-center rounded-full border-[1.5px] border-on-cover px-4 focus-visible:outline-on-cover wide:min-h-14 wide:px-6 wide:text-xl";

export default async function SongPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireOwner();
  const { id } = await params;
  const { data: song, problem } = await findSong(id);
  if (problem) return <DatabaseProblem problem={problem} />;
  if (!song) notFound();

  return (
    <Playback
      song={song.id}
      ready={isVideoFresh(song) ? song.youtube_id : null}
    >
      <MainPage
        twoColumns
        player={<Player />}
        style={coverStyle(song.use_app_color ? null : song.color)}
        title={<span lang="ja">{song.title}</span>}
        above={<BackLink href="/">Songs</BackLink>}
        cover={
          song.cover && (
            <UntilPlaying>
              <Cover
                cover={song.cover}
                size={500}
                className="mx-auto mb-4 w-[min(100%,220px)] wide:mx-0 wide:w-[min(100%,46vh)]"
              />
            </UntilPlaying>
          )
        }
        below={
          <>
            <p
              lang="ja"
              className="mt-2 font-ja text-lg font-semibold wrap-anywhere wide:text-2xl"
            >
              {song.artist}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <PlayButton className={button} />
              {song.youtube_id && (
                <a
                  href={`https://www.youtube.com/watch?v=${song.youtube_id}`}
                  target="_blank"
                  rel="noreferrer"
                  className={button}
                >
                  YouTube
                </a>
              )}
              <Link href={`/songs/${song.id}/edit`} className={button}>
                Edit
              </Link>
              {song.color && (
                <ColorButton
                  id={song.id}
                  usesAppColor={song.use_app_color}
                  className={button}
                />
              )}
            </div>
          </>
        }
      >
        <PlaybackQuestion seconds={song.length_seconds} />
        <ol className="space-y-3.5 wide:space-y-0">
          {song.lines.map(({ id, text, new_verse }, index) => (
            <li
              key={id}
              className={`grid grid-cols-[32px_minmax(0,1fr)] items-baseline wide:grid-cols-[64px_minmax(0,1fr)] wide:border-b wide:border-line wide:py-4 ${new_verse ? "mt-11" : ""}`}
            >
              <span
                aria-hidden
                className="font-ja text-sm font-semibold text-ink-soft select-none wide:text-xl"
              >
                {index + 1}
              </span>
              <span
                lang="ja"
                className="font-ja text-[23px] leading-normal font-semibold wrap-anywhere wide:text-[clamp(24px,2.2vw,44px)]"
              >
                {text}
              </span>
            </li>
          ))}
        </ol>
      </MainPage>
    </Playback>
  );
}
