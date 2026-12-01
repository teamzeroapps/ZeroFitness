import { createContext } from 'react';
import type { User } from '@supabase/supabase-js';

export interface SignUpResult {
  needsConfirmation: boolean;
}

export interface AuthContextValue {
  configured: boolean;
  loading: boolean;
  user: User | null;
  localMode: boolean;
  signIn(email: string, password: string): Promise<void>;
  signUp(email: string, password: string): Promise<SignUpResult>;
  signOut(): Promise<void>;
  continueLocal(): void;
  requestLogin(): void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
