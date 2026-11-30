import {
  BarChart3,
  Box,
  CloudRain,
  Droplets,
  FileDown,
  LayoutDashboard,
  LogOut,
  Map as MapIcon,
  ShieldCheck,
  Waves,
} from 'lucide-react';
import { NavLink, Outlet } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { ROLES_INFO } from '../data/constants';

export function Layout() {
  const {
    apiConnected,
    currentUser,
    logout,
    parcels,
    activeParcelId,
    setActiveParcelId,
  } = useApp();

  if (!currentUser) return null;
  const roleMeta = ROLES_INFO[currentUser.rol];

  return (
    <div className="app-shell">
      <aside className="sidebar no-print">
        <div className="brand">
          <div className="brand-icon">
            <Droplets size={20} />
          </div>
          <div>
            <h1>HydroAgro</h1>
            <span>Frontend React · Persona C</span>
          </div>
        </div>

        <div className="nav-section-label">General y Terrenos</div>
        <NavLink to="/" end className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
          <LayoutDashboard size={17} />
          Panel General
        </NavLink>
        <NavLink to="/parcelas" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
          <MapIcon size={17} />
          Parcelas y Polígonos
        </NavLink>
        <NavLink to="/datos-campo" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
          <CloudRain size={17} />
          Suelo, Cultivo y Lluvia
        </NavLink>

        <div className="nav-section-label">Topografía e Hidrología</div>
        <NavLink to="/modelo-3d" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
          <Box size={17} />
          Modelo 3D y Flujo D8
        </NavLink>
        <NavLink to="/simulacion" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
          <Waves size={17} />
          Simulación y Mapas
        </NavLink>
        <NavLink to="/comparacion" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
          <BarChart3 size={17} />
          Comparar Escenarios
        </NavLink>

        <div className="nav-section-label">Salidas y Control</div>
        <NavLink to="/reportes" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
          <FileDown size={17} />
          Reportes y Exportar
        </NavLink>
        {roleMeta.puedeAdmin && (
          <NavLink to="/admin" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <ShieldCheck size={17} />
            Usuarios y Roles
          </NavLink>
        )}

        <div className="sidebar-footer">
          <div className="user-pill">
            <strong>{currentUser.nombre}</strong>
            <small>{roleMeta.label}</small>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={logout}>
            <LogOut size={14} />
            Cerrar sesión
          </button>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar no-print">
          <div className="topbar-left">
            <label htmlFor="active-parcel-select" style={{ fontSize: 13, fontWeight: 600 }}>
              Parcela activa:
            </label>
            <select
              id="active-parcel-select"
              value={activeParcelId}
              onChange={(e) => setActiveParcelId(e.target.value)}
              style={{
                padding: '6px 10px',
                borderRadius: 7,
                border: '1px solid var(--border)',
                fontSize: 13,
                fontWeight: 500,
                background: '#fff',
              }}
            >
              {parcels.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nombre} ({p.area_ha} ha)
                </option>
              ))}
            </select>
          </div>

          <div className="topbar-right">
            <span className={`badge ${apiConnected ? 'badge-green' : 'badge-info'}`}>
              {apiConnected
                ? 'Conectado a API Backend (Persona A)'
                : 'Modo Demo · Contratos Persona B'}
            </span>
            <span className="badge badge-neutral">{roleMeta.label}</span>
          </div>
        </header>

        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
