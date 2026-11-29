import React, { useState } from 'react';
import { Building2 } from 'lucide-react';
import { api, setToken } from '../lib/api';
import { AuthUser } from '../types';

interface LoginPageProps {
  onLogin: (user: AuthUser) => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onLogin }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function doLogin(u: string, p: string) {
    setError('');
    setLoading(true);
    try {
      const res = await api<{ token: string; user: AuthUser }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username: u, password: p }),
      });
      setToken(res.token);
      onLogin(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đăng nhập thất bại.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-screen">
      <section className="auth-card" aria-label="Đăng nhập hệ thống">
        <div className="auth-head">
          <div className="brand">
            <span className="brand-mark">
              <Building2 size={22} />
            </span>
            <div>
              <strong>Công Trình</strong>
              <small>Quản lý dự án</small>
            </div>
          </div>
        </div>
        <form
          className="auth-form"
          onSubmit={(e) => {
            e.preventDefault();
            doLogin(username.trim(), password);
          }}
        >
          <div className="field">
            <label htmlFor="login-username">Tên đăng nhập / SĐT</label>
            <input
              id="login-username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="admin, user hoặc thau2"
              required
              autoComplete="username"
            />
          </div>
          <div className="field">
            <label htmlFor="login-password">Mật khẩu</label>
            <input
              id="login-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mặc định 1234"
              required
              autoComplete="current-password"
            />
          </div>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <button type="submit" className="btn primary" disabled={loading}>
            {loading ? 'Đang đăng nhập...' : 'Đăng nhập'}
          </button>
        </form>
        <div className="auth-divider">Tài khoản mẫu (mật khẩu 1234)</div>
        <div className="demo-quick-grid">
          <button
            type="button"
            className="demo-account-btn"
            disabled={loading}
            onClick={() => doLogin('admin', '1234')}
          >
            <div>
              <strong>Quản trị viên</strong>
              <small>admin / 1234</small>
            </div>
            <span className="role-badge admin">Admin</span>
          </button>
          <button
            type="button"
            className="demo-account-btn"
            disabled={loading}
            onClick={() => doLogin('user', '1234')}
          >
            <div>
              <strong>Anh Minh · Thầu An Phú</strong>
              <small>user / 1234</small>
            </div>
            <span className="role-badge user">Chủ thầu</span>
          </button>
          <button
            type="button"
            className="demo-account-btn"
            disabled={loading}
            onClick={() => doLogin('thau2', '1234')}
          >
            <div>
              <strong>Chị Lan · Xây dựng Bắc Hà</strong>
              <small>thau2 / 1234</small>
            </div>
            <span className="role-badge user">Chủ thầu</span>
          </button>
        </div>
      </section>
    </div>
  );
};
