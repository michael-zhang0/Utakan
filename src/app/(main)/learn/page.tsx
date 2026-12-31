import { MainPage } from "@/components/main-page";
import { requireOwner } from "@/server/account";

export default async function LearnPage() {
  await requireOwner();
  return (
    <MainPage roomForSettings title="Learn">
      <p>Words and kanji from your songs will be here.</p>
    </MainPage>
  );
}
