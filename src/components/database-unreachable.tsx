import { filledButton } from "./button";
import { Screen } from "./screen";

export function DatabaseUnreachable() {
  return (
    <Screen title="The database cannot be reached">
      <div className="mt-6 space-y-4">
        <p>
          Supabase, which stores this copy’s data, did not answer. If you were
          signed in, you still are.
        </p>
        <div>
          <p>
            Supabase pauses a free project that has not been used for about a
            week. If that happened, open your project and resume it. Your data
            comes back with it.
          </p>
          <a
            href="https://supabase.com/dashboard"
            className="inline-flex min-h-11 items-center text-cover-text underline underline-offset-4"
          >
            Open Supabase
          </a>
        </div>
        <p>Otherwise, wait a minute and try again.</p>
        {/* Loads the address that was asked for, whichever page this stands in for. */}
        <a href="" className={filledButton}>
          Try again
        </a>
      </div>
    </Screen>
  );
}
