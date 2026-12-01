import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '../config/firebase';
import { getAccount } from '../services/userService';
import type { AppAccount } from '../types';

interface AuthContextValue {
  firebaseUser: User | null;
  account: AppAccount | null;
  emailVerificationPending: boolean;
  loading: boolean;
  error: string | null;
  refreshAccount: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: React.PropsWithChildren) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [account, setAccount] = useState<AppAccount | null>(null);
  const [emailVerificationPending, setEmailVerificationPending] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const hasHandledInitialAuthState = useRef(false);

  const loadAccount = useCallback(async (user: User | null) => {
    if (!user) {
      setAccount(null);
      setEmailVerificationPending(false);
      setError(null);
      return;
    }
    try {
      setError(null);
      if (!user.emailVerified) {
        setAccount(null);
        setEmailVerificationPending(true);
        return;
      }
      const loadedAccount = await getAccount(user.uid);
      if (!loadedAccount) {
        setAccount(null);
        setEmailVerificationPending(false);
        setError('O perfil desta conta não foi encontrado no Firestore.');
        return;
      }
      setEmailVerificationPending(false);
      setAccount(loadedAccount);
    } catch {
      setError('Não foi possível carregar os dados da conta.');
      setAccount(null);
      setEmailVerificationPending(false);
    }
  }, []);

  useEffect(() => onAuthStateChanged(auth, async (user) => {
    if (!hasHandledInitialAuthState.current) setLoading(true);
    hasHandledInitialAuthState.current = true;
    setFirebaseUser(user);
    setAccount(null);
    setEmailVerificationPending(false);
    await loadAccount(user);
    setLoading(false);
  }), [loadAccount]);

  const refreshAccount = useCallback(async () => {
    setLoading(true);
    await loadAccount(auth.currentUser);
    setLoading(false);
  }, [loadAccount]);

  const value = useMemo(() => ({ firebaseUser, account, emailVerificationPending, loading, error, refreshAccount }), [
    firebaseUser, account, emailVerificationPending, loading, error, refreshAccount,
  ]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth deve ser usado dentro de AuthProvider.');
  return value;
}
