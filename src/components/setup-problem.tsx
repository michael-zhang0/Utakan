import { Screen } from "./screen";

export function SetupProblem({ names }: { names: string[] }) {
  return (
    <Screen title="Utakan is not set up yet">
      <p className="mt-6">
        These settings are missing or not filled in correctly:
      </p>
      <ul className="mt-4 space-y-2 break-words">
        {names.map((name) => (
          <li key={name}>
            <code>{name}</code>
          </li>
        ))}
      </ul>
      <p className="mt-4">
        The setup guide, docs/setup.md, says where to find each one. Restart or
        redeploy Utakan after you add them.
      </p>
    </Screen>
  );
}
