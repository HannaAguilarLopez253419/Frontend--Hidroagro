import { Database, ShieldCheck, UserPlus } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useApp } from '../context/AppContext';
import { ROLES_INFO } from '../data/constants';
import type { UserRole } from '../types/hydro';

export function AdminPage() {
  const { users, addUser, updateUserRole, toggleUserActive, parcels } = useApp();
  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [rol, setRol] = useState<UserRole>('tecnico_agricola');
  const [backupMsg, setBackupMsg] = useState('');

  const handleAddUser = (e: FormEvent) => {
    e.preventDefault();
    if (!nombre.trim() || !email.trim()) return;
    addUser({
      id: `usr-${Date.now()}`,
      nombre: nombre.trim(),
      email: email.trim(),
      rol,
      activo: true,
      parcelasAsignadas: [parcels[0]?.id ?? 'parcela-demo'],
      ultimoAcceso: 'Pendiente primer ingreso',
    });
    setNombre('');
    setEmail('');
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Administración de Usuarios, Roles y Seguridad (RF-11)</h2>
          <p>
            Control de acceso basado en roles para la plataforma agrícola. La persistencia se conectará al backend de Persona A.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() =>
            setBackupMsg(
              'Solicitud de respaldo enviada al contrato de Persona A (POST /admin/respaldos).'
            )
          }
        >
          <Database size={15} />
          Solicitar Respaldo (RF-11.7)
        </button>
      </div>

      {backupMsg && (
        <div className="alert alert-info" style={{ marginBottom: 16 }}>
          {backupMsg}
        </div>
      )}

      <div className="grid grid-sidebar" style={{ marginBottom: 16 }}>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">
              <UserPlus size={16} />
              Alta de Usuario
            </h3>
          </div>
          <form onSubmit={handleAddUser}>
            <div className="field">
              <label htmlFor="u-nom">Nombre completo</label>
              <input
                id="u-nom"
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                placeholder="Ej. Laura Ramírez"
              />
            </div>
            <div className="field">
              <label htmlFor="u-mail">Correo electrónico</label>
              <input
                id="u-mail"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="laura@hydroagro.mx"
              />
            </div>
            <div className="field">
              <label htmlFor="u-rol">Rol asignado (RF-11.3)</label>
              <select
                id="u-rol"
                value={rol}
                onChange={(e) => setRol(e.target.value as UserRole)}
              >
                {(Object.keys(ROLES_INFO) as UserRole[]).map((r) => (
                  <option key={r} value={r}>
                    {ROLES_INFO[r].label}
                  </option>
                ))}
              </select>
            </div>
            <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
              Registrar Usuario
            </button>
          </form>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">
              <ShieldCheck size={16} />
              Matriz de Roles y Permisos del Sistema
            </h3>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Rol</th>
                  <th>Parcelas</th>
                  <th>Suelo / Lluvia</th>
                  <th>Simulaciones</th>
                  <th>Admin</th>
                </tr>
              </thead>
              <tbody>
                {(Object.keys(ROLES_INFO) as UserRole[]).map((r) => {
                  const info = ROLES_INFO[r];
                  return (
                    <tr key={r}>
                      <td>
                        <b>{info.label}</b>
                        <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                          {info.descripcion}
                        </div>
                      </td>
                      <td>{info.puedeEditarParcelas ? 'Sí' : 'Lectura'}</td>
                      <td>{info.puedeEditarCampo ? 'Sí' : 'Lectura'}</td>
                      <td>{info.puedeSimular ? 'Sí' : 'Lectura'}</td>
                      <td>{info.puedeAdmin ? 'Sí' : 'No'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Usuarios Registrados ({users.length})</h3>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Correo</th>
                <th>Rol</th>
                <th>Estado</th>
                <th>Último acceso</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>
                    <b>{u.nombre}</b>
                  </td>
                  <td className="mono">{u.email}</td>
                  <td>
                    <select
                      aria-label={`Rol de ${u.nombre}`}
                      value={u.rol}
                      onChange={(e) => updateUserRole(u.id, e.target.value as UserRole)}
                      style={{
                        padding: '4px 8px',
                        borderRadius: 6,
                        border: '1px solid var(--border)',
                        fontSize: 12.5,
                      }}
                    >
                      {(Object.keys(ROLES_INFO) as UserRole[]).map((r) => (
                        <option key={r} value={r}>
                          {ROLES_INFO[r].label}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <span className={`badge ${u.activo ? 'badge-green' : 'badge-red'}`}>
                      {u.activo ? 'Activo' : 'Suspendido'}
                    </span>
                  </td>
                  <td className="mono">{u.ultimoAcceso}</td>
                  <td>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => toggleUserActive(u.id)}
                    >
                      {u.activo ? 'Suspender' : 'Activar'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
