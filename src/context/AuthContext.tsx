import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { router } from 'expo-router';
import { setUnauthorizedHandler, login as apiLogin } from '../services/api';
import { clearSession, loadSession, saveSession } from '../services/storage';

interface AuthState {
  worker: { id: string; email: string; role: string; team_id?: string | null } | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ id: string; email: string; role: string; team_id?: string | null }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [worker, setWorker] = useState<AuthState['worker']>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadSession()
      .then((s) => s && setWorker(s.worker))
      .finally(() => setLoading(false));
  }, []);

  // Any 401 from the API expires the session and kicks the user to Login.
  useEffect(() => {
    setUnauthorizedHandler(() => {
      setWorker(null);
      router.replace('/login');
    });
    return () => setUnauthorizedHandler(null!);
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const data = await apiLogin(email, password);
    await saveSession({ token: data.accessToken, worker: data.worker });
    setWorker(data.worker);
    return data.worker;
  }, []);

  const signOut = useCallback(async () => {
    await clearSession();
    setWorker(null);
    router.replace('/login');
  }, []);

  const value = useMemo(() => ({ worker, loading, signIn, signOut }), [worker, loading, signIn, signOut]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
