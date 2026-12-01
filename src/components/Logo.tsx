export function Logo({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <rect width="64" height="64" rx="14" fill="#181b22" />
      <circle cx="32" cy="32" r="17" fill="none" stroke="#8b5cf6" strokeWidth="6" />
      <path d="M21 43 43 21" stroke="#8b5cf6" strokeWidth="6" strokeLinecap="round" />
    </svg>
  );
}
