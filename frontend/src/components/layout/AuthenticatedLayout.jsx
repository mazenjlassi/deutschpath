import { useCallback, useEffect, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import AppLayout from '../../components/layout/AppLayout.jsx';
import { vocabularyApi } from '../../api/vocabulary.api.js';
import { useAuth } from '../../context/AuthContext.jsx';

export default function AuthenticatedLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [dueCount, setDueCount] = useState(0);

  useEffect(() => {
    let active = true;

    function loadDueCount() {
      vocabularyApi
        .getSummary()
        .then((response) => {
          if (active) setDueCount(response.data.summary.dueCount ?? 0);
        })
        .catch(() => {});
    }

    loadDueCount();
    window.addEventListener('deutschpath:vocab-updated', loadDueCount);
    return () => {
      active = false;
      window.removeEventListener('deutschpath:vocab-updated', loadDueCount);
    };
  }, [location.pathname]);

  const handleLogout = useCallback(async () => {
    await logout();
    navigate('/login', { replace: true });
  }, [logout, navigate]);

  return <AppLayout user={user} onLogout={handleLogout} dueCount={dueCount} />;
}
