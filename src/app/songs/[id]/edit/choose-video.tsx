"use client";

import { useState, useTransition, type FormEvent } from "react";
import { outlinedButton } from "@/components/button";
import { Problem, TextField } from "@/components/form";
import {
  chooseLink,
  chooseVideo,
  findOtherVideos,
  type VideoAnswer,
} from "../video-actions";
import { SearchYouTube } from "../search-link";
import { VideoList } from "../video-list";

/** Finds other videos for a song, or takes a link to one. */
export function ChooseVideo({
  id,
  title,
  artist,
}: {
  id: string;
  title: string;
  artist: string;
}) {
  const [answer, setAnswer] = useState<VideoAnswer | null>(null);
  const [pending, startTransition] = useTransition();

  const ask = (question: () => Promise<VideoAnswer>) =>
    startTransition(async () => {
      let answer: VideoAnswer;
      try {
        answer = await question();
      } catch {
        answer = { problem: "Utakan did not answer. Try again in a minute." };
      }
      startTransition(() => setAnswer(answer));
    });
  function useLink(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const link = new FormData(event.currentTarget).get("youtube");
    ask(() => chooseLink(id, String(link)));
  }

  return (
    <div className="space-y-4">
      {answer?.choices ? (
        <VideoList
          videos={answer.choices}
          action="Use"
          disabled={pending}
          onChoose={(video) => ask(() => chooseVideo(id, video))}
        />
      ) : (
        <button
          disabled={pending}
          className={outlinedButton}
          onClick={() => ask(() => findOtherVideos(id))}
        >
          Find other videos
        </button>
      )}
      <form onSubmit={useLink} className="space-y-3">
        <TextField label="Or paste a YouTube link" name="youtube" />
        <div className="flex flex-wrap gap-2">
          <button disabled={pending} className={outlinedButton}>
            Use this link
          </button>
          <SearchYouTube
            title={title}
            artist={artist}
            className={outlinedButton}
          />
        </div>
      </form>
      {answer?.problem && <Problem>{answer.problem}</Problem>}
      {answer?.video && (
        <p role="status">Saved. The song plays this video now.</p>
      )}
    </div>
  );
}
