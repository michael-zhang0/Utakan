import "server-only";
import { cookies } from "next/headers";

const karaokeCookie = "utakan-karaoke";

/** Whether the lyrics move along with the song on this device. */
export async function readKaraoke() {
  return (await cookies()).get(karaokeCookie)?.value === "on";
}

export async function writeKaraoke(on: boolean) {
  (await cookies()).set(karaokeCookie, on ? "on" : "off", {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    // The longest that browsers allow.
    maxAge: 400 * 24 * 60 * 60,
  });
}
