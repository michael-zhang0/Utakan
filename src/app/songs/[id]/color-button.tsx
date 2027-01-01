"use client";

import { useActionState } from "react";
import { Problem } from "@/components/form";
import { switchColor } from "./actions";

export function ColorButton({
  id,
  usesAppColor,
  className,
}: {
  id: string;
  usesAppColor: boolean;
  className: string;
}) {
  const [failed, change, pending] = useActionState(async () => {
    try {
      return Boolean((await switchColor(id, !usesAppColor)).problem);
    } catch {
      return true;
    }
  }, false);

  return (
    <form action={change} className="contents">
      <button
        disabled={pending}
        aria-label={
          usesAppColor
            ? "Page color: app theme. Change to album color"
            : "Page color: album. Change to app theme color"
        }
        className={className}
      >
        {usesAppColor ? "Color: App theme" : "Color: Album"}
      </button>
      {failed && (
        <Problem>
          The color could not be changed. Try again in a minute.
        </Problem>
      )}
    </form>
  );
}
