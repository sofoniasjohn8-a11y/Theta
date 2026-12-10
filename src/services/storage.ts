import * as SecureStore from 'expo-secure-store';

const TOKEN_KEY = 'theta.accessToken';
const WORKER_KEY = 'theta.worker';

export interface StoredSession {
  token: string;
  worker: { id: string; email: string; role: string; team_id?: string | null };
}

export async function saveSession(session: StoredSession): Promise<void> {
  await SecureStore.setItemAsync(TOKEN_KEY, session.token);
  await SecureStore.setItemAsync(WORKER_KEY, JSON.stringify(session.worker));
}

export async function loadSession(): Promise<StoredSession | null> {
  const token = await SecureStore.getItemAsync(TOKEN_KEY);
  const workerJson = await SecureStore.getItemAsync(WORKER_KEY);
  if (!token || !workerJson) return null;
  try {
    return { token, worker: JSON.parse(workerJson) };
  } catch {
    return null;
  }
}

export async function clearSession(): Promise<void> {
  await SecureStore.deleteItemAsync(TOKEN_KEY);
  await SecureStore.deleteItemAsync(WORKER_KEY);
}
