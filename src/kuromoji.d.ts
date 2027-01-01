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
  export type Tokenizer = { tokenize(text: string): Token[] };
  const kuromoji: {
    builder(options: { dicPath: string }): {
      build(done: (error: Error | null, tokenizer: Tokenizer) => void): void;
    };
  };
  export default kuromoji;
}
