import { BarChart3, Download, Play, Plus, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ScenarioRunoffChart, ScenarioVolumePeakChart } from '../components/Charts';
import { useApp } from '../context/AppContext';
import { ESCENARIOS_DEFECTO } from '../data/constants';
import { exportCsvRows, hydroApi } from '../services/api';
import type { ScenarioComparisonRow } from '../types/hydro';

export function ComparisonPage() {
  const { activeParcel, simulations, setActiveSimulationId } = useApp();
  const [escenarios, setEscenarios] = useState(
    ESCENARIOS_DEFECTO.map((e) => ({
      nombre: e.nombre,
      precipitacion_mm: e.precipitacion_mm,
      duracion_h: e.duracion_h,
    }))
  );
  const [rows, setRows] = useState<ScenarioComparisonRow[]>([]);
  const [customName, setCustomName] = useState('Tormenta extraordinaria');
  const [customMm, setCustomMm] = useState(125);
  const [customH, setCustomH] = useState(1.5);

  const runComparison = async (
    list = escenarios
  ) => {
    const res = await hydroApi.compareScenarios(activeParcel, list, 700);
    setRows(res);
  };

  useEffect(() => {
    let active = true;
    hydroApi.compareScenarios(activeParcel, escenarios, 700).then((res) => {
      if (active) setRows(res);
    });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeParcel]);

  const handleAddScenario = () => {
    if (!customName.trim() || customMm <= 0 || customH <= 0) return;
    const next = [
      ...escenarios,
      { nombre: customName.trim(), precipitacion_mm: customMm, duracion_h: customH },
    ];
    setEscenarios(next);
    runComparison(next);
  };

  const handleRemoveScenario = (idx: number) => {
    if (escenarios.length <= 1) return;
    const next = escenarios.filter((_, i) => i !== idx);
    setEscenarios(next);
    runComparison(next);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Comparación de Escenarios de Precipitación (RF-09)</h2>
          <p>
            Evalúa el comportamiento del escurrimiento superficial para lluvias de baja, media, alta intensidad o personalizadas en{' '}
            <b>{activeParcel.nombre}</b>.
          </p>
        </div>
        <div className="btn-group">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() =>
              exportCsvRows(
                [
                  'Escenario',
                  'Lluvia (mm)',
                  'Duracion (h)',
                  'Intensidad (mm/h)',
                  'Escurrimiento (mm)',
                  'Infiltracion (mm)',
                  'Volumen (m3)',
                  'Gasto pico (m3/s)',
                  'Area acumulacion (ha)',
                  'Area riesgo alto (ha)',
                  'Tramos ruta',
                  'Depresiones desbordadas',
                ],
                rows.map((r) => [
                  r.escenario,
                  r.precipitacion_mm,
                  r.duracion_h,
                  r.intensidad_mm_h,
                  r.escurrimiento_mm,
                  r.infiltracion_mm,
                  r.volumen_m3,
                  r.gasto_pico_m3_s,
                  r.area_acumulacion_ha,
                  r.area_riesgo_alto_ha,
                  r.numero_tramos_ruta,
                  r.depresiones_desbordadas,
                ]),
                `comparacion_escenarios_${activeParcel.id}.csv`
              )
            }
          >
            <Download size={15} />
            Exportar Tabla CSV
          </button>
          <button type="button" className="btn btn-primary" onClick={() => runComparison()}>
            <Play size={15} />
            Recalcular Escenarios
          </button>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-header">
          <h3 className="card-title">Escenarios Configurados</h3>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 14 }}>
          {escenarios.map((e, i) => (
            <div
              key={i}
              style={{
                border: '1px solid var(--border)',
                borderRadius: 8,
                padding: '8px 12px',
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                background: 'var(--surface-alt)',
                fontSize: 13,
              }}
            >
              <div>
                <b>{e.nombre}</b>
                <div className="mono" style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                  {e.precipitacion_mm} mm · {e.duracion_h} h
                </div>
              </div>
              {escenarios.length > 1 && (
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={() => handleRemoveScenario(i)}
                >
                  <Trash2 size={12} />
                </button>
              )}
            </div>
          ))}
        </div>

        <div className="field-row-3" style={{ maxWidth: 680 }}>
          <div className="field" style={{ marginBottom: 0 }}>
            <label htmlFor="esc-name">Nombre escenario</label>
            <input
              id="esc-name"
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
            />
          </div>
          <div className="field" style={{ marginBottom: 0 }}>
            <label htmlFor="esc-mm">Lluvia (mm)</label>
            <input
              id="esc-mm"
              type="number"
              min={1}
              value={customMm}
              onChange={(e) => setCustomMm(Number(e.target.value))}
            />
          </div>
          <div className="field" style={{ marginBottom: 0 }}>
            <label htmlFor="esc-h">Duración (h)</label>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                id="esc-h"
                type="number"
                min={0.1}
                step="0.1"
                value={customH}
                onChange={(e) => setCustomH(Number(e.target.value))}
                style={{ width: '100%' }}
              />
              <button type="button" className="btn btn-secondary" onClick={handleAddScenario}>
                <Plus size={15} />
                Agregar
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-2" style={{ marginBottom: 16 }}>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">
              <BarChart3 size={16} />
              Precipitación vs Infiltración vs Escurrimiento (mm)
            </h3>
          </div>
          <ScenarioRunoffChart rows={rows} />
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Volumen Escurrido (m³) y Gasto Pico (m³/s)</h3>
          </div>
          <ScenarioVolumePeakChart rows={rows} />
        </div>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-header">
          <h3 className="card-title">Matriz Comparativa (comparar_escenarios)</h3>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Escenario</th>
                <th>Lluvia (mm)</th>
                <th>Intensidad</th>
                <th>Escurrimiento</th>
                <th>Infiltración</th>
                <th>Volumen (m³)</th>
                <th>Gasto pico</th>
                <th>Área acum.</th>
                <th>Riesgo alto</th>
                <th>Desbordes</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i}>
                  <td>
                    <b>{r.escenario}</b>
                  </td>
                  <td className="mono">{r.precipitacion_mm} mm</td>
                  <td className="mono">{r.intensidad_mm_h} mm/h</td>
                  <td className="mono">{r.escurrimiento_mm} mm</td>
                  <td className="mono">{r.infiltracion_mm} mm</td>
                  <td className="mono">
                    <b>{r.volumen_m3.toLocaleString('es-MX')} m³</b>
                  </td>
                  <td className="mono">{r.gasto_pico_m3_s} m³/s</td>
                  <td className="mono">{r.area_acumulacion_ha} ha</td>
                  <td className="mono">{r.area_riesgo_alto_ha} ha</td>
                  <td>
                    <span className={`badge ${r.depresiones_desbordadas > 0 ? 'badge-red' : 'badge-green'}`}>
                      {r.depresiones_desbordadas}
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
          <h3 className="card-title">Historial de Simulaciones Ejecutadas (RF-09.8)</h3>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Lluvia</th>
                <th>Escurrimiento (SCS-CN)</th>
                <th>Gasto Pico</th>
                <th>Riesgo Alto</th>
                <th>Acción</th>
              </tr>
            </thead>
            <tbody>
              {simulations.map((s) => (
                <tr key={s.id}>
                  <td className="mono">{s.fecha_simulacion ?? '-'}</td>
                  <td className="mono">
                    {s.lluvia.precipitacion_mm} mm ({s.lluvia.duracion_h} h)
                  </td>
                  <td className="mono">{s.scs_cn.volumen_m3} m³</td>
                  <td className="mono">{s.racional.gasto_pico_m3_s} m³/s</td>
                  <td>{s.susceptibilidad.alto.porcentaje}%</td>
                  <td>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => s.id && setActiveSimulationId(s.id)}
                    >
                      Cargar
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
