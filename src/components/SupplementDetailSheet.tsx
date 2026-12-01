import { useState, type ReactNode } from 'react';
import { ArrowLeftRight, ClipboardList, Info, Package, Pencil, Trash, TriangleExclamationPoint, type LucideIcon } from 'lucide-react';
import type { IntakeSchedule, Supplement } from '../types/supplement';
import { CATEGORY_META, TIME_SLOTS, TIME_SLOT_META, formatAmount, formatDays, formatNumber } from '../lib/labels';
import { doseFor, isLowStock, rangeInDays } from '../lib/intake';
import { useAppData } from '../state/useAppData';
import { ConfirmSheet, Sheet } from './Sheet';
import { SupplementForm } from './SupplementForm';
import { Badge, Button, Switch } from './ui';

interface SupplementDetailSheetProps {
  supplement: Supplement | null;
  schedules: IntakeSchedule[];
  trainingFrequency: number;
  onClose(): void;
}

const EDIT_FORM_ID = 'edit-supplement-form';

function InfoSection({ icon: Icon, title, tone, children }: { icon: LucideIcon; title: string; tone: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-line bg-bg p-4">
      <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold">
        <Icon className={`size-4 ${tone}`} aria-hidden />
        {title}
      </h3>
      <div className="text-sm leading-relaxed whitespace-pre-line text-muted">{children}</div>
    </section>
  );
}

export function SupplementDetailSheet({ supplement, schedules, trainingFrequency, onClose }: SupplementDetailSheetProps) {
  const { updateSupplement, setSupplementActive, deleteSupplement } = useAppData();
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const close = () => {
    setEditing(false);
    setConfirmDelete(false);
    onClose();
  };

  if (!supplement) return null;

  const sortedSchedules = [...schedules].sort((a, b) => TIME_SLOTS.indexOf(a.time_slot) - TIME_SLOTS.indexOf(b.time_slot));
  const range = rangeInDays(supplement, schedules, trainingFrequency);
  const low = isLowStock(supplement, schedules, trainingFrequency);
  const category = CATEGORY_META[supplement.category];

  return (
    <>
      <Sheet
        open={!confirmDelete}
        onClose={close}
        title={editing ? 'Supplement bearbeiten' : supplement.name}
        footer={
          editing ? (
            <div className="flex gap-2">
              <Button onClick={() => setEditing(false)} className="flex-1">
                Abbrechen
              </Button>
              <Button type="submit" form={EDIT_FORM_ID} variant="primary" className="flex-1">
                Speichern
              </Button>
            </div>
          ) : (
            <div className="flex gap-2">
              <Button variant="danger" onClick={() => setConfirmDelete(true)} aria-label="Supplement löschen">
                <Trash className="size-4" aria-hidden />
                Löschen
              </Button>
              <Button variant="primary" onClick={() => setEditing(true)} className="flex-1">
                <Pencil className="size-4" aria-hidden />
                Bearbeiten
              </Button>
            </div>
          )
        }
      >
        {editing ? (
          <SupplementForm
            formId={EDIT_FORM_ID}
            initial={{ draft: supplement, schedules }}
            onSubmit={async (value) => {
              await updateSupplement(supplement.id, value.draft, value.schedules);
              setEditing(false);
            }}
          />
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="primary">
                <category.icon className="size-3.5" aria-hidden />
                {category.label}
              </Badge>
              {supplement.brand && <Badge>{supplement.brand}</Badge>}
              <Badge tone={supplement.is_active ? 'success' : 'neutral'}>{supplement.is_active ? 'Aktiv' : 'Pausiert'}</Badge>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-line bg-bg p-3">
                <p className="text-xs text-muted">Dosis pro Einnahme</p>
                <p className="mt-1 text-lg font-semibold">{formatAmount(supplement.dosage_amount, supplement.dosage_unit)}</p>
              </div>
              <div className={`rounded-2xl border p-3 ${low ? 'border-amber-500/40 bg-amber-500/10' : 'border-line bg-bg'}`}>
                <p className="flex items-center gap-1.5 text-xs text-muted">
                  <Package className="size-3.5" aria-hidden />
                  Bestand
                </p>
                {supplement.stock_remaining === null ? (
                  <p className="mt-1 text-sm text-faint">nicht gepflegt</p>
                ) : (
                  <>
                    <p className={`mt-1 text-lg font-semibold ${low ? 'text-amber-300' : ''}`}>
                      {formatAmount(supplement.stock_remaining, supplement.dosage_unit)}
                    </p>
                    {range !== null && <p className={`text-xs ${low ? 'text-amber-300' : 'text-muted'}`}>reicht ca. {formatDays(range)}</p>}
                  </>
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-line bg-bg p-3">
              <p className="mb-2 text-xs text-muted">Einnahmezeiten</p>
              <ul className="space-y-2">
                {sortedSchedules.map((schedule) => {
                  const slot = TIME_SLOT_META[schedule.time_slot];
                  return (
                    <li key={schedule.id} className="flex flex-wrap items-center gap-2 text-sm">
                      <slot.icon className="size-4 text-primary-hover" aria-hidden />
                      <span className="font-medium">{slot.label}</span>
                      <span className="text-muted">{formatAmount(doseFor(supplement, schedule), supplement.dosage_unit)}</span>
                      {schedule.dose_multiplier !== 1 && <span className="text-xs text-faint">(Faktor {formatNumber(schedule.dose_multiplier)})</span>}
                      {schedule.training_day_only && <Badge tone="primary">Nur Trainingstage</Badge>}
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="flex items-center justify-between gap-4 rounded-2xl border border-line bg-bg px-4 py-3">
              <div>
                <p className="text-sm font-medium">{supplement.is_active ? 'Aktiv' : 'Pausiert'}</p>
                <p className="text-xs text-muted">Pausierte Supplements erscheinen nicht in der Tagesansicht.</p>
              </div>
              <Switch
                checked={supplement.is_active}
                onChange={(checked) => setSupplementActive(supplement.id, checked)}
                label="Supplement aktiv"
              />
            </div>

            <InfoSection icon={Info} title="Funktion" tone="text-primary-hover">
              {supplement.function_summary || 'Keine Angabe.'}
            </InfoSection>
            <InfoSection icon={TriangleExclamationPoint} title="Risiken & Nebenwirkungen" tone="text-rose-400">
              {supplement.side_effects || 'Keine Angabe.'}
            </InfoSection>
            <InfoSection icon={ArrowLeftRight} title="Wechselwirkungen" tone="text-amber-400">
              {supplement.interactions ?? 'Keine Angabe.'}
            </InfoSection>
            <InfoSection icon={ClipboardList} title="Einnahmehinweise" tone="text-emerald-400">
              {supplement.intake_notes ?? 'Keine Angabe.'}
            </InfoSection>

            <p className="text-xs leading-relaxed text-faint">
              Allgemeine Informationen, keine medizinische Beratung. Bei Vorerkrankungen, Medikamenteneinnahme, Schwangerschaft oder
              Stillzeit vor der Einnahme ärztlich abklären.
            </p>
          </div>
        )}
      </Sheet>

      <ConfirmSheet
        open={confirmDelete}
        title="Supplement löschen?"
        message={`„${supplement.name}“ wird mit allen Einnahmezeiten und dem gesamten Verlauf dauerhaft gelöscht. Das lässt sich nicht rückgängig machen.`}
        confirmLabel="Endgültig löschen"
        danger
        onCancel={() => setConfirmDelete(false)}
        onConfirm={async () => {
          await deleteSupplement(supplement.id);
          close();
        }}
      />
    </>
  );
}
