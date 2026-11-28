import type { Metadata } from "next";
import { privacyInfo } from "@/server/privacy-page";
import { PrivacyContent } from "./content";

// Public, no sign-in. Rendered per request: operator and services are runtime env, not baked into the image.
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Datenschutz · Plan4JU" };

export default function Datenschutz() {
  return <PrivacyContent info={privacyInfo()} />;
}
