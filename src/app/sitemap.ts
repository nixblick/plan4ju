import type { MetadataRoute } from "next";
import { baseUrl } from "@/server/env";

// The public origin is runtime configuration, not baked into the image.
export const dynamic = "force-dynamic";

// Only pages that are readable without signing in.
export default function sitemap(): MetadataRoute.Sitemap {
  return ["/anmelden", "/datenschutz"].map((path) => ({ url: `${baseUrl()}${path}` }));
}
