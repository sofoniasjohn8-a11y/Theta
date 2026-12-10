import { Redirect } from 'expo-router';
import { useAuth } from '../context/AuthContext';

export default function Index() {
  const { worker } = useAuth();
  if (!worker) return <Redirect href="/login" />;
  if (worker.role === 'INSTRUCTOR') return <Redirect href="/home" />;
  return <Redirect href="/team-portal" />;
}
