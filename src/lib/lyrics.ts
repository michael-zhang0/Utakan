export type Line = {
  text: string;
  /** When the line is sung, or null if the lyrics do not say. */
  startMs: number | null;
  newVerse: boolean;
};

const time = String.raw`(\d{1,3}):(\d{2}(?:[.:]\d{1,3})?)`;
const timesInFront = new RegExp(String.raw`^\s*(?:\[${time}\]\s*)+`);
const timeInFront = new RegExp(String.raw`\[${time}\]`, "g");
const timeInside = new RegExp(`<${time}>`, "g");
const offsetNote = /^\s*\[offset:\s*([+-]?\d+)\s*\]\s*$/i;
// Notes about the file, such as [ar:the artist].
const otherNote = /^\s*\[(?:ti|ar|al|au|lr|by|re|ve|tool|length|#):?.*\]\s*$/i;
// Characters that take no space, which would make two equal words look different.
const invisible = /[\p{Cc}\u200B-\u200D\u2060\uFEFF]/gu;

function toMs(minutes: string, seconds: string) {
  const whole = Number(minutes) * 60 + Number(seconds.replace(":", "."));
  return Math.round(whole * 1000);
}

/** Reads plain lyrics, and lyrics with timing codes such as [00:12.50] (LRC files). */
export function parseLyrics(lyrics: string): Line[] {
  const rows = lyrics.normalize("NFC").split(/\r\n|\r|\n/);
  // A positive offset means that every line is sung earlier than its code says.
  const offset = Number(
    rows.map((row) => offsetNote.exec(row)?.[1]).find(Boolean) ?? 0,
  );

  const found: { text: string; startMs: number | null }[] = [];
  for (const row of rows) {
    if (offsetNote.test(row) || otherNote.test(row)) continue;
    const codes = timesInFront.exec(row)?.[0] ?? "";
    const text = row
      .slice(codes.length)
      .replace(timeInside, "")
      .replace(invisible, "")
      .trim();
    const starts = [...codes.matchAll(timeInFront)].map(
      ([, minutes, seconds]) => Math.max(0, toMs(minutes!, seconds!) - offset),
    );
    if (starts.length === 0) found.push({ text, startMs: null });
    for (const startMs of starts) found.push({ text, startMs });
  }

  // A chorus is often written once with several times. Without a time for every line,
  // the order in the text is the only one there is.
  if (found.every(({ text, startMs }) => !text || startMs !== null)) {
    const timed = found.filter(({ startMs }) => startMs !== null);
    if (timed.length > 0) {
      found.splice(
        0,
        found.length,
        ...timed.sort((a, b) => a.startMs! - b.startMs!),
      );
    }
  }

  const lines: Line[] = [];
  let newVerse = false;
  for (const { text, startMs } of found) {
    if (text) lines.push({ text, startMs, newVerse });
    newVerse = !text && lines.length > 0;
  }
  return lines;
}
