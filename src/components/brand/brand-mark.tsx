/* Logo: a pair of code braces holding a heartbeat line ("medical" + "coding").
 * Uses the configured colours; an uploaded logo replaces it. */
export function BrandMark({ logo, size = 32, className = "" }: { logo?: string | null; size?: number; className?: string }) {
  if (logo) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={logo} alt="" width={size} height={size} className={`shrink-0 object-contain ${className}`} />;
  }
  return (
    <span className={`shrink-0 grid place-items-center ${className}`} style={{ width: size, height: size }} aria-hidden>
      <svg viewBox="0 0 64 64" width={size} height={size}>
        <rect width="64" height="64" rx="18" fill="var(--color-iris)" />
        <path d="M22 14c-5 0-7 2.5-7 7v6c0 3-1.5 5-4.5 5 3 0 4.5 2 4.5 5v6c0 4.5 2 7 7 7" fill="none" stroke="#fff" strokeWidth="4.6" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M42 14c5 0 7 2.5 7 7v6c0 3 1.5 5 4.5 5-3 0-4.5 2-4.5 5v6c0 4.5-2 7-7 7" fill="none" stroke="#fff" strokeWidth="4.6" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M19 33h7l3.5-9 5.5 17 3.5-8h6.5" fill="none" stroke="var(--color-highlight, #FF7A59)" strokeWidth="4.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

export function BrandName({ name, className = "" }: { name: string; className?: string }) {
  return <span className={`font-bold tracking-tight truncate ${className}`}>{name}</span>;
}
