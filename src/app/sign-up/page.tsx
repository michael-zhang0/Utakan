import { redirect } from "next/navigation";
import { connection } from "next/server";
import { DatabaseUnreachable } from "@/components/database-unreachable";
import { EmailLinkForm } from "@/components/email-link-form";
import { TextLink } from "@/components/form";
import { Screen } from "@/components/screen";
import { SetupProblem } from "@/components/setup-problem";
import { ownerAccountState } from "@/server/account";
import { signUp } from "./actions";

export default async function SignUpPage() {
  await connection();
  const account = await ownerAccountState();
  if (account === "unreachable") return <DatabaseUnreachable />;
  if (account === "key refused") {
    return <SetupProblem names={["SUPABASE_SECRET_KEY"]} />;
  }
  if (account === "confirmed") redirect("/sign-in");

  return (
    <Screen title="Sign up">
      <p className="mt-4 text-ink-soft">
        This copy of Utakan has one account, for its owner. You choose your
        password after confirming your email.
      </p>
      <EmailLinkForm
        action={signUp}
        aboutTheEmail="The email says that you have been invited."
      />
      <p className="mt-6">
        <TextLink href="/sign-in">Back to sign in</TextLink>
      </p>
    </Screen>
  );
}
