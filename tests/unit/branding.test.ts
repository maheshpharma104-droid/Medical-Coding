import { describe, expect, it } from "vitest";
import { BrandingInput, DEFAULT_BRANDING, PALETTES, brandingCss, contrast } from "@/lib/branding/config";

describe("branding configuration", () => {
  it("defaults are brand-neutral and use cobalt, mint and coral", () => {
    expect(DEFAULT_BRANDING.appName).toBe("Medical Coding Platform");
    expect(PALETTES[0].key).toBe("cobalt_coral");
  });
  it("default text colours meet WCAG AA contrast on white", () => {
    expect(contrast(DEFAULT_BRANDING.accentColor, "#FFFFFF")).toBeGreaterThanOrEqual(4.5);
    expect(contrast(DEFAULT_BRANDING.primaryColor, "#FFFFFF")).toBeGreaterThanOrEqual(4.5);
  });
  it("validates colours, names and logo data", () => {
    const ok = { ...DEFAULT_BRANDING };
    expect(BrandingInput.safeParse(ok).success).toBe(true);
    expect(BrandingInput.safeParse({ ...ok, primaryColor: "red" }).success).toBe(false);
    expect(BrandingInput.safeParse({ ...ok, appName: "x" }).success).toBe(false);
    expect(BrandingInput.safeParse({ ...ok, logoDataUrl: "javascript:alert(1)" }).success).toBe(false);
    expect(BrandingInput.safeParse({ ...ok, logoDataUrl: "data:text/html;base64,PHNjcmlwdD4=" }).success).toBe(false);
    expect(BrandingInput.safeParse({ ...ok, logoDataUrl: "data:image/png;base64,iVBORw0KGgo=" }).success).toBe(true);
  });
  it("emits CSS variables only from validated hex colours", () => {
    const css = brandingCss(DEFAULT_BRANDING);
    expect(css).toContain("--color-iris:#2348C7");
    expect(css).toContain("--color-highlight:#FF7A59");
    expect(css).not.toMatch(/[<>]/);
  });
});
