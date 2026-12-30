export function BrandLogo({ size = 40 }: { size?: number }) {
  return (
    <div
      style={{ width: size, height: size }}
      className="rounded-lg bg-[#0F766E] text-white flex items-center justify-center shrink-0"
      aria-hidden="true"
    >
      <svg
        width={Math.round(size * 0.55)}
        height={Math.round(size * 0.55)}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <rect x="4" y="7" width="16" height="12" rx="2.5" />
        <path d="M12 7V4" />
        <circle cx="12" cy="3" r="1" />
        <circle cx="9" cy="12.5" r="1.2" fill="currentColor" stroke="none" />
        <circle cx="15" cy="12.5" r="1.2" fill="currentColor" stroke="none" />
        <path d="M9.5 16h5" />
      </svg>
    </div>
  );
}
