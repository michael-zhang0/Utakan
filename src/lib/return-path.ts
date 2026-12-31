const here = "http://utakan.invalid";

/** The page to open after signing in. Anything outside Utakan becomes the first page. */
export function returnPath(given: unknown): string {
  if (typeof given !== "string" || !given.startsWith("/")) return "/";
  if (!URL.canParse(given, here)) return "/";
  const url = new URL(given, here);
  return url.origin === here ? url.pathname + url.search : "/";
}
