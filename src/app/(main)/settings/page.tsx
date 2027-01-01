import { BackLink } from "@/components/back-link";
import { outlinedButton } from "@/components/button";
import { MainPage } from "@/components/main-page";
import { requireOwner } from "@/server/account";
import { readLook } from "@/server/look";
import { getSettings } from "@/server/settings";
import { signOut } from "./actions";
import { LookSettings } from "./look-settings";

const heading =
  "mb-3 font-ja text-2xl leading-tight font-semibold wide:text-[1.6em]";
const link =
  "inline-flex min-h-11 items-center text-cover-text underline underline-offset-4";
const kuromoji = "https://github.com/takuyaa/kuromoji.js";

export default async function SettingsPage() {
  await requireOwner();
  return (
    <MainPage
      title="Settings"
      above={
        <BackLink href="/" className="wide:hidden">
          Songs
        </BackLink>
      }
    >
      <div className="grid gap-10 wide:grid-cols-2 wide:gap-16">
        <section>
          <h2 className={heading}>Look</h2>
          <LookSettings saved={await readLook()} />
        </section>
        <section>
          <h2 className={heading}>Account</h2>
          <div className="mb-5 border-y border-line py-3">
            <p>Email</p>
            <p className="break-words text-ink-soft">
              {getSettings().ownerEmail}
            </p>
          </div>
          <form action={signOut}>
            <button className={`${outlinedButton} wide:w-full`}>
              Sign out
            </button>
          </form>
        </section>
        <section>
          <h2 className={heading}>Readings</h2>
          <p>
            Worked out by kuromoji (Apache License 2.0) with the IPADIC
            dictionary, © 2000 to 2003 Nara Institute of Science and Technology.
          </p>
          <p className="flex flex-wrap gap-x-5">
            <a href={kuromoji} className={link}>
              About kuromoji
            </a>
            <a href={`${kuromoji}/blob/master/NOTICE.md`} className={link}>
              Dictionary license
            </a>
          </p>
        </section>
      </div>
    </MainPage>
  );
}
