import { Suspense } from "react";
import { BackLink } from "@/components/back-link";
import { DatabaseProblem } from "@/components/database-problem";
import { TextLink } from "@/components/form";
import { MainPage } from "@/components/main-page";
import { requireOwner } from "@/server/account";
import { listSongs } from "@/server/songs";
import { Results } from "./results";
import { SearchForm } from "./search-form";

const longestSearch = 100;

export default async function AddSongPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[] }>;
}) {
  await requireOwner();
  const { q } = await searchParams;
  const query = (typeof q === "string" ? q : "").trim().slice(0, longestSearch);
  const { data: saved, problem } = await listSongs();
  if (problem) return <DatabaseProblem problem={problem} />;

  return (
    <MainPage
      title="Add a song"
      above={<BackLink href="/">Songs</BackLink>}
      aside={<SearchForm query={query} longest={longestSearch} />}
    >
      {query && (
        // Without a key, the last results stay until the next ones are there.
        <Suspense fallback={<p role="status">Searching…</p>}>
          <Results query={query} saved={saved} />
        </Suspense>
      )}
      <p className={query ? "mt-7" : ""}>
        {query ? "Not here?" : "Not on the internet, or have your own?"}{" "}
        <TextLink href="/songs/paste">Paste the lyrics</TextLink>
      </p>
    </MainPage>
  );
}
