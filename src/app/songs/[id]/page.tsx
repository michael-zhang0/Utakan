import Link from "next/link";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/back-link";
import { Cover } from "@/components/cover";
import { DatabaseProblem } from "@/components/database-problem";
import { MainPage } from "@/components/main-page";
import { coverStyle } from "@/lib/cover";
import { lyricsOffset } from "@/lib/follow";
import { requireOwner } from "@/server/account";
import { readKaraoke } from "@/server/karaoke";
import { findSong, isVideoFresh } from "@/server/songs";
import { ColorButton } from "./color-button";
import { Lyrics } from "./lyrics";
import {
  Playback,
  PlaybackQuestion,
  PlayButton,
  Player,
  UntilPlaying,
} from "./playback";
import { SearchYouTube } from "./search-link";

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
          </>
        }
      >
        <PlaybackQuestion seconds={song.length_seconds} />
        <Lyrics
          song={song.id}
          lines={song.lines}
          video={song.youtube_id}
          offset={lyricsOffset(song)}
          startWasSet={song.first_line_ms !== null}
          karaoke={await readKaraoke()}
        />
      </MainPage>
    </Playback>
  );
}
