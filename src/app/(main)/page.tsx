import Link from "next/link";
import { MainPage } from "@/components/main-page";
import { requireOwner } from "@/server/account";

export default async function SongsPage() {
  await requireOwner();
  return (
    <MainPage
      title="Songs"
      beside={
        <Link
          href="/settings"
          className="inline-flex min-h-11 items-center underline underline-offset-4 focus-visible:outline-on-cover wide:hidden"
        >
          Settings
        </Link>
      }
    >
      <p>You have not added any songs yet.</p>
    </MainPage>
  );
}
