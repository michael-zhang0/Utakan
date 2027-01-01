-- The words of each line with their readings. Empty until the app has worked them out,
-- which it does when a song is opened.

alter table public.lines
  add column words jsonb check (
    jsonb_typeof(words) = 'array' and jsonb_array_length(words) <= 500
  );

grant update (words) on public.lines to authenticated;

-- Saves the words of all lines of a song at once, in the order of the lines.
create function public.save_words(song uuid, words jsonb) returns void
language sql
security invoker
set search_path = ''
as $$
  update public.lines
  set words = line.value
  from jsonb_array_elements(save_words.words) with ordinality as line (value, position)
  where lines.song_id = save_words.song and lines.position = line.position;
$$;

revoke all on function public.save_words from public, anon;
grant execute on function public.save_words to authenticated;
