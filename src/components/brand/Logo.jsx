import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';

export function LogoMark({ className }) {
  return (
    <svg viewBox="0 0 64 64" className={cn('h-8 w-8', className)} aria-hidden="true">
      <path d="M14 8h36a10 10 0 0 1 10 10v20a10 10 0 0 1-10 10H30l-11 9a1.5 1.5 0 0 1-2.4-1.2V48H14A10 10 0 0 1 4 38V18A10 10 0 0 1 14 8Z" fill="#FF5B2E" />
      <rect x="19" y="21" width="5" height="14" rx="2.5" fill="#0B0C0F" />
      <rect x="29.5" y="16" width="5" height="24" rx="2.5" fill="#0B0C0F" />
      <rect x="40" y="23" width="5" height="10" rx="2.5" fill="#0B0C0F" />
    </svg>
  );
}

export default function Logo({ to = '/', className, markClassName, showWord = true }) {
  return (
    <Link to={to} className={cn('inline-flex items-center gap-2.5 text-foreground', className)} aria-label="Parley home">
      <LogoMark className={markClassName} />
      {showWord && <span className="font-display text-xl font-bold tracking-tight">parley</span>}
    </Link>
  );
}
