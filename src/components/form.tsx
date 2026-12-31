import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { filledButton } from "./button";

export function TextField({
  label,
  hint,
  ...input
}: { label: string; hint?: string } & ComponentProps<"input">) {
  return (
    <div>
      <label htmlFor={input.name} className="block">
        {label}
      </label>
      <input
        id={input.name}
        required
        aria-describedby={hint && `${input.name}-hint`}
        className="mt-1 h-12.5 w-full rounded-lg border-[1.5px] border-ink-soft px-3.5 text-base wide:h-18 wide:rounded-xl wide:px-4.5 wide:text-[1.2em]"
        {...input}
      />
      {hint && (
        <p id={`${input.name}-hint`} className="mt-1 text-ink-soft">
          {hint}
        </p>
      )}
    </div>
  );
}

export function EmailField({ email }: { email?: string }) {
  return (
    <TextField
      label="Email"
      name="email"
      type="email"
      autoComplete="username"
      defaultValue={email}
    />
  );
}

export function SubmitButton({
  pending,
  children,
}: {
  pending: boolean;
  children: ReactNode;
}) {
  return (
    <button
      disabled={pending}
      className={`${filledButton} wide:min-h-19 wide:w-full wide:text-[1.3em]`}
    >
      {children}
    </button>
  );
}

export function Problem({ children }: { children: ReactNode }) {
  return <p role="alert">{children}</p>;
}

export function TextLink({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      className="inline-flex min-h-11 items-center text-cover-text underline underline-offset-4"
    >
      {children}
    </Link>
  );
}
