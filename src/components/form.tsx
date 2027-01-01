import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { filledButton } from "./button";

const box = "mt-1 w-full rounded-lg border-[1.5px] px-3.5 text-base";

export function TextField({
  label,
  hint,
  onCover = false,
  ...input
}: {
  label: string;
  hint?: string;
  /** Whether the field is on the theme color instead of on paper. */
  onCover?: boolean;
} & ComponentProps<"input">) {
  return (
    <div>
      <label htmlFor={input.name} className="block">
        {label}
      </label>
      <input
        id={input.name}
        required
        aria-describedby={hint && `${input.name}-hint`}
        className={`${box} h-12.5 ${onCover ? "border-on-cover focus-visible:outline-on-cover" : "border-ink-soft"}`}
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

export function TextArea({
  label,
  hint,
  ...textarea
}: { label: string; hint: string } & ComponentProps<"textarea">) {
  return (
    <div>
      <label htmlFor={textarea.name} className="block">
        {label}
      </label>
      <textarea
        id={textarea.name}
        required
        aria-describedby={`${textarea.name}-hint`}
        className={`${box} block h-60 border-ink-soft py-3 wide:h-[max(440px,55dvh)] wide:text-xl`}
        {...textarea}
      />
      <p id={`${textarea.name}-hint`} className="mt-1 text-ink-soft">
        {hint}
      </p>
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
    <button disabled={pending} className={`${filledButton} wide:w-full`}>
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
