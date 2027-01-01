-- What a search on YouTube found for a song, so that it is not repeated. YouTube allows
-- 100 searches a day, and its data may be kept for 30 days.

alter table public.songs
  add column found_videos jsonb not null default '[]' check (
    jsonb_typeof(found_videos) = 'array' and jsonb_array_length(found_videos) <= 10
  ),
  add column videos_searched_at timestamptz;

grant update (found_videos, videos_searched_at) on public.songs to authenticated;
