import { expect, test } from "vitest";
import {
  formatLength,
  isJapanese,
  isSameSong,
  joinResults,
  type FoundLyrics,
  type Track,
} from "./song-search";

const cover = "https://cdn-images.dzcdn.net/images/cover/x/500x500.jpg";
const track = (changes: Partial<Track> = {}): Track => ({
  id: 1,
  title: "遠回り",
  artist: "夜道の会",
  album: "夜道",
  seconds: 222,
  cover,
  ...changes,
});
const lyrics = (changes: Partial<FoundLyrics> = {}): FoundLyrics => ({
  id: 10,
  title: "遠回り",
  artist: "夜道の会",
  album: "夜道",
  seconds: 222,
  instrumental: false,
  japanese: true,
  timed: true,
  ...changes,
});

test("a song that both services know is one row", () => {
  expect(
    joinResults("遠回り", [track(), track({ id: 2 })], [lyrics()]),
  ).toEqual([
    {
      title: "遠回り",
      artist: "夜道の会",
      album: "夜道",
      seconds: 222,
      cover,
      track: 1,
      lyrics: { id: 10, timed: true },
      instrumental: false,
    },
  ]);
});

test("lyrics are joined only up to 2 seconds of difference", () => {
  const [near] = joinResults("遠回り", [track()], [lyrics({ seconds: 224 })]);
  expect(near!.lyrics).toEqual({ id: 10, timed: true });

  const rows = joinResults("遠回り", [track()], [lyrics({ seconds: 225 })]);
  // The picture still fits, because it is the same song.
  expect(rows).toMatchObject([
    { seconds: 225, lyrics: { id: 10 }, cover },
    { seconds: 222, lyrics: null, cover },
  ]);
});

test("timed Japanese lyrics win over untimed and romaji ones", () => {
  const [best] = joinResults(
    "遠回り",
    [track()],
    [
      lyrics({ id: 11, japanese: false }),
      lyrics({ id: 12, timed: false }),
      lyrics({ id: 13 }),
    ],
  );
  expect(best!.lyrics).toEqual({ id: 13, timed: true });

  const [romaji] = joinResults(
    "遠回り",
    [track()],
    [lyrics({ japanese: false })],
  );
  expect(romaji!.lyrics).toBeNull();
});

test("notes in a title and names in romaji do not keep a song apart", () => {
  const found = [
    lyrics({ title: "01 - 遠回り (Remastered)", artist: "Yomichi no Kai" }),
  ];
  expect(joinResults("遠回り", [track()], found)).toHaveLength(1);
  const other = [lyrics({ artist: "水槽ラジオ" })];
  expect(joinResults("遠回り", [track()], other)).toHaveLength(2);
});

test("karaoke and other copies are hidden unless they are searched for", () => {
  const copies = [
    track({ title: "遠回り（カラオケ）", artist: "まねき" }),
    track({ id: 2, album: "恋するオルゴール", artist: "音の箱" }),
  ];
  expect(joinResults("遠回り", copies, [])).toEqual([]);
  expect(joinResults("遠回り カラオケ", copies, [])).toHaveLength(2);
});

test("an instrumental recording has no lyrics", () => {
  const entry = lyrics({ instrumental: true, japanese: false, timed: false });
  expect(joinResults("遠回り", [track()], [entry])).toMatchObject([
    { lyrics: null, instrumental: true },
  ]);
});

test("the song that was asked for comes first, with few versions of it", () => {
  const rows = joinResults(
    "遠回り 夜道の会",
    [track({ id: 5, title: "夜道", seconds: 300 })],
    [180, 190, 200, 210, 220, 4].map((seconds) =>
      lyrics({ id: seconds, seconds }),
    ),
  );
  expect(rows.map(({ title }) => title)).toEqual([
    "遠回り",
    "遠回り",
    "遠回り",
    "夜道",
  ]);
});

test("Japanese lyrics can have some lines in English", () => {
  expect(isJapanese(["空が青い", "la la la", "駅まで歩く"])).toBe(true);
  expect(isJapanese(["sora ga aoi", "eki made aruku", "空が青い"])).toBe(false);
  expect(isJapanese(["天空很蓝", "走到车站"])).toBe(false);
  expect(isJapanese([])).toBe(false);
});

test("a saved song is recognized, also without a length", () => {
  const saved = { title: "遠回り", artist: "夜道の会" };
  const result = { ...saved, seconds: 222 };
  expect(isSameSong({ ...saved, length_seconds: null }, result)).toBe(true);
  expect(isSameSong({ ...saved, length_seconds: 223 }, result)).toBe(true);
  expect(isSameSong({ ...saved, length_seconds: 260 }, result)).toBe(false);
});

test("lengths are minutes and seconds", () => {
  expect(formatLength(222)).toBe("3:42");
  expect(formatLength(59.6)).toBe("1:00");
  expect(formatLength(245)).toBe("4:05");
});
