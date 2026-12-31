import type { DatabaseProblem as Problem } from "@/server/songs";
import { filledButton } from "./button";
import { DatabaseUnreachable } from "./database-unreachable";
import { Screen } from "./screen";

/** Stands in for a page whose data could not be read. */
export function DatabaseProblem({ problem }: { problem: Problem }) {
  if (problem === "unreachable") return <DatabaseUnreachable />;
  return (
    <Screen title="The database needs an update">
      <div className="mt-6 space-y-4">
        <p>
          This version of Utakan needs tables that your database does not have
          yet. Your account is safe.
        </p>
        <p>
          The setup guide, docs/setup.md, has the command that adds them. Run it
          and try again.
        </p>
        <a href="" className={filledButton}>
          Try again
        </a>
      </div>
    </Screen>
  );
}
