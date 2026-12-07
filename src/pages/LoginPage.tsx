import { Droplets, LogIn } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useApp } from '../context/AppContext';
import { ROLES_INFO } from '../data/constants';
import type { UserRole } from '../types/hydro';

export function LoginPage() {
  const { login, loginAsDemoRole, apiConnected } = useApp();
  const [email, setEmail] = useState(apiConnected ? '' : 'admin@hydroagro.mx');
  const [password, setPassword] = useState(apiConnected ? '' : '••••••••');
  const [selectedRole, setSelectedRole] = useState<UserRole>('administrador');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setError('Ingresa correo y contraseña.');
      return;
    }
    setError('');
    if (!apiConnected) {
      loginAsDemoRole(selectedRole, email);
      return;
    }
    setSubmitting(true);
    try {
      await login(email.trim(), password);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo iniciar sesión.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 18 }}>
          <div className="brand-icon" style={{ width: 42, height: 42 }}>
            <Droplets size={22} />
          </div>
          <div>
            <h2 style={{ margin: 0, fontSize: 20 }}>HydroAgro</h2>
            <p style={{ margin: 0, fontSize: 12.5, color: 'var(--text-muted)' }}>
              Análisis del Escurrimiento Superficial en Terrenos Agrícolas
            </p>
          </div>
        </div>

        {!apiConnected && (
          <div className="alert alert-info" style={{ marginBottom: 16 }}>
            <span>
              <b>Modo Demo:</b> El backend aún no está conectado; puedes ingresar con cualquier rol para probar pantallas, mapas, 3D, gráficas y exportaciones.
            </span>
          </div>
        )}

        {error && (
          <div className="alert alert-error" style={{ marginBottom: 14 }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="login-email">Correo electrónico</label>
            <input
              id="login-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="usuario@hydroagro.mx"
              autoComplete="email"
            />
          </div>
          <div className="field">
            <label htmlFor="login-pass">Contraseña</label>
            <input
              id="login-pass"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
            />
          </div>
          {!apiConnected && (
            <div className="field">
              <label htmlFor="login-role">Rol de prueba (Demo)</label>
              <select
                id="login-role"
                value={selectedRole}
                onChange={(e) => setSelectedRole(e.target.value as UserRole)}
              >
                {(Object.keys(ROLES_INFO) as UserRole[]).map((rol) => (
                  <option key={rol} value={rol}>
                    {ROLES_INFO[rol].label}
                  </option>
                ))}
              </select>
            </div>
          )}
          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', marginTop: 6 }}
            disabled={submitting}
          >
            <LogIn size={16} />
            {submitting ? 'Iniciando sesión...' : 'Iniciar sesión'}
          </button>
        </form>

        {!apiConnected && (
          <div style={{ marginTop: 18, paddingTop: 14, borderTop: '1px solid var(--border)' }}>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 8, fontWeight: 600 }}>
              Acceso rápido por rol (RF-11.3):
            </div>
            <div className="btn-group">
              {(Object.keys(ROLES_INFO) as UserRole[]).map((rol) => (
                <button
                  key={rol}
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => loginAsDemoRole(rol)}
                >
                  {ROLES_INFO[rol].label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
