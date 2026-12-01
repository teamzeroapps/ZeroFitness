import { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import type { Supplement, SupplementCategory } from '../types/supplement';
import { useAppData } from '../state/useAppData';
import { todayKey } from '../lib/dates';
import { LOW_STOCK_DAYS, buildIndex, isLowStock, trainingFrequency } from '../lib/intake';
import { CATEGORY_COLORS } from '../lib/labels';
import { useShelfColumns } from '../hooks/useShelfColumns';
import { AddSupplementSheet } from '../components/AddSupplementSheet';
import { SupplementDetailSheet } from '../components/SupplementDetailSheet';
import { ShelfBoard } from '../components/shelf/ShelfBoard';
import { AddContainerSlot } from '../components/shelf/AddContainerSlot';
import { FILL_REFERENCE_DAYS, SupplementContainer } from '../components/shelf/SupplementContainer';
import { Button, PageHeader, SegmentedControl } from '../components/ui';

type CabinetFilter = 'all' | 'active' | 'paused' | 'low';

interface ShelfGroup {
  id: string;
  label: string;
  accent: string;
  categories: readonly SupplementCategory[];
}

const SHELF_GROUPS: readonly ShelfGroup[] = [
  { id: 'performance', label: 'Leistung & Pre', accent: CATEGORY_COLORS.performance, categories: ['performance'] },
  { id: 'health', label: 'Gesundheit & Basis', accent: CATEGORY_COLORS.health, categories: ['health'] },
  { id: 'recovery', label: 'Regeneration & Fokus', accent: CATEGORY_COLORS.recovery, categories: ['recovery', 'focus'] },
];

type ShelfItem = { kind: 'supplement'; supplement: Supplement } | { kind: 'add' };

function chunk<T>(items: T[], size: number): T[][] {
  const rows: T[][] = [];
  for (let i = 0; i < items.length; i += size) rows.push(items.slice(i, i + size));
  return rows;
}

function sortForShelf(a: Supplement, b: Supplement): number {
  if (a.is_active !== b.is_active) return a.is_active ? -1 : 1;
  return a.name.localeCompare(b.name, 'de');
}

export function CabinetPage() {
  const { data, ready } = useAppData();
  const columns = useShelfColumns();
  const [filter, setFilter] = useState<CabinetFilter>('all');
  const [addOpen, setAddOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const index = useMemo(() => buildIndex(data), [data]);
  const frequency = useMemo(() => trainingFrequency(index, todayKey()), [index]);
  const schedulesOf = (id: string) => index.schedulesBySupplement.get(id) ?? [];

  const supplements = data.supplements;
  const lowIds = new Set(supplements.filter((s) => isLowStock(s, schedulesOf(s.id), frequency)).map((s) => s.id));

  const visible = supplements.filter((s) => {
    if (filter === 'active') return s.is_active;
    if (filter === 'paused') return !s.is_active;
    if (filter === 'low') return lowIds.has(s.id);
    return true;
  });

  const filterOptions = [
    { value: 'all', label: 'Alle', count: supplements.length },
    { value: 'active', label: 'Aktiv', count: supplements.filter((s) => s.is_active).length },
    { value: 'paused', label: 'Pausiert', count: supplements.filter((s) => !s.is_active).length },
    { value: 'low', label: 'Niedrig', count: lowIds.size },
  ] as const satisfies readonly { value: CabinetFilter; label: string; count: number }[];

  const shelves = SHELF_GROUPS.map((group) => ({
    group,
    items: visible.filter((s) => group.categories.includes(s.category)).sort(sortForShelf),
  })).filter((shelf) => shelf.items.length > 0);

  const lastShelfIndex = shelves.length - 1;
  const selected = selectedId ? (index.supplementById.get(selectedId) ?? null) : null;

  const renderItem = (item: ShelfItem) =>
    item.kind === 'add' ? (
      <AddContainerSlot key="add" onClick={() => setAddOpen(true)} />
    ) : (
      <SupplementContainer
        key={item.supplement.id}
        supplement={item.supplement}
        schedules={schedulesOf(item.supplement.id)}
        trainingFrequency={frequency}
        onOpen={() => setSelectedId(item.supplement.id)}
      />
    );

  return (
    <div>
      <PageHeader
        title="Schrank"
        subtitle={`${supplements.length} ${supplements.length === 1 ? 'Supplement' : 'Supplements'}`}
        action={
          <Button variant="primary" onClick={() => setAddOpen(true)}>
            <Plus className="size-4" aria-hidden />
            Hinzufügen
          </Button>
        }
      />

      <div className="overflow-x-auto">
        <SegmentedControl<CabinetFilter> label="Filter" options={filterOptions} value={filter} onChange={setFilter} />
      </div>

      {ready && (
        <div
          className="mt-5 overflow-hidden rounded-3xl border border-line p-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.03)] sm:p-3"
          style={{ backgroundImage: 'linear-gradient(180deg, #13161c 0%, #0d0f13 100%)' }}
        >
          {shelves.length === 0 ? (
            <>
              <p className="px-3 pt-4 text-center text-sm text-muted">
                {supplements.length === 0
                  ? 'Dein Regal ist noch leer. Stell die erste Dose hinein, aus der Bibliothek oder frei angelegt.'
                  : 'Keine Supplements in dieser Ansicht.'}
              </p>
              <ShelfBoard columns={columns} label="Neu">
                {renderItem({ kind: 'add' })}
              </ShelfBoard>
            </>
          ) : (
            <div className="space-y-4">
              {shelves.map(({ group, items }, shelfIndex) => {
                const shelfItems: ShelfItem[] = items.map((supplement) => ({ kind: 'supplement', supplement }));
                if (shelfIndex === lastShelfIndex) shelfItems.push({ kind: 'add' });
                return (
                  <section key={group.id} aria-label={group.label} className="space-y-4">
                    {chunk(shelfItems, columns).map((row, rowIndex) => (
                      <ShelfBoard
                        key={rowIndex}
                        columns={columns}
                        label={rowIndex === 0 ? group.label : undefined}
                        count={rowIndex === 0 ? items.length : undefined}
                        accent={group.accent}
                      >
                        {row.map(renderItem)}
                      </ShelfBoard>
                    ))}
                  </section>
                );
              })}
            </div>
          )}
        </div>
      )}

      {ready && supplements.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 px-1 text-xs text-muted">
          <span className="flex items-center gap-2">
            <span className="h-3 w-1 rounded-full bg-primary/70" aria-hidden />
            Füllstand, voll ab {FILL_REFERENCE_DAYS} Tagen Reichweite
          </span>
          <span className="flex items-center gap-2">
            <span className="h-3 w-1 rounded-full bg-amber-400 shadow-[0_0_6px_rgba(251,191,36,0.9)]" aria-hidden />
            Reicht höchstens {LOW_STOCK_DAYS} Tage
          </span>
          <span className="flex items-center gap-2">
            <span className="size-3 rounded-sm bg-surface-2 opacity-50" aria-hidden />
            Pausiert, steht hinten
          </span>
        </div>
      )}

      <AddSupplementSheet
        open={addOpen}
        onClose={() => setAddOpen(false)}
        onCreated={(id) => {
          setAddOpen(false);
          setSelectedId(id);
        }}
      />
      <SupplementDetailSheet
        key={selectedId ?? 'none'}
        supplement={selected}
        schedules={selected ? schedulesOf(selected.id) : []}
        trainingFrequency={frequency}
        onClose={() => setSelectedId(null)}
      />
    </div>
  );
}
