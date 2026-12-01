# ZeroFitness

Supplement-Tracker der Zero-Reihe: kostenlos, werbefrei, ohne Konto. Alle Daten bleiben lokal im Browser.

**Funktionen:** Tagesansicht mit Abhaken pro Einnahmezeit, Trainingstag-Schalter, Fortschritt und Streak, Schrank mit Filter, Reichweite und Detailinfos (Funktion, Risiken, Wechselwirkungen, Einnahmehinweise), Preset-Bibliothek, 7-/30-Tage-Adhärenz, JSON-Backup und Demo-Daten.

## Entwicklung

```bash
npm install
npm run dev
npm run build
```

Stack: React, TypeScript, Vite, Tailwind CSS v4, React Router (HashRouter), lucide-react.

## Struktur

| Pfad | Inhalt |
| --- | --- |
| `src/types/supplement.ts` | Datenmodell (`Supplement`, `IntakeSchedule`, `IntakeLog`) |
| `src/services/storage/` | `StorageAdapter`-Interface, `LocalStorageAdapter`, Backup-Validierung |
| `src/state/` | React-Context mit allen Aktionen, spricht nur das Interface an |
| `src/lib/` | Datum, Adhärenz, Streak, Reichweite, Labels |
| `src/data/` | Preset-Bibliothek und Demo-Daten |
| `src/components/`, `src/pages/` | UI |
| `supabase/schema.sql` | Tabellen und RLS-Policies für einen späteren `SupabaseAdapter` |

## Supabase-Anbindung (später)

1. `supabase/schema.sql` im Supabase-Projekt ausführen.
2. `SupabaseAdapter implements StorageAdapter` in `src/services/storage/` anlegen.
3. In `src/services/storage/index.ts` den exportierten `storage` austauschen.

Feldnamen sind bereits snake_case wie in Postgres. Der Anon-Key ist öffentlich und darf über `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` als Repository-Variablen in den Build; `service_role`-Keys gehören nie in dieses Repo.

## Deployment (GitHub Pages)

Der Workflow `.github/workflows/deploy.yml` baut und veröffentlicht bei jedem Push auf `main`. Einmalig im Repo unter **Settings → Pages → Source** „GitHub Actions“ wählen. Dank `base: './'` und HashRouter funktioniert die App unter jedem Repo-Pfad.

## Regeln

- Streak: Ein Tag zählt ab 80 % Adhärenz; übersprungene Einnahmen fallen aus der Wertung, Tage ohne fällige Einnahmen unterbrechen nicht.
- Niedriger Bestand: Reichweite höchstens 7 Tage. Einnahmen nur an Trainingstagen werden mit der Trainingshäufigkeit der letzten 28 Tage gewichtet (ohne Daten: 3 pro Woche).

Feedback: teamzeroapps@gmail.com
