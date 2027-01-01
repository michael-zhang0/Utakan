# Set up your own copy

You need free accounts at [GitHub](https://github.com/), [Supabase](https://supabase.com/)
and [Vercel](https://vercel.com/). Supabase stores your account and data. Vercel puts
Utakan online.

Keys are like passwords. Paste them only where this guide says, never in a file that Git
keeps, an issue, a screenshot or a chat.

## 1. Create two Supabase projects

One holds your real account. The other is for test versions, so trying a change can never
touch your real data. Name them `utakan` and `utakan-test`. Use the same Supabase account
for both, and remember its email address: **your Utakan account must use that email**,
because Supabase's built-in email only reaches the people who own the project.

While creating each one, choose these under **Data access**:

- **Enable Data API**: on. Utakan uses it to save your songs.
- **Grant API access to new tables automatically**: off. Each table is then opened on
  purpose, never by accident.
- **Enable RLS on new tables automatically**: on. New tables start out locked.

Then do the following in **both** projects:

1. Open [Authentication, Sign In / Providers](https://supabase.com/dashboard/project/_/auth/providers).
   Turn **Allow new users to sign up** off and save. Utakan's own sign-up page still works,
   because its server creates your account.
2. On the same page, open **Email**. Leave the provider on, leave **Confirm email** on, set
   the minimum password length to 12 and save.
3. Open [Authentication, URL Configuration](https://supabase.com/dashboard/project/_/auth/url-configuration)
   and fill in the addresses from this table. They decide where emailed links may lead.

| Project       | Site URL                   | Redirect URLs                                                      |
| ------------- | -------------------------- | ------------------------------------------------------------------ |
| `utakan`      | `https://YOUR-APP-ADDRESS` | `https://YOUR-APP-ADDRESS/choose-password`                         |
| `utakan-test` | `http://localhost:3000`    | `http://localhost:3000/**` and `https://*-YOUR-TEAM.vercel.app/**` |

`YOUR-APP-ADDRESS` is the address Vercel gave your live site, without a slash at the end.
`YOUR-TEAM` is the last part of a test version's address, just before `.vercel.app`. For
`utakan-git-my-change-example-team.vercel.app` it is `example-team`.

## 2. Create the tables

Your database starts empty. This step adds the tables for songs and lyrics. You need
[Node.js](https://nodejs.org/) 24 and Utakan's code on your computer, with `npm ci` run once
inside its folder.

1. In that folder, run `npx supabase login`. It opens your browser, where you allow it. It
   stays signed in, so you do this only once.
2. Find the **Project ID** of `utakan-test` in Supabase under
   [Settings, General](https://supabase.com/dashboard/project/_/settings/general). It has 20
   letters and is not a secret.
3. Run this with that ID instead of `PROJECT-ID`. It lists what it will add and asks before
   it changes anything.

   ```bash
   npx supabase db push --remote=PROJECT-ID
   ```

4. Do the same with the Project ID of `utakan`.

**When you update Utakan later,** run the command again for both projects, before the new
version goes online. It only adds what is missing. If nothing is, it says so.

## 3. Add the settings

| Setting                    | Where to find it                                                                                                |
| -------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `SUPABASE_URL`             | The project's **Connect** button. It looks like `https://something.supabase.co`                                 |
| `SUPABASE_PUBLISHABLE_KEY` | [Settings, API Keys](https://supabase.com/dashboard/project/_/settings/api-keys). Starts with `sb_publishable_` |
| `SUPABASE_SECRET_KEY`      | The same page. Starts with `sb_secret_`. It can read and change everything in the project                       |
| `OWNER_EMAIL`              | The email address of your Supabase account                                                                      |

In Vercel, open your project, then **Settings** and **Environment Variables**. Add all four
settings twice:

- for **Production**, with the values from `utakan`
- for **Preview**, with the values from `utakan-test`

Vercel also asks visitors of test versions to sign in to Vercel first. That step drops the
part of an emailed link that Utakan needs. In Vercel, open **Deployment Protection**, turn
**Vercel Authentication** off and save. Test versions are then open to anyone with their
address, but Utakan's own sign-in still locks them, and they only use `utakan-test`.

To let Utakan find a song's video on YouTube, add a fifth setting, `YOUTUBE_API_KEY`, for
both **Production** and **Preview**. It is free. Without it, you paste a link to each video
yourself.

1. [Create a project](https://console.cloud.google.com/projectcreate) in Google Cloud.
2. With that project selected, open
   [YouTube Data API v3](https://console.cloud.google.com/apis/library/youtube.googleapis.com)
   and choose **Enable**.
3. In [Credentials](https://console.cloud.google.com/apis/credentials), choose **Create
   credentials**, then **API key**. Under **API restrictions**, allow only YouTube Data API
   v3, so that the key is of no use for anything else.

YouTube allows 100 searches a day, and test versions share them with the live one. A song
takes one or two, and Utakan remembers the answer for 30 days.

Do not add `NEXT_PUBLIC_` to the names, because that would send the values to every
visitor. Settings only reach versions built after you save them, so redeploy afterwards.

To run Utakan on your own computer, copy `.env.example` to `.env.local` and fill in the
values from `utakan-test`.

## 4. Create your account

1. Open Utakan and choose **Sign up**.
2. Enter your email. Supabase sends an email that says you have been invited.
3. Open its link and choose a password of at least 12 characters.
4. Sign in. The sign-up page is now gone.

The test project and the real project have separate accounts, so you do this once in each.

## If something goes wrong

- **No email arrives.** Look in your spam folder. Check that `OWNER_EMAIL` is the email of
  your Supabase account. Supabase sends about two emails an hour, so wait an hour before
  the next try. Vercel's logs say why an email was not sent.
- **The link opens the wrong site.** The address is missing from the project's redirect
  URLs. Fix step 1.3, then ask for a new link.
- **"Utakan is not set up yet".** The page names the settings to check. Redeploy after
  you change one.
- **"The database needs an update".** This version needs tables that your database does not
  have. Do step 2 for the project that this copy uses.
- **"YouTube refused this copy's key".** Check that the YouTube Data API v3 is enabled in the
  same Google Cloud project as the key, and that the key is allowed to use it.
- **"The database cannot be reached".** Supabase pauses free projects after about a week
  without use. Open the project in Supabase and resume it. Your data stays.
- **"Open this page from the link in your email", but you did.** Another page came in
  between and dropped part of the link. On a test version that is usually Vercel's sign-in,
  see step 3. Then choose **Get a new link**.
- **You closed the page before choosing a password.** Use **Forgot your password?**.
- **You think someone knows your password.** Reset it. That signs out every device.
