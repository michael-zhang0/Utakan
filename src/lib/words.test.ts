// @vitest-environment node
import { describe, expect, test } from "vitest";
import { otherReadings, splitLines } from "@/server/words";
import {
  furigana,
  kanjiReading,
  toReading,
  toRomaji,
  type Word,
} from "./words";

const words = async (line: string) => (await splitLines([line]))[0]!;
const readings = async (line: string) =>
  (await words(line)).map(({ text, reading }) => `${text}=${reading}`);
const romaji = (words: Word[]) =>
  words
    .map(({ text, reading }) => (reading ? toRomaji(reading) : text))
    .join(" ");

describe("words of a line", () => {
  test("joined together they are the line again", async () => {
    for (const line of [
      "　夜道を 歩く、ずっと…「ね」",
      "Hello 世界 2人",
      "𠮷野家へ\u3000行こう!?",
      "ラララ",
      "(oh oh)",
    ]) {
      const texts = (await words(line)).map(({ text }) => text);
      expect(texts.join("")).toBe(line);
    }
  });

  test("an inflected word is one word and keeps its dictionary form", async () => {
    expect(await words("道を歩いた")).toEqual([
      { text: "道", reading: "みち", base: "道" },
      { text: "を", reading: "を", base: "を" },
      { text: "歩いた", reading: "あるいた", base: "歩く" },
    ]);
    for (const [line, base] of [
      ["歩かなければ", "歩く"],
      ["忘れられない", "忘れる"],
      ["行っちゃった", "行く"],
      ["笑ってた", "笑う"],
      ["行こう", "行く"],
    ]) {
      const found = await words(line!);
      expect(found, line).toHaveLength(1);
      expect(found[0]!.base).toBe(base);
    }
  });

  test.each([
    ["二人で歩く", "二人=ふたり"],
    ["一人の部屋", "一人=ひとり"],
    ["十日たった", "十日=とおか"],
    ["十二人いる", "十二人=じゅうににん"],
    ["何度も", "何度=なんど"],
    ["花と君と", "君=きみ"],
  ])("%s has %s", async (line, expected) => {
    expect(await readings(line)).toContain(expected);
  });

  test("an unknown word has no reading, and neither have digits or English", async () => {
    expect(await readings("昏い")).toContain("昏=null");
    expect(await readings("Hello 20歳")).toEqual([
      "Hello=null",
      " =null",
      "20=null",
      "歳=さい",
    ]);
  });
});

describe("kana above the kanji only", () => {
  test.each([
    ["食べる", "たべる", "食(た)べる"],
    ["積み上げ", "つみあげ", "積(つ)み上(あ)げ"],
    ["夜道", "よみち", "夜道(よみち)"],
    ["ビー玉", "びーだま", "ビー玉(だま)"],
    ["お茶の間", "おちゃのま", "お茶(ちゃ)の間(ま)"],
    ["時々", "ときどき", "時々(ときどき)"],
    ["そら", "そら", "そら"],
    // The kana do not fit, so the whole word gets the reading.
    ["食べる", "くう", "食べる(くう)"],
    ["昏", null, "昏"],
  ])("%s read %s is %s", (text, reading, expected) => {
    const parts = furigana({ text, reading, base: text });
    expect(
      parts
        .map(({ text, above }) => text + (above ? `(${above})` : ""))
        .join(""),
    ).toBe(expected);
  });
});

describe("romaji", () => {
  test.each([
    ["きょう", "kyou"],
    ["おおきい", "ookii"],
    ["がっこう", "gakkou"],
    ["まっちゃ", "matcha"],
    ["しんいち", "shin'ichi"],
    ["しんぶん", "shinbun"],
    ["つづく", "tsuzuku"],
    ["すーぱー", "suupaa"],
    ["ぱーてぃー", "paatii"],
    ["ふぁん", "fan"],
    ["あっ", "a"],
    ["じゃあ", "jaa"],
    ["ゔぁいおりん", "vaiorin"],
  ])("%s is %s", (kana, latin) => expect(toRomaji(kana)).toBe(latin));

  test("particles are written as they are said", async () => {
    expect(romaji(await words("夜道を歩く"))).toBe("yomichi o aruku");
    expect(romaji(await words("僕は東京へ行った"))).toBe(
      "boku wa toukyou e itta",
    );
    expect(romaji(await words("花が母へ"))).toBe("hana ga haha e");
    expect(romaji(await words("ラララ"))).toBe("rarara");
    expect(romaji(await words("こんにちは"))).toBe("konnichiwa");
  });
});

describe("knowing a word", () => {
  const key = async (line: string) => {
    const word = (await words(line))[0]!;
    return `${word.base} ${kanjiReading(word)}`;
  };

  test("covers all its forms", async () => {
    for (const form of ["歩く", "歩いた", "歩かない", "歩こう"]) {
      expect(await key(form), form).toBe("歩く ある");
    }
    for (const form of ["来る", "来た", "来ない"]) {
      expect(await key(form), form).toBe("来る く");
    }
  });

  test("does not cover the same word with another reading", () => {
    const word = (reading: string) =>
      kanjiReading({ text: "宇宙", reading, base: "宇宙" });
    expect(word("うちゅう")).not.toBe(word("そら"));
  });
});

describe("other readings", () => {
  test.each([
    ["間", ["ま", "かん", "あいだ", "けん"]],
    ["側", ["がわ", "そば", "かわ"]],
    ["開いた", ["ひらいた", "あいた"]],
    // あけび, a first name, is left out.
    ["明日", ["あした", "あす"]],
    ["宇宙", ["うちゅう"]],
    ["昏", []],
    ["二人", []],
    ["", []],
  ])("%s has %j, everyday ones first", async (text, expected) => {
    expect(await otherReadings(text)).toEqual(expected);
  });
});

test.each([
  [" そら ", "そら"],
  ["ソラ", "そら"],
  ["ｿﾗ", "そら"],
  ["びーだま", "びーだま"],
  ["sora", null],
  ["空", null],
  ["", null],
  ["ー", null],
  ["あ".repeat(51), null],
])("a typed reading %j becomes %j", (typed, reading) =>
  expect(toReading(typed)).toBe(reading),
);
