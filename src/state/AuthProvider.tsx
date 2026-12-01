import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { AuthError, User } from '@supabase/supabase-js';
import { authRedirectUrl, isSupabaseConfigured, supabase } from '../lib/supabase';
import { AuthContext, type AuthContextValue, type SignUpResult } from './AuthContext';

const LOCAL_MODE_KEY = 'zerofitness:local-mode';

const ERROR_MESSAGES: Record<string, string> = {
  invalid_credentials: 'E-Mail oder Passwort ist falsch.',
  email_not_confirmed: 'Bitte bestätige zuerst deine E-Mail-Adresse über den Link in der Bestätigungsmail.',
  user_already_exists: 'Für diese E-Mail-Adresse gibt es bereits ein Konto. Melde dich stattdessen an.',
  email_exists: 'Für diese E-Mail-Adresse gibt es bereits ein Konto. Melde dich stattdessen an.',
  weak_password: 'Das Passwort ist zu schwach. Nutze mindestens 8 Zeichen mit Buchstaben und Zahlen.',
  validation_failed: 'Bitte prüfe E-Mail-Adresse und Passwort.',
  email_address_invalid: 'Diese E-Mail-Adresse ist ungültig.',
  over_email_send_rate_limit: 'Zu viele E-Mails in kurzer Zeit. Bitte warte ein paar Minuten.',
  over_request_rate_limit: 'Zu viele Versuche. Bitte warte einen Moment.',
  signup_disabled: 'Registrierungen sind derzeit deaktiviert.',
};

function translateError(error: AuthError): Error {
  const message = (error.code && ERROR_MESSAGES[error.code]) || 'Anmeldung fehlgeschlagen. Bitte versuche es erneut.';
  return new Error(message);
}

function readLocalMode(): boolean {
  return window.localStorage.getItem(LOCAL_MODE_KEY) === '1';
}

function removeAuthCodeFromUrl(): void {
  const url = new URL(window.location.href);
  if (!url.searchParams.has('code') && !url.searchParams.has('error_description')) return;
  url.searchParams.delete('code');
  url.searchParams.delete('error');
  url.searchParams.delete('error_code');
  url.searchParams.delete('error_description');
  window.history.replaceState(window.history.state, '', url.toString());
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [localMode, setLocalMode] = useState(() => !isSupabaseConfigured || readLocalMode());

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return;
        setUser(data.session?.user ?? null);
      })
      .finally(() => {
        if (!active) return;
        removeAuthCodeFromUrl();
        setLoading(false);
      });
    const { data: subscription } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });
    return () => {
      active = false;
      subscription.subscription.unsubscribe();
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    if (!supabase) return;
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw translateError(error);
  }, []);

  const signUp = useCallback(async (email: string, password: string): Promise<SignUpResult> => {
    if (!supabase) return { needsConfirmation: false };
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: authRedirectUrl() },
    });
    if (error) throw translateError(error);
    if (data.user && data.user.identities && data.user.identities.length === 0) {
      throw new Error(ERROR_MESSAGES.user_already_exists);
    }
    return { needsConfirmation: !data.session };
  }, []);

  const signOut = useCallback(async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setUser(null);
  }, []);

  const continueLocal = useCallback(() => {
    window.localStorage.setItem(LOCAL_MODE_KEY, '1');
    setLocalMode(true);
  }, []);

  const requestLogin = useCallback(() => {
    window.localStorage.removeItem(LOCAL_MODE_KEY);
    setLocalMode(false);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      configured: isSupabaseConfigured,
      loading,
      user,
      localMode,
      signIn,
      signUp,
      signOut,
      continueLocal,
      requestLogin,
    }),
    [loading, user, localMode, signIn, signUp, signOut, continueLocal, requestLogin],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
