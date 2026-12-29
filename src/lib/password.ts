export const shortestPassword = 12;
const mostBytes = 72;

/** Says what to fix about a new password, or returns null when it is fine. */
export function passwordProblem(password: string, again: string) {
  if ([...password].length < shortestPassword) {
    return `Use at least ${shortestPassword} characters.`;
  }
  if (new TextEncoder().encode(password).length > mostBytes) {
    return "This password is too long. Use a shorter one.";
  }
  if (password !== again) return "The two passwords do not match.";
  return null;
}
