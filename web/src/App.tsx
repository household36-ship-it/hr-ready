import { Navigate, Route, Routes } from 'react-router';
import { Layout } from './components/Layout';
import { useAuth } from './lib/auth';
import { CompanyPage } from './pages/CompanyPage';
import { DiagnosePage } from './pages/DiagnosePage';
import { HistoryPage } from './pages/HistoryPage';
import { HomeRedirect } from './pages/HomeRedirect';
import { LoginPage } from './pages/LoginPage';
import { ResultPage } from './pages/ResultPage';

function RequireAuth() {
  const { session, loading } = useAuth();
  if (loading) return <div className="center-note">불러오는 중…</div>;
  if (!session) return <Navigate to="/login" replace />;
  return <Layout />;
}

export function App() {
  const { session, loading } = useAuth();

  return (
    <Routes>
      <Route path="/login" element={!loading && session ? <Navigate to="/" replace /> : <LoginPage />} />
      <Route element={<RequireAuth />}>
        <Route index element={<HomeRedirect />} />
        <Route path="company" element={<CompanyPage />} />
        <Route path="diagnose" element={<DiagnosePage />} />
        <Route path="diagnoses" element={<HistoryPage />} />
        <Route path="diagnoses/:id" element={<ResultPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
