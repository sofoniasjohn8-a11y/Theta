import { AxiosError, create } from 'axios';
import type { Accident, AccidentReport, AccidentStatus, Team, Worker } from '../types';
import { clearSession, loadSession } from './storage';

export const BASE_URL = 'https://smart-road-accident-backend.vercel.app';

export const api = create({
  baseURL: BASE_URL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

// Attach the JWT from secure storage to every request.
api.interceptors.request.use(async (config) => {
  const session = await loadSession();
  if (session?.token) {
    config.headers.Authorization = `Bearer ${session.token}`;
  }
  return config;
});

// Session-expiry handler, set by AuthContext so navigation stays decoupled.
let onUnauthorized: (() => void) | null = null;
export function setUnauthorizedHandler(fn: () => void) {
  onUnauthorized = fn;
}

api.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    if (error.response?.status === 401) {
      await clearSession();
      onUnauthorized?.();
    }
    return Promise.reject(error);
  },
);

export function apiErrorMessage(err: unknown): string {
  const e = err as AxiosError<{ message?: string; error?: string }>;
  if (e?.response) {
    const body = e.response.data;
    const msg = body?.message || body?.error;
    if (msg) return String(msg);
    return `Request failed (${e.response.status})`;
  }
  if (e?.code === 'ECONNABORTED') return 'Request timed out. Check your connection.';
  return 'Network error. Check your connection.';
}

// ---- Auth ----
export async function login(email: string, password: string) {
  const res = await api.post<{ accessToken: string; worker: { id: string; email: string; role: string; team_id?: string | null } }>(
    '/api/auth/login',
    { email, password },
  );
  return res.data;
}

// ---- Teams ----
export async function listTeams(): Promise<Team[]> {
  const res = await api.get<Team[]>('/api/teams');
  return Array.isArray(res.data) ? res.data : (res.data as any)?.teams ?? [];
}
export async function createTeam(name: string) {
  await api.post('/api/teams', { name });
}
export async function updateTeam(id: string, name: string) {
  await api.patch(`/api/teams/${id}`, { name });
}
export async function deleteTeam(id: string) {
  await api.delete(`/api/teams/${id}`);
}

// ---- Workers ----
export async function listWorkers(): Promise<Worker[]> {
  const res = await api.get<Worker[]>('/api/workers');
  return Array.isArray(res.data) ? res.data : (res.data as any)?.workers ?? [];
}
export async function registerWorker(email: string, password: string, teamId: string) {
  await api.post('/api/workers', { email, password, teamId });
}
export async function updateWorker(id: string, data: { email?: string; password?: string; teamId?: string; active?: boolean }) {
  await api.patch(`/api/workers/${id}`, data);
}
export async function deleteWorker(id: string) {
  await api.delete(`/api/workers/${id}`);
}

// ---- Accidents ----
export async function listAccidents(status?: AccidentStatus): Promise<Accident[]> {
  const res = await api.get<Accident[]>('/api/accidents', { params: status ? { status } : undefined });
  return Array.isArray(res.data) ? res.data : (res.data as any)?.accidents ?? [];
}
export async function getAccident(id: string): Promise<Accident> {
  const res = await api.get<Accident>(`/api/accidents/${id}`);
  return res.data;
}
export async function updateAccidentStatus(id: string, status: AccidentStatus, notes?: string) {
  await api.patch(`/api/accidents/${id}/status`, { status, notes });
}
export async function assignTeams(accidentId: string, teamIds: string[]) {
  await api.post(`/api/accidents/${accidentId}/assign`, { teamIds });
}

// ---- Reports ----
export async function getAccidentReports(accidentId: string): Promise<AccidentReport[]> {
  const res = await api.get<AccidentReport[]>(`/api/accidents/${accidentId}/reports`);
  return Array.isArray(res.data) ? res.data : (res.data as any)?.reports ?? [];
}
export async function submitReport(accidentId: string, reportText: string, resolved: boolean) {
  await api.post(`/api/accidents/${accidentId}/report`, { reportText, resolved });
}
