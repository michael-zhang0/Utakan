import { notFound } from "next/navigation";
import { BackLink } from "@/components/back-link";
import { Cover } from "@/components/cover";
import { DatabaseProblem } from "@/components/database-problem";
import { MainPage } from "@/components/main-page";
import { coverStyle } from "@/lib/cover";
import { requireOwner } from "@/server/account";
import { findSong } from "@/server/songs";
import { ChooseColor } from "./choose-color";
import { ChooseVideo } from "./choose-video";
import { RemoveSong } from "./remove-song";

const heading =
  "mb-1 font-ja text-2xl leading-tight font-semibold wide:text-[1.6em]";

const link =
  "inline-flex min-h-11 items-center text-cover-text underline underline-offset-4";

export default async function EditSongPage({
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
    <MainPage
      style={coverStyle(song.use_app_color ? null : song.color)}
      title="Edit song"
      above={
        <BackLink href={`/songs/${song.id}`}>
          <span lang="ja" className="truncate font-ja font-semibold">
            {song.title}
          </span>
        </BackLink>
      }
      cover={
        song.cover && (
          <Cover
            cover={song.cover}
            size={500}
            className="hidden w-[16dvh] shrink-0 rounded-[14px] wide:block"
          />
        )
      }
    >
      <div className="grid gap-9 wide:grid-cols-2 wide:gap-16">
        {song.colors.length > 0 && (
          <section>
            <h2 className={heading}>Color</h2>
            <p className="mb-2 text-ink-soft">
              Taken from the cover. The first is the most common.
            </p>
            <ChooseColor
              id={song.id}
              colors={song.colors}
              chosen={song.use_app_color ? null : song.color}
            />
          </section>
        )}
        <section>
          <h2 className={heading}>Video</h2>
          {song.youtube_id ? (
            <p className="mb-2">
              <a
                href={`https://www.youtube.com/watch?v=${song.youtube_id}`}
                target="_blank"
                className={link}
              >
                See the current video on YouTube
              </a>
            </p>
          ) : (
            <p className="mb-3 text-ink-soft">
              Utakan looks for one the first time you play the song.
            </p>
          )}
          <ChooseVideo id={song.id} title={song.title} artist={song.artist} />
          <p className="mt-4 flex flex-wrap gap-x-5">
            <a href="https://www.youtube.com/t/terms" className={link}>
              YouTube’s terms
            </a>
            <a href="https://policies.google.com/privacy" className={link}>
              Google’s privacy policy
            </a>
          </p>
        </section>
        <section>
          <h2 className={heading}>Remove</h2>
          <p className="mb-3 text-ink-soft">
            Takes the song and its lyrics out of Utakan.
          </p>
          <RemoveSong id={song.id} title={song.title} />
        </section>
      </div>
    </MainPage>
  );
}
