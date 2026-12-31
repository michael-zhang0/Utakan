import Link from "next/link";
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
      title="Settings"
      above={
        <Link
          href="/"
          className="inline-flex min-h-11 items-center gap-2 focus-visible:outline-on-cover wide:hidden"
        >
          <svg
            width="10"
            height="16"
            viewBox="0 0 10 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden
          >
            <path d="M9 1 L2 8 L9 15" />
          </svg>
          Songs
        </Link>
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
