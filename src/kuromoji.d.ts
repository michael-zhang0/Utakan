// kuromoji comes without types. These are the parts that Utakan uses.
declare module "kuromoji" {
  export type Token = {
    surface_form: string;
    pos: string;
    pos_detail_1: string;
    pos_detail_2: string;
    basic_form: string;
    /** In katakana. Missing for a word that is not in the dictionary. */
    reading?: string;
    pronunciation?: string;
  };
  export type Tokenizer = {
    tokenize(text: string): Token[];
    viterbi_builder: {
      /** Gives the number of an entry, or -1. */
      trie: { lookup(text: string): number };
    };
    token_info_dictionary: {
      /** The words that are written like an entry. */
      target_map: Record<number, number[]>;
      getFeatures(id: number): string;
      dictionary: { getShort(position: number): number };
    };
  };
  const kuromoji: {
    builder(options: { dicPath: string }): {
      build(done: (error: Error | null, tokenizer: Tokenizer) => void): void;
    };
  };
  export default kuromoji;
}
