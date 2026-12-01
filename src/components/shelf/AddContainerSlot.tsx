import { Plus } from 'lucide-react';
import { SHAPE_SIZE } from './SupplementContainer';

export function AddContainerSlot({ onClick }: { onClick(): void }) {
  return (
    <button type="button" onClick={onClick} className="group flex w-full flex-col items-center justify-end outline-none">
      <span
        className={`flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-primary/35 bg-primary/[0.04] text-primary-hover opacity-70 transition-all duration-300 group-hover:-translate-y-2 group-hover:border-primary/70 group-hover:bg-primary/10 group-hover:opacity-100 group-focus-visible:opacity-100 group-focus-visible:ring-2 group-focus-visible:ring-primary-hover ${SHAPE_SIZE.tub}`}
      >
        <span className="flex size-10 items-center justify-center rounded-full border border-primary/40 bg-primary/10">
          <Plus className="size-5" aria-hidden />
        </span>
        <span className="px-2 text-center text-xs font-medium">Dose hinzufügen</span>
      </span>
    </button>
  );
}
