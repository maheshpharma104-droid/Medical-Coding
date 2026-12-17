/* Branding configuration shared by server and client code (no database access here). */
import { z } from "zod";

export interface Branding {
  appName: string; companyName: string | null; tagline: string | null; logoDataUrl: string | null;
  primaryColor: string; primaryHover: string; accentColor: string; highlightColor: string;
  loginHeadline: string | null; loginSubtext: string | null;
  certificateSignatory: string | null; certificateTitle: string | null; reportFooter: string | null; emailFooter: string | null;
}

/** Default look ("Cobalt and coral"): cobalt blue for actions, mint for correct/progress, coral for highlights.
 * Every value can be changed in Settings > Branding. */
export const DEFAULT_BRANDING: Branding = {
  appName: "Medical Coding Platform", companyName: null, tagline: "Training, simulation and virtual internship for medical coders",
  logoDataUrl: null,
  primaryColor: "#2348C7", primaryHover: "#1B379E", accentColor: "#0B7A5A", highlightColor: "#FF7A59",
  loginHeadline: "Learn it. Practise it. Intern with it.",
  loginSubtext: "Visual lessons from anatomy to HCC, a real-style coding tool with hundreds of fictional charts, and a simulated internship with daily targets and audit feedback.",
  certificateSignatory: null, certificateTitle: null, reportFooter: null, emailFooter: null,
};

export const PALETTES: { key: string; label: string; colors: Pick<Branding, "primaryColor" | "primaryHover" | "accentColor" | "highlightColor"> }[] = [
  { key: "cobalt_coral", label: "Cobalt and coral (default)", colors: { primaryColor: "#2348C7", primaryHover: "#1B379E", accentColor: "#0B7A5A", highlightColor: "#FF7A59" } },
  { key: "navy_teal", label: "Navy, teal and light orange", colors: { primaryColor: "#14365C", primaryHover: "#0E2845", accentColor: "#0B7A70", highlightColor: "#F4A259" } },
  { key: "graphite_iris", label: "Graphite and indigo", colors: { primaryColor: "#4F46E5", primaryHover: "#4338CA", accentColor: "#4338CA", highlightColor: "#F59E0B" } },
  { key: "forest", label: "Forest green", colors: { primaryColor: "#1F5B45", primaryHover: "#164333", accentColor: "#1F7A55", highlightColor: "#E9A23B" } },
];

const hex = z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Use a colour like #14365C");
const opt = (max: number) => z.string().trim().max(max).transform((v) => (v === "" ? null : v)).nullable();
export const BrandingInput = z.object({
  appName: z.string().trim().min(2, "At least 2 characters").max(60),
  companyName: opt(80), tagline: opt(120),
  logoDataUrl: z.string().max(400000, "Logo must be under about 300 KB").regex(/^data:image\/(png|jpeg|svg\+xml);base64,[A-Za-z0-9+/=]+$/, "Use a PNG, JPEG or SVG image").nullable(),
  primaryColor: hex, primaryHover: hex, accentColor: hex, highlightColor: hex,
  loginHeadline: opt(160), loginSubtext: opt(400), certificateSignatory: opt(120), certificateTitle: opt(120), reportFooter: opt(300), emailFooter: opt(300),
});

/** Relative-luminance contrast ratio between two hex colours (WCAG 2). */
export function contrast(a: string, b: string) {
  const lum = (h: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

const mix = (h: string, w: string, t: number) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(h.slice(i, i + 2), 16) * (1 - t) + parseInt(w.slice(i, i + 2), 16) * t).toString(16).padStart(2, "0")).join("");

/** CSS custom properties that re-point the design tokens at the configured colours. */
export function brandingCss(b: Branding) {
  const p = b.primaryColor, a = b.accentColor;
  return `:root{--color-iris:${p};--color-iris-600:${b.primaryHover};--color-iris-50:${mix(p, "#ffffff", 0.9)};--color-navy:${p};--color-navy-800:${b.primaryHover};--color-teal:${a};--color-teal-strong:${a};--color-teal-bright:${mix(a, "#ffffff", 0.45)};--color-highlight:${b.highlightColor};--text-accent:${a}}`
    + `.dark{--text-accent:${mix(a, "#ffffff", 0.45)};--color-iris:${mix(p, "#ffffff", 0.25)};--color-iris-600:${mix(p, "#ffffff", 0.15)}}`;
}
