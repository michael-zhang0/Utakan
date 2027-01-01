type TimedLine = { start_ms: number | null };

/** Partly timed lyrics would mark the wrong line wherever a time is missing. */
export const isTimed = (lines: TimedLine[]) =>
  lines.length > 0 && lines.every(({ start_ms }) => start_ms !== null);

/**
 * How many milliseconds later the lines are sung in the video than in the recording that
 * their times belong to, or null if nobody knows.
 */
export function lyricsOffset(song: {
  length_seconds: number | null;
  youtube_seconds: number | null;
  first_line_ms: number | null;
  lines: TimedLine[];
}) {
  if (!isTimed(song.lines)) return null;
  if (song.first_line_ms !== null) {
    return song.first_line_ms - song.lines[0]!.start_ms!;
  }
  if (song.length_seconds === null || song.youtube_seconds === null)
    return null;
  return Math.abs(song.length_seconds - song.youtube_seconds) <= 2 ? 0 : null;
}

/** The index of the line that is sung at a time, or null before the first one. */
export function currentLine(lines: TimedLine[], ms: number) {
  const index = lines.findLastIndex(
    ({ start_ms }) => start_ms !== null && start_ms <= ms,
  );
  return index < 0 ? null : index;
}
