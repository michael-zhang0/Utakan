import Link from "next/link";
import { DatabaseProblem } from "@/components/database-problem";
import { MainPage } from "@/components/main-page";
import { requireOwner } from "@/server/account";
import { listSongs } from "@/server/songs";
import { readSongsView } from "@/server/songs-view";
import { AddLink } from "./add-link";
import { SongShelf } from "./song-shelf";

export default async function SongsPage() {
  await requireOwner();
  const { data: songs, problem } = await listSongs();
  if (problem) return <DatabaseProblem problem={problem} />;

  return (
    <MainPage
      title="Songs"
      roomForSettings={songs.length === 0}
      beside={
        <Link
          href="/settings"
          className="inline-flex min-h-11 items-center underline underline-offset-4 focus-visible:outline-on-cover wide:hidden"
        >
          Settings
        </Link>
      }
    >
      {songs.length > 0 ? (
        <SongShelf songs={songs} savedView={await readSongsView()} />
      ) : (
        <AddLink className="h-75 wide:h-[45dvh]">Add your first song</AddLink>
      )}
    </MainPage>
  );
}
