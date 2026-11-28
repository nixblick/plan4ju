import { describe, expect, it } from "vitest";
import { analyticsConfig } from "../src/server/analytics";
import { buildCsp } from "../src/proxy";
import { isSecretUrl } from "../src/lib/analytics-paths";

describe("analytics snippet", () => {
  it("is off without ANALYTICS_SCRIPT_URL", () => {
    expect(analyticsConfig({})).toBeNull();
    expect(analyticsConfig({ ANALYTICS_SCRIPT_URL: "  " })).toBeNull();
  });
  it("rejects non-http URLs and garbage", () => {
    expect(analyticsConfig({ ANALYTICS_SCRIPT_URL: "javascript:alert(1)" })).toBeNull();
    expect(analyticsConfig({ ANALYTICS_SCRIPT_URL: "not a url" })).toBeNull();
  });
  it("reads URL and site from env", () => {
    const c = analyticsConfig({ ANALYTICS_SCRIPT_URL: "https://stats.example.test/tracker.js", ANALYTICS_SITE: "plan.example.test" });
    expect(c).toEqual({ src: "https://stats.example.test/tracker.js", site: "plan.example.test", origin: "https://stats.example.test" });
  });
  it("CSP allows the analytics origin only when configured", () => {
    expect(buildCsp(false)).not.toContain("stats.example.test");
    expect(buildCsp(false, "https://stats.example.test")).toContain("script-src 'self' 'unsafe-inline' https://stats.example.test");
    expect(buildCsp(false)).toContain("frame-ancestors 'none'");
  });
  it("CSP lets the tracker send its image request", () => {
    expect(buildCsp(false, "https://stats.example.test")).toContain("img-src 'self' data: https://stats.example.test");
    expect(buildCsp(false, "https://stats.example.test", "https://tiles.example.test")).toContain(
      "img-src 'self' data: https://tiles.example.test https://stats.example.test",
    );
    expect(buildCsp(false, "https://stats.example.test")).toContain("connect-src 'self' https://stats.example.test");
  });
});

const query = (o: Record<string, string>) => `?${new URLSearchParams(o)}`;

describe("no analytics on URLs with a secret", () => {
  it("skips invitation, shared wishlist, password reset and API", () => {
    expect(isSecretUrl("/einladung/AbC123xyz")).toBe(true);
    expect(isSecretUrl("/geteilt/wunschzettel/AbC123xyz")).toBe(true);
    expect(isSecretUrl("/passwort-zuruecksetzen", query({ token: "x" }))).toBe(true);
    expect(isSecretUrl("/passwort-zuruecksetzen")).toBe(true);
    expect(isSecretUrl("/api/auth/reset-password/x")).toBe(true);
  });
  it("skips any page with a token, code or key in the query", () => {
    for (const name of ["token", "code", "key"]) expect(isSecretUrl("/anmelden", query({ [name]: "x" }))).toBe(true);
  });
  it("counts ordinary pages", () => {
    expect(isSecretUrl("/")).toBe(false);
    expect(isSecretUrl("/anmelden")).toBe(false);
    expect(isSecretUrl("/einkauf", query({ von: "whatsapp" }))).toBe(false);
    expect(isSecretUrl("/einladungen")).toBe(false);
  });
});
