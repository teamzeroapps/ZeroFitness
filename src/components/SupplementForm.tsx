import { useId, useState, type FormEvent, type ReactNode } from 'react';
import { Check } from 'lucide-react';
import type { ScheduleDraft, SupplementCategory, SupplementDraft, TimeSlot } from '../types/supplement';
import { CATEGORIES, CATEGORY_META, DOSAGE_UNITS, TIME_SLOTS, TIME_SLOT_META, formatNumber } from '../lib/labels';
import { Switch } from './ui';

export interface SupplementFormValue {
  draft: SupplementDraft;
  schedules: ScheduleDraft[];
}

interface SlotState {
  enabled: boolean;
  dose_multiplier: string;
  training_day_only: boolean;
}

interface FormState {
  name: string;
  brand: string;
  category: SupplementCategory;
  dosage_amount: string;
  dosage_unit: string;
  function_summary: string;
  side_effects: string;
  interactions: string;
  intake_notes: string;
  stock_remaining: string;
  is_active: boolean;
  slots: Record<TimeSlot, SlotState>;
}

type FormErrors = Partial<Record<'name' | 'dosage_amount' | 'dosage_unit' | 'stock_remaining' | 'slots', string>>;

interface SupplementFormProps {
  formId: string;
  initial: SupplementFormValue;
  onSubmit(value: SupplementFormValue): void;
}

function numberToInput(value: number | null): string {
  return value === null ? '' : formatNumber(value).replace(/\./g, '');
}

function parseDecimal(value: string): number | null {
  const normalized = value.trim().replace(/\s/g, '').replace(',', '.');
  if (normalized === '') return null;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : Number.NaN;
}

function toFormState({ draft, schedules }: SupplementFormValue): FormState {
  const slots = Object.fromEntries(
    TIME_SLOTS.map((slot) => {
      const schedule = schedules.find((s) => s.time_slot === slot);
      return [
        slot,
        {
          enabled: Boolean(schedule),
          dose_multiplier: numberToInput(schedule ? schedule.dose_multiplier : 1),
          training_day_only: schedule ? schedule.training_day_only : slot === 'pre_workout' || slot === 'post_workout',
        },
      ];
    }),
  ) as Record<TimeSlot, SlotState>;
  return {
    name: draft.name,
    brand: draft.brand ?? '',
    category: draft.category,
    dosage_amount: numberToInput(draft.dosage_amount),
    dosage_unit: draft.dosage_unit,
    function_summary: draft.function_summary,
    side_effects: draft.side_effects,
    interactions: draft.interactions ?? '',
    intake_notes: draft.intake_notes ?? '',
    stock_remaining: numberToInput(draft.stock_remaining),
    is_active: draft.is_active,
    slots,
  };
}

function emptyToNull(value: string): string | null {
  const trimmed = value.trim();
  return trimmed === '' ? null : trimmed;
}

export function createEmptyFormValue(): SupplementFormValue {
  return {
    draft: {
      name: '',
      brand: null,
      category: 'health',
      dosage_amount: 1,
      dosage_unit: 'Kapseln',
      function_summary: '',
      side_effects: '',
      interactions: null,
      intake_notes: null,
      stock_remaining: null,
      is_active: true,
    },
    schedules: [{ time_slot: 'morning', dose_multiplier: 1, training_day_only: false }],
  };
}

const inputClass =
  'w-full rounded-xl border border-line bg-bg px-3 py-2.5 text-sm text-ink placeholder:text-faint focus:border-primary focus:outline-none';

function Field({ label, hint, error, htmlFor, children }: { label: string; hint?: string; error?: string; htmlFor?: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-sm font-medium text-ink">
        {label}
        {hint && <span className="ml-1.5 font-normal text-faint">{hint}</span>}
      </label>
      {children}
      {error && <p className="text-xs text-rose-300">{error}</p>}
    </div>
  );
}

