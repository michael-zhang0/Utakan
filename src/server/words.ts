import "server-only";
import path from "node:path";
import kuromoji, { type Token, type Tokenizer } from "kuromoji";
import { toHiragana, type Word } from "@/lib/words";

let tokenizer: Promise<Tokenizer> | undefined;

/** Reading the dictionary takes about half a second, so it happens once. */
function getTokenizer() {
  tokenizer ??= new Promise<Tokenizer>((resolve, reject) => {
    const dicPath = path.join(process.cwd(), "node_modules/kuromoji/dict");
    kuromoji
      .builder({ dicPath })
      .build((error, built) => (error ? reject(error) : resolve(built)));
  }).catch((error) => {
    tokenizer = undefined;
    throw error;
  });
  return tokenizer;
}

// What the dictionary reads one number and one counter at a time, such as 二人 as ににん.
const fixed: Record<string, string> = {
  一人: "ひとり",
  二人: "ふたり",
  二日: "ふつか",
  三日: "みっか",
  四日: "よっか",
  五日: "いつか",
  六日: "むいか",
  七日: "なのか",
  八日: "ようか",
  九日: "ここのか",
  十日: "とおか",
  二十日: "はつか",
  二十歳: "はたち",
};

const japanese = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u;
const kanaOnly = /^[ぁ-ゖァ-ヺー]+$/;

function read(token: Token, before: Token | undefined) {
  const text = token.surface_form;
  if (!japanese.test(text)) return null;
  // The dictionary also has 君 as the くん after a name.
  if (text === "君" && before?.pos_detail_1 !== "固有名詞") return "きみ";
  const known = token.reading && token.reading !== "*";
  if (!known) return kanaOnly.test(text) ? toHiragana(text) : null;
  const reading = toHiragana(token.reading!);
  // は and へ are said わ and え when they are particles.
  const said = toHiragana(token.pronunciation ?? "");
  if (/は$/.test(text) && said.endsWith("わ"))
    return reading.slice(0, -1) + "わ";
  if (/へ$/.test(text) && said.endsWith("え"))
    return reading.slice(0, -1) + "え";
  return reading;
}

/** Whether a token only continues the word before it, as た does in 歩いた. */
function continues(token: Token, before: Token, head: Token, word: Word) {
  const { surface_form: text, pos, pos_detail_1: kind } = token;
  if (word.reading === null) return false;
  if (word.reading.endsWith("っ") && kanaOnly.test(text)) return true;
  if (before.pos_detail_1 === "数") {
    return kind === "数" || token.pos_detail_2 === "助数詞";
  }
  if (!["動詞", "形容詞"].includes(head.pos)) return false;
  return (
    pos === "助動詞" ||
    (pos === "動詞" && kind === "接尾") ||
    // Short forms such as 見てる and 見ちゃう, but not 見て いる.
    (pos === "動詞" && kind === "非自立" && /^[てでちじと]/.test(text)) ||
    (kind === "接続助詞" && /^(て|で|ば|ちゃ|じゃ|たり|だり)$/.test(text))
  );
}

function toWords(tokens: Token[]) {
  const words: Word[] = [];
  let head: Token | undefined;
  tokens.forEach((token, i) => {
    const before = tokens[i - 1];
    const word = words.at(-1);
    const reading = read(token, before);
    const text = token.surface_form;
    if (
      before &&
      head &&
      word &&
      reading !== null &&
      continues(token, before, head, word)
    ) {
      word.text += text;
      word.reading += reading;
      if (head.pos_detail_1 === "数") word.base = word.text;
      return;
    }
    head = token;
    const base = token.basic_form;
    words.push({ text, reading, base: !base || base === "*" ? text : base });
  });
  return words.map((word) => ({
    ...word,
    reading: fixed[word.text] ?? word.reading,
  }));
}

/** Splits each lyric line into words with their readings. */
export async function splitLines(lines: string[]): Promise<Word[][]> {
  const tokenizer = await getTokenizer();
  return lines.map((line) => toWords(tokenizer.tokenize(line)));
}

/**
 * All readings the dictionary has for a word, everyday ones first. Readings that only
 * occur in names are left out.
 */
export async function otherReadings(text: string): Promise<string[]> {
  const tokenizer = await getTokenizer();
  const [first, ...rest] = tokenizer.tokenize(text);
  // Numbers are read together with what they count, which the dictionary does not list.
  if (!first || first.pos_detail_1 === "数") return [];
  const dictionary = tokenizer.token_info_dictionary;
  const entry = tokenizer.viterbi_builder.trie.lookup(first.surface_form);
  const found = (dictionary.target_map[entry] ?? [])
    .map((id) => {
      const [, , kind, , , , , , reading] = dictionary
        .getFeatures(id)
        .split(",");
      // Four bytes in is the cost of a word, which is lower for a common one.
      return { kind, reading, cost: dictionary.dictionary.getShort(id + 4) };
    })
    .filter(({ kind, reading }) => kind !== "固有名詞" && reading)
    .sort((a, b) => a.cost - b.cost);
  const ending = rest.map((token) => read(token, undefined) ?? "").join("");
  return [...new Set(found.map((f) => toHiragana(f.reading!) + ending))];
}
