import { bareTitle, copies, letters } from "./song-search";

/** An upload on YouTube. */
export type Video = {
  id: string;
  title: string;
  channel: string;
  seconds: number;
  /** Whether YouTube knows the company that owns the music. */
  licensed: boolean;
};

/** A song, with every spelling of its title and artist that is known. */
export type WantedSong = {
  titles: string[];
  artists: string[];
  /** Null if the lyrics were pasted without a length. */
  seconds: number | null;
};

// YouTube puts the official audio of an artist on a channel with this ending.
const topic = / - Topic$/;
const versions =
  /\b(live|ver|version|remix|mix|cover|covered|edit|remaster(ed)?|acoustic|demo|short|teaser|trailer|tour|piano|sped|slowed|nightcore|first take|reaction|english|chinese|korean)\b|ライブ|カバー|歌ってみた|弾き語り|アコースティック|予告|ドキュメント|メイキング/i;
// What artists add to the name of their own channel.
const channelWords =
  /official|youtube|channel|vevo|music|公式|チャンネル|オフィシャル/gi;

/** "Yoru Hanako" and "Hanako Yoru" give the same text. */
const anyOrder = (name: string) =>
  name
    .split(/[\s\-・]+/)
    .map(letters)
    .filter(Boolean)
    .sort()
    .join("");

function isArtistsChannel(channel: string, artists: string[]) {
  if (topic.test(channel)) {
    const name = anyOrder(channel.replace(topic, ""));
    return artists.some((artist) => anyOrder(artist) === name);
  }
  // Nothing may be left, because fans also put the artist's name in theirs.
  const names = artists
    .map(letters)
    .filter(Boolean)
    .sort((a, b) => b.length - a.length);
  const whole = letters(channel);
  const rest = names.reduce((left, name) => left.replaceAll(name, ""), whole);
  return rest !== whole && rest.replace(channelWords, "") === "";
}

/** YouTube's own results for a song. Opening them uses none of the daily searches. */
export const searchAddress = ({
  title,
  artist,
}: {
  title: string;
  artist: string;
}) =>
  `https://www.youtube.com/results?${new URLSearchParams({ search_query: `${title} ${artist}` })}`;

/** Finds the video that surely has this recording, and the ones that come closest, best first. */
export function rankVideos(
  { titles, artists, seconds }: WantedSong,
  videos: Video[],
): { sure: Video | null; closest: Video[] } {
  const wanted = titles.map(letters).filter(Boolean);
  const unique = videos.filter(
    ({ id }, index) => videos.findIndex((video) => video.id === id) === index,
  );
  const judged = unique
    .filter(({ title, channel }) => !copies.test(`${title} ${channel}`))
    .map((video) => {
      const audio = topic.test(video.channel);
      const own = isArtistsChannel(video.channel, artists);
      const named = audio
        ? wanted.includes(letters(video.title)) ||
          wanted.includes(bareTitle(video.title))
        : wanted.some((title) => letters(video.title).includes(title));
      // Part of the song's own title is not a sign of another version.
      const plain =
        !versions.test(video.title) || wanted.includes(letters(video.title));
      const away = seconds === null ? null : Math.abs(video.seconds - seconds);
      const fits = away !== null && away <= 2;
      return {
        video,
        audio,
        away: away ?? 0,
        sure:
          own &&
          named &&
          plain &&
          (audio ? fits || away === null : fits && video.licensed),
        offered: own ? named || fits : named && fits && video.licensed,
        points:
          (own ? 8 : 0) + (plain ? 4 : 0) + (named ? 2 : 0) + (fits ? 1 : 0),
      };
    })
    .sort(
      (a, b) =>
        b.points - a.points ||
        Number(b.audio) - Number(a.audio) ||
        a.away - b.away,
    );

  return {
    sure: judged.find(({ sure }) => sure)?.video ?? null,
    closest: judged.filter(({ offered }) => offered).map(({ video }) => video),
  };
}
