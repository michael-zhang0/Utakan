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

## Signing in

Supabase keeps the account. Only Utakan's server talks to it, so no key and no session
ever reaches the page's scripts.

- **Every page is locked unless it is listed as open.** `src/proxy.ts` runs before each
  page, so a page that is added later is locked without anyone remembering to do it. Pages
  also call `requireOwner` themselves, as a second lock.
- **It asks Supabase on every page.** Only Supabase knows that a password reset has ended
  a session. This costs one short request per page.
- **Sign-up sends an invitation to the owner's email and nobody else's.** The password is
  chosen after opening the link. If it were chosen before, a stranger could set one and
  wait for the owner to confirm it. Supabase's own sign-ups stay off.
- **The email pages answer the same for every address,** so they do not reveal whose copy
  it is.
- **Emailed links carry their pass in the part of the address after `#`.** The other way,
  PKCE, only works in the browser that asked, and email apps often open their own.
- **No answer is not the same as signed out.** When Supabase is paused or down, the cookie
  stays, so the owner is still signed in afterwards.
- **The browser tests use a real, temporary Supabase** because the risky parts are in how
  it behaves. They refuse to run against any address that is not on the same computer.

## Colors and dark mode

- **The choice is saved in a cookie on each device.** It needs no database table, and the
  sign-in page can use it too. The server reads it before sending a page, so the wrong
  color never flashes first. Sharing it between devices can come with the first tables.
- **Each theme has two colors.** The pastel fills areas. It is too pale for text on light
  paper, so a deeper partner does that. A test checks that all of them stay readable.
- **`light-dark()` in `globals.css` holds both versions of a color.** Pages use one name and
  the browser picks, so no page needs to know about dark mode.

## Songs

- **The database itself locks each song to its account.** Every table has row-level
  security, and pages read songs with the owner's own session. The secret key is never used
  for them, so a mistake in a page cannot open them to someone else.
- **Each lyric line is a row of its own,** so that a saved word can point to its line.
- **`add_song` saves a song and its lines together.** Two separate requests could leave a
  song without lyrics if the second one failed.
- **A pasted song is recognized by its text.** Tapping twice, or pasting it again, opens the
  song that is there.
- **Database errors are logged by their code only,** because their messages can quote
  lyrics.
- **The owner adds new tables by hand,** with the command in `docs/setup.md`. Doing it from
  GitHub would mean storing a key there that can change the whole database.

## Finding songs

- **Deezer gives titles and covers, LRCLIB gives lyrics.** Neither needs a key. In a test
  with 20 songs, Deezer was better with romaji and LRCLIB with Japanese, so
  `src/server/music.ts` asks both, and then asks each for what only the other one found.
- **Typing starts a search after half a second without a new letter.** One search asks the
  two services several times, so one for every letter would soon be refused.
- **Lyrics are joined to a recording only if the lengths differ by 2 seconds or less.** A
  live version has other timing, so its lines would light up at the wrong moment.
- **Saving fetches the song again** instead of trusting what the page sends.
- **Covers are never stored,** because Deezer does not allow it. Only the link and the
  colors are saved, and the picture loads from Deezer each time. `next/image` would keep a
  copy, so `Cover` uses a plain image.
- **The cover's color becomes the page's color.** `sharp` reads the pixels once, on the
  server. `coverShades` moves a color only as far as text on it needs to stay readable. A
  nearly grey cover has no such color, so it uses the app's.
- **The tests never contact either service.** `tests/browser/music-stand-in.mjs` answers
  instead, with made-up songs.

## Playing songs

- **The video is found the first time a song is played, and then saved.** YouTube allows 100
  searches a day, so nothing is searched in advance.
- **A match is only sure if the artist, the title and the length fit.** In a test with 30
  songs, 20 had such a video. For the others the page offers up to three and asks once,
  because a wrong version would put the lyrics out of step.
- **What a search found is saved with the song for 30 days,** or for a day if it found
  nothing. Otherwise every tap on Play would search again until a video is picked.
- **"Artist - Topic" channels hold the official audio,** and YouTube writes "Provided to
  YouTube by" below it. Searching for those words finds it far more often than the names
  alone. Other artists' covers have such channels too, so the artist must fit.
- **Names are compared in Japanese and in romaji.** YouTube often has 米津玄師 as Kenshi
  Yonezu. Deezer knows both, so `findNames` asks it.
- **Lyrics follow a video only if it is as long as the recording,** within 2 seconds, because
  their times belong to the recording. For any other video the owner taps once when the
  first line is sung, and every time moves by the same amount. That cannot fix an extra
  scene in the middle. A tap lands about a quarter of a second after the sound, which is
  taken off. The buttons for 0.2 seconds more or less move the same saved start, because people and headphones
  differ.
- **A saved video is looked up again after 30 days,** because YouTube does not allow keeping
  its data for longer without checking it.
- **YouTube's script loads only after Play is tapped,** so reading a song sends nothing
  there.
- **Nothing may cover the player, and it is at least 200 pixels high.** Those are YouTube's
  rules. The player replaces the cover instead of lying on it.
- **`contents` on two wrappers in `MainPage`** lets one player stay at the top of the page on
  a phone and in the left column on a computer. Moving it between places would restart it.

## Readings

- **kuromoji splits lyrics into words and reads them, on the server.** It needs no key, and
  lyrics are sent nowhere. In a test with 315 lines from 8 songs, about 12 had a wrong
  reading. UniDic, a newer dictionary, read some of those right, but it gives とおり as トーリ,
  which cannot be shown as furigana.
- **The words are worked out when a song is opened, and then saved.** Loading the dictionary
  takes about half a second and 340 MB of memory, and songs from before need no extra step. A
  migration that empties `lines.words` makes the app work all of them out again.
- **A reading is saved as it is said,** so the particle は is わ. Kana are never shown above
  kana, so only romaji shows the difference.
- **An inflected word is one word with its dictionary form.** That is what a learner knows,
  and romaji is easier to read as aruita than as arui ta.
- **Smart hides a word by its dictionary form and how its kanji are read.** Knowing 歩く hides
  歩いた too, but knowing 宇宙 as うちゅう does not hide a song's そら.
- **A corrected reading counts in one song only,** for every place with the same text, because
  songs use readings that would be wrong elsewhere. Corrections are kept apart from
  `lines.words`, so working those out again does not lose them.
- **Other readings come from kuromoji's own dictionary,** sorted by its cost for each word,
  which is lower for common ones. Names are left out.
- **The word panel never covers the player.** On a phone it is a sheet that leaves room for the
  player, on a computer it is below it.
- **`src/server/words.ts` has a short list of fixes** for numbers that kuromoji reads one sign
  at a time, such as 二人.
- **`outputFileTracingIncludes` in `next.config.ts` puts the dictionary online,** because the
  app opens its files by name and Next.js would not notice them.

## Agreed, not built yet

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
