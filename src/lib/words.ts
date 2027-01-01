/** A word in a lyric line. Joined together, a line's words are the line again. */
export type Word = {
  text: string;
  /** In hiragana, or null for English, digits, signs and words nobody knows. */
  reading: string | null;
  /** The form that a dictionary lists, such as 歩く for 歩いた. */
  base: string;
};

/** A word that the owner knows, by its dictionary form and `kanjiReading`. */
export type KnownWord = { word: string; reading: string };
/** A reading that the owner corrected, for every place in a song that has this text. */
export type ReadingFix = { text: string; reading: string };

export const readingsModes = ["none", "all", "smart", "romaji"] as const;
/** What a song's page shows above the words. */
export type ReadingsMode = (typeof readingsModes)[number];

export const toHiragana = (text: string) =>
  text.replace(/[ァ-ヶ]/g, (kana) =>
    String.fromCharCode(kana.charCodeAt(0) - 0x60),
  );

/** Splits a word so that the kana go only above its kanji: 食(た)べる. */
export function furigana({
  text,
  reading,
}: Word): { text: string; above?: string }[] {
  const parts = text.match(/[ぁ-ゖァ-ヺー]+|[^ぁ-ゖァ-ヺー]+/g) ?? [];
  const isKana = (part: string) => /^[ぁ-ゖァ-ヺー]/.test(part);
  if (!reading || parts.every(isKana)) return [{ text }];

  const fits = new RegExp(
    `^${parts.map((part) => (isKana(part) ? `(${toHiragana(part)})` : "(.+?)")).join("")}$`,
  ).exec(reading);
  if (!fits) return [{ text, above: reading }];
  return parts.map((part, i) =>
    isKana(part) ? { text: part } : { text: part, above: fits[i + 1]! },
  );
}

/** Whether someone can look at this word, as opposed to English, digits and signs. */
export const isJapanese = ({ text, reading }: Word) =>
  reading !== null || /\p{Script=Han}/u.test(text);

/**
 * How the kanji of a word are read. With the word's dictionary form it tells which word
 * someone knows: 歩いた and 歩く share ある, but 開く can be あ or ひら.
 */
export function kanjiReading(word: Word) {
  // The only verb whose kanji changes its reading.
  if (word.base === "来る" && /^[くきこ]/.test(word.reading ?? "")) return "く";
  return furigana(word)
    .map(({ above }) => above ?? "")
    .join("");
}

/** What someone typed as a reading, in hiragana, or null if it is not one. */
export function toReading(typed: string) {
  const kana = toHiragana(typed.normalize("NFKC").trim());
  return /^[ぁ-ゖ][ぁ-ゖー]{0,49}$/.test(kana) ? kana : null;
}

const vowels = "aiueo";
const rows: [kana: string, consonant: string][] = [
  ["あいうえお", ""],
  ["かきくけこ", "k"],
  ["がぎぐげご", "g"],
  ["さしすせそ", "s"],
  ["ざじずぜぞ", "z"],
  ["たちつてと", "t"],
  ["だぢづでど", "d"],
  ["なにぬねの", "n"],
  ["はひふへほ", "h"],
  ["ばびぶべぼ", "b"],
  ["ぱぴぷぺぽ", "p"],
  ["まみむめも", "m"],
  ["らりるれろ", "r"],
  ["ぁぃぅぇぉ", ""],
];
const latin: Record<string, string> = {
  ...Object.fromEntries(
    rows.flatMap(([kana, consonant]) =>
      [...kana].map((sign, i) => [sign, consonant + vowels[i]]),
    ),
  ),
  ...{ し: "shi", じ: "ji", ち: "chi", ぢ: "ji", つ: "tsu", づ: "zu" },
  ...{ ふ: "fu", や: "ya", ゆ: "yu", よ: "yo", わ: "wa", ゐ: "i", ゑ: "e" },
  ...{ を: "o", ん: "n", ゔ: "vu", ゃ: "ya", ゅ: "yu", ょ: "yo", ゎ: "wa" },
};

/** Writes hiragana in Latin letters, with long sounds as in kana: きょう is kyou. */
export function toRomaji(kana: string) {
  let romaji = "";
  let doubles = false;
  for (const sign of kana) {
    if (sign === "っ") {
      doubles = true;
      continue;
    }
    let next = latin[sign] ?? sign;
    if (sign === "ー") {
      next = /[aiueo]$/.exec(romaji)?.[0] ?? "";
    } else if ("ゃゅょ".includes(sign) && /i$/.test(romaji)) {
      // しゃ is sha, but きゃ is kya.
      romaji = romaji.slice(0, -1);
      if (/(sh|ch|j)$/.test(romaji)) next = next.slice(1);
    } else if ("ぁぃぅぇぉ".includes(sign) && /[^aiueo'][iue]$/.test(romaji)) {
      // ふぁ is fa and てぃ is ti.
      romaji = romaji.slice(0, -1);
    } else if (/^[aiueoy]/.test(next) && romaji.endsWith("n")) {
      next = `'${next}`;
    }
    if (doubles && /^[^aiueon']/.test(next)) {
      next = (next.startsWith("ch") ? "t" : next[0]) + next;
    }
    doubles = false;
    romaji += next;
  }
  return romaji;
}
