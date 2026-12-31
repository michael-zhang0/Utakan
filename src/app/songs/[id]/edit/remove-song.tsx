"use client";

import { useActionState, useState } from "react";
import { filledButton, outlinedButton } from "@/components/button";
import { Problem } from "@/components/form";
import { removeSong } from "./actions";

export function RemoveSong({ id, title }: { id: string; title: string }) {
  const [asking, setAsking] = useState(false);
  const [state, remove, pending] = useActionState(() => removeSong(id), null);

  if (!asking) {
    return (
      <button className={outlinedButton} onClick={() => setAsking(true)}>
        Remove song
      </button>
    );
  }
  return (
    <form action={remove} className="space-y-3">
      <p role="status" className="wrap-anywhere">
        Remove{" "}
        <span lang="ja" className="font-ja font-semibold">
          {title}
        </span>
        ? This cannot be undone.
      </p>
      <div className="flex flex-wrap gap-2">
        <button disabled={pending} className={`${filledButton} wide:min-h-15`}>
          Yes, remove it
        </button>
        {/* Focused, so that pressing Enter twice removes nothing. */}
        <button
          type="button"
          autoFocus
          disabled={pending}
          className={outlinedButton}
          onClick={() => setAsking(false)}
        >
          Keep it
        </button>
      </div>
      {state?.problem && (
        <Problem>The song could not be removed. Try again in a minute.</Problem>
      )}
    </form>
  );
}
