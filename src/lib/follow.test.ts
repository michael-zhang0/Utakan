import { expect, test } from "vitest";
import { currentLine, lyricsOffset } from "./follow";

const lines = [1000, 4000, 4000, 9000].map((start_ms) => ({ start_ms }));
const song = {
  length_seconds: 200,
  youtube_seconds: 202,
  first_line_ms: null,
  lines,
};

test("a video as long as the song needs no change to the times", () => {
  expect(lyricsOffset(song)).toBe(0);
  expect(lyricsOffset({ ...song, youtube_seconds: 198 })).toBe(0);
});

test("another or an unknown length needs the start of the first line", () => {
  for (const other of [
    { youtube_seconds: 203 },
    { youtube_seconds: null },
    { length_seconds: null },
  ]) {
    expect(lyricsOffset({ ...song, ...other })).toBeNull();
    expect(lyricsOffset({ ...song, ...other, first_line_ms: 8500 })).toBe(7500);
    expect(lyricsOffset({ ...song, ...other, first_line_ms: 0 })).toBe(-1000);
  }
});

test("lyrics without a time for every line cannot be followed", () => {
  for (const untimed of [
    [],
    [{ start_ms: null }],
    [...lines, { start_ms: null }],
  ]) {
    expect(
      lyricsOffset({ ...song, first_line_ms: 5, lines: untimed }),
    ).toBeNull();
  }
});

test("the current line is the last one that has started", () => {
  expect(currentLine(lines, 999)).toBeNull();
  expect(currentLine(lines, 1000)).toBe(0);
  expect(currentLine(lines, 3999)).toBe(0);
  expect(currentLine(lines, 4000)).toBe(2);
  expect(currentLine(lines, 999_999)).toBe(3);
});
