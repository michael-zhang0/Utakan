import { DatabaseUnreachable } from "@/components/database-unreachable";
import { TextLink } from "@/components/form";
import { Screen } from "@/components/screen";
import { SetupProblem } from "@/components/setup-problem";
import { returnPath } from "@/lib/return-path";
import { ownerAccountState } from "@/server/account";
import { ForwardEmailLink } from "./forward-email-link";
import { SignInForm } from "./sign-in-form";

export default async function SignInPage({
  searchParams,
}: PageProps<"/sign-in">) {
  const { next } = await searchParams;
  const account = await ownerAccountState();
  if (account === "unreachable") return <DatabaseUnreachable />;
  if (account === "key refused") {
    return <SetupProblem names={["SUPABASE_SECRET_KEY"]} />;
  }

  return (
    <Screen title="Sign in">
      <ForwardEmailLink />
      <SignInForm next={returnPath(next)} />
      {account === "none" && (
        <p className="mt-6 wide:mt-3">
          First time here? <TextLink href="/sign-up">Sign up</TextLink>
        </p>
      )}
      <p className="mt-10 text-ink-soft wide:mt-5">
        Utakan uses three cookies: one keeps you signed in, and two remember
        your colors and how you view your songs. None of them tracks you.
      </p>
    </Screen>
  );
}
