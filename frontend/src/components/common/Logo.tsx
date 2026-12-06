import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';

/** Expotrade mark (globe + ship + arrow). Sits on a white tile so it reads on dark and light surfaces. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white shadow-soft ring-1 ring-black/5',
        className
      )}
    >
      <img src="/images/expotrade-mark.png" alt="" className="h-full w-full object-contain p-0.5" draggable={false} />
    </span>
  );
}

interface LogoProps {
  to?: string;
  /** 'light' renders white wordmark (for dark-green surfaces). */
  tone?: 'auto' | 'light';
  compact?: boolean;
  className?: string;
}

export function Logo({ to = '/', tone = 'auto', compact = false, className }: LogoProps) {
  return (
    <Link to={to} className={cn('group flex items-center gap-2.5 outline-none', className)} aria-label="Expotrade Live home">
      <LogoMark className="transition-transform duration-300 group-hover:-rotate-3 group-hover:scale-105" />
      {!compact && (
        <span className="flex flex-col leading-none">
          <span
            className={cn(
              'font-display text-[19px] font-extrabold tracking-tight',
              tone === 'light' ? 'text-white' : 'text-foreground'
            )}
          >
            Expo<span className={tone === 'light' ? 'text-lime-300' : 'text-brand-600 dark:text-brand-400'}>trade</span>
            <span
              className={cn(
                'ml-1.5 align-middle rounded-md px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider',
                tone === 'light' ? 'bg-lime-300/20 text-lime-200' : 'bg-brand-600/10 text-brand-700 dark:text-brand-300'
              )}
            >
              Live
            </span>
          </span>
          <span
            className={cn(
              'mt-0.5 text-[10px] font-bold uppercase tracking-[0.14em]',
              tone === 'light' ? 'text-brand-200/80' : 'text-muted-foreground'
            )}
          >
            Global · Live Rates
          </span>
        </span>
      )}
    </Link>
  );
}
