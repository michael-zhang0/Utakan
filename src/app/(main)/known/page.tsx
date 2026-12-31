import { MainPage } from "@/components/main-page";
import { requireOwner } from "@/server/account";

export default async function KnownPage() {
  await requireOwner();
  return (
    <MainPage roomForSettings title="Words you know">
      <p>You have not marked any words as known yet.</p>
    </MainPage>
  );
}
