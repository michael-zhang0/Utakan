# How Utakan is built, and why

The rules are in `AGENTS.md`. This file holds the reasons behind them.

## In place now

| Choice                                                  | Reason                                                                                                                                               |
| ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| One Next.js app                                         | It can serve pages and run server code, so there is one thing to host and learn.                                                                     |
| Strict TypeScript                                       | Catches many mistakes before the app runs. Version 6 for now, because the lint rules Next.js uses do not accept version 7 yet.                       |
| ESLint 9                                                | One of the plugins that Next.js uses does not list support for version 10 yet. Version 9 no longer gets updates, so move on as soon as that changes. |
| Tailwind CSS, with its default colors and fonts removed | Only the booklet's own colors and fonts can be used.                                                                                                 |
| Shippori Mincho at weight 600                           | Michael found the kanji in the first design, at weight 500, too thin.                                                                                |
| Fonts served by the app                                 | Visitors' browsers never contact Google. The build downloads the fonts, so it needs internet access.                                                 |
| Vitest and Playwright                                   | Vitest checks small pieces quickly. Playwright checks what only a real browser shows, such as a page that is too wide for a phone.                   |

## Agreed, not built yet

- **Supabase** for login and data. It arrives with the login feature, the first one that
  needs to store anything.
- **Vercel** to put a copy online.
- **An AI provider** for phrase explanations, as a setting that can be switched or turned
  off. It arrives with the phrase feature.

## Self-hosting

The code is shared, but the content is not. Lyrics are copyrighted, so the repository
never contains lyrics or translations. Each copy fetches or stores them for its own user.

## Automatic checks

Every check is a job in `.github/workflows/ci.yml`. The last job, `ci-passed`, is green
only if all the others are. GitHub can then require that one name, and adding a check
later means adding its name to the `needs` list of `ci-passed`.
