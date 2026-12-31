import { notFound } from "next/navigation";
import { filledButton } from "@/components/button";
import { TextLink } from "@/components/form";
import { Screen } from "@/components/screen";
import { requireOwner } from "@/server/account";
import { readColors } from "@/server/cover";
import { findFoundSong, type FoundSong } from "@/server/music";
import { CheckSong } from "./check-song";

export default async function CheckSongPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireOwner();
  const { q, track, lyrics } = await searchParams;
  let song: FoundSong | null;
  try {
    song = await findFoundSong(String(lyrics), String(track));
  } catch {
    return (
      <Screen title="The lyrics did not arrive">
        <div className="mt-6 space-y-4">
          <p>LRCLIB, where they come from, did not answer.</p>
          <a href="" className={filledButton}>
            Try again
          </a>
          <p>
            <TextLink href="/songs/paste">Paste the lyrics</TextLink>
          </p>
        </div>
      </Screen>
    );
  }
  if (!song) notFound();

  return (
    <CheckSong
      song={{ ...song, lines: song.lines.slice(0, 4) }}
      lineCount={song.lines.length}
      colors={await readColors(song.cover)}
      track={typeof track === "string" ? track : ""}
      query={typeof q === "string" ? q : ""}
    />
  );
}
