"use server";

import { revalidatePath } from "next/cache";
import { youtubeId } from "@/lib/pasted-song";
import type { Video } from "@/lib/video-search";
import { requireOwner } from "@/server/account";
import { outdated, unreachable } from "@/server/messages";
import { changeVideo, findSong, isVideoFresh } from "@/server/songs";
import { findVideos, lookUpVideo, type YouTubeProblem } from "@/server/youtube";

/** A video to play, some to pick from, or what went wrong. */
export type VideoAnswer =
  | { video: string; choices?: never; problem?: never }
  | { video?: never; choices: Video[]; problem?: never }
  | { video?: never; choices?: never; problem: string };

const orPaste = "You can also paste a link on the Edit page.";
const problems: Record<YouTubeProblem, string> = {
  "no key": `Finding videos needs a YouTube key, see docs/setup.md. ${orPaste}`,
  "bad key": `YouTube refused this copy’s key, see docs/setup.md. ${orPaste}`,
  limit: `YouTube’s daily limit for searches is used up. Try again tomorrow. ${orPaste}`,
  unreachable: `YouTube did not answer. Try again in a minute. ${orPaste}`,
};
const isVideoId = (id: unknown): id is string =>
  typeof id === "string" && /^[\w-]{11}$/.test(id);

async function save(
  song: string,
  video: { id: string; seconds: number | null } | null,
) {
  const { problem } = await changeVideo(song, video);
  revalidatePath("/", "layout");
  return problem && (problem === "unreachable" ? unreachable : outdated);
}

async function ownSong(id: string) {
  await requireOwner();
  const { data: song, problem } = await findSong(String(id));
  if (problem) {
    return { problem: problem === "unreachable" ? unreachable : outdated };
  }
  return song ? { song } : { problem: "This song is not in Utakan any more." };
}

/** Finds what to play, without the videos that this browser could not play. */
export async function findVideoToPlay(
  id: string,
  broken: string[],
): Promise<VideoAnswer> {
  const { song, problem } = await ownSong(id);
  if (!song) return { problem };
  const not = Array.isArray(broken) ? broken.filter(isVideoId) : [];

  const saved = song.youtube_id;
  if (saved && !not.includes(saved)) {
    if (isVideoFresh(song)) return { video: saved };
    const { data: video, problem } = await lookUpVideo(saved);
    // It may well play, even if YouTube does not answer questions about it.
    if (problem) return { video: saved };
    if (video) {
      await save(song.id, video);
      return { video: saved };
    }
    not.push(saved);
  }

  const found = await findVideos(
    { title: song.title, artist: song.artist, seconds: song.length_seconds },
    not,
  );
  if (found.problem) return { problem: problems[found.problem] };
  const { sure, closest } = found.data;
  if (sure || saved) {
    const problem = await save(song.id, sure);
    if (problem) return { problem };
  }
  if (sure) return { video: sure.id };
  return closest.length > 0
    ? { choices: closest }
    : { problem: `No video by this artist was found. ${orPaste}` };
}

/** Up to three videos to use instead of the current one. */
export async function findOtherVideos(id: string): Promise<VideoAnswer> {
  const { song, problem } = await ownSong(id);
  if (!song) return { problem };
  const found = await findVideos(
    { title: song.title, artist: song.artist, seconds: song.length_seconds },
    song.youtube_id ? [song.youtube_id] : [],
  );
  if (found.problem) return { problem: problems[found.problem] };
  return found.data.closest.length > 0
    ? { choices: found.data.closest }
    : { problem: "No other video by this artist was found." };
}

/** Looks the video up again, so that nothing is saved that only the page claims. */
export async function chooseVideo(
  id: string,
  video: string,
): Promise<VideoAnswer> {
  const { song, problem } = await ownSong(id);
  if (!song) return { problem };
  if (!isVideoId(video)) return { problem: "That is not a YouTube video." };
  const { data: known, problem: noAnswer } = await lookUpVideo(video);
  if (!known && !noAnswer) {
    return { problem: "This video cannot be played here. Choose another one." };
  }
  const failed = await save(song.id, known ?? { id: video, seconds: null });
  return failed ? { problem: failed } : { video };
}

export async function chooseLink(
  id: string,
  link: string,
): Promise<VideoAnswer> {
  const video = youtubeId(String(link).trim());
  if (!video) return { problem: "That link is not a YouTube video." };
  return chooseVideo(id, video);
}
