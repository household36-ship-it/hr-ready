import { Navigate } from 'react-router';
import { useAppData } from '../components/Layout';

export function HomeRedirect() {
  const { company, diagnoses, error } = useAppData();
  if (error) return null;
  if (!company) return <Navigate to="/company" replace />;
  if (diagnoses[0]) return <Navigate to={`/diagnoses/${diagnoses[0].id}`} replace />;
  return <Navigate to="/diagnose" replace />;
}
