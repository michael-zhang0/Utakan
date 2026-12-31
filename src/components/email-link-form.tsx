"use client";

import { useActionState } from "react";
import { EmailField, Problem, SubmitButton } from "./form";

export type EmailLinkState = { sent?: true; email?: string; problem?: string };

type Action = (
  state: EmailLinkState,
  form: FormData,
) => Promise<EmailLinkState>;

/** Asks for an email address and says that a link is on its way. */
export function EmailLinkForm({
  action,
  aboutTheEmail,
}: {
  action: Action;
  aboutTheEmail: string;
}) {
  const [state, submit, pending] = useActionState(action, {});

  if (state.sent) {
    return (
      <div role="status" className="mt-6 space-y-4">
        <p>
          If this is the owner’s email, a link is on its way. It works once, for
          one hour. {aboutTheEmail}
        </p>
        <p className="text-ink-soft">
          If nothing arrives, look in your spam folder. If it is not there, wait
          an hour and try again, because only a few emails can be sent each
          hour.
        </p>
      </div>
    );
  }
  return (
    <form action={submit} className="mt-6 space-y-6 wide:mt-3 wide:space-y-3">
      <EmailField email={state.email} />
      {state.problem && <Problem>{state.problem}</Problem>}
      <SubmitButton pending={pending}>Email me a link</SubmitButton>
    </form>
  );
}
