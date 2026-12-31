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

export default async function SettingsPage() {
  await requireOwner();
  return (
    <MainPage
      roomForSettings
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
      </div>
    </MainPage>
  );
}
