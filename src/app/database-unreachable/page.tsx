import { DatabaseUnreachable } from "@/components/database-unreachable";

// `src/proxy.ts` shows this in place of the page that was asked for.
export default function DatabaseUnreachablePage() {
  return <DatabaseUnreachable />;
}
