import { expect, test } from "vitest";
import { rankVideos, searchAddress, type Video } from "./video-search";

const song = {
  titles: ["遠回り", "Toomawari"],
  artists: ["夜道の会", "Yomichi no Kai"],
  seconds: 222,
};
const video = (changes: Partial<Video> = {}): Video => ({
  id: "aaaaaaaaaaa",
  title: "Toomawari",
  channel: "Yomichi no Kai - Topic",
  seconds: 223,
  licensed: true,
  ...changes,
});
const musicVideo = (changes: Partial<Video> = {}) =>
  video({
    id: "bbbbbbbbbbb",
    title: "夜道の会「遠回り」Official Music Video",
    channel: "夜道の会 Official YouTube Channel",
    ...changes,
  });
const sure = (...videos: Video[]) => rankVideos(song, videos).sure?.id;
const closest = (...videos: Video[]) =>
  rankVideos(song, videos).closest.map(({ id }) => id);

test("official audio of the same length is a sure match, in Japanese or romaji", () => {
  expect(sure(video())).toBe("aaaaaaaaaaa");
  expect(sure(video({ title: "遠回り" }))).toBe("aaaaaaaaaaa");
  expect(sure(video({ title: "Toomawari (from the film YORU)" }))).toBe(
    "aaaaaaaaaaa",
  );
});

test("the words of a channel's name can be in another order", () => {
  const named = { ...song, artists: ["Hanako Yoru"] };
  expect(
    rankVideos(named, [video({ channel: "Yoru Hanako - Topic" })]).sure,
  ).not.toBeNull();
});

test("the length may differ by two seconds, not by three", () => {
  expect(sure(video({ seconds: 224 }))).toBe("aaaaaaaaaaa");
  expect(sure(video({ seconds: 220 }))).toBe("aaaaaaaaaaa");
  expect(sure(video({ seconds: 225 }))).toBeUndefined();
  expect(closest(video({ seconds: 225 }))).toEqual(["aaaaaaaaaaa"]);
});

test("official audio wins over a music video", () => {
  expect(sure(musicVideo({ seconds: 222 }), video())).toBe("aaaaaaaaaaa");
  expect(
    sure(musicVideo({ id: "ccccccccccc", seconds: 300 }), musicVideo()),
  ).toBe("bbbbbbbbbbb");
});

test("another artist's song is never a sure match", () => {
  expect(sure(video({ channel: "Someone Else - Topic" }))).toBeUndefined();
  expect(
    sure(musicVideo({ channel: "夜道の会 fan", licensed: false })),
  ).toBeUndefined();
  // Anyone can give a channel the artist's name.
  expect(
    sure(musicVideo({ channel: "夜道の会", licensed: false })),
  ).toBeUndefined();
});

test("another version is offered, but never a sure match", () => {
  for (const title of [
    "Toomawari (Live)",
    "Toomawari - 2022 version",
    "Toomawari (English Ver.)",
    "遠回り（ライブ）",
    "Toomawari - From THE FIRST TAKE",
  ]) {
    expect(sure(video({ title })), title).toBeUndefined();
    expect(closest(video({ title })), title).toEqual(["aaaaaaaaaaa"]);
  }
});

test("karaoke and music box copies are not even offered", () => {
  expect(
    closest(
      video({ title: "Toomawari (Instrumental)" }),
      video({ title: "遠回り カラオケ" }),
      video({ channel: "夜のオルゴール - Topic" }),
    ),
  ).toEqual([]);
});

test("an upload with another spelling is offered if its length fits", () => {
  const spelled = video({ title: "Tōmawari" });
  expect(sure(spelled)).toBeUndefined();
  expect(closest(spelled)).toEqual(["aaaaaaaaaaa"]);
  expect(closest({ ...spelled, seconds: 300 })).toEqual([]);
});

test("offers the likeliest first, each once", () => {
  const ids = closest(
    video({ id: "live5678901", title: "Toomawari (Live)" }),
    musicVideo({ id: "long5678901", seconds: 260 }),
    musicVideo({ id: "near5678901", seconds: 230 }),
    musicVideo({ id: "near5678901", seconds: 230 }),
    musicVideo({ id: "far45678901", seconds: 400 }),
  );
  expect(ids).toEqual([
    "near5678901",
    "long5678901",
    "far45678901",
    "live5678901",
  ]);
});

test("pasted songs have no length, so only official audio is sure", () => {
  const pasted = { ...song, seconds: null };
  expect(rankVideos(pasted, [video({ seconds: 300 })]).sure).not.toBeNull();
  expect(rankVideos(pasted, [musicVideo()]).sure).toBeNull();
});

test("the address of YouTube's own search holds the title and the artist", () => {
  const address = new URL(
    searchAddress({ title: "A&B #1", artist: "夜道の会" }),
  );
  expect(address.origin + address.pathname).toBe(
    "https://www.youtube.com/results",
  );
  expect(address.searchParams.get("search_query")).toBe("A&B #1 夜道の会");
});
