import { useState } from 'react';
import { ChevronLeft, ChevronRight, Pencil } from 'lucide-react';
import { PRESETS, type SupplementPreset } from '../data/presets';
import { CATEGORY_META, TIME_SLOT_META, formatAmount } from '../lib/labels';
import { useAppData } from '../state/useAppData';
import { Sheet } from './Sheet';
import { SupplementForm, createEmptyFormValue, type SupplementFormValue } from './SupplementForm';
import { Badge, Button } from './ui';

interface AddSupplementSheetProps {
  open: boolean;
  onClose(): void;
  onCreated(id: string): void;
}

const FORM_ID = 'add-supplement-form';

function presetToFormValue(preset: SupplementPreset): SupplementFormValue {
  return {
    draft: {
      name: preset.name,
      brand: null,
      category: preset.category,
      dosage_amount: preset.dosage_amount,
      dosage_unit: preset.dosage_unit,
      function_summary: preset.function_summary,
      side_effects: preset.side_effects,
      interactions: preset.interactions,
      intake_notes: preset.intake_notes,
      stock_remaining: null,
      is_active: true,
    },
    schedules: preset.schedules,
  };
}

export function AddSupplementSheet({ open, onClose, onCreated }: AddSupplementSheetProps) {
  const { data, createSupplement } = useAppData();
  const [formValue, setFormValue] = useState<SupplementFormValue | null>(null);
  const [formKey, setFormKey] = useState(0);

  const existingNames = new Set(data.supplements.map((s) => s.name.toLowerCase()));

  const close = () => {
    setFormValue(null);
    onClose();
  };

  const startForm = (value: SupplementFormValue) => {
    setFormValue(value);
    setFormKey((k) => k + 1);
  };

  const handleSubmit = async (value: SupplementFormValue) => {
    const created = await createSupplement(value.draft, value.schedules);
    setFormValue(null);
    onCreated(created.id);
  };

  return (
    <Sheet
      open={open}
      onClose={close}
      title={formValue ? 'Supplement anlegen' : 'Supplement hinzufügen'}
      footer={
        formValue ? (
          <div className="flex gap-2">
            <Button onClick={() => setFormValue(null)} className="flex-1">
              <ChevronLeft className="size-4" aria-hidden />
              Zurück
            </Button>
            <Button type="submit" form={FORM_ID} variant="primary" className="flex-1">
              Speichern
            </Button>
          </div>
        ) : undefined
      }
    >
      {formValue ? (
        <SupplementForm key={formKey} formId={FORM_ID} initial={formValue} onSubmit={handleSubmit} />
      ) : (
        <div className="space-y-5">
          <button
            type="button"
            onClick={() => startForm(createEmptyFormValue())}
            className="flex w-full items-center gap-3 rounded-2xl border border-dashed border-primary/50 bg-primary/5 p-4 text-left transition-colors hover:bg-primary/10"
          >
            <span className="flex size-10 items-center justify-center rounded-xl bg-primary text-on-primary">
              <Pencil className="size-5" aria-hidden />
            </span>
            <span className="flex-1">
              <span className="block text-sm font-semibold">Eigenes Supplement</span>
              <span className="block text-xs text-muted">Alle Angaben frei eintragen</span>
            </span>
            <ChevronRight className="size-5 text-muted" aria-hidden />
          </button>

          <div>
            <h3 className="mb-2 text-xs font-semibold tracking-wider text-muted uppercase">Bibliothek</h3>
            <ul className="space-y-2">
              {PRESETS.map((preset) => {
                const { label, icon: Icon } = CATEGORY_META[preset.category];
                const inCabinet = existingNames.has(preset.name.toLowerCase());
                return (
                  <li key={preset.preset_id}>
                    <button
                      type="button"
                      onClick={() => startForm(presetToFormValue(preset))}
                      className="flex w-full items-center gap-3 rounded-2xl border border-line bg-bg p-3 text-left transition-colors hover:border-primary/50"
                    >
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-surface-2 text-primary-hover">
                        <Icon className="size-5" aria-hidden />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold">{preset.name}</span>
                          {inCabinet && <Badge>Im Schrank</Badge>}
                        </span>
                        <span className="mt-0.5 block truncate text-xs text-muted">
                          {label} · {formatAmount(preset.dosage_amount, preset.dosage_unit)} ·{' '}
                          {preset.schedules.map((s) => TIME_SLOT_META[s.time_slot].label).join(', ')}
                        </span>
                      </span>
                      <ChevronRight className="size-5 shrink-0 text-muted" aria-hidden />
                    </button>
                  </li>
                );
              })}
            </ul>
            <p className="mt-3 text-xs leading-relaxed text-faint">
              Die Angaben sind allgemeine Informationen und ersetzen keine ärztliche Beratung. Dosis und Hinweise lassen sich vor dem
              Speichern anpassen.
            </p>
          </div>
        </div>
      )}
    </Sheet>
  );
}
