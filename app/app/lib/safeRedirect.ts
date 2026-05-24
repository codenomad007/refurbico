/** Same-origin path only — avoids open redirects via `?next=`. */
export function safeAppPath(next: string | null | undefined, fallback = "/"): string {
  const raw = (next ?? "").trim();
  if (!raw.startsWith("/") || raw.startsWith("//")) return fallback;
  return raw;
}

/** After auth, never send users back to login/register (avoids looking “stuck” on the same page). */
export function safePostLoginPath(next: string | null | undefined, fallback = "/"): string {
  const raw = safeAppPath(next, fallback);
  const pathOnly = raw.split(/[?#]/)[0]?.toLowerCase() ?? "";
  if (pathOnly === "/login" || pathOnly === "/register") return fallback;
  return raw;
}
