import Link from "next/link";
import { DatabaseProblem } from "@/components/database-problem";
import { MainPage } from "@/components/main-page";
import { requireOwner } from "@/server/account";
import { listSongs } from "@/server/songs";

const tile =
  "rounded-[18px] focus-visible:outline-ink grid place-content-center justify-items-center gap-2.5 border-[1.5px] border-ink p-3 text-center font-bold";

function AddLink({ look, children }: { look: string; children: string }) {
  return (
    <Link href="/songs/paste" className={`${tile} ${look}`}>
      <svg
        width="28"
        height="28"
        viewBox="0 0 28 28"
        stroke="currentColor"
        strokeWidth="2"
        aria-hidden
      >
        <path d="M14 2 V26 M2 14 H26" />
      </svg>
      {children}
    </Link>
  );
}

export default async function SongsPage() {
  await requireOwner();
  const { data: songs, problem } = await listSongs();
  if (problem) return <DatabaseProblem problem={problem} />;

  return (
    <MainPage
      title="Songs"
      onComputer={songs.length > 0 ? "fullWidth" : "mainPage"}
      beside={
        <Link
          href="/settings"
          className="inline-flex min-h-11 items-center underline underline-offset-4 focus-visible:outline-on-cover wide:hidden"
        >
          Settings
        </Link>
      }
    >
      {songs.length === 0 ? (
        <AddLink look="h-75 wide:h-[45dvh]">Add your first song</AddLink>
      ) : (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(124px,1fr))] gap-4 wide:grid-cols-4 wide:gap-3">
          {songs.map(({ id, title, artist }) => (
            <li key={id}>
              <Link
                href={`/songs/${id}`}
                lang="ja"
                className="flex aspect-5/7 flex-col justify-between gap-2 rounded-[18px] bg-cover p-3.5 font-ja font-semibold text-on-cover wide:p-5"
              >
                <span className="line-clamp-4 text-[26px] leading-tight wrap-anywhere wide:text-[clamp(32px,3.2vw,60px)]">
                  {title}
                </span>
                <span className="line-clamp-2 text-sm wrap-anywhere wide:text-[1em]">
                  {artist}
                </span>
              </Link>
            </li>
          ))}
          <li>
            <AddLink look="aspect-5/7">Add a song</AddLink>
          </li>
        </ul>
      )}
    </MainPage>
  );
}
