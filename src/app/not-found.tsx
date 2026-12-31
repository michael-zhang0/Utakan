import Link from "next/link";
import { filledButton } from "@/components/button";
import { Screen } from "@/components/screen";

export default function NotFound() {
  return (
    <Screen title="No page here">
      <p className="mt-4">The address may have a typo.</p>
      <Link href="/" className={`${filledButton} mt-6`}>
        Go to your songs
      </Link>
    </Screen>
  );
}
