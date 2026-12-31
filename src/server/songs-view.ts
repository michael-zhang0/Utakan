import "server-only";
import { cookies } from "next/headers";

export type SongsView = "grid" | "list";

const viewCookie = "utakan-songs-view";

/** How this device shows Songs. */
export async function readSongsView(): Promise<SongsView> {
  return (await cookies()).get(viewCookie)?.value === "list" ? "list" : "grid";
}

export async function writeSongsView(view: SongsView) {
  (await cookies()).set(viewCookie, view === "list" ? "list" : "grid", {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    // The longest that browsers allow.
    maxAge: 400 * 24 * 60 * 60,
  });
}
