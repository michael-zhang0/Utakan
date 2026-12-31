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

  for (const table of ["songs", "lines"]) {
    const read = await stranger.from(table).select();
    expect(read.data, table).toBeNull();
    expect(read.error?.code, table).toBe("42501");
  }
  expect((await stranger.rpc("add_song", song)).error?.code).toBe("42501");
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

test("adding the same song at the same moment keeps one copy", async () => {
  const { owner, id } = await ownerWithSong();
  const answers = await Promise.all(
    [1, 2, 3].map(() => owner.rpc("add_song", song)),
  );

  expect(answers.map(({ data }) => data)).toEqual([id, id, id]);
  expect((await owner.from("lines").select("id")).data).toHaveLength(2);
});

test("removing a song removes its lines", async () => {
  const { owner, id } = await ownerWithSong();
  await owner.from("songs").delete().eq("id", id);
  expect((await owner.from("lines").select()).data).toEqual([]);
});
