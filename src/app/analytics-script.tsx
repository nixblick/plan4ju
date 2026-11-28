"use client";

import { useEffect } from "react";
import { isSecretUrl } from "@/lib/analytics-paths";

/**
 * Loads the optional analytics script once, on the first page that carries no secret in its URL
 * (src/lib/analytics-paths.ts). Rendered by the root layout only when ANALYTICS_SCRIPT_URL is set.
 */
export function AnalyticsScript({ src, site }: { src: string; site: string | null }) {
  useEffect(() => {
    if (isSecretUrl(window.location.pathname, window.location.search)) return;
    if (document.querySelector("script[data-analytics]")) return;
    const s = document.createElement("script");
    s.defer = true;
    s.src = src;
    s.dataset.analytics = "1";
    if (site) s.dataset.site = site;
    document.body.appendChild(s);
  }, [src, site]);
  return null;
}
