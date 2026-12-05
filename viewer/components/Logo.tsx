export default function Logo({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 128 128" aria-hidden>
      <rect width="128" height="128" rx="28" fill="#0f172a" />
      <path d="M38 78a28 28 0 1 1 18 16" fill="none" stroke="#f59e0b" strokeWidth="10" strokeLinecap="round" />
      <path d="M46 98l10-4-4-10" fill="none" stroke="#f59e0b" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="64" cy="62" r="9" fill="#e2e8f0" />
    </svg>
  );
}
