"use client";

import { useActionState, useEffect, useState } from "react";
import { Problem, SubmitButton, TextField, TextLink } from "@/components/form";
import { shortestPassword } from "@/lib/password";
import { savePassword } from "./actions";

type Link =
  | { kind: "none" }
  | { kind: "old" }
  | { kind: "pass"; accessToken: string; refreshToken: string };

/** Reads the pass that Supabase put in the address, and removes it from there. */
function takeLinkFromAddress(): Link {
  const values = new URLSearchParams(location.hash.slice(1));
  history.replaceState(null, "", location.pathname);
  const accessToken = values.get("access_token");
  const refreshToken = values.get("refresh_token");
  if (accessToken && refreshToken) {
    return { kind: "pass", accessToken, refreshToken };
  }
  return { kind: values.has("error_code") ? "old" : "none" };
}

export function ChoosePasswordForm() {
  const [link, setLink] = useState<Link>();
  const [state, submit, pending] = useActionState(savePassword, {});

  useEffect(() => {
    // Only the browser can see this part of the address.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLink((current) => current ?? takeLinkFromAddress());
  }, []);

  if (state.outcome === "saved") {
    return (
      <div role="status" className="mt-6">
        <p>
          Your password is saved, and every device is signed out. You can sign
          in here or wherever you normally use Utakan.
        </p>
        <TextLink href="/sign-in">Sign in</TextLink>
      </div>
    );
  }
  if (!link) return null;
  if (link.kind === "none") {
    return (
      <div className="mt-6">
        <p>
          Open this page from the link in your email. If you just did, part of
          the link was lost on the way, so you need a new one.
        </p>
        <TextLink href="/forgot-password">Get a new link</TextLink>
      </div>
    );
  }
  if (link.kind === "old" || state.outcome === "old link") {
    return (
      <div className="mt-6">
        <p>
          This link is old or was already used. Each link works once, for one
          hour.
        </p>
        <TextLink href="/forgot-password">Get a new link</TextLink>
      </div>
    );
  }
  return (
    <form action={submit} className="mt-6 space-y-6">
      <input type="hidden" name="access_token" value={link.accessToken} />
      <input type="hidden" name="refresh_token" value={link.refreshToken} />
      <TextField
        label="New password"
        name="password"
        type="password"
        autoComplete="new-password"
        hint={`At least ${shortestPassword} characters. A few unrelated words work well.`}
      />
      <TextField
        label="Type it again"
        name="again"
        type="password"
        autoComplete="new-password"
      />
      {state.problem && <Problem>{state.problem}</Problem>}
      <SubmitButton pending={pending}>Save password</SubmitButton>
    </form>
  );
}
