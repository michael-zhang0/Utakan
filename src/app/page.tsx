import { requireOwner } from "@/server/account";
import { signOut } from "./actions";
import { Welcome } from "./welcome";

export default async function HomePage() {
  await requireOwner();
  return <Welcome signOut={signOut} />;
}
