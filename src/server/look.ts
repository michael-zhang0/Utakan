import "server-only";
import { cookies } from "next/headers";
import { lookFromCookie, lookToCookie, type Look } from "@/lib/look";

const lookCookie = "utakan-look";

/** The colors chosen on this device. */
export async function readLook() {
  return lookFromCookie((await cookies()).get(lookCookie)?.value);
}

export async function writeLook(look: Look) {
  (await cookies()).set(lookCookie, lookToCookie(look), {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    // The longest that browsers allow.
    maxAge: 400 * 24 * 60 * 60,
  });
}
