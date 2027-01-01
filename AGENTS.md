# Project rules for AI coding tools

Every AI tool working on Utakan follows this file. Claude Code reads it through
`CLAUDE.md`. Edit this file, never `CLAUDE.md`, and keep it short. The reasons behind
the choices are in `docs/architecture.md`: read it before changing how the app is built.

## Project

Utakan teaches kanji through Japanese songs: synced lyrics, furigana that disappears as
you learn, and flashcards. Each person runs their own copy, with their own database,
keys and one account. It is used mostly on a phone.

## Layout and commands

- `src/app/`: pages and layout (Next.js App Router, strict TypeScript, Tailwind CSS).
- `src/proxy.ts`: locks every page that it does not list as open to strangers. Pages and
  actions for the owner also call `requireOwner` from `src/server/account.ts`.
- `src/server/`: code that only runs on the server, such as anything that reads a setting.
- `src/components/`: pieces that several pages share.
- `supabase/migrations/`: the database's tables. Never edit a file here after it is merged.
  Add a new one, because copies have already run the old one.
- `src/**/*.test.tsx`: unit tests, next to the code they test (Vitest).
- `tests/browser/`: tests in a real browser (Playwright). They need a build and
  `npx supabase start` first.
- `npm run dev`, `npm test`, `npm run lint`, `npm run format`, `npm run typecheck`,
  `npm run build`, `npm run test:browser`.
- Before changing Next.js code, read the matching guide in `node_modules/next/dist/docs/`.
  It describes the installed version, which may be newer than what you know.

## Hard rules

If a skill or plugin says otherwise, this file wins.

- Never commit keys, lyrics, translations or saved songs. Tests use original text
  written for this project.
- Keys are read only on the server. A `NEXT_PUBLIC_` variable reaches every visitor's
  browser, so never put a secret in one.
- List every setting in `.env.example`, without its value.
- Never print, log or paste keys or the contents of `.env` files.
- Each copy has one account, and sign-ups close once it exists. Check who is signed in on
  the server, not only in the page.
- Every database table has row-level security from the change that creates it, with a test
  that a stranger cannot read it.
- Show the source and license of any dictionary data the app uses.

## How a feature is built

1. An issue says what "done" means, including an edge case.
2. Ask Michael 3 to 5 questions, including edge cases and security. Write a plan and wait
   for approval before writing code.
3. Create a branch named `Name/type/short-slug`, such as `Michael/feat/add-song`.
4. Write a failing test and see it fail for the right reason. Then write the code that
   makes it pass.
5. Open a pull request that says what changed, what is not covered and how it was tested.
6. Michael merges it once `ci-passed` is green. Never commit to `main`.

Ask before adding a package, changing the automatic checks, or removing stored data.
Before asking, check that the package is real and is the one its project publishes.

## Look and feel

The design is a Japanese lyric booklet: cool white paper, black mincho type and one cover
color. The owner picks that color from ten pastel themes. Dark mode follows the device
unless it is turned off in Settings.

- Use only the colors and fonts named in `src/app/globals.css`. Every color there works in
  light and dark, so pages never check the mode themselves. Fill areas with `cover`, and
  use `cover-text` for colored text.
- Below 900 pixels a page uses the phone layout. The `wide:` prefix is the computer layout.
- Japanese text uses `font-ja` at weight 600 and has `lang="ja"`.
- Buttons are rounded and float over the page. Lyric lines are all the same size, except the
  current one in karaoke mode.
- Avoid the generic AI look: no gradients, glass effects, shadows, glows, emoji, sparkle
  icons, rows of feature cards or slogans. No pure white page background.
- Make tap areas at least 44 pixels, and keep every page usable at 320 pixels wide.
- Check each finished screen with [unslop](https://github.com/heydamir/unslop). It must
  not replace the booklet look.
