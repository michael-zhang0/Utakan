"use client";

import { useActionState } from "react";
import {
  EmailField,
  Problem,
  SubmitButton,
  TextField,
  TextLink,
} from "@/components/form";
import { signIn } from "./actions";

export function SignInForm({ next }: { next: string }) {
  const [state, submit, pending] = useActionState(signIn, {});

  return (
    <form action={submit} className="mt-6 space-y-6 wide:mt-3 wide:space-y-3">
      <input type="hidden" name="next" value={next} />
      <EmailField email={state.email} />
      <div>
        <TextField
          label="Password"
          name="password"
          type="password"
          autoComplete="current-password"
        />
        <TextLink href="/forgot-password">Forgot your password?</TextLink>
      </div>
      {state.problem && <Problem>{state.problem}</Problem>}
      <SubmitButton pending={pending}>Sign in</SubmitButton>
    </form>
  );
}
