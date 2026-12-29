import { EmailLinkForm } from "@/components/email-link-form";
import { TextLink } from "@/components/form";
import { Screen } from "@/components/screen";
import { sendResetLink } from "./actions";

export default function ForgotPasswordPage() {
  return (
    <Screen title="Reset your password">
      <p className="mt-4 text-ink-soft">
        We will email you a link to choose a new password. Saving it signs out
        every device.
      </p>
      <EmailLinkForm action={sendResetLink} aboutTheEmail="" />
      <p className="mt-6">
        <TextLink href="/sign-in">Back to sign in</TextLink>
      </p>
    </Screen>
  );
}
