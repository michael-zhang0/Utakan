import { coverAt } from "@/lib/cover";

/** Hidden from screen readers, because the title is always next to it. */
export function Cover({
  cover,
  size,
  className,
}: {
  cover: string;
  size: 250 | 500;
  className: string;
}) {
  return (
    // Deezer does not allow keeping its pictures, and next/image would store a copy.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={coverAt(cover, size)}
      alt=""
      width={size}
      height={size}
      // Deezer does not need to know the address of this copy of Utakan.
      referrerPolicy="no-referrer"
      loading="lazy"
      className={`aspect-square object-cover ${className}`}
    />
  );
}
