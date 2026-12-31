-- What a found song has besides its lyrics: its album, length, cover and colors.

alter table public.songs
  add column album text check (char_length(album) between 1 and 200),
  add column length_seconds integer check (length_seconds > 0),
  -- Only the link. Deezer does not allow keeping its pictures.
  add column cover text check (
    cover ~ '^https://cdn-images\.dzcdn\.net/images/cover/[0-9a-f]{32}/[0-9]+x[0-9]+[0-9a-z-]*\.jpg$'
  ),
  -- The colors found in the cover, the most common one first. Empty if it is nearly grey.
  add column colors text[] not null default '{}' check (
    cardinality(colors) <= 5 and array_to_string(colors, '', '?') ~ '^(#[0-9a-f]{6})*$'
  ),
  -- The one that the song's page uses.
  add column color text check (color is null or color = any (colors)),
  add column use_app_color boolean not null default false;

grant update (color, use_app_color) on public.songs to authenticated;

-- The same function with more to save. The new values can be left out, so a version of
-- the app from before this change keeps working.
drop function public.add_song(text, text, text, text, text, jsonb);

create function public.add_song(
  title text,
  artist text,
  source text,
  source_id text,
  youtube_id text,
  lines jsonb,
  album text default null,
  length_seconds integer default null,
  cover text default null,
  colors text[] default '{}',
  color text default null
) returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  song uuid;
begin
  insert into public.songs (
    title, artist, source, source_id, youtube_id,
    album, length_seconds, cover, colors, color
  )
  values (
    add_song.title, add_song.artist, add_song.source, add_song.source_id, add_song.youtube_id,
    add_song.album, add_song.length_seconds, add_song.cover, add_song.colors, add_song.color
  )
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
