import logoUrl from '../../assets/Logo.png';

export function Logo({ className = '' }: { className?: string }) {
  return <img src={logoUrl} alt="" aria-hidden className={`rounded-xl ${className}`} draggable={false} />;
}
