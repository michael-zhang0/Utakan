# Utakan

Learn kanji from Japanese songs you love. Synced lyrics, furigana that disappears as you
learn, and spaced-repetition flashcards. Self-hosted.

**Status:** just started. You can create your account, choose your colors, find or paste
songs, play them with synced lyrics, and show readings above the kanji that disappear for
words you know. The other features above do not exist yet.

## Run your own copy

You need [Git](https://git-scm.com/) and [Node.js](https://nodejs.org/) 24.

```bash
git clone https://github.com/michael-zhang0/Utakan.git
cd Utakan
npm ci
cp .env.example .env.local
```

Follow [the setup guide](docs/setup.md) to create your database, fill in `.env.local` and
put your copy online. Then run `npm run dev` and open <http://localhost:3000>.

## Check your changes

| Command                | What it does                                          |
| ---------------------- | ----------------------------------------------------- |
| `npm test`             | Runs the quick tests                                  |
| `npm run lint`         | Looks for likely mistakes                             |
| `npm run format`       | Tidies the code style                                 |
| `npm run typecheck`    | Checks the TypeScript types                           |
| `npm run build`        | Builds the app as it would run online                 |
| `npm run test:browser` | Opens the built app in a real browser, so build first |

The browser tests use a temporary Supabase on your own computer, never your real one. It
needs [Docker](https://docs.docker.com/get-started/get-docker/). Start it with
`npx supabase start` and stop it with `npx supabase stop`. The first time, also install the
browser with `npx playwright install chromium`.

GitHub runs all of these on every pull request.

## How it is built

- [`docs/setup.md`](docs/setup.md): how to set up your own copy
- [`AGENTS.md`](AGENTS.md): the rules that AI coding tools follow here
- [`docs/architecture.md`](docs/architecture.md): what was chosen and why

## Songs and lyrics

This repository contains no songs, lyrics or translations. If you run a copy, you are
responsible for the lyrics you add to it.

## License

The code is under the [MIT license](LICENSE). Readings come from
[kuromoji](https://github.com/takuyaa/kuromoji.js) and its IPADIC dictionary, which have
[their own licenses](https://github.com/takuyaa/kuromoji.js/blob/master/NOTICE.md).
