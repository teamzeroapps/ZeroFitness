import { useMemo, useState } from 'react';
import { PackageOpen, Plus } from 'lucide-react';
import { useAppData } from '../state/useAppData';
import { todayKey } from '../lib/dates';
import { buildIndex, isLowStock, trainingFrequency } from '../lib/intake';
import { AddSupplementSheet } from '../components/AddSupplementSheet';
import { SupplementCard } from '../components/SupplementCard';
import { SupplementDetailSheet } from '../components/SupplementDetailSheet';
import { Button, PageHeader, SegmentedControl } from '../components/ui';

type CabinetFilter = 'all' | 'active' | 'paused' | 'low';

export function CabinetPage() {
  const { data, ready } = useAppData();
  const [filter, setFilter] = useState<CabinetFilter>('all');
  const [addOpen, setAddOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const index = useMemo(() => buildIndex(data), [data]);
  const frequency = useMemo(() => trainingFrequency(index, todayKey()), [index]);
  const schedulesOf = (id: string) => index.schedulesBySupplement.get(id) ?? [];

  const sorted = useMemo(
    () =>
      [...data.supplements].sort((a, b) =>
        a.is_active === b.is_active ? a.name.localeCompare(b.name, 'de') : a.is_active ? -1 : 1,
      ),
    [data.supplements],
  );

  const lowIds = new Set(sorted.filter((s) => isLowStock(s, schedulesOf(s.id), frequency)).map((s) => s.id));

  const filtered = sorted.filter((s) => {
    if (filter === 'active') return s.is_active;
    if (filter === 'paused') return !s.is_active;
    if (filter === 'low') return lowIds.has(s.id);
    return true;
  });

  const filterOptions = [
    { value: 'all', label: 'Alle', count: sorted.length },
    { value: 'active', label: 'Aktiv', count: sorted.filter((s) => s.is_active).length },
    { value: 'paused', label: 'Pausiert', count: sorted.filter((s) => !s.is_active).length },
    { value: 'low', label: 'Niedrig', count: lowIds.size },
  ] as const satisfies readonly { value: CabinetFilter; label: string; count: number }[];

  const selected = selectedId ? (index.supplementById.get(selectedId) ?? null) : null;

  return (
    <div>
      <PageHeader
        title="Schrank"
        subtitle={`${sorted.length} ${sorted.length === 1 ? 'Supplement' : 'Supplements'}`}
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

      {ready && sorted.length === 0 ? (
        <div className="mt-6 flex flex-col items-center rounded-2xl border border-line bg-surface px-6 py-10 text-center">
          <PackageOpen className="size-10 text-faint" aria-hidden />
          <h2 className="mt-3 font-semibold">Dein Schrank ist leer</h2>
          <p className="mt-1 max-w-sm text-sm text-muted">
            Wähle ein Supplement aus der Bibliothek mit vorausgefüllten Infos oder lege ein eigenes an.
          </p>
          <Button variant="primary" className="mt-5" onClick={() => setAddOpen(true)}>
            <Plus className="size-4" aria-hidden />
            Supplement hinzufügen
          </Button>
        </div>
      ) : (
        <>
          {filtered.length === 0 && (
            <p className="mt-6 rounded-2xl border border-line bg-surface px-4 py-8 text-center text-sm text-muted">
              Keine Supplements in dieser Ansicht.
            </p>
          )}
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {filtered.map((supplement) => (
              <li key={supplement.id}>
                <SupplementCard
                  supplement={supplement}
                  schedules={schedulesOf(supplement.id)}
                  trainingFrequency={frequency}
                  onOpen={() => setSelectedId(supplement.id)}
                />
              </li>
            ))}
          </ul>
        </>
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
