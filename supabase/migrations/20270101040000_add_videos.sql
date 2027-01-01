-- What the app knows about a song's video. `youtube_id` is there since the first tables.

alter table public.songs
  -- YouTube's own data, which may be kept for 30 days and then has to be asked again.
  add column youtube_seconds integer check (youtube_seconds > 0),
  add column youtube_checked_at timestamptz,
  -- When the first line is sung, if the video starts differently from the recording.
  -- Filled in by following the lyrics, which comes after playing.
  add column first_line_ms integer check (first_line_ms >= 0);

grant update (youtube_id, youtube_seconds, youtube_checked_at, first_line_ms)
  on public.songs to authenticated;
