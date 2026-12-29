import { NextResponse, type NextRequest } from "next/server";
import { isOwner } from "@/server/account";
import { readSettings } from "@/server/settings";
import { isUnreachable, sessionClient, sessionCookie } from "@/server/supabase";

// Runs before every page. Anything not listed here is locked, including pages that are
// added later.
const openToStrangers = ["/sign-in", "/sign-up", "/forgot-password"];
// The first is opened from an email and uses the pass in the link, not the cookie.
const needNoCheck = ["/choose-password", "/database-unreachable"];

const patience = 6000;

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  function show(page: string) {
    const url = request.nextUrl.clone();
    url.pathname = page;
    url.search = "";
    return NextResponse.rewrite(url, { status: 503 });
  }

  if (pathname === "/setting-missing") return NextResponse.next();
  if (!readSettings().ok) return show("/setting-missing");
  if (needNoCheck.includes(pathname)) return NextResponse.next();

  const isOpen = openToStrangers.includes(pathname);
  const hasCookie = request.cookies
    .getAll()
    .some(({ name }) => name.startsWith(sessionCookie));

  function sendToSignIn() {
    const url = new URL("/sign-in", request.url);
    if (pathname !== "/") url.searchParams.set("next", pathname + search);
    return NextResponse.redirect(url);
  }

  if (!hasCookie) return isOpen ? NextResponse.next() : sendToSignIn();

  const cookieChanges: Parameters<NextResponse["cookies"]["set"]>[] = [];
  const headerChanges = new Headers();
  const supabase = sessionClient({
    getAll: () => request.cookies.getAll(),
    setAll(changes, headers) {
      for (const { name, value, options } of changes) {
        // The page that runs next must see the renewed session too.
        request.cookies.set(name, value);
        cookieChanges.push([name, value, options]);
      }
      for (const [name, value] of Object.entries(headers)) {
        headerChanges.set(name, value);
      }
    },
  });

  function withChanges(response: NextResponse) {
    for (const change of cookieChanges) response.cookies.set(...change);
    headerChanges.forEach((value, name) => response.headers.set(name, value));
    return response;
  }

  // Asks Supabase each time, because only Supabase knows whether a password reset has
  // ended this session. It keeps retrying a renewal for half a minute, so stop earlier.
  const answer = await Promise.race([
    supabase.auth.getUser(),
    new Promise<"too slow">((resolve) =>
      setTimeout(resolve, patience, "too slow"),
    ),
  ]);
  // The cookie stays as it was, so the owner is still signed in afterwards.
  if (answer === "too slow" || isUnreachable(answer.error)) {
    return show("/database-unreachable");
  }

  const { user } = answer.data;
  if (user && !isOwner(user.email)) {
    await supabase.auth.signOut({ scope: "local" });
    return withChanges(
      isOpen ? NextResponse.next({ request }) : sendToSignIn(),
    );
  }
  if (!user) {
    return withChanges(
      isOpen ? NextResponse.next({ request }) : sendToSignIn(),
    );
  }
  if (isOpen && request.method === "GET") {
    return withChanges(NextResponse.redirect(new URL("/", request.url)));
  }
  return withChanges(NextResponse.next({ request }));
}

export const config = {
  matcher: "/((?!_next/static/|_next/image).*)",
};
