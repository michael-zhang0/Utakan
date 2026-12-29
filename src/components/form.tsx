import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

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
        className="mt-1 h-12 w-full rounded-lg border border-ink-soft px-3 text-base"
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
      className="min-h-12 rounded-full bg-cover px-8 text-on-cover disabled:opacity-60"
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
      className="inline-flex min-h-11 items-center text-cover underline underline-offset-4"
    >
      {children}
    </Link>
  );
}
