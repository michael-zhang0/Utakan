"use client";

import { useRouter } from "next/navigation";
import { useActionState } from "react";
import { BackLink } from "@/components/back-link";
import { Problem, SubmitButton, TextArea, TextField } from "@/components/form";
import { MainPage } from "@/components/main-page";
import { checkPastedSong, type PastedFields } from "@/lib/pasted-song";
import type { Track } from "@/lib/song-search";
import { savePastedSong } from "./actions";

type State = { fields?: PastedFields; problem?: string };

export function PasteForm({ found }: { found: Track | null }) {
  const router = useRouter();
  const [{ fields, problem }, submit, pending] = useActionState(save, {});

  async function save(_state: State, form: FormData): Promise<State> {
    const read = (name: string) => String(form.get(name) ?? "");
    const fields = {
      title: read("title"),
      artist: read("artist"),
      lyrics: read("lyrics"),
      youtube: read("youtube"),
    };
    // Checked here first, because a huge text would not even reach the server.
    const checked = checkPastedSong(fields);
    if (checked.problem) return { fields, problem: checked.problem };
    try {
      const { id, problem } = await savePastedSong(
        fields,
        found && String(found.id),
      );
      if (problem) return { fields, problem };
      router.push(`/songs/${id}`);
      return { fields };
    } catch {
      return {
        fields,
        problem:
          "The song could not be saved. What you typed is still here, so try again.",
      };
    }
  }

  return (
    <form action={submit}>
      <MainPage
        title="Paste the lyrics"
        above={<BackLink href="/songs/add">Search</BackLink>}
        below={
          <div className="mt-5 space-y-4.5 wide:text-lg">
            <TextField
              label="Title"
              name="title"
              lang="ja"
              autoComplete="off"
              onCover
              defaultValue={fields?.title ?? found?.title}
            />
            <TextField
              label="Artist"
              name="artist"
              lang="ja"
              autoComplete="off"
              onCover
              defaultValue={fields?.artist ?? found?.artist}
            />
            <TextField
              label="YouTube link, if you have one"
              name="youtube"
              inputMode="url"
              autoComplete="off"
              required={false}
              onCover
              defaultValue={fields?.youtube}
            />
          </div>
        }
      >
        <div className="space-y-4.5">
          <TextArea
            label="Lyrics, one line per line"
            name="lyrics"
            lang="ja"
            hint="Times such as [00:12.50] in front of a line are saved with it, not shown."
            defaultValue={fields?.lyrics}
          />
          {problem && <Problem>{problem}</Problem>}
          <SubmitButton pending={pending}>Add to my songs</SubmitButton>
        </div>
      </MainPage>
    </form>
  );
}
