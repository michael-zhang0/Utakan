import Link from "next/link";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/back-link";
import { filledButton } from "@/components/button";
import { Cover } from "@/components/cover";
import { DatabaseProblem } from "@/components/database-problem";
import { MainPage } from "@/components/main-page";
import { coverStyle } from "@/lib/cover";
import { requireOwner } from "@/server/account";
import { findSong, isVideoFresh } from "@/server/songs";
import { ColorButton } from "./color-button";
import {
  HiddenWhilePlayingOnPhone,
  Playback,
  PlaybackQuestion,
  PlayButton,
  Player,
  UntilPlaying,
} from "./playback";
import { SearchYouTube } from "./search-link";

const button =
  "inline-flex min-h-11 items-center justify-center rounded-full border-[1.5px] border-on-cover px-4 focus-visible:outline-on-cover wide:min-h-12 wide:text-[clamp(16px,1.4vw,22px)]";
// In place of the player, before it plays.
const sleeve = "absolute left-1/2 h-full w-auto -translate-x-1/2";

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
        player={
          <>
            <Player />
            <div className="hidden wide:block">
              <UntilPlaying>
                <div className="relative aspect-video max-h-[50dvh] min-h-[200px] w-full bg-bar">
                  {song.cover ? (
                    <Cover cover={song.cover} size={500} className={sleeve} />
                  ) : (
                    <span
                      lang="ja"
                      aria-hidden
                      className={`${sleeve} grid aspect-square place-items-center bg-cover font-ja text-[clamp(80px,9vw,180px)] font-semibold text-on-cover`}
                    >
                      {[...song.title][0]}
                    </span>
                  )}
                </div>
              </UntilPlaying>
              <div className="px-6 py-4">
                <PlayButton className={`${filledButton} w-full text-lg`} />
              </div>
            </div>
          </>
        }
        style={coverStyle(song.use_app_color ? null : song.color)}
        title={<span lang="ja">{song.title}</span>}
        above={<BackLink href="/">Songs</BackLink>}
        cover={
          song.cover && (
            <HiddenWhilePlayingOnPhone>
              <Cover
                cover={song.cover}
                size={500}
                className="mx-auto mb-4 w-[min(100%,220px)] wide:m-0 wide:w-[16dvh] wide:rounded-[14px]"
              />
            </HiddenWhilePlayingOnPhone>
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
        aside={
          <div className="mt-4 flex flex-wrap gap-2 wide:mt-0 wide:grid wide:shrink-0 wide:grid-cols-2">
            <PlayButton
              className={`${button} bg-on-cover text-cover wide:hidden`}
            />
            <SearchYouTube
              title={song.title}
              artist={song.artist}
              className={button}
            />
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
