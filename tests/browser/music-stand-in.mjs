// Loaded into the app before it starts, see playwright.config.ts. Answers instead of
// Deezer, LRCLIB and YouTube, so that the tests never depend on them or download real lyrics. All
// songs here are made up. A search for "no covers" or "no lyrics" makes one of them fail.
import sharp from "sharp";

const coverOf = (name) =>
  `https://cdn-images.dzcdn.net/images/cover/${name.repeat(32)}/500x500-000000-80-0-0.jpg`;

const tracks = [
  {
    id: 1,
    title: "遠回り",
    artist: "夜道の会",
    album: "夜道",
    duration: 222,
    cover: "a",
  },
  {
    id: 2,
    title: "帰り道",
    artist: "夜道の会",
    album: "夜道",
    duration: 245,
    cover: "b",
  },
  {
    id: 3,
    title: "夜道",
    artist: "水槽ラジオ",
    album: "水槽",
    duration: 198,
    cover: "c",
  },
  {
    id: 4,
    title: "夜道 (Live)",
    artist: "水槽ラジオ",
    album: "水槽 Live",
    duration: 260,
    cover: "c",
  },
].map(({ artist, album, cover, ...track }) => ({
  ...track,
  artist: { name: artist },
  album: { title: album, cover_big: coverOf(cover) },
}));

const words = [
  "改札をぬけていつもの道",
  "今日は少し遠回り",
  "空が青い",
  "猫がいる",
];
const entry = (id, trackName, artistName, albumName, duration, lyrics) => ({
  id,
  trackName,
  artistName,
  albumName,
  duration,
  instrumental: false,
  plainLyrics: null,
  syncedLyrics: null,
  ...lyrics,
});
const plainLyrics = `${words.slice(0, 2).join("\n")}\n\n${words.slice(2).join("\n")}`;
const syncedLyrics = words
  .map((text, i) => `[00:${i + 10}.50] ${text}`)
  .join("\n");
const lyrics = [
  entry(11, "遠回り", "夜道の会", "夜道", 222, { plainLyrics, syncedLyrics }),
  entry(12, "遠回り", "夜道の会", "夜道", 223, {
    plainLyrics: "kyou wa tōmawari",
  }),
  entry(13, "帰り道", "夜道の会", "夜道", 245, { plainLyrics, syncedLyrics }),
  entry(14, "夜道", "水槽ラジオ", "水槽", 198, { plainLyrics }),
  entry(15, "夜道を歩く猫", "縁側クラブ", "縁側", 180, { instrumental: true }),
];

// What YouTube has. The artists' names and some titles are in romaji there.
const clip = (id, title, channelTitle, duration, more) => ({
  id,
  snippet: { title, channelTitle },
  contentDetails: { duration, licensedContent: true },
  status: { embeddable: true },
  ...more,
});
const videos = [
  clip("toomawari01", "Toomawari", "Yomichi no Kai - Topic", "PT3M43S"),
  clip("toomawari02", "夜道の会「遠回り」MV", "夜道の会", "PT4M10S"),
  clip("blocked5678", "Toomawari", "Yomichi no Kai - Topic", "PT3M42S", {
    status: { embeddable: false },
  }),
  clip("kaerimichi1", "夜道の会「帰り道」MV", "夜道の会", "PT4M31S"),
  clip("kaerimichi2", "Kaerimichi (Live)", "Yomichi no Kai - Topic", "PT4M6S"),
  clip("someoneelse", "帰り道", "別の人 - Topic", "PT5M"),
  clip("pasted56789", "散歩の歌", "駅前合唱団", "PT2M"),
];
// Answers the searches for this song once, as if the daily limit was used up after that.
const once = clip("onlyonce567", "一度だけ MV", "駅前合唱団", "PT3M");
let searchesForOnce = 0;
videos.push(once);
const romaji = { 遠回り: "Toomawari", 帰り道: "Kaerimichi" };

// Blue with some yellow, only greys, and red.
const pictures = {
  a: ["#2140c4", "#ffe08a"],
  b: ["#777777", "#333333"],
  c: ["#d63f27", "#f6f8ff"],
};
function draw([color, other]) {
  const box = { width: 250, height: 80, channels: 3, background: other };
  return sharp({
    create: { width: 250, height: 250, channels: 3, background: color },
  })
    .composite([{ input: { create: box }, top: 170, left: 0 }])
    .png()
    .toBuffer();
}

const has = (query, ...names) =>
  names.some((name) => name.includes(query) || query.includes(name));

async function answer({ hostname, pathname, searchParams }, language) {
  const query = searchParams.get("q") ?? searchParams.get("track_name") ?? "";
  if (hostname === "youtube.googleapis.com") {
    const isOnce = query.includes("一度だけ");
    if (isOnce) searchesForOnce += 1;
    if (query.includes("used up") || (isOnce && searchesForOnce > 2)) {
      return Response.json(
        { error: { errors: [{ reason: "quotaExceeded" }] } },
        { status: 403 },
      );
    }
    if (pathname.endsWith("/search")) {
      const items = isOnce ? [once] : /遠回り|帰り道/.test(query) ? videos : [];
      return Response.json({
        items: items.map(({ id }) => ({ id: { videoId: id } })),
      });
    }
    const ids = searchParams.get("id").split(",");
    return Response.json({
      items: videos.filter(({ id }) => ids.includes(id)),
    });
  }
  if (hostname === "api.deezer.com") {
    if (pathname === "/search/artist") {
      const found = query === "夜道の会";
      return Response.json({
        data: found ? [{ id: 7, name: "Yomichi no Kai" }] : [],
      });
    }
    if (pathname === "/artist/7/top") {
      const own = tracks.filter(({ artist }) => artist.name === "夜道の会");
      return Response.json({
        data: own.map((track) => ({
          ...track,
          title: language === "en" ? romaji[track.title] : track.title,
        })),
      });
    }
    if (query.includes("no covers")) return new Response("", { status: 503 });
    if (pathname === "/search") {
      return Response.json({
        data: tracks.filter(({ title, artist }) =>
          has(query, title, artist.name),
        ),
      });
    }
    const id = Number(pathname.split("/").pop());
    return Response.json(
      tracks.find((track) => track.id === id) ?? { error: { code: 800 } },
    );
  }
  if (hostname === "lrclib.net") {
    if (query.includes("no lyrics")) return new Response("", { status: 503 });
    if (pathname === "/api/search") {
      return Response.json(
        lyrics.filter(({ trackName, artistName }) =>
          has(query, trackName, artistName),
        ),
      );
    }
    const id = Number(pathname.split("/").pop());
    const found = lyrics.find((entry) => entry.id === id);
    return found ? Response.json(found) : new Response("{}", { status: 404 });
  }
  if (hostname === "cdn-images.dzcdn.net") {
    return new Response(await draw(pictures[pathname.split("/")[3][0]]));
  }
}

const realFetch = globalThis.fetch;
globalThis.fetch = async (input, options) => {
  const address = input instanceof Request ? input.url : String(input);
  const language = new Headers(options?.headers).get("Accept-Language");
  return (
    (await answer(new URL(address), language)) ?? realFetch(input, options)
  );
};
