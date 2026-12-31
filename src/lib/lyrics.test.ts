import { expect, test } from "vitest";
import { parseLyrics } from "./lyrics";

const line = (
  text: string,
  startMs: number | null = null,
  newVerse = false,
) => ({
  text,
  startMs,
  newVerse,
});

test("each line of text is one line, and an empty line starts a new verse", () => {
  expect(parseLyrics("駅まで歩く\r\n空が青い\n\n\n　猫がいる　\n")).toEqual([
    line("駅まで歩く"),
    line("空が青い"),
    line("猫がいる", null, true),
  ]);
});

test("timing codes become start times and are not shown", () => {
  expect(
    parseLyrics(
      "[ti:散歩]\n[00:01.50]駅まで歩く\n[00:04.05] 空が青い\n[01:02]猫がいる",
    ),
  ).toEqual([
    line("駅まで歩く", 1500),
    line("空が青い", 4050),
    line("猫がいる", 62000),
  ]);
});

test("a line with several times is repeated, in the order it is sung", () => {
  expect(
    parseLyrics("[00:01.00][00:09.00]駅まで歩く\n[00:05.00]空が青い"),
  ).toEqual([
    line("駅まで歩く", 1000),
    line("空が青い", 5000),
    line("駅まで歩く", 9000),
  ]);
});

test("a time without words starts a new verse", () => {
  expect(
    parseLyrics("[00:01.00]駅まで歩く\n[00:05.00]\n[00:09.00]空が青い"),
  ).toEqual([line("駅まで歩く", 1000), line("空が青い", 9000, true)]);
});

test("a positive offset makes lines start earlier, but never before zero", () => {
  expect(
    parseLyrics("[offset:+500]\n[00:00.20]駅まで歩く\n[00:02.00]空が青い"),
  ).toEqual([line("駅まで歩く", 0), line("空が青い", 1500)]);
});

test("times inside a line are left out, and other brackets stay", () => {
  expect(
    parseLyrics("[00:01.00]<00:01.00>駅まで <00:01.80>歩く\n[サビ]\n空が青い"),
  ).toEqual([line("駅まで 歩く", 1000), line("[サビ]"), line("空が青い")]);
});

test("invisible characters are removed", () => {
  expect(parseLyrics("\uFEFF駅\u200Bまで\u0000歩く")).toEqual([
    line("駅まで歩く"),
  ]);
});
