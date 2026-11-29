import React, { useEffect, useState } from 'react';
import { api, getToken, setToken } from './lib/api';
import { AuthUser } from './types';
import { LoginPage } from './pages/LoginPage';
import { AdminPortal } from './pages/AdminPortal';
import { ContractorPortal } from './pages/ContractorPortal';

export function App() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [checking, setChecking] = useState(true);
  const [notice, setNotice] = useState('');

  function notify(msg: string) {
    setNotice(msg);
    window.setTimeout(() => setNotice(''), 4000);
  }

  useEffect(() => {
    const token = getToken();
    if (!token) {
      setChecking(false);
      return;
    }
    api<{ user: AuthUser }>('/auth/me')
      .then((res) => setUser(res.user))
      .catch(() => setToken(''))
      .finally(() => setChecking(false));
  }, []);

  function handleLogout() {
    setToken('');
    setUser(null);
    notify('Đã đăng xuất.');
  }

  if (checking) {
    return (
      <div className="auth-screen">
        <div className="auth-card" style={{ textAlign: 'center' }}>
          <p>Đang tải...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      {!user ? (
        <LoginPage
          onLogin={(u) => {
            setUser(u);
            notify(`Xin chào ${u.name}.`);
          }}
        />
      ) : user.role === 'ADMIN' ? (
        <AdminPortal user={user} onLogout={handleLogout} notify={notify} />
      ) : (
        <ContractorPortal user={user} onLogout={handleLogout} notify={notify} />
      )}
      <div className="notice" role="status" aria-live="polite">
        {notice}
      </div>
    </>
  );
}
