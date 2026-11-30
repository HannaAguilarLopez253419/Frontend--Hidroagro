import { Download, FileSpreadsheet, FileText, Printer } from 'lucide-react';
import { useState } from 'react';
import { SusceptibilityPieChart, WaterBalanceChart } from '../components/Charts';
import { useApp } from '../context/AppContext';
import { COBERTURAS, TEXTURAS } from '../data/constants';
import { buildDemoTerrainAnalysis } from '../data/demoData';
import { downloadTextFile, exportCsvRows, hydroApi } from '../services/api';

const REPORT_SECTIONS = [
  { id: 'topografia', label: 'RF-10.1 / 10.2 · Topografía, pendientes y elevaciones' },
  { id: 'precipitacion', label: 'RF-10.3 · Precipitación pluvial y parámetros' },
  { id: 'flujo', label: 'RF-10.4 / 10.5 · Dirección, acumulación y volumen SCS-CN / Racional' },
  { id: 'riesgo', label: 'RF-10.6 · Zonas susceptibles a inundación, erosión y desbordes' },
  { id: 'graficas', label: 'RF-10.7 · Gráficas estadísticas de resultados' },
];

export function ReportsPage() {
  const { activeParcel, activeSimulation } = useApp();
  const terrain = buildDemoTerrainAnalysis(activeParcel);
  const [selected, setSelected] = useState<string[]>(REPORT_SECTIONS.map((s) => s.id));
  const [statusMsg, setStatusMsg] = useState('');

  const toggleSection = (id: string) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]));
  };

  const handleBackendExport = async (format: 'pdf' | 'excel') => {
    try {
      const res = await hydroApi.exportBackendReport(format, {
        parcelaId: activeParcel.id,
        simulacionId: activeSimulation.id,
        secciones: selected,
      });
      if (!res.downloaded && format === 'pdf') {
        setStatusMsg(`${res.message} · Abriendo vista de impresión PDF del navegador.`);
        window.print();
        return;
      }
      if (!res.downloaded && format === 'excel') {
        exportCsvRows(
          ['Seccion', 'Indicador', 'Valor', 'Unidad'],
          [
            ['Parcela', 'Nombre', activeParcel.nombre, '-'],
            ['Parcela', 'Superficie', activeParcel.area_ha, 'ha'],
            ['Topografia', 'Pendiente media', terrain.pendiente_media_pct, '%'],
            ['Topografia', 'Pendiente maxima', terrain.pendiente_max_pct, '%'],
            ['Lluvia', 'Precipitacion', activeSimulation.lluvia.precipitacion_mm, 'mm'],
            ['Lluvia', 'Duracion', activeSimulation.lluvia.duracion_h, 'h'],
            ['SCS-CN', 'Numero de curva (CN)', activeSimulation.parametros.cn, '-'],
            ['SCS-CN', 'Lamina escurrida', activeSimulation.scs_cn.escurrimiento_mm, 'mm'],
            ['SCS-CN', 'Infiltracion', activeSimulation.scs_cn.infiltracion_mm, 'mm'],
            ['SCS-CN', 'Volumen escurrido', activeSimulation.scs_cn.volumen_m3, 'm3'],
            ['Racional', 'Gasto pico', activeSimulation.racional.gasto_pico_m3_s, 'm3/s'],
            ['Riesgo', 'Susceptibilidad baja', activeSimulation.susceptibilidad.bajo.porcentaje, '%'],
            ['Riesgo', 'Susceptibilidad media', activeSimulation.susceptibilidad.medio.porcentaje, '%'],
            ['Riesgo', 'Susceptibilidad alta', activeSimulation.susceptibilidad.alto.porcentaje, '%'],
          ],
          `reporte_hydroagro_${activeParcel.id}.csv`
        );
        setStatusMsg(`${res.message} · Se descargó respaldo CSV compatible con Excel.`);
        return;
      }
      setStatusMsg(res.message);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Error al exportar.');
    }
  };

  return (
    <div>
      <div className="page-header no-print">
        <div>
          <h2>Generación de Reportes Técnicos y Exportación (RF-10)</h2>
          <p>
            Configura las secciones a incluir, previsualiza el reporte técnico y exporta en PDF, Excel, GeoJSON o JSON.
          </p>
        </div>
        <div className="btn-group">
          <button type="button" className="btn btn-primary" onClick={() => handleBackendExport('pdf')}>
            <FileText size={15} />
            Exportar PDF
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => handleBackendExport('excel')}>
            <FileSpreadsheet size={15} />
            Exportar Excel
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() =>
              downloadTextFile(
                JSON.stringify(activeSimulation, null, 2),
                `simulacion_${activeParcel.id}.json`
              )
            }
          >
            <Download size={15} />
            Exportar JSON
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => window.print()}>
            <Printer size={15} />
            Imprimir
          </button>
        </div>
      </div>

      {statusMsg && (
        <div className="alert alert-info no-print" style={{ marginBottom: 16 }}>
          {statusMsg}
        </div>
      )}

      <div className="card no-print" style={{ marginBottom: 16 }}>
        <div className="card-header">
          <h3 className="card-title">Secciones del Reporte</h3>
        </div>
        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', fontSize: 13 }}>
          {REPORT_SECTIONS.map((sec) => (
            <label key={sec.id} style={{ display: 'flex', alignItems: 'center', gap: 7, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={selected.includes(sec.id)}
                onChange={() => toggleSection(sec.id)}
              />
              {sec.label}
            </label>
          ))}
        </div>
      </div>

      <div className="card">
        <div style={{ borderBottom: '2px solid var(--border)', paddingBottom: 12, marginBottom: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10 }}>
            <div>
              <h2 style={{ margin: 0, fontSize: 20 }}>Reporte Técnico Hidrológico — HydroAgro</h2>
              <p style={{ margin: '4px 0 0', color: 'var(--text-muted)', fontSize: 13 }}>
                Parcela: <b>{activeParcel.nombre}</b> · {activeParcel.ubicacion} · Superficie: {activeParcel.area_ha} ha
              </p>
            </div>
            <span className="badge badge-info">Tipo de datos: Resultado estimado (modelo matemático)</span>
          </div>
        </div>

        {selected.includes('topografia') && (
          <section style={{ marginBottom: 18 }}>
            <h3 style={{ fontSize: 15, marginBottom: 8 }}>1. Características Topográficas y Pendientes</h3>
            <div className="table-wrap">
              <table>
                <tbody>
                  <tr>
                    <th>Fuente DEM / Resolución</th>
                    <td>{activeParcel.fuente_dem} ({terrain.resolucion_m} m/celda)</td>
                    <th>Pendiente media / máxima</th>
                    <td>{terrain.pendiente_media_pct}% / {terrain.pendiente_max_pct}%</td>
                  </tr>
                  <tr>
                    <th>Cota máxima</th>
                    <td>{terrain.puntos_extremos.mas_alto.elevacion_msnm} m s.n.m.</td>
                    <th>Cota mínima</th>
                    <td>{terrain.puntos_extremos.mas_bajo.elevacion_msnm} m s.n.m.</td>
                  </tr>
                  <tr>
                    <th>Suelo y textura</th>
                    <td>{TEXTURAS[activeParcel.suelo.textura].label} (Grupo {activeSimulation.parametros.grupo_hidrologico})</td>
                    <th>Cobertura / Cultivo</th>
                    <td>{COBERTURAS[activeParcel.suelo.cobertura].label} ({activeParcel.suelo.cultivo})</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
        )}

        {selected.includes('precipitacion') && (
          <section style={{ marginBottom: 18 }}>
            <h3 style={{ fontSize: 15, marginBottom: 8 }}>2. Evento de Precipitación Analizado</h3>
            <div className="table-wrap">
              <table>
                <tbody>
                  <tr>
                    <th>Precipitación acumulada</th>
                    <td className="mono">{activeSimulation.lluvia.precipitacion_mm} mm</td>
                    <th>Duración</th>
                    <td className="mono">{activeSimulation.lluvia.duracion_h} h</td>
                  </tr>
                  <tr>
                    <th>Intensidad media</th>
                    <td className="mono">{activeSimulation.lluvia.intensidad_mm_h} mm/h</td>
                    <th>Origen del dato</th>
                    <td>{activeSimulation.lluvia.origen}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
        )}

        {selected.includes('flujo') && (
          <section style={{ marginBottom: 18 }}>
            <h3 style={{ fontSize: 15, marginBottom: 8 }}>3. Escurrimiento Superficial (SCS-CN y Método Racional)</h3>
            <div className="table-wrap">
              <table>
                <tbody>
                  <tr>
                    <th>Número de Curva (CN) / AMC</th>
                    <td>{activeSimulation.parametros.cn} · {activeSimulation.parametros.humedad_antecedente}</td>
                    <th>Lámina escurrida / Infiltrada</th>
                    <td className="mono">
                      {activeSimulation.scs_cn.escurrimiento_mm} mm / {activeSimulation.scs_cn.infiltracion_mm} mm
                    </td>
                  </tr>
                  <tr>
                    <th>Volumen total de escurrimiento</th>
                    <td className="mono"><b>{activeSimulation.scs_cn.volumen_m3} m³</b></td>
                    <th>Gasto pico (C={activeSimulation.parametros.c}, tc={activeSimulation.parametros.tc_min} min)</th>
                    <td className="mono"><b>{activeSimulation.racional.gasto_pico_m3_s} m³/s</b></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
        )}

        {selected.includes('riesgo') && (
          <section style={{ marginBottom: 18 }}>
            <h3 style={{ fontSize: 15, marginBottom: 8 }}>4. Zonas Susceptibles a Inundación y Erosión</h3>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Nivel de Susceptibilidad</th>
                    <th>Superficie (ha)</th>
                    <th>Porcentaje (%)</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>Bajo</td>
                    <td className="mono">{activeSimulation.susceptibilidad.bajo.hectareas} ha</td>
                    <td className="mono">{activeSimulation.susceptibilidad.bajo.porcentaje}%</td>
                  </tr>
                  <tr>
                    <td>Medio</td>
                    <td className="mono">{activeSimulation.susceptibilidad.medio.hectareas} ha</td>
                    <td className="mono">{activeSimulation.susceptibilidad.medio.porcentaje}%</td>
                  </tr>
                  <tr>
                    <td>Alto</td>
                    <td className="mono">{activeSimulation.susceptibilidad.alto.hectareas} ha</td>
                    <td className="mono">{activeSimulation.susceptibilidad.alto.porcentaje}%</td>
                  </tr>
                </tbody>
              </table>
            </div>
            {activeSimulation.erosion && (
              <p style={{ fontSize: 13, marginTop: 8 }}>
                <b>Erosión hídrica potencial (RUSLE):</b> Promedio {activeSimulation.erosion.media_t_ha_anio} t/ha/año · Máxima{' '}
                {activeSimulation.erosion.maxima_t_ha_anio} t/ha/año.
              </p>
            )}
          </section>
        )}

        {selected.includes('graficas') && (
          <section>
            <h3 style={{ fontSize: 15, marginBottom: 8 }}>5. Gráficas Estadísticas</h3>
            <div className="grid grid-2">
              <WaterBalanceChart sim={activeSimulation} />
              <SusceptibilityPieChart sim={activeSimulation} />
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
