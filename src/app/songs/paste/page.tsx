import { requireOwner } from "@/server/account";
import { PasteForm } from "./paste-form";

export default async function PastePage() {
  await requireOwner();
  return <PasteForm />;
}
