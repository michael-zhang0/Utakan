import { expect, test } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { createAccount, password, startFresh, stranger } from "./helpers";
import { ownerEmail, publishableKey, supabaseUrl } from "./local-supabase";

// Goes around the app and asks the database directly, as someone could who knows its
// address and publishable key.

async function signedIn(email: string) {
  await createAccount(email);
  const client = createClient(supabaseUrl, publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return client;
}

const song = {
  title: "散歩",
  artist: "駅前合唱団",
  source: "pasted",
  source_id: "1",
  youtube_id: null,
  lines: [
    { text: "駅まで歩く", start_ms: null, new_verse: false },
    { text: "空が青い", start_ms: null, new_verse: false },
  ],
};

async function ownerWithSong() {
  const owner = await signedIn(ownerEmail);
  const { data: id, error } = await owner.rpc("add_song", song);
  if (error) throw error;
  return { owner, id: id as string };
}

test.beforeEach(startFresh);

test("the owner can read their songs and lines", async () => {
  const { owner } = await ownerWithSong();

  expect((await owner.from("songs").select("title")).data).toEqual([
    { title: "散歩" },
  ]);
  expect(
    (await owner.from("lines").select("text").order("position")).data,
  ).toEqual([{ text: "駅まで歩く" }, { text: "空が青い" }]);
});

test("a stranger is refused everything", async () => {
  await ownerWithSong();

  for (const table of ["songs", "lines", "known_words", "reading_fixes"]) {
    const read = await stranger.from(table).select();
    expect(read.data, table).toBeNull();
    expect(read.error?.code, table).toBe("42501");
  }
  expect((await stranger.rpc("add_song", song)).error?.code).toBe("42501");
  const known = await stranger.rpc("known_in_song", {
    song: crypto.randomUUID(),
  });
  expect(known.error?.code).toBe("42501");
});

test("another account can neither see nor change the owner's songs", async () => {
  const { owner, id } = await ownerWithSong();
  const { data } = await owner.from("songs").select("user_id").single();
  const other = await signedIn("other@example.com");

  expect((await other.from("songs").select()).data).toEqual([]);
  expect((await other.from("lines").select()).data).toEqual([]);
  await other.from("songs").delete().eq("id", id);
  const asOwner = await other.from("songs").insert({
    user_id: data!.user_id,
    title: "x",
    artist: "x",
    source: "pasted",
    source_id: "2",
  });
  expect(asOwner.error?.code).toBe("42501");
  const intoSong = await other
    .from("lines")
    .insert({ song_id: id, position: 3, text: "x", new_verse: false });
  expect(intoSong.error?.code).toBe("42501");

  expect((await owner.from("songs").select("id")).data).toEqual([{ id }]);
  expect((await owner.from("lines").select("id")).data).toHaveLength(2);
});

test("only the owner can save a song's words, and nothing else in its lines", async () => {
  const { owner, id } = await ownerWithSong();
  const other = await signedIn("other@example.com");
  const word = (text: string) => [{ text, reading: null, base: text }];
  const save = (client: typeof owner, words: unknown) =>
    client.rpc("save_words", { song: id, words });
  const saved = async () =>
    (await owner.from("lines").select("words").order("position")).data;

  expect((await save(stranger, [word("x")])).error?.code).toBe("42501");
  await save(other, [word("x"), word("x")]);
  expect(await saved()).toEqual([{ words: null }, { words: null }]);

  expect((await save(owner, [word("a"), word("b")])).error).toBeNull();
  expect(await saved()).toEqual([{ words: word("a") }, { words: word("b") }]);
  expect((await save(owner, ["a"])).error?.code).toBe("23514");
  const text = await owner
    .from("lines")
    .update({ text: "x" })
    .eq("song_id", id);
  expect(text.error?.code).toBe("42501");
});

test("known words and corrected readings belong to one account", async () => {
  const { owner, id } = await ownerWithSong();
  const { data } = await owner.from("songs").select("user_id").single();
  const other = await signedIn("other@example.com");
  const word = { word: "空", reading: "そら" };
  const fix = { song_id: id, text: "空", reading: "くう" };

  expect((await owner.from("known_words").insert(word)).error).toBeNull();
  expect((await owner.from("reading_fixes").insert(fix)).error).toBeNull();

  for (const client of [stranger, other]) {
    const asOwner = { ...word, word: "駅", user_id: data!.user_id };
    const known = await client.from("known_words").insert(asOwner);
    expect(known.error?.code).toBe("42501");
    const fixed = await client
      .from("reading_fixes")
      .insert({ ...fix, text: "駅" });
    expect(fixed.error?.code).toBe("42501");
    await client.from("known_words").delete().eq("word", "空");
    await client.from("reading_fixes").delete().eq("song_id", id);
    await client
      .from("reading_fixes")
      .update({ reading: "から" })
      .eq("song_id", id);
  }
  expect((await other.from("known_words").select()).data).toEqual([]);
  expect((await other.from("reading_fixes").select()).data).toEqual([]);
  expect(
    (await owner.from("known_words").select("word, reading")).data,
  ).toEqual([word]);
  expect((await owner.from("reading_fixes").select()).data).toEqual([fix]);

  for (const reading of ["sora", "空", ""]) {
    const { error } = await owner
      .from("reading_fixes")
      .insert({ ...fix, text: "駅", reading });
    expect(error?.code, reading).toBe("23514");
  }
});

test("adding the same song at the same moment keeps one copy", async () => {
  const { owner, id } = await ownerWithSong();
  const answers = await Promise.all(
    [1, 2, 3].map(() => owner.rpc("add_song", song)),
  );

  expect(answers.map(({ data }) => data)).toEqual([id, id, id]);
  expect((await owner.from("lines").select("id")).data).toHaveLength(2);
});

test("only the owner can change a song's color, and only to one of its cover", async () => {
  const { owner, id } = await ownerWithSong();
  const { data: withCover } = await owner.rpc("add_song", {
    ...song,
    source: "lrclib",
    source_id: "2",
    cover: `https://cdn-images.dzcdn.net/images/cover/${"a".repeat(32)}/500x500-000000-80-0-0.jpg`,
    colors: ["#2140c4", "#ffe08a"],
    color: "#2140c4",
  });
  const color = (client: typeof owner, change: object) =>
    client.from("songs").update(change).eq("id", withCover).select("color");

  expect((await color(owner, { color: "#ffe08a" })).data).toHaveLength(1);
  expect((await color(owner, { color: "#000000" })).error?.code).toBe("23514");
  expect((await color(owner, { title: "x" })).error?.code).toBe("42501");
  expect((await color(stranger, { color: "#2140c4" })).error?.code).toBe(
    "42501",
  );
  const other = await signedIn("other@example.com");
  expect((await color(other, { color: "#2140c4" })).data).toEqual([]);

  const { data } = await owner.from("songs").select("id, color, cover");
  expect(data).toContainEqual({ id, color: null, cover: null });
  expect(data).toContainEqual(
    expect.objectContaining({ id: withCover, color: "#ffe08a" }),
  );
});

test("only the owner can change a song's video, and only to a video", async () => {
  const { owner, id } = await ownerWithSong();
  const video = (client: typeof owner, change: object) =>
    client.from("songs").update(change).eq("id", id).select("youtube_id");
  const right = {
    youtube_id: "aaaaaaaaaaa",
    youtube_seconds: 120,
    first_line_ms: 9000,
  };

  expect((await video(owner, right)).data).toEqual([
    { youtube_id: "aaaaaaaaaaa" },
  ]);
  expect((await video(owner, { youtube_id: "not a video" })).error?.code).toBe(
    "23514",
  );
  expect((await video(owner, { found_videos: {} })).error?.code).toBe("23514");
  expect((await video(stranger, right)).error?.code).toBe("42501");
  const other = await signedIn("other@example.com");
  expect((await video(other, right)).data).toEqual([]);
});

test("a cover can only be a picture on Deezer", async () => {
  const { owner } = await ownerWithSong();
  for (const cover of [
    "https://example.com/images/cover/x.jpg",
    "javascript:alert(1)",
  ]) {
    const { error } = await owner.rpc("add_song", {
      ...song,
      source_id: cover,
      cover,
    });
    expect(error?.code, cover).toBe("23514");
  }
});

test("removing a song removes its lines", async () => {
  const { owner, id } = await ownerWithSong();
  await owner.from("songs").delete().eq("id", id);
  expect((await owner.from("lines").select()).data).toEqual([]);
});
