import React, { useState } from 'react';
import { Building2, Eye, EyeOff } from 'lucide-react';
import { api, setToken } from '../lib/api';
import { AuthUser } from '../types';

interface LoginPageProps {
  onLogin: (user: AuthUser) => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onLogin }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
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
              placeholder="Nhập tên đăng nhập hoặc SĐT"
              required
              autoComplete="username"
            />
          </div>
          <div className="field">
            <label htmlFor="login-password">Mật khẩu</label>
            <div className="password-wrap">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Nhập mật khẩu"
                required
                autoComplete="current-password"
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiển thị mật khẩu'}
                title={showPassword ? 'Ẩn mật khẩu' : 'Hiển thị mật khẩu'}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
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
      </section>
    </div>
  );
};
