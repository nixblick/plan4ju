import { DEFAULT_TILE_URL, tileOrigin } from "../lib/map";
import { recipeIdeaProvider } from "./ai/recipe-ideas";
import { analyticsConfig } from "./analytics";

/**
 * What the public privacy page (/datenschutz) shows, from the runtime environment only (docs/datenschutz.md).
 * The repo is public: operator, contact and the name of the analytics service are never hard-coded.
 * PRIVACY_CONTROLLER, PRIVACY_CONTACT: plain text (line breaks allowed). ANALYTICS_NAME: name of the counting service.
 * No secret (API key, token) ever ends up in this object.
 */
export interface PrivacyInfo {
  controller: string | null;
  contact: string | null;
  /** Null when no (valid) ANALYTICS_SCRIPT_URL is set: then the page has no analytics section. */
  analytics: { name: string; host: string } | null;
  /** Host the map tiles are loaded from; null when the configured template is unusable (map shows no tiles). */
  tileHost: string | null;
  /** AI recipe ideas configured (AI_PROVIDER plus key). */
  ai: { provider: string } | null;
}

const text = (v: string | undefined) => v?.trim() || null;
const host = (origin: string) => new URL(origin).host;

export function privacyInfo(env: Record<string, string | undefined> = process.env): PrivacyInfo {
  const a = analyticsConfig(env);
  const tiles = tileOrigin(env.MAP_TILE_URL?.trim() || DEFAULT_TILE_URL);
  const aiOn = recipeIdeaProvider(env as NodeJS.ProcessEnv) !== null;
  return {
    controller: text(env.PRIVACY_CONTROLLER),
    contact: text(env.PRIVACY_CONTACT),
    analytics: a ? { name: text(env.ANALYTICS_NAME) ?? host(a.origin), host: host(a.origin) } : null,
    tileHost: tiles ? host(tiles) : null,
    ai: aiOn ? { provider: providerName(env.AI_PROVIDER) } : null,
  };
}

function providerName(raw: string | undefined): string {
  const k = (raw ?? "").trim().toLowerCase();
  return k === "anthropic" ? "Anthropic" : k;
}
