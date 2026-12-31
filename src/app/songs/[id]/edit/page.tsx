import { notFound } from "next/navigation";
import { BackLink } from "@/components/back-link";
import { Cover } from "@/components/cover";
import { DatabaseProblem } from "@/components/database-problem";
import { MainPage } from "@/components/main-page";
import { coverStyle } from "@/lib/cover";
import { requireOwner } from "@/server/account";
import { findSong } from "@/server/songs";
import { ChooseColor } from "./choose-color";
import { RemoveSong } from "./remove-song";

const heading =
  "mb-1 font-ja text-2xl leading-tight font-semibold wide:text-[1.6em]";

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
            className="hidden w-[clamp(130px,12vw,240px)] shrink-0 rounded-[14px] wide:block"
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
