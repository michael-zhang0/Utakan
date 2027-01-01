import Form from "next/form";
import { Suspense } from "react";
import { BackLink } from "@/components/back-link";
import { filledButton } from "@/components/button";
import { DatabaseProblem } from "@/components/database-problem";
import { TextField, TextLink } from "@/components/form";
import { MainPage } from "@/components/main-page";
import { requireOwner } from "@/server/account";
import { listSongs } from "@/server/songs";
import { Results } from "./results";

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
      below={
        <Form
          action="/songs/add"
          className="mt-5 flex items-end gap-2.5 wide:flex-col wide:items-stretch wide:text-lg"
        >
          <div className="min-w-0 grow">
            <TextField
              key={query}
              label="Title or artist, in Japanese or romaji"
              name="q"
              type="search"
              lang="ja"
              autoComplete="off"
              maxLength={longestSearch}
              onCover
              defaultValue={query}
            />
          </div>
          <button
            className={`${filledButton} border-on-cover! focus-visible:outline-on-cover`}
          >
            Search
          </button>
        </Form>
      }
    >
      {query && (
        <Suspense key={query} fallback={<p role="status">Searching…</p>}>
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
