import { connection } from "next/server";
import { SetupProblem } from "@/components/setup-problem";
import { readSettings } from "@/server/settings";

// `src/proxy.ts` shows this in place of every page until the settings are complete.
export default async function SettingMissingPage() {
  await connection();
  const result = readSettings();
  return <SetupProblem names={result.ok ? [] : result.problems} />;
}
