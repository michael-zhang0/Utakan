import { notFound } from "next/navigation";
import { BackLink } from "@/components/back-link";
import { DatabaseProblem } from "@/components/database-problem";
import { MainPage } from "@/components/main-page";
import { requireOwner } from "@/server/account";
import { findSong } from "@/server/songs";
import { RemoveSong } from "./remove-song";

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
      title="Edit song"
      onComputer="subpage"
      above={
        <BackLink href={`/songs/${song.id}`}>
          <span lang="ja" className="truncate font-ja font-semibold">
            {song.title}
          </span>
        </BackLink>
      }
    >
      <h2 className="mb-1 font-ja text-2xl leading-tight font-semibold wide:text-[1.6em]">
        Remove
      </h2>
      <p className="mb-3 text-ink-soft">
        Takes the song and its lyrics out of Utakan.
      </p>
      <RemoveSong id={song.id} title={song.title} />
    </MainPage>
  );
}
