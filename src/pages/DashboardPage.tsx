import {
  AlertTriangle,
  ArrowRight,
  Box,
  CloudRain,
  Droplets,
  Gauge,
  Map as MapIcon,
  ShieldAlert,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { SusceptibilityPieChart, WaterBalanceChart } from '../components/Charts';
import { ParcelMap } from '../components/ParcelMap';
import { useApp } from '../context/AppContext';
import { COBERTURAS, TEXTURAS } from '../data/constants';
import { buildDemoTerrainAnalysis } from '../data/demoData';

export function DashboardPage() {
  const { activeParcel, activeSimulation, parcels, rainEvents } = useApp();
  const terrain = buildDemoTerrainAnalysis(activeParcel);
  const neighbors = parcels.filter((p) => p.id !== activeParcel.id && activeParcel.vecina_de?.includes(p.id));

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Panel General Hidrológico</h2>
          <p>
            Resumen operativo de <b>{activeParcel.nombre}</b> · Textura{' '}
            {TEXTURAS[activeParcel.suelo.textura].label.toLowerCase()} · Cobertura{' '}
            {COBERTURAS[activeParcel.suelo.cobertura].label.toLowerCase()}
          </p>
        </div>
        <div className="btn-group">
          <Link to="/modelo-3d" className="btn btn-secondary">
            <Box size={15} />
            Ver Modelo 3D
          </Link>
          <Link to="/simulacion" className="btn btn-primary">
            Nueva Simulación
            <ArrowRight size={15} />
          </Link>
        </div>
      </div>

      <div className="alert alert-info" style={{ marginBottom: 16 }}>
        <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
        <div>
          <b>Distinción entre datos medidos y estimados (RF-06):</b> Los mapas de relieve, flujo D8,
          escurrimiento SCS-CN, gasto pico racional y erosión RUSLE son{' '}
          <span className="badge badge-info">Resultado estimado</span> sujetos a la resolución del DEM (
          {terrain.resolucion_m} m). Los registros de estación pluviométrica se marcan como{' '}
          <span className="badge badge-green">Dato medido</span>.
        </div>
      </div>

      <div className="grid grid-4" style={{ marginBottom: 16 }}>
        <div className="kpi-card">
          <div className="kpi-label">
            Superficie de Parcela
            <MapIcon size={15} color="#0e7490" />
          </div>
          <div className="kpi-value">{activeParcel.area_ha} ha</div>
          <div className="kpi-sub">
            Pendiente media: {terrain.pendiente_media_pct}% (máx {terrain.pendiente_max_pct}%)
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">
            Volumen Escurrido (SCS-CN)
            <Droplets size={15} color="#0284c7" />
          </div>
          <div className="kpi-value">{activeSimulation.scs_cn.volumen_m3.toLocaleString('es-MX')} m³</div>
          <div className="kpi-sub">
            {activeSimulation.scs_cn.escurrimiento_mm} mm de {activeSimulation.lluvia.precipitacion_mm} mm · CN{' '}
            {activeSimulation.parametros.cn}
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">
            Gasto Pico (Racional)
            <Gauge size={15} color="#d97706" />
          </div>
          <div className="kpi-value">{activeSimulation.racional.gasto_pico_m3_s} m³/s</div>
          <div className="kpi-sub">
            C = {activeSimulation.parametros.c} · tc = {activeSimulation.parametros.tc_min} min
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">
            Susceptibilidad Alta
            <ShieldAlert size={15} color="#dc2626" />
          </div>
          <div className="kpi-value">{activeSimulation.susceptibilidad.alto.porcentaje}%</div>
          <div className="kpi-sub">
            {activeSimulation.susceptibilidad.alto.hectareas} ha críticas ·{' '}
            {activeSimulation.desbordamientos.filter((d) => d.se_desborda).length} desbordamiento(s)
          </div>
        </div>
      </div>

      {activeSimulation.advertencias.length > 0 && (
        <div className="alert alert-warning" style={{ marginBottom: 16 }}>
          <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
          <div>
            <b>Advertencias del modelo hidrológico:</b>
            <ul style={{ margin: '4px 0 0', paddingLeft: 18 }}>
              {activeSimulation.advertencias.map((av, idx) => (
                <li key={idx}>{av}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      <div className="grid grid-2" style={{ marginBottom: 16 }}>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Balance Hídrico SCS-CN (mm)</h3>
            <span className="badge badge-info">{activeSimulation.tipo_dato}</span>
          </div>
          <WaterBalanceChart sim={activeSimulation} />
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Distribución de Susceptibilidad</h3>
            <span className="badge badge-neutral">
              {activeSimulation.erosion
                ? `Erosión media: ${activeSimulation.erosion.media_t_ha_anio} t/ha/año`
                : 'Sin erosión RUSLE'}
            </span>
          </div>
          <SusceptibilityPieChart sim={activeSimulation} />
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">
              <MapIcon size={17} color="#0e7490" />
              Vista Geográfica Rápida — Polígono y Rutas D8
            </h3>
            <p style={{ margin: '2px 0 0', fontSize: 12.5, color: 'var(--text-muted)' }}>
              Imagen satelital Esri / Topográfico con medidas de lados, rutas naturales y puntos de concentración.
            </p>
          </div>
          <div className="btn-group">
            <span className="badge badge-neutral">
              <CloudRain size={12} />
              {rainEvents.filter((r) => r.parcela_id === activeParcel.id).length} eventos de lluvia
            </span>
            <Link to="/parcelas" className="btn btn-secondary btn-sm">
              Editar Polígonos
            </Link>
          </div>
        </div>
        <ParcelMap
          poligono={activeParcel.poligono}
          neighborParcels={neighbors}
          rutas={activeSimulation.rutas}
          confluencias={terrain.confluencias}
          concentracion={activeSimulation.puntos_concentracion}
          desbordamientos={activeSimulation.desbordamientos}
          height={380}
        />
      </div>
    </div>
  );
}
