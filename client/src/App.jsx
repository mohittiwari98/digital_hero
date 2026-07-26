import { useEffect, useState } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Landing from './pages/Landing';
import Login from './pages/Login';
import AdminPage from './pages/Admin';
import Footer from './components/Footer';
import { api } from './api/client';

function ProtectedRoute({ admin, checking, children }) {
  const location = useLocation();
  if (checking) return <p className="empty-state">Loading…</p>;
  if (!admin) return <Navigate to="/login" state={{ from: location }} replace />;
  return children;
}

export default function App() {
  const [admin, setAdmin] = useState(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    api
      .me()
      .then(setAdmin)
      .catch(() => setAdmin(null))
      .finally(() => setChecking(false));
  }, []);

  return (
    <div className="app-shell">
      <div className="app-shell__content">
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login onLoggedIn={setAdmin} />} />
          <Route
            path="/admin"
            element={
              <ProtectedRoute admin={admin} checking={checking}>
                <AdminPage admin={admin} onLoggedOut={() => setAdmin(null)} />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
      <Footer />
    </div>
  );
}
