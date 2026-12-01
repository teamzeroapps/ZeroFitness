import type { CSSProperties, ReactNode } from 'react';

interface ShelfBoardProps {
  columns: number;
  label?: string;
  count?: number;
  accent?: string;
  children: ReactNode;
}

export function ShelfBoard({ columns, label, count, accent, children }: ShelfBoardProps) {
  return (
    <div className="relative">
      <div
        className="relative px-2 pt-7 sm:px-4"
        style={{ backgroundImage: 'linear-gradient(180deg, rgba(10,12,15,0) 0%, rgba(10,12,15,0.55) 100%)' }}
      >
        <div
          className="grid items-end gap-x-2 sm:gap-x-4"
          style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` } as CSSProperties}
        >
          {children}
        </div>
      </div>
      <div
        className="relative h-3.5"
        style={{
          backgroundImage: 'linear-gradient(180deg, #2c313c 0%, #232731 100%)',
          clipPath: 'polygon(1.5% 0, 98.5% 0, 100% 100%, 0 100%)',
        }}
        aria-hidden
      />
      <div
        className="relative flex h-8 items-center gap-2 rounded-b-lg border-t border-white/[0.07] px-4 shadow-[0_24px_30px_-16px_rgba(0,0,0,0.95)]"
        style={{ backgroundImage: 'linear-gradient(180deg, #1d2129 0%, #14171c 100%)' }}
      >
        {label && (
          <>
            <span className="size-1.5 rounded-full" style={{ backgroundColor: accent ?? '#8b5cf6' }} aria-hidden />
            <span className="text-[10px] font-semibold tracking-[0.18em] text-faint uppercase">{label}</span>
            {count !== undefined && <span className="ml-auto text-[10px] font-medium tabular-nums text-faint">{count}</span>}
          </>
        )}
      </div>
    </div>
  );
}
