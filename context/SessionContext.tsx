import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

export type SessionMode = 'account' | 'demo';

export interface SessionUser {
  id: string;
  email: string;
  displayName: string;
  mode: SessionMode;
}

interface SessionContextValue {
  user: SessionUser | null;
  signIn: (email: string, password: string) => string | null;
  signUp: (displayName: string, email: string, password: string) => string | null;
  enterDemo: () => void;
  signOut: () => void;
}

const SessionContext = createContext<SessionContextValue | null>(null);

interface StoredAccount {
  email: string;
  password: string;
  displayName: string;
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [accounts, setAccounts] = useState<StoredAccount[]>([]);

  const value = useMemo<SessionContextValue>(
    () => ({
      user,
      signIn(email, password) {
        const normalized = email.trim().toLowerCase();
        const account = accounts.find((item) => item.email === normalized);
        if (!account || account.password !== password) {
          return 'E-mail ou mot de passe incorrect. Crée un compte, ou ouvre l’aperçu démo.';
        }
        setUser({
          id: `user-${normalized}`,
          email: normalized,
          displayName: account.displayName,
          mode: 'account',
        });
        return null;
      },
      signUp(displayName, email, password) {
        const normalized = email.trim().toLowerCase();
        if (displayName.trim().length < 2) return 'Indique un nom.';
        if (!normalized.includes('@')) return 'E-mail invalide.';
        if (password.length < 6) return 'Mot de passe : 6 caractères minimum.';
        if (accounts.some((item) => item.email === normalized)) return 'Un compte existe déjà avec cet e-mail.';
        setAccounts((current) => [...current, { email: normalized, password, displayName: displayName.trim() }]);
        setUser({
          id: `user-${normalized}`,
          email: normalized,
          displayName: displayName.trim(),
          mode: 'account',
        });
        return null;
      },
      enterDemo() {
        setUser({
          id: 'demo-owner',
          email: 'demo@carnetmeca.local',
          displayName: 'Aperçu démo',
          mode: 'demo',
        });
      },
      signOut() {
        setUser(null);
      },
    }),
    [accounts, user],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionContextValue {
  const value = useContext(SessionContext);
  if (!value) throw new Error('useSession doit être utilisé dans SessionProvider.');
  return value;
}
