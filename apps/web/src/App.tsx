import { lazy, Suspense, useEffect, useState } from 'react';
import type { AuthUser } from '@tfa/shared';
import { apiFetch } from './lib/api';
import { LoginPage } from './pages/LoginPage';

// Tách chunk hoàn toàn theo vai trò — ai đăng nhập quyền nào chỉ tải đúng phần code đó
const AdminPortal = lazy(() => import('./portals/admin/AdminPortal'));
const TeacherPortal = lazy(() => import('./portals/teacher/TeacherPortal'));
const ParentPortal = lazy(() => import('./portals/parent/ParentPortal'));

export function App() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    apiFetch<{ user: AuthUser }>('/auth/me')
      .then((res) => setUser(res.user))
      .catch(() => setUser(null))
      .finally(() => setChecking(false));
  }, []);

  async function handleLogout() {
    await apiFetch('/auth/logout', { method: 'POST' }).catch(() => {});
    setUser(null);
  }

  if (checking) {
    return (
      <div className="container" style={{ textAlign: 'center', marginTop: 64, color: 'var(--muted)' }}>
        Đang kiểm tra phiên đăng nhập...
      </div>
    );
  }

  if (!user) {
    return <LoginPage onSuccess={setUser} />;
  }

  return (
    <Suspense
      fallback={
        <div className="container" style={{ textAlign: 'center', marginTop: 64, color: 'var(--muted)' }}>
          Đang mở giao diện...
        </div>
      }
    >
      {user.role === 'ADMIN' && <AdminPortal user={user} onLogout={handleLogout} />}
      {(user.role === 'LEAD' || user.role === 'TA') && (
        <TeacherPortal user={user} onLogout={handleLogout} />
      )}
      {user.role === 'PARENT' && <ParentPortal user={user} onLogout={handleLogout} />}
    </Suspense>
  );
}
