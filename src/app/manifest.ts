import type { MetadataRoute } from "next";
import { getBranding } from "@/lib/branding/service";

export const dynamic = "force-dynamic";
export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const b = await getBranding();
  return {
    name: b.appName, short_name: b.appName.length > 12 ? b.appName.split(/\s+/).map((w) => w[0]).join("").toUpperCase() : b.appName,
    description: b.tagline ?? undefined, start_url: "/app", display: "standalone", background_color: "#F7F7F8", theme_color: b.primaryColor,
    icons: [{ src: "/icon-192.png", sizes: "192x192", type: "image/png" }, { src: "/icon-512.png", sizes: "512x512", type: "image/png" }, { src: "/brand/app-icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
