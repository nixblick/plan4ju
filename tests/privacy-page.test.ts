import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PrivacyContent } from "../src/app/datenschutz/content";
import { privacyInfo } from "../src/server/privacy-page";

// /datenschutz (#35): everything operator-specific comes from the environment; explicit env objects, never process.env.
const render = (env: Record<string, string>) => renderToStaticMarkup(createElement(PrivacyContent, { info: privacyInfo(env) }));

const FULL = {
  PRIVACY_CONTROLLER: "Erika Muster\nMusterweg 1\n12345 Musterstadt",
  PRIVACY_CONTACT: "datenschutz@example.test",
  ANALYTICS_SCRIPT_URL: "https://stats.example.test/tracker.js",
  ANALYTICS_NAME: "Zähler Muster",
  MAP_TILE_URL: "https://tiles.example.test/{z}/{x}/{y}.png",
  AI_PROVIDER: "anthropic",
  ANTHROPIC_API_KEY: "sk-test-not-a-real-key",
};

describe("privacy page without configuration", () => {
  const html = render({});
  it("shows a clear hint instead of an operator and does not break", () => {
    expect(privacyInfo({}).controller).toBeNull();
    expect(html).toContain("Betreiber noch nicht eingetragen");
    expect(html).not.toContain('data-testid="contact"');
  });
  it("has no analytics and no AI section", () => {
    expect(html).not.toContain("Besucherzählung");
    expect(html).not.toContain("Rezeptidee");
    expect(html).not.toContain("Do Not Track");
  });
  it("names the default tile server, the address search and the rights", () => {
    expect(html).toContain("tile.openstreetmap.org");
    expect(html).toContain("Nominatim");
    expect(html).toContain("Meine Daten herunterladen");
    expect(html).toContain("Aufsichtsbehörde");
  });
});

describe("privacy page with everything switched on", () => {
  const html = render(FULL);
  it("shows operator and contact from the environment", () => {
    expect(html).not.toContain("Betreiber noch nicht eingetragen");
    expect(html).toContain("Erika Muster");
    expect(html).toContain("datenschutz@example.test");
  });
  it("describes the visitor count with the configured service name", () => {
    expect(html).toContain("Besucherzählung");
    expect(html).toContain("Zähler Muster");
    expect(html).toContain("Do Not Track");
    expect(html).toContain("Keine Cookies");
  });
  it("names the configured tile server and the AI provider", () => {
    expect(html).toContain("tiles.example.test");
    expect(html).not.toContain("tile.openstreetmap.org");
    expect(html).toContain("Rezeptidee");
    expect(html).toContain("Anthropic");
  });
  it("never shows a key", () => {
    expect(html).not.toContain(FULL.ANTHROPIC_API_KEY);
    expect(JSON.stringify(privacyInfo(FULL))).not.toContain(FULL.ANTHROPIC_API_KEY);
  });
  it("escapes operator text instead of rendering HTML", () => {
    expect(render({ PRIVACY_CONTROLLER: "<script>x</script>" })).not.toContain("<script>");
  });
});

describe("optional services one by one", () => {
  it("analytics without a name falls back to the script host", () => {
    expect(privacyInfo({ ANALYTICS_SCRIPT_URL: "https://stats.example.test/t.js" }).analytics).toEqual({ name: "stats.example.test", host: "stats.example.test" });
  });
  it("an unusable analytics URL means no section", () => {
    expect(privacyInfo({ ANALYTICS_SCRIPT_URL: "javascript:alert(1)", ANALYTICS_NAME: "X" }).analytics).toBeNull();
  });
  it("AI needs provider and key", () => {
    expect(privacyInfo({ AI_PROVIDER: "anthropic" }).ai).toBeNull();
    expect(privacyInfo({ ANTHROPIC_API_KEY: "x" }).ai).toBeNull();
  });
  it("an unusable tile template means no external tiles", () => {
    const info = privacyInfo({ MAP_TILE_URL: "http://tiles.example.test/{z}/{x}/{y}.png" });
    expect(info.tileHost).toBeNull();
    expect(render({ MAP_TILE_URL: "http://tiles.example.test/{z}/{x}/{y}.png" })).toContain("keine Kartenbilder von außen");
  });
});
