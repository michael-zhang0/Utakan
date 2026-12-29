# Utakan

Learn kanji from Japanese songs you love. Synced lyrics, furigana that disappears as you
learn, and spaced-repetition flashcards. Self-hosted.

**Status:** just started. The app runs and shows one page. None of the features above
exist yet.

## Run your own copy

You need [Git](https://git-scm.com/) and [Node.js](https://nodejs.org/) 24.

```bash
git clone https://github.com/michael-zhang0/Utakan.git
cd Utakan
npm ci
npm run dev
```

Then open <http://localhost:3000>. No accounts or keys are needed yet. When they are,
`.env.example` will list them.

## Check your changes

| Command                | What it does                                          |
| ---------------------- | ----------------------------------------------------- |
| `npm test`             | Runs the quick tests                                  |
| `npm run lint`         | Looks for likely mistakes                             |
| `npm run format`       | Tidies the code style                                 |
| `npm run typecheck`    | Checks the TypeScript types                           |
| `npm run build`        | Builds the app as it would run online                 |
| `npm run test:browser` | Opens the built app in a real browser, so build first |

The first time you run the browser tests, install the browser with
`npx playwright install chromium`.

GitHub runs all of these on every pull request.

## How it is built

- [`AGENTS.md`](AGENTS.md): the rules that AI coding tools follow here
- [`docs/architecture.md`](docs/architecture.md): what was chosen and why

## Songs and lyrics

This repository contains no songs, lyrics or translations. If you run a copy, you are
responsible for the lyrics you add to it.

## License

The code is under the [MIT license](LICENSE).
