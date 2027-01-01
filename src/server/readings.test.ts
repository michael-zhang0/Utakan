import { beforeEach, expect, test, vi } from "vitest";
import { findWords } from "./readings";
import { saveWords, type SavedSong } from "./songs";
import { splitLines } from "./words";

vi.mock("./songs", () => ({ saveWords: vi.fn() }));
vi.mock("./words", () => ({ splitLines: vi.fn() }));

const word = { text: "空", reading: "そら", base: "空" };
const song = (words: (typeof word)[] | null) =>
  ({ id: "1", lines: [{ text: "空", words }] }) as SavedSong;

beforeEach(() => vi.resetAllMocks());

test("words are worked out once and then saved", async () => {
  vi.mocked(splitLines).mockResolvedValue([[word]]);
  expect(await findWords(song(null))).toEqual([[word]]);
  expect(saveWords).toHaveBeenCalledWith("1", [[word]]);

  vi.mocked(splitLines).mockClear();
  expect(await findWords(song([word]))).toEqual([[word]]);
  expect(splitLines).not.toHaveBeenCalled();
});

test("without the dictionary the song still opens, and the log has no lyrics", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
  vi.mocked(splitLines).mockRejectedValue(new Error("空"));
  expect(await findWords(song(null))).toEqual([null]);
  expect(log.mock.calls.flat().join()).not.toContain("空");
});
