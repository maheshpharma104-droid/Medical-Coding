import type { Metadata, Viewport } from "next";
import "./globals.css";
import { getBranding } from "@/lib/branding/service";
import { brandingCss } from "@/lib/branding/config";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const b = await getBranding();
  return {
    title: { default: b.appName, template: `%s · ${b.appName}` },
    description: `${b.appName}: ${b.tagline ?? "medical coding education, assessment and simulated production"}.`,
    icons: { icon: [{ url: "/favicon.ico", sizes: "any" }, { url: "/brand/favicon.svg", type: "image/svg+xml" }], apple: "/apple-touch-icon.png" },
    manifest: "/manifest.webmanifest",
  };
}

export async function generateViewport(): Promise<Viewport> {
  return { themeColor: (await getBranding()).primaryColor };
}

// Applies the saved theme before paint to avoid a flash of the wrong theme.
const themeScript = `try{var t=localStorage.getItem('mcq-theme');if(t==='dark'||(!t&&matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.classList.add('dark')}catch(e){}`;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const b = await getBranding();
  return (
    <html lang="en" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeScript }} /><style id="brand-vars" dangerouslySetInnerHTML={{ __html: brandingCss(b) }} /></head>
      <body className="text-sm">{children}</body>
    </html>
  );
}
