"use client";

import { useState, useTransition } from "react";
import { ColorDots } from "@/components/color-dots";
import { Problem } from "@/components/form";
import { chooseColor } from "../actions";

export function ChooseColor({
  id,
  colors,
  chosen,
}: {
  id: string;
  colors: string[];
  chosen: string | null;
}) {
  const [failed, setFailed] = useState(false);
  const [pending, startTransition] = useTransition();

  function choose(color: string) {
    startTransition(async () => {
      try {
        setFailed(Boolean((await chooseColor(id, color)).problem));
      } catch {
        setFailed(true);
      }
    });
  }

  return (
    <>
      <ColorDots
        colors={colors}
        chosen={chosen}
        onChoose={choose}
        disabled={pending}
      />
      {failed && (
        <Problem>
          The color could not be changed. Try again in a minute.
        </Problem>
      )}
    </>
  );
}
