import Link from "next/link";

export function AddLink({
  className,
  children,
}: {
  className: string;
  children: string;
}) {
  return (
    <Link
      href="/songs/paste"
      className={`grid place-content-center justify-items-center gap-2.5 rounded-[18px] border-[1.5px] border-ink p-3 text-center font-bold ${className}`}
    >
      <Plus />
      {children}
    </Link>
  );
}

export function Plus() {
  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 28 28"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden
    >
      <path d="M14 2 V26 M2 14 H26" />
    </svg>
  );
}
