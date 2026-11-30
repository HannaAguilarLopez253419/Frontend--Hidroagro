import { Box, Camera, Compass, Layers, Mountain, TrendingDown } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ParcelMap } from '../components/ParcelMap';
import { Terrain3D } from '../components/Terrain3D';
import { useApp } from '../context/AppContext';
import { VARIABLES_MAPA } from '../data/constants';
import { hydroApi } from '../services/api';
import type { MapVariable, Model3DData, TerrainAnalysisResult } from '../types/hydro';

export function Terrain3DPage() {
  const { activeParcel, activeSimulation } = useApp();
  const [model3D, setModel3D] = useState<Model3DData | null>(null);
  const [terrain, setTerrain] = useState<TerrainAnalysisResult | null>(null);
  const [overlayVar, setOverlayVar] = useState<MapVariable>('acumulacion');
  const [exaggeration, setExaggeration] = useState(2.2);
  const [showContours, setShowContours] = useState(true);
  const [cameraPreset, setCameraPreset] = useState<'perspective' | 'top' | 'side'>('perspective');
  const exportFnRef = useRef<(() => Promise<void>) | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      hydroApi.fetchModel3D(
        activeParcel,
        activeSimulation.lluvia.precipitacion_mm,
        activeSimulation.parametros.umbrales
      ),
      hydroApi.fetchTerrainAnalysis(activeParcel),
    ]).then(([m, t]) => {
      if (!active) return;
      setModel3D(m);
      setTerrain(t);
    });
    return () => {
      active = false;
    };
  }, [activeParcel, activeSimulation]);

  const handleExportReady = useCallback((fn: () => Promise<void>) => {
    exportFnRef.current = fn;
  }, []);

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Modelo Tridimensional (3D), Pendientes y Flujo D8 (RF-02 / RF-05)</h2>
          <p>
            Superficie topográfica generada con los datos de Persona B (<code className="mono">modelo_3d</code> y{' '}
            <code className="mono">analizar_terreno</code>) con superposición de capas hidrológicas.
          </p>
        </div>
        <div className="btn-group">
          <span className="badge badge-info">Resultado estimado · Resolución {terrain?.resolucion_m ?? 2} m</span>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => exportFnRef.current?.()}
            disabled={!model3D}
          >
            <Camera size={15} />
            Exportar Vista 3D (PNG)
          </button>
        </div>
      </div>

      {terrain && (
        <div className="grid grid-4" style={{ marginBottom: 16 }}>
          <div className="kpi-card">
            <div className="kpi-label">
              Pendiente Media
              <TrendingDown size={15} color="#0e7490" />
            </div>
            <div className="kpi-value">{terrain.pendiente_media_pct}%</div>
            <div className="kpi-sub">Máxima: {terrain.pendiente_max_pct}% (Horn 3×3)</div>
          </div>

          <div className="kpi-card">
            <div className="kpi-label">
              Punto Más Alto
              <Mountain size={15} color="#ea580c" />
            </div>
            <div className="kpi-value">{terrain.puntos_extremos.mas_alto.elevacion_msnm} m</div>
            <div className="kpi-sub mono">
              {terrain.puntos_extremos.mas_alto.latitud}, {terrain.puntos_extremos.mas_alto.longitud}
            </div>
          </div>

          <div className="kpi-card">
            <div className="kpi-label">
              Punto Más Bajo
              <Compass size={15} color="#0d9488" />
            </div>
            <div className="kpi-value">{terrain.puntos_extremos.mas_bajo.elevacion_msnm} m</div>
            <div className="kpi-sub mono">
              {terrain.puntos_extremos.mas_bajo.latitud}, {terrain.puntos_extremos.mas_bajo.longitud}
            </div>
          </div>

          <div className="kpi-card">
            <div className="kpi-label">
              Red de Drenaje D8
              <Layers size={15} color="#7c3aed" />
            </div>
            <div className="kpi-value">{terrain.rutas.features.length} tramos</div>
            <div className="kpi-sub">
              {terrain.confluencias.length} confluencias · {terrain.puntos_concentracion.length} pts. concentración
            </div>
          </div>
        </div>
      )}

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-header">
          <h3 className="card-title">
            <Box size={17} color="#0e7490" />
            Superficie 3D Interactiva (rotar, acercar, inclinar y superponer variables)
          </h3>

          <div className="btn-group">
            <select
              aria-label="Capa hidrológica superpuesta en 3D"
              value={overlayVar}
              onChange={(e) => setOverlayVar(e.target.value as MapVariable)}
              style={{ padding: '6px 10px', borderRadius: 7, border: '1px solid var(--border)', fontSize: 13 }}
            >
              {(Object.keys(VARIABLES_MAPA) as MapVariable[]).map((k) => (
                <option key={k} value={k}>
                  Capa: {VARIABLES_MAPA[k].titulo}
                </option>
              ))}
            </select>

            <button
              type="button"
              className={`btn btn-sm ${cameraPreset === 'perspective' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setCameraPreset('perspective')}
            >
              3D Perspectiva
            </button>
            <button
              type="button"
              className={`btn btn-sm ${cameraPreset === 'top' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setCameraPreset('top')}
            >
              Planta
            </button>
            <button
              type="button"
              className={`btn btn-sm ${cameraPreset === 'side' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setCameraPreset('side')}
            >
              Perfil Lateral
            </button>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 20,
            flexWrap: 'wrap',
            marginBottom: 12,
            fontSize: 13,
          }}
        >
          <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            Exageración vertical: <b>{exaggeration.toFixed(1)}×</b>
            <input
              type="range"
              min={1}
              max={5}
              step={0.2}
              value={exaggeration}
              onChange={(e) => setExaggeration(Number(e.target.value))}
            />
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={showContours}
              onChange={(e) => setShowContours(e.target.checked)}
            />
            Mostrar curvas de nivel proyectadas (RF-02)
          </label>
        </div>

        {model3D ? (
          <Terrain3D
            data={model3D}
            overlayVariable={overlayVar}
            verticalExaggeration={exaggeration}
            showContours={showContours}
            cameraPreset={cameraPreset}
            onExportReady={handleExportReady}
          />
        ) : (
          <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>
            Cargando malla tridimensional...
          </div>
        )}
      </div>

      {terrain && (
        <div className="grid grid-2">
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Rutas Naturales de Escurrimiento y Confluencias (RF-05)</h3>
            </div>
            <ParcelMap
              poligono={activeParcel.poligono}
              rutas={terrain.rutas}
              confluencias={terrain.confluencias}
              concentracion={terrain.puntos_concentracion}
              extremos={terrain.puntos_extremos}
              height={340}
            />
          </div>

          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Puntos de Concentración y Confluencias</h3>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Tipo</th>
                    <th>Latitud</th>
                    <th>Longitud</th>
                    <th>Dato destacado</th>
                  </tr>
                </thead>
                <tbody>
                  {terrain.puntos_concentracion.map((pt, i) => (
                    <tr key={`pc-${i}`}>
                      <td>
                        <span className="badge badge-info">Concentración #{i + 1}</span>
                      </td>
                      <td className="mono">{pt.latitud}</td>
                      <td className="mono">{pt.longitud}</td>
                      <td className="mono">{pt.area_aporte_m2?.toLocaleString('es-MX')} m² aporte</td>
                    </tr>
                  ))}
                  {terrain.confluencias.map((pt, i) => (
                    <tr key={`cf-${i}`}>
                      <td>
                        <span className="badge badge-neutral">Confluencia #{i + 1}</span>
                      </td>
                      <td className="mono">{pt.latitud}</td>
                      <td className="mono">{pt.longitud}</td>
                      <td>Convergencia de cauces D8</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
