/**
 * Pages whose URL carries a secret (invitation link, password reset token) must never reach the analytics
 * service: a counter is no second key. The tracker reports path and query of the first page load, so it is
 * simply not loaded there. API routes never render the layout; they are listed for completeness.
 */
const SECRET_PREFIXES = ["/einladung/", "/geteilt/", "/passwort-zuruecksetzen", "/api/"];
const SECRET_PARAMS = ["token", "code", "key"];

export function isSecretUrl(pathname: string, search = ""): boolean {
  if (SECRET_PREFIXES.some((p) => pathname === p.replace(/\/$/, "") || pathname.startsWith(p))) return true;
  const params = new URLSearchParams(search);
  return SECRET_PARAMS.some((k) => params.has(k));
}
