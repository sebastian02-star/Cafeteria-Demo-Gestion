import { type FormEvent, useState } from 'react';
import axios from 'axios';
import { login, type SessionUser } from '../../services/authService';

interface LoginFormProps {
  onSuccess: (user: SessionUser) => void;
}

export function LoginForm({ onSuccess }: LoginFormProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!username.trim() || !password.trim()) {
      setErrorMsg('Ingresa tu usuario y contraseña.');
      return;
    }

    setLoading(true);
    try {
      const result = await login({
        username: username.trim(),
        password,
      });
      onSuccess(result.user ?? { username: username.trim() });
    } catch (err) {
      if (axios.isAxiosError(err)) {
        const backendData = err.response?.data as
          | { mensaje?: string; message?: string; codigo?: string }
          | undefined;
        setErrorMsg(
          backendData?.mensaje ||
            backendData?.message ||
            `Error de autenticación (${err.response?.status ?? 'sin conexión'}).`
        );
      } else if (err instanceof Error) {
        setErrorMsg(err.message);
      } else {
        setErrorMsg('No se pudo iniciar sesión.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container min-vh-100 d-flex align-items-center justify-content-center py-4">
      <div className="card shadow-sm border-0 w-100" style={{ maxWidth: '420px' }}>
        <div className="card-body p-4 p-sm-5">
          <div className="text-center mb-4">
            <div className="d-inline-flex align-items-center justify-content-center bg-dark text-white rounded-circle mb-3" style={{ width: '52px', height: '52px' }}>
              <i className="bi bi-cup-hot-fill fs-4" />
            </div>
            <h1 className="h4 fw-bold mb-1">Canela White</h1>
            <p className="text-muted small mb-0">Sistema POS · Acceso al personal</p>
          </div>

          {errorMsg && (
            <div className="alert alert-danger d-flex align-items-center py-2 small" role="alert">
              <i className="bi bi-exclamation-triangle-fill me-2 flex-shrink-0" />
              <div>{errorMsg}</div>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <div className="mb-3">
              <label htmlFor="login-username" className="form-label small fw-semibold">
                Usuario
              </label>
              <div className="input-group">
                <span className="input-group-text bg-light">
                  <i className="bi bi-person" />
                </span>
                <input
                  id="login-username"
                  type="text"
                  className="form-control"
                  placeholder="Ej. admin o cajero1"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  disabled={loading}
                  autoComplete="username"
                />
              </div>
            </div>

            <div className="mb-4">
              <label htmlFor="login-password" className="form-label small fw-semibold">
                Contraseña
              </label>
              <div className="input-group">
                <span className="input-group-text bg-light">
                  <i className="bi bi-lock" />
                </span>
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  className="form-control"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={loading}
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={() => setShowPassword((prev) => !prev)}
                  disabled={loading}
                  aria-label="Mostrar o ocultar contraseña"
                >
                  <i className={`bi ${showPassword ? 'bi-eye-slash' : 'bi-eye'}`} />
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-dark w-100 py-2 fw-semibold"
              disabled={loading}
            >
              {loading ? (
                <>
                  <span
                    className="spinner-border spinner-border-sm me-2"
                    role="status"
                    aria-hidden="true"
                  />
                  Ingresando...
                </>
              ) : (
                <>
                  <i className="bi bi-box-arrow-in-right me-2" />
                  Iniciar sesión
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}