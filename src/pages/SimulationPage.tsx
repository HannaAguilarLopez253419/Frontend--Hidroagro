import { AlertTriangle, Download, Play, Sliders, Waves } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { SusceptibilityPieChart, WaterBalanceChart } from '../components/Charts';
import { MapPreviewCard } from '../components/MapPreviewCard';
import { ParcelMap } from '../components/ParcelMap';
import { useApp } from '../context/AppContext';
import { UMBRALES_DEFECTO } from '../data/constants';
import { exportCsvRows, hydroApi } from '../services/api';
import type { MapVariable, Model3DData, SusceptibilityThresholds } from '../types/hydro';

export function SimulationPage() {
  const { activeParcel, parcels, activeSimulation, addSimulation } = useApp();

  const [precipMm, setPrecipMm] = useState(50);
  const [duracionH, setDuracionH] = useState(1);
  const [lluviaAnualMm, setLluviaAnualMm] = useState(700);
  const [incluirVecinas, setIncluirVecinas] = useState(true);
  const [umbrales, setUmbrales] = useState<SusceptibilityThresholds>(UMBRALES_DEFECTO);
  const [mapVar, setMapVar] = useState<MapVariable>('susceptibilidad');
  const [model3D, setModel3D] = useState<Model3DData | null>(null);
  const [running, setRunning] = useState(false);

  const neighborParcels = incluirVecinas
    ? parcels.filter((p) => p.id !== activeParcel.id && activeParcel.vecina_de?.includes(p.id))
    : [];

  useEffect(() => {
    hydroApi
      .fetchModel3D(
        activeParcel,
        activeSimulation.lluvia.precipitacion_mm,
        activeSimulation.parametros.umbrales
      )
      .then(setModel3D);
  }, [activeParcel, activeSimulation]);

  const handleRunSimulation = async (e: FormEvent) => {
    e.preventDefault();
    setRunning(true);
    try {
      const result = await hydroApi.runSimulation({
        parcel: activeParcel,
        lluvia: {
          precipitacion_mm: precipMm,
          duracion_h: duracionH,
          origen: 'capturada por el usuario',
        },
        lluviaAnualMm: lluviaAnualMm > 0 ? lluviaAnualMm : null,
        umbrales,
        incluirVecinas,
      });
      addSimulation(result);
    } finally {
      setRunning(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Simulación Hidrológica, Mapas y Zonas de Riesgo (RF-06 / RF-07 / RF-08)</h2>
          <p>
            Ejecuta modelos SCS-CN, Método Racional y RUSLE sobre <b>{activeParcel.nombre}</b> con umbrales configurables.
          </p>
        </div>
        <div className="btn-group">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() =>
              exportCsvRows(
                ['Nivel', 'Hectareas', 'Porcentaje (%)'],
                [
                  ['Bajo', activeSimulation.susceptibilidad.bajo.hectareas, activeSimulation.susceptibilidad.bajo.porcentaje],
                  ['Medio', activeSimulation.susceptibilidad.medio.hectareas, activeSimulation.susceptibilidad.medio.porcentaje],
                  ['Alto', activeSimulation.susceptibilidad.alto.hectareas, activeSimulation.susceptibilidad.alto.porcentaje],
                ],
                `susceptibilidad_${activeParcel.id}.csv`
              )
            }
          >
            <Download size={15} />
            Exportar Estadísticas CSV
          </button>
        </div>
      </div>

      <div className="grid grid-sidebar" style={{ marginBottom: 16 }}>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">
              <Sliders size={16} />
              Parámetros de Simulación
            </h3>
          </div>
          <form onSubmit={handleRunSimulation}>
            <div className="field-row">
              <div className="field">
                <label htmlFor="sim-p">Lluvia total (mm)</label>
                <input
                  id="sim-p"
                  type="number"
                  min={1}
                  step="0.5"
                  value={precipMm}
                  onChange={(e) => setPrecipMm(Number(e.target.value))}
                />
              </div>
              <div className="field">
                <label htmlFor="sim-d">Duración (horas)</label>
                <input
                  id="sim-d"
                  type="number"
                  min={0.1}
                  step="0.1"
                  value={duracionH}
                  onChange={(e) => setDuracionH(Number(e.target.value))}
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="sim-anual">Lluvia media anual para RUSLE (mm/año)</label>
              <input
                id="sim-anual"
                type="number"
                min={0}
                step="10"
                value={lluviaAnualMm}
                onChange={(e) => setLluviaAnualMm(Number(e.target.value))}
              />
            </div>

            <div className="field">
              <label style={{ display: 'flex', alignItems: 'center', gap: 7, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={incluirVecinas}
                  onChange={(e) => setIncluirVecinas(e.target.checked)}
                />
                Considerar escurrimiento de parcelas vecinas (RF-08.9)
              </label>
            </div>

            <div style={{ borderTop: '1px solid var(--border)', paddingTop: 10, marginTop: 6 }}>
              <div style={{ fontSize: 12.5, fontWeight: 600, marginBottom: 8 }}>
                Umbrales configurables (RF-08.6)
              </div>
              <div className="field-row">
                <div className="field">
                  <label htmlFor="u-med-p">Medio · Pendiente %</label>
                  <input
                    id="u-med-p"
                    type="number"
                    value={umbrales.medio.pendiente_min_pct}
                    onChange={(e) =>
                      setUmbrales((u) => ({
                        ...u,
                        medio: { ...u.medio, pendiente_min_pct: Number(e.target.value) },
                      }))
                    }
                  />
                </div>
                <div className="field">
                  <label htmlFor="u-alt-p">Alto · Pendiente %</label>
                  <input
                    id="u-alt-p"
                    type="number"
                    value={umbrales.alto.pendiente_min_pct}
                    onChange={(e) =>
                      setUmbrales((u) => ({
                        ...u,
                        alto: { ...u.alto, pendiente_min_pct: Number(e.target.value) },
                      }))
                    }
                  />
                </div>
              </div>
              <div className="field-row">
                <div className="field">
                  <label htmlFor="u-med-a">Medio · Acum. m³</label>
                  <input
                    id="u-med-a"
                    type="number"
                    value={umbrales.medio.acumulacion_min_m3}
                    onChange={(e) =>
                      setUmbrales((u) => ({
                        ...u,
                        medio: { ...u.medio, acumulacion_min_m3: Number(e.target.value) },
                      }))
                    }
                  />
                </div>
                <div className="field">
                  <label htmlFor="u-alt-a">Alto · Acum. m³</label>
                  <input
                    id="u-alt-a"
                    type="number"
                    value={umbrales.alto.acumulacion_min_m3}
                    onChange={(e) =>
                      setUmbrales((u) => ({
                        ...u,
                        alto: { ...u.alto, acumulacion_min_m3: Number(e.target.value) },
                      }))
                    }
                  />
                </div>
              </div>
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={running}>
              <Play size={15} />
              {running ? 'Simulando...' : 'Ejecutar Simulación'}
            </button>
          </form>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">
              <Waves size={17} color="#0e7490" />
              Mapa Satelital de Rutas, Concentración y Desbordamientos
            </h3>
            <span className="badge badge-info">
              {activeSimulation.lluvia.precipitacion_mm} mm · {activeSimulation.lluvia.intensidad_mm_h} mm/h
            </span>
          </div>
          <ParcelMap
            poligono={activeParcel.poligono}
            neighborParcels={neighborParcels}
            rutas={activeSimulation.rutas}
            concentracion={activeSimulation.puntos_concentracion}
            desbordamientos={activeSimulation.desbordamientos}
            height={415}
          />
        </div>
      </div>

      {activeSimulation.advertencias.length > 0 && (
        <div className="alert alert-warning" style={{ marginBottom: 16 }}>
          <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
          <div>
            <b>Avisos técnicos:</b> {activeSimulation.advertencias.join(' · ')}
          </div>
        </div>
      )}

      {model3D && (
        <div style={{ marginBottom: 16 }}>
          <MapPreviewCard
            parcelaId={activeParcel.id}
            variable={mapVar}
            model3D={model3D}
            onVariableChange={setMapVar}
          />
        </div>
      )}

      <div className="grid grid-2" style={{ marginBottom: 16 }}>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Escurrimiento vs Infiltración (SCS-CN)</h3>
            <span className="badge badge-neutral">
              CN={activeSimulation.parametros.cn} · Grupo {activeSimulation.parametros.grupo_hidrologico}
            </span>
          </div>
          <WaterBalanceChart sim={activeSimulation} />
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Áreas por Nivel de Susceptibilidad</h3>
          </div>
          <SusceptibilityPieChart sim={activeSimulation} />
        </div>
      </div>

      <div className="grid grid-2">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Depresiones y Posibles Desbordamientos (RF-08.5)</h3>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Área (m²)</th>
                  <th>Prof. máx</th>
                  <th>Capacidad</th>
                  <th>Agua recibida</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                {activeSimulation.desbordamientos.map((d, i) => (
                  <tr key={i}>
                    <td className="mono">{d.area_m2} m²</td>
                    <td className="mono">{d.profundidad_max_m} m</td>
                    <td className="mono">{d.capacidad_m3} m³</td>
                    <td className="mono">{d.agua_recibida_m3} m³</td>
                    <td>
                      <span className={`badge ${d.se_desborda ? 'badge-red' : 'badge-green'}`}>
                        {d.se_desborda ? 'Se desborda' : 'Contenida'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Flujo entre Parcelas Vecinas (RF-08.9)</h3>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Origen</th>
                  <th>Destino</th>
                  <th>Volumen estimado</th>
                </tr>
              </thead>
              <tbody>
                {activeSimulation.flujo_entre_parcelas.map((f, i) => (
                  <tr key={i}>
                    <td>{f.desde}</td>
                    <td>{f.hacia}</td>
                    <td className="mono">
                      <b>{f.volumen_m3} m³</b>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