export function SupplementForm({ formId, initial, onSubmit }: SupplementFormProps) {
  const [state, setState] = useState<FormState>(() => toFormState(initial));
  const [errors, setErrors] = useState<FormErrors>({});
  const uid = useId();
  const unitListId = `${uid}-units`;

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setState((s) => ({ ...s, [key]: value }));
  const setSlot = (slot: TimeSlot, patch: Partial<SlotState>) =>
    setState((s) => ({ ...s, slots: { ...s.slots, [slot]: { ...s.slots[slot], ...patch } } }));

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const nextErrors: FormErrors = {};
    const amount = parseDecimal(state.dosage_amount);
    const stock = parseDecimal(state.stock_remaining);

    if (state.name.trim() === '') nextErrors.name = 'Bitte einen Namen eingeben.';
    if (amount === null || Number.isNaN(amount) || amount <= 0) nextErrors.dosage_amount = 'Bitte eine Menge größer 0 eingeben.';
    if (state.dosage_unit.trim() === '') nextErrors.dosage_unit = 'Bitte eine Einheit angeben.';
    if (stock !== null && (Number.isNaN(stock) || stock < 0)) nextErrors.stock_remaining = 'Bitte eine Zahl ab 0 eingeben oder leer lassen.';

    const schedules: ScheduleDraft[] = [];
    for (const slot of TIME_SLOTS) {
      const slotState = state.slots[slot];
      if (!slotState.enabled) continue;
      const multiplier = parseDecimal(slotState.dose_multiplier);
      if (multiplier === null || Number.isNaN(multiplier) || multiplier <= 0) {
        nextErrors.slots = `Faktor für ${TIME_SLOT_META[slot].label} muss größer 0 sein.`;
        continue;
      }
      schedules.push({ time_slot: slot, dose_multiplier: multiplier, training_day_only: slotState.training_day_only });
    }
    if (!TIME_SLOTS.some((slot) => state.slots[slot].enabled)) nextErrors.slots = 'Bitte mindestens eine Einnahmezeit wählen.';

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0 || amount === null) return;

    onSubmit({
      draft: {
        name: state.name.trim(),
        brand: emptyToNull(state.brand),
        category: state.category,
        dosage_amount: amount,
        dosage_unit: state.dosage_unit.trim(),
        function_summary: state.function_summary.trim(),
        side_effects: state.side_effects.trim(),
        interactions: emptyToNull(state.interactions),
        intake_notes: emptyToNull(state.intake_notes),
        stock_remaining: stock,
        is_active: state.is_active,
      },
      schedules,
    });
  };

  return (
    <form id={formId} onSubmit={handleSubmit} noValidate className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Name" htmlFor={`${uid}-name`} error={errors.name}>
          <input
            id={`${uid}-name`}
            className={inputClass}
            value={state.name}
            onChange={(e) => set('name', e.target.value)}
            placeholder="z. B. Kreatin"
            autoComplete="off"
          />
        </Field>
        <Field label="Marke" hint="optional" htmlFor={`${uid}-brand`}>
          <input
            id={`${uid}-brand`}
            className={inputClass}
            value={state.brand}
            onChange={(e) => set('brand', e.target.value)}
            placeholder="Hersteller"
            autoComplete="off"
          />
        </Field>
      </div>

      <Field label="Kategorie">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {CATEGORIES.map((category) => {
            const { label, icon: Icon } = CATEGORY_META[category];
            const selected = state.category === category;
            return (
              <button
                key={category}
                type="button"
                aria-pressed={selected}
                onClick={() => set('category', category)}
                className={`flex min-h-11 items-center justify-center gap-2 rounded-xl border px-2 text-sm font-medium transition-colors ${
                  selected ? 'border-primary bg-primary/15 text-primary-hover' : 'border-line bg-bg text-muted hover:text-ink'
                }`}
              >
                <Icon className="size-4" aria-hidden />
                {label}
              </button>
            );
          })}
        </div>
      </Field>

      <div className="grid grid-cols-2 gap-4">
        <Field label="Dosis pro Einnahme" htmlFor={`${uid}-amount`} error={errors.dosage_amount}>
          <input
            id={`${uid}-amount`}
            className={inputClass}
            inputMode="decimal"
            value={state.dosage_amount}
            onChange={(e) => set('dosage_amount', e.target.value)}
          />
        </Field>
        <Field label="Einheit" htmlFor={`${uid}-unit`} error={errors.dosage_unit}>
          <input
            id={`${uid}-unit`}
            className={inputClass}
            list={unitListId}
            value={state.dosage_unit}
            onChange={(e) => set('dosage_unit', e.target.value)}
            autoComplete="off"
          />
          <datalist id={unitListId}>
            {DOSAGE_UNITS.map((unit) => (
              <option key={unit} value={unit} />
            ))}
          </datalist>
        </Field>
      </div>

      <Field label="Einnahmezeiten" error={errors.slots}>
        <div className="space-y-2">
          {TIME_SLOTS.map((slot) => {
            const { label, icon: Icon } = TIME_SLOT_META[slot];
            const slotState = state.slots[slot];
            return (
              <div
                key={slot}
                className={`rounded-xl border transition-colors ${slotState.enabled ? 'border-primary/50 bg-primary/5' : 'border-line bg-bg'}`}
              >
                <button
                  type="button"
                  aria-pressed={slotState.enabled}
                  onClick={() => setSlot(slot, { enabled: !slotState.enabled })}
                  className="flex min-h-11 w-full items-center gap-3 px-3 text-left text-sm font-medium"
                >
                  <span
                    className={`flex size-5 items-center justify-center rounded-md border ${
                      slotState.enabled ? 'border-primary bg-primary text-on-primary' : 'border-faint'
                    }`}
                  >
                    {slotState.enabled && <Check className="size-3.5" strokeWidth={3} aria-hidden />}
                  </span>
                  <Icon className="size-4 text-muted" aria-hidden />
                  {label}
                </button>
                {slotState.enabled && (
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-line/70 px-3 py-2.5">
                    <label className="flex items-center gap-2 text-sm text-muted">
                      Faktor
                      <input
                        className="w-16 rounded-lg border border-line bg-bg px-2 py-1.5 text-center text-sm text-ink focus:border-primary focus:outline-none"
                        inputMode="decimal"
                        value={slotState.dose_multiplier}
                        onChange={(e) => setSlot(slot, { dose_multiplier: e.target.value })}
                        aria-label={`Dosis-Faktor ${label}`}
                      />
                    </label>
                    <div className="flex items-center gap-2 text-sm text-muted">
                      <Switch
                        checked={slotState.training_day_only}
                        onChange={(checked) => setSlot(slot, { training_day_only: checked })}
                        label={`${label} nur an Trainingstagen`}
                      />
                      Nur an Trainingstagen
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </Field>

      <Field label="Restbestand" hint={`optional, in ${state.dosage_unit || 'Einheiten'}`} htmlFor={`${uid}-stock`} error={errors.stock_remaining}>
        <input
          id={`${uid}-stock`}
          className={inputClass}
          inputMode="decimal"
          value={state.stock_remaining}
          onChange={(e) => set('stock_remaining', e.target.value)}
          placeholder="leer lassen, wenn nicht gepflegt"
        />
      </Field>

      <Field label="Funktion" hint="Wirkung & Nutzen" htmlFor={`${uid}-function`}>
        <textarea
          id={`${uid}-function`}
          className={`${inputClass} min-h-24 resize-y`}
          value={state.function_summary}
          onChange={(e) => set('function_summary', e.target.value)}
        />
      </Field>
      <Field label="Risiken & Nebenwirkungen" htmlFor={`${uid}-side`}>
        <textarea
          id={`${uid}-side`}
          className={`${inputClass} min-h-24 resize-y`}
          value={state.side_effects}
          onChange={(e) => set('side_effects', e.target.value)}
        />
      </Field>
      <Field label="Wechselwirkungen" hint="optional" htmlFor={`${uid}-interactions`}>
        <textarea
          id={`${uid}-interactions`}
          className={`${inputClass} min-h-20 resize-y`}
          value={state.interactions}
          onChange={(e) => set('interactions', e.target.value)}
        />
      </Field>
      <Field label="Einnahmehinweise" hint="optional" htmlFor={`${uid}-notes`}>
        <textarea
          id={`${uid}-notes`}
          className={`${inputClass} min-h-20 resize-y`}
          value={state.intake_notes}
          onChange={(e) => set('intake_notes', e.target.value)}
          placeholder="z. B. Mit Fett einnehmen"
        />
      </Field>

      <div className="flex items-center justify-between gap-4 rounded-xl border border-line bg-bg px-3 py-3">
        <div>
          <p className="text-sm font-medium">Aktiv</p>
          <p className="text-xs text-muted">Pausierte Supplements erscheinen nicht in der Tagesansicht.</p>
        </div>
        <Switch checked={state.is_active} onChange={(checked) => set('is_active', checked)} label="Aktiv" />
      </div>
    </form>
  );
}
