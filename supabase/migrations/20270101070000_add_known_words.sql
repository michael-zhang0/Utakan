-- The words that the owner knows, in every song. `reading` is how the kanji are read, so
-- that knowing 宇宙 as うちゅう does not hide that a song reads it as そら.
create table public.known_words (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  word text not null check (char_length(word) between 1 and 100),
  reading text not null check (reading ~ '^[ぁ-ゖー]{0,100}$'),
  added_at timestamptz not null default now(),
  primary key (user_id, word, reading)
);

-- Readings that the owner corrected. Each one is for a word in one song.
create table public.reading_fixes (
  song_id uuid not null references public.songs on delete cascade,
  text text not null check (char_length(text) between 1 and 100),
  reading text not null check (reading ~ '^[ぁ-ゖ][ぁ-ゖー]{0,49}$'),
  primary key (song_id, text)
);

alter table public.known_words enable row level security;
alter table public.reading_fixes enable row level security;

create policy "Owners use their own known words" on public.known_words to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "Owners correct the readings of their own songs" on public.reading_fixes
  to authenticated
  using (song_id in (select id from public.songs where user_id = (select auth.uid())))
  with check (song_id in (select id from public.songs where user_id = (select auth.uid())));

revoke all on public.known_words, public.reading_fixes from anon, authenticated;
grant select, insert, delete on public.known_words to authenticated;
grant select, insert, delete, update on public.reading_fixes to authenticated;

-- The known words that occur in a song. Asking for all of them would stop at 1000.
create function public.known_in_song(song uuid)
returns table (word text, reading text)
language sql
stable
security invoker
set search_path = ''
as $$
  select known_words.word, known_words.reading
  from public.known_words
  where known_words.word in (
    select saved.value ->> 'base'
    from public.lines
    cross join lateral jsonb_array_elements(lines.words) as saved (value)
    where lines.song_id = known_in_song.song
  );
$$;

revoke all on function public.known_in_song from public, anon;
grant execute on function public.known_in_song to authenticated;
