/* Brand-neutral mark: coding brackets around a medical cross with a search tail.
 * Uses the configured colours; an uploaded logo replaces it. */
export function BrandMark({ logo, size = 32, className = "" }: { logo?: string | null; size?: number; className?: string }) {
  if (logo) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={logo} alt="" width={size} height={size} className={`shrink-0 object-contain ${className}`} />;
  }
  return (
    <span className={`shrink-0 rounded-lg bg-iris grid place-items-center shadow-card ${className}`} style={{ width: size, height: size }} aria-hidden>
      <svg viewBox="0 0 64 64" style={{ width: size * 0.64, height: size * 0.64 }}>
        <path d="M27 12H19a7 7 0 0 0-7 7v26a7 7 0 0 0 7 7h12M37 12h8a7 7 0 0 1 7 7v17" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M29 22h6v7h7v6h-7v7h-6v-7h-7v-6h7z" fill="var(--color-teal-bright)" />
        <path d="M43 43l10 10" stroke="var(--color-highlight, #F4A259)" strokeWidth="6.5" strokeLinecap="round" />
      </svg>
    </span>
  );
}

export function BrandName({ name, className = "" }: { name: string; className?: string }) {
  return <span className={`font-semibold tracking-tight truncate ${className}`}>{name}</span>;
}
