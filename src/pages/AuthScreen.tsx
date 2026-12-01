import { useId, useState, type FormEvent } from 'react';
import { HardDrive, LoaderCircle, LogIn, MailCheck, UserRound } from 'lucide-react';
import { useAuth } from '../state/useAuth';
import { Logo } from '../components/Logo';
import { Button, SegmentedControl } from '../components/ui';

type AuthMode = 'signin' | 'signup';

const MODE_OPTIONS = [
  { value: 'signin', label: 'Anmelden' },
  { value: 'signup', label: 'Registrieren' },
] as const satisfies readonly { value: AuthMode; label: string }[];

const MIN_PASSWORD_LENGTH = 8;

const inputClass =
  'w-full rounded-xl border border-line bg-bg px-3 py-3 text-sm text-ink placeholder:text-faint focus:border-primary focus:outline-none';

export function AuthScreen() {
  const { signIn, signUp, continueLocal } = useAuth();
  const [mode, setMode] = useState<AuthMode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmationSentTo, setConfirmationSentTo] = useState<string | null>(null);
  const uid = useId();

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setError(null);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const trimmedEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Bitte gib eine gültige E-Mail-Adresse ein.');
      return;
    }
    if (mode === 'signup' && password.length < MIN_PASSWORD_LENGTH) {
      setError(`Das Passwort muss mindestens ${MIN_PASSWORD_LENGTH} Zeichen haben.`);
      return;
    }
    if (password.length === 0) {
      setError('Bitte gib dein Passwort ein.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      if (mode === 'signin') {
        await signIn(trimmedEmail, password);
      } else {
        const result = await signUp(trimmedEmail, password);
        if (result.needsConfirmation) {
          setConfirmationSentTo(trimmedEmail);
          setPassword('');
          setMode('signin');
        }
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Es ist ein Fehler aufgetreten.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-dvh items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center text-center">
          <Logo className="size-16" />
          <h1 className="mt-4 text-2xl font-semibold tracking-tight">ZeroFitness</h1>
          <p className="mt-1 text-sm text-muted">Dein Supplement-Tracker. Simple. Zero Costs. Yours.</p>
        </div>

        <div className="rounded-3xl border border-line bg-surface p-5">
          <SegmentedControl<AuthMode> label="Anmeldeart" options={MODE_OPTIONS} value={mode} onChange={switchMode} />

          {confirmationSentTo && (
            <div role="status" className="mt-4 flex gap-3 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-sm text-emerald-200">
              <MailCheck className="mt-0.5 size-4 shrink-0" aria-hidden />
              <p>
                Wir haben eine Bestätigungsmail an <span className="font-semibold">{confirmationSentTo}</span> geschickt. Öffne den Link
                darin und melde dich danach hier an.
              </p>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-3">
            <div className="space-y-1.5">
              <label htmlFor={`${uid}-email`} className="block text-sm font-medium">
                E-Mail
              </label>
              <input
                id={`${uid}-email`}
                type="email"
                autoComplete="email"
                inputMode="email"
                className={inputClass}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor={`${uid}-password`} className="block text-sm font-medium">
                Passwort
                {mode === 'signup' && <span className="ml-1.5 font-normal text-faint">mind. {MIN_PASSWORD_LENGTH} Zeichen</span>}
              </label>
              <input
                id={`${uid}-password`}
                type="password"
                autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                className={inputClass}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            {error && (
              <p role="alert" className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2.5 text-sm text-rose-200">
                {error}
              </p>
            )}

            <Button type="submit" variant="primary" disabled={busy} className="w-full">
              {busy ? (
                <LoaderCircle className="size-4 animate-spin" aria-hidden />
              ) : mode === 'signin' ? (
                <LogIn className="size-4" aria-hidden />
              ) : (
                <UserRound className="size-4" aria-hidden />
              )}
              {mode === 'signin' ? 'Anmelden' : 'Konto erstellen'}
            </Button>
          </form>
          <p className="mt-3 text-xs leading-relaxed text-faint">
            Mit Konto werden deine Daten verschlüsselt übertragen und geräteübergreifend synchronisiert. Nur du hast Zugriff darauf.
          </p>
        </div>

        <button
          type="button"
          onClick={continueLocal}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl border border-line px-4 py-3.5 text-sm font-medium text-muted transition-colors hover:bg-surface hover:text-ink"
        >
          <HardDrive className="size-4" aria-hidden />
          Lokal ohne Account weiternutzen
        </button>
      </div>
    </div>
  );
}
