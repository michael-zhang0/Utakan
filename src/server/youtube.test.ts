import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { findVideos, lookUpVideo } from "./youtube";

const key = "made-up-key";
const song = { title: "遠回り", artist: "夜道の会", seconds: 222 };
const answer =
  (body: unknown, status = 200) =>
  () =>
    Promise.resolve(Response.json(body, { status }));
const item = (changes: object = {}) => ({
  id: "aaaaaaaaaaa",
  snippet: { title: "遠回り", channelTitle: "夜道の会 - Topic" },
  contentDetails: { duration: "PT3M42S", licensedContent: true },
  status: { embeddable: true },
  ...changes,
});
const fetched = vi.fn<typeof fetch>();

beforeEach(() => {
  vi.stubGlobal("fetch", fetched);
  vi.stubEnv("YOUTUBE_API_KEY", key);
  fetched.mockReset();
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

test("the key is sent in a header, never in an address", async () => {
  fetched.mockImplementation(answer({ items: [item()] }));
  expect((await lookUpVideo("aaaaaaaaaaa")).data).toMatchObject({
    seconds: 222,
  });
  const [address, options] = fetched.mock.calls[0]!;
  expect(String(address)).not.toContain(key);
  expect(new Headers(options?.headers).get("X-Goog-Api-Key")).toBe(key);
});

test("without a key, nothing is sent anywhere", async () => {
  vi.stubEnv("YOUTUBE_API_KEY", " ");
  expect(await findVideos(song, [], "sure")).toEqual({ problem: "no key" });
  expect(await lookUpVideo("aaaaaaaaaaa")).toEqual({ problem: "no key" });
  expect(fetched).not.toHaveBeenCalled();
});

test("says why YouTube did not help", async () => {
  const refusal = (reason: string) => ({ error: { errors: [{ reason }] } });
  const cases = [
    [answer(refusal("quotaExceeded"), 403), "limit"],
    [answer(refusal("rateLimitExceeded"), 429), "limit"],
    [answer(refusal("badRequest"), 400), "bad key"],
    [answer(refusal("forbidden"), 403), "bad key"],
    [answer({}, 503), "unreachable"],
    [() => Promise.resolve(new Response("<html>")), "unreachable"],
    [() => Promise.reject(new Error("offline")), "unreachable"],
  ] as const;
  for (const [reply, problem] of cases) {
    fetched.mockImplementation(reply);
    expect(await lookUpVideo("aaaaaaaaaaa")).toEqual({ problem });
  }
});

test("a video that is gone or cannot be played on other sites is no video", async () => {
  for (const items of [
    [],
    [item({ status: { embeddable: false } })],
    [item({ contentDetails: { duration: "P0D" } })],
  ]) {
    fetched.mockImplementation(answer({ items }));
    expect(await lookUpVideo("aaaaaaaaaaa")).toEqual({ data: null });
  }
});

test("a sure match takes one search, and a broken video is left out", async () => {
  const searches = () =>
    fetched.mock.calls.filter(([url]) => String(url).includes("/v3/search"))
      .length;
  fetched.mockImplementation((input) => {
    const { hostname, pathname } = new URL(String(input));
    if (hostname !== "youtube.googleapis.com") return answer({ data: [] })();
    return pathname.endsWith("/search")
      ? answer({ items: [{ id: { videoId: "aaaaaaaaaaa" } }] })()
      : answer({ items: [item()] })();
  });

  expect((await findVideos(song, [], "sure")).data?.sure?.id).toBe(
    "aaaaaaaaaaa",
  );
  expect(searches()).toBe(1);
  expect((await findVideos(song, ["aaaaaaaaaaa"], "sure")).data).toEqual({
    sure: null,
    closest: [],
    complete: true,
  });
});

test("keeps what the first search found if the second one is refused", async () => {
  const near = item({
    contentDetails: { duration: "PT4M", licensedContent: true },
  });
  let searches = 0;
  fetched.mockImplementation((input) => {
    const { hostname, pathname } = new URL(String(input));
    if (hostname !== "youtube.googleapis.com") return answer({ data: [] })();
    if (!pathname.endsWith("/search")) return answer({ items: [near] })();
    searches += 1;
    return searches === 1
      ? answer({ items: [{ id: { videoId: "aaaaaaaaaaa" } }] })()
      : answer({ error: { errors: [{ reason: "quotaExceeded" }] } }, 403)();
  });

  const { data } = await findVideos(song, [], "sure");
  expect(data?.closest.map(({ id }) => id)).toEqual(["aaaaaaaaaaa"]);
  expect(data?.complete).toBe(false);
});
