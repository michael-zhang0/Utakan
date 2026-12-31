-- Songs and their lyrics. Each row belongs to one account, and nobody else can read it.

create table public.songs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  artist text not null check (char_length(artist) between 1 and 200),
  -- Where the lyrics came from, and what identifies them there. Pasted lyrics have no
  -- number of their own, so the app makes one from the text.
  source text not null check (source in ('pasted', 'lrclib')),
  source_id text not null check (char_length(source_id) between 1 and 100),
  youtube_id text check (youtube_id ~ '^[A-Za-z0-9_-]{11}$'),
  added_at timestamptz not null default now(),
  unique (user_id, source, source_id)
);

-- One row for each line, so that a saved word can point to the line it came from.
create table public.lines (
  id uuid primary key default gen_random_uuid(),
  song_id uuid not null references public.songs on delete cascade,
  position integer not null check (position > 0),
  text text not null check (char_length(text) between 1 and 500),
  -- When the line is sung. Empty if the lyrics have no timing.
  start_ms integer check (start_ms >= 0),
  new_verse boolean not null,
  unique (song_id, position)
);

alter table public.songs enable row level security;
alter table public.lines enable row level security;

create policy "Owners use their own songs" on public.songs to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "Owners use the lines of their own songs" on public.lines to authenticated
  using (song_id in (select id from public.songs where user_id = (select auth.uid())))
  with check (song_id in (select id from public.songs where user_id = (select auth.uid())));

-- Some projects open new tables to everyone who knows the address, and some to nobody.
-- This gives the same result in both.
revoke all on public.songs, public.lines from anon, authenticated;
grant select, insert, delete on public.songs, public.lines to authenticated;

-- Saves a song and all its lines, or nothing. Returns the song that is already there if
-- it was added before, also when two requests arrive at the same moment.
create function public.add_song(
  title text,
  artist text,
  source text,
  source_id text,
  youtube_id text,
  lines jsonb
) returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  song uuid;
begin
  insert into public.songs (title, artist, source, source_id, youtube_id)
  values (add_song.title, add_song.artist, add_song.source, add_song.source_id, add_song.youtube_id)
  on conflict do nothing
  returning id into song;

  if song is null then
    select songs.id into strict song
    from public.songs
    where songs.user_id = (select auth.uid())
      and songs.source = add_song.source
      and songs.source_id = add_song.source_id;
    return song;
  end if;

  insert into public.lines (song_id, position, text, start_ms, new_verse)
  select song, line.position, line.value ->> 'text', (line.value ->> 'start_ms')::integer,
    (line.value ->> 'new_verse')::boolean
  from jsonb_array_elements(add_song.lines) with ordinality as line (value, position);

  return song;
end;
$$;

revoke all on function public.add_song from public, anon;
grant execute on function public.add_song to authenticated;
