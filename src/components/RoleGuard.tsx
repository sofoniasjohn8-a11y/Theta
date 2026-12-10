import React from 'react';
import { Redirect } from 'expo-router';
import { useAuth } from '../context/AuthContext';

/**
 * Blocks the wrapped screen unless the signed-in worker has the given role.
 * Renders nothing while the session is still loading.
 */
export function RoleGuard({ role, children }: { role: 'INSTRUCTOR' | 'TEAM'; children: React.ReactNode }) {
  const { worker, loading } = useAuth();
  if (loading) return null;
  if (!worker) return <Redirect href="/login" />;
  if (worker.role !== role) {
    return <Redirect href={role === 'INSTRUCTOR' ? '/team-portal' : '/home'} />;
  }
  return <>{children}</>;
}
