import { expect, test } from "vitest";
import { checkPastedSong, youtubeId } from "./pasted-song";

const pasted = {
  title: " 散歩 ",
  artist: "駅前合唱団",
  lyrics: "駅まで歩く",
  youtube: "",
};

test("a pasted song is tidied", () => {
  expect(checkPastedSong(pasted)).toEqual({
    song: {
      title: "散歩",
      artist: "駅前合唱団",
      youtubeId: null,
      lines: [{ text: "駅まで歩く", startMs: null, newVerse: false }],
    },
  });
});

test.each([
  ["title", { title: "　" }],
  ["artist", { artist: "" }],
  ["lyrics", { lyrics: "\n \n" }],
  ["200 characters", { title: "あ".repeat(201) }],
  ["500 lines", { lyrics: "あ\n".repeat(501) }],
  ["line 2", { lyrics: `あ\n${"い".repeat(501)}` }],
  ["YouTube", { youtube: "https://example.com/watch?v=abcdefghijk" }],
])("names the problem: %s", (words, change) => {
  expect(checkPastedSong({ ...pasted, ...change })).toEqual({
    problem: expect.stringContaining(words),
  });
});

test.each([
  "https://www.youtube.com/watch?v=abc-EFG_123&t=5",
  "https://music.youtube.com/watch?list=x&v=abc-EFG_123",
  "https://youtu.be/abc-EFG_123?si=x",
  "youtube.com/shorts/abc-EFG_123",
  "https://m.youtube.com/live/abc-EFG_123",
])("reads the video in %s", (link) => {
  expect(youtubeId(link)).toBe("abc-EFG_123");
});

test.each([
  "https://youtube.com.example.com/watch?v=abc-EFG_123",
  "https://www.youtube.com/@someone",
  "https://www.youtube.com/watch?v=short",
  "javascript:alert(1)//youtu.be/abc-EFG_123",
  "not a link",
])("finds no video in %s", (link) => {
  expect(youtubeId(link)).toBeNull();
});
