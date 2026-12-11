/** Longest account name (same limit as the registration form, onboarding.ts). */
export const USER_NAME_MAX = 100;

function isControl(c: string): boolean {
  const n = c.codePointAt(0) ?? 0;
  return n < 0x20 || (n >= 0x7f && n <= 0x9f) || n === 0x2028 || n === 0x2029;
}

/**
 * Account names appear in mail text (invitations, password reset). Control characters such as line
 * breaks become spaces, runs of whitespace collapse, and the name is cut at USER_NAME_MAX characters
 * (whole code points, no broken emoji).
 */
export function cleanUserName(name: string): string {
  const flat = Array.from(name, (c) => (isControl(c) ? " " : c)).join("").replace(/\s+/g, " ").trim();
  return Array.from(flat).slice(0, USER_NAME_MAX).join("").trim();
}
