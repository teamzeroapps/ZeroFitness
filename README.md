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

## Supabase (Cloud-Sync)

Ohne Umgebungsvariablen läuft die App rein lokal (`LocalStorageAdapter`). Mit Variablen erscheint ein Login (E-Mail + Passwort) mit der Option „Lokal ohne Account weiternutzen“; angemeldete Nutzer arbeiten über den `SupabaseAdapter`. Lokale Daten werden beim ersten Login pro Konto optional übernommen.

1. `supabase/schema.sql` im SQL-Editor des Supabase-Projekts ausführen.
2. Lokal eine `.env` anlegen (wird nicht eingecheckt):
   ```
   VITE_SUPABASE_URL=https://<projekt>.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
   ```
3. Für das Deployment dieselben Werte als Repository-Secrets `VITE_SUPABASE_URL` und `VITE_SUPABASE_PUBLISHABLE_KEY` hinterlegen.
4. In Supabase unter Authentication → URL Configuration die Site URL `https://teamzeroapps.github.io/ZeroFitness/` und zusätzlich `http://localhost:5173/` als Redirect-URL eintragen.

Der Publishable Key ist für den Browser gedacht; der Zugriff ist über Row Level Security auf `user_id = auth.uid()` beschränkt. Secret- oder `service_role`-Keys gehören nie in dieses Repo.

## Deployment (GitHub Pages)

Der Workflow `.github/workflows/deploy.yml` baut und veröffentlicht bei jedem Push auf `main`. Einmalig im Repo unter **Settings → Pages → Source** „GitHub Actions“ wählen. Dank `base: './'` und HashRouter funktioniert die App unter jedem Repo-Pfad.

## Regeln

- Streak: Ein Tag zählt ab 80 % Adhärenz; übersprungene Einnahmen fallen aus der Wertung, Tage ohne fällige Einnahmen unterbrechen nicht.
- Niedriger Bestand: Reichweite höchstens 7 Tage. Einnahmen nur an Trainingstagen werden mit der Trainingshäufigkeit der letzten 28 Tage gewichtet (ohne Daten: 3 pro Woche).

Feedback: teamzeroapps@gmail.com
