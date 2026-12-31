import { requireOwner } from "@/server/account";
import { findTrack } from "@/server/music";
import { PasteForm } from "./paste-form";

export default async function PastePage({
  searchParams,
}: {
  searchParams: Promise<{ track?: string | string[] }>;
}) {
  await requireOwner();
  // A song that was found, but whose lyrics were not.
  const { track } = await searchParams;
  const found = track ? await findTrack(String(track)) : null;
  return <PasteForm found={found} />;
}
