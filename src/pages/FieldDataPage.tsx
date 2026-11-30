import { CloudRain, Download, FileUp, History, Leaf, Plus, Save } from 'lucide-react';
import { useState, type ChangeEvent, type FormEvent } from 'react';
import { RainfallSeriesChart } from '../components/Charts';
import { useApp } from '../context/AppContext';
import { COBERTURAS, ROLES_INFO, TABLA_CN, TEXTURAS } from '../data/constants';
import { exportCsvRows } from '../services/api';
import type { HydroGroup, LandCover, RainEvent, SoilProfile, SoilTexture } from '../types/hydro';
import { polygonCentroid } from '../utils/geo';

export function FieldDataPage() {
  const { activeParcel, updateParcel, rainEvents, addRainEvent, currentUser } = useApp();
  const canEdit = currentUser ? ROLES_INFO[currentUser.rol].puedeEditarCampo : false;

  const [tab, setTab] = useState<'suelo' | 'lluvia'>('suelo');

  // Soil form state
  const [textura, setTextura] = useState<SoilTexture>(activeParcel.suelo.textura);
  const [grupo, setGrupo] = useState<HydroGroup>(
    activeParcel.suelo.grupo_hidrologico ?? TEXTURAS[activeParcel.suelo.textura].grupoDefecto
  );
  const [infiltracion, setInfiltracion] = useState<number>(activeParcel.suelo.capacidad_infiltracion_mm_h);
  const [permeabilidad, setPermeabilidad] = useState<SoilProfile['permeabilidad']>(
    activeParcel.suelo.permeabilidad
  );
  const [cobertura, setCobertura] = useState<LandCover>(activeParcel.suelo.cobertura);
  const [cultivo, setCultivo] = useState(activeParcel.suelo.cultivo);
  const [condicion, setCondicion] = useState(activeParcel.suelo.condicion_superficie);
  const [practicas, setPracticas] = useState(activeParcel.suelo.practicas_agricolas.join(', '));
  const [entornoCobertura, setEntornoCobertura] = useState<LandCover>(
    activeParcel.suelo.entorno_cobertura ?? 'pastizal'
  );
  const [soilMsg, setSoilMsg] = useState('');

  // Rain form state
  const [centroidLat, centroidLon] = polygonCentroid(activeParcel.poligono);
  const [fechaInicio, setFechaInicio] = useState('2026-10-12T15:00');
  const [fechaFin, setFechaFin] = useState('2026-10-12T16:30');
  const [precipMm, setPrecipMm] = useState('42');
  const [duracionH, setDuracionH] = useState('1.5');
  const [intensidadMax, setIntensidadMax] = useState('34');
  const [estacion, setEstacion] = useState('Estación Agro-01');
  const [filtroAnio, setFiltroAnio] = useState<string>('todos');
  const [rainMsg, setRainMsg] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  const parcelRains = rainEvents.filter((r) => {
    if (r.parcela_id !== activeParcel.id) return false;
    if (filtroAnio !== 'todos' && !r.fecha_inicio.startsWith(filtroAnio)) return false;
    return true;
  });

  const cnActual = TABLA_CN[cobertura][['A', 'B', 'C', 'D'].indexOf(grupo)];

  const handleSaveSoil = (e: FormEvent) => {
    e.preventDefault();
    const updatedSuelo: SoilProfile = {
      textura,
      grupo_hidrologico: grupo,
      capacidad_infiltracion_mm_h: infiltracion,
      permeabilidad,
      cobertura,
      cultivo: cultivo.trim() || 'Sin cultivo',
      condicion_superficie: condicion.trim(),
      practicas_agricolas: practicas
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      entorno_textura: textura,
      entorno_cobertura: entornoCobertura,
    };
    updateParcel(
      { ...activeParcel, suelo: updatedSuelo },
      `Actualización de suelo (${textura}, grupo ${grupo}) y cobertura (${cobertura}, CN=${cnActual}).`
    );
    setSoilMsg('Características del suelo y cobertura actualizadas.');
  };

  const handleAddRain = (e: FormEvent) => {
    e.preventDefault();
    const p = Number(precipMm);
    const d = Number(duracionH);
    const iMax = Number(intensidadMax);
    if (!Number.isFinite(p) || p <= 0 || !Number.isFinite(d) || d <= 0) {
      setRainMsg({
        type: 'error',
        text: 'La precipitación (mm) y duración (h) deben ser valores numéricos positivos (RF-04.11).',
      });
      return;
    }
    const intensidad = Math.round((p / d) * 100) / 100;
    const nuevo: RainEvent = {
      id: `ll-${Date.now()}`,
      parcela_id: activeParcel.id,
      fecha_inicio: fechaInicio,
      fecha_fin: fechaFin,
      precipitacion_mm: p,
      intensidad_mm_h: intensidad,
      duracion_h: d,
      intensidad_max_mm_h: Number.isFinite(iMax) && iMax > 0 ? iMax : intensidad,
      estacion: estacion.trim() || 'Registro manual',
      latitud: Math.round(centroidLat * 1e5) / 1e5,
      longitud: Math.round(centroidLon * 1e5) / 1e5,
      origen: 'capturada por el usuario',
      tipo_dato: 'medido',
    };
    addRainEvent(nuevo);
    setRainMsg({ type: 'success', text: `Evento de lluvia registrado (${p} mm en ${d} h).` });
  };

  const handleImportRainCsv = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    let imported = 0;
    for (let idx = 0; idx < lines.length; idx++) {
      const cols = lines[idx].split(/[,;\t]/).map((c) => c.trim());
      const p = Number(cols[1]);
      const d = Number(cols[2]);
      if (idx === 0 && (Number.isNaN(p) || Number.isNaN(d))) continue;
      if (Number.isFinite(p) && p > 0 && Number.isFinite(d) && d > 0) {
        addRainEvent({
          id: `ll-csv-${Date.now()}-${idx}`,
          parcela_id: activeParcel.id,
          fecha_inicio: cols[0] || '2026-10-01T12:00',
          fecha_fin: cols[0] || '2026-10-01T13:00',
          precipitacion_mm: p,
          duracion_h: d,
          intensidad_mm_h: Math.round((p / d) * 100) / 100,
          estacion: cols[3] || 'Importado CSV',
          latitud: Math.round(centroidLat * 1e5) / 1e5,
          longitud: Math.round(centroidLon * 1e5) / 1e5,
          origen: 'Importado CSV/Excel',
          tipo_dato: 'medido',
        });
        imported++;
      }
    }
    setRainMsg(
      imported > 0
        ? { type: 'success', text: `Se importaron ${imported} eventos de lluvia desde ${file.name}.` }
        : { type: 'error', text: 'Formato esperado CSV: fecha,precipitacion_mm,duracion_h,estacion' }
    );
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Gestión de Suelo, Cobertura y Precipitación (RF-03 / RF-04)</h2>
          <p>
            Captura las propiedades edafológicas, uso agrícola y series de lluvia para <b>{activeParcel.nombre}</b>.
          </p>
        </div>
      </div>

      <div className="tabs">
        <button
          type="button"
          className={`tab-btn ${tab === 'suelo' ? 'active' : ''}`}
          onClick={() => setTab('suelo')}
        >
          <Leaf size={14} style={{ verticalAlign: -2, marginRight: 6 }} />
          Suelo, Cultivo y Cobertura (RF-03)
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === 'lluvia' ? 'active' : ''}`}
          onClick={() => setTab('lluvia')}
        >
          <CloudRain size={14} style={{ verticalAlign: -2, marginRight: 6 }} />
          Precipitación Pluvial y Estaciones (RF-04)
        </button>
      </div>

      {tab === 'suelo' ? (
        <div className="grid grid-2">
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Características del Terreno</h3>
              <span className="badge badge-info">CN efectivo (TR-55): {cnActual}</span>
            </div>

            {soilMsg && (
              <div className="alert alert-success" style={{ marginBottom: 12 }}>
                {soilMsg}
              </div>
            )}

            <form onSubmit={handleSaveSoil}>
              <div className="field-row">
                <div className="field">
                  <label htmlFor="s-textura">Textura del suelo (RF-03.2)</label>
                  <select
                    id="s-textura"
                    disabled={!canEdit}
                    value={textura}
                    onChange={(e) => {
                      const t = e.target.value as SoilTexture;
                      setTextura(t);
                      setGrupo(TEXTURAS[t].grupoDefecto);
                      setInfiltracion(TEXTURAS[t].infiltracionTipica);
                    }}
                  >
                    {(Object.keys(TEXTURAS) as SoilTexture[]).map((t) => (
                      <option key={t} value={t}>
                        {TEXTURAS[t].label} — {TEXTURAS[t].descripcion}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="s-grupo">Grupo Hidrológico (NRCS)</label>
                  <select
                    id="s-grupo"
                    disabled={!canEdit}
                    value={grupo}
                    onChange={(e) => setGrupo(e.target.value as HydroGroup)}
                  >
                    <option value="A">A — Alta infiltración (arenoso)</option>
                    <option value="B">B — Infiltración moderada (franco/limoso)</option>
                    <option value="C">C — Infiltración lenta</option>
                    <option value="D">D — Muy baja infiltración (arcilloso)</option>
                  </select>
                </div>
              </div>

              <div className="field-row">
                <div className="field">
                  <label htmlFor="s-inf">Capacidad de infiltración (mm/h)</label>
                  <input
                    id="s-inf"
                    type="number"
                    step="0.5"
                    disabled={!canEdit}
                    value={infiltracion}
                    onChange={(e) => setInfiltracion(Number(e.target.value))}
                  />
                </div>
                <div className="field">
                  <label htmlFor="s-perm">Permeabilidad (RF-03.4)</label>
                  <select
                    id="s-perm"
                    disabled={!canEdit}
                    value={permeabilidad}
                    onChange={(e) =>
                      setPermeabilidad(e.target.value as SoilProfile['permeabilidad'])
                    }
                  >
                    <option value="alta">Alta</option>
                    <option value="media">Media</option>
                    <option value="baja">Baja</option>
                    <option value="muy_baja">Muy baja</option>
                  </select>
                </div>
              </div>

              <div className="field-row">
                <div className="field">
                  <label htmlFor="s-cob">Uso / Cobertura vegetal (TABLA_CN)</label>
                  <select
                    id="s-cob"
                    disabled={!canEdit}
                    value={cobertura}
                    onChange={(e) => setCobertura(e.target.value as LandCover)}
                  >
                    {(Object.keys(COBERTURAS) as LandCover[]).map((c) => (
                      <option key={c} value={c}>
                        {COBERTURAS[c].label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="s-cultivo">Cultivo establecido (RF-03.5)</label>
                  <input
                    id="s-cultivo"
                    disabled={!canEdit}
                    value={cultivo}
                    onChange={(e) => setCultivo(e.target.value)}
                  />
                </div>
              </div>

              <div className="field">
                <label htmlFor="s-cond">Condición de superficie (RF-03.7)</label>
                <input
                  id="s-cond"
                  disabled={!canEdit}
                  value={condicion}
                  onChange={(e) => setCondicion(e.target.value)}
                />
              </div>

              <div className="field-row">
                <div className="field">
                  <label htmlFor="s-prac">Prácticas agrícolas (separadas por coma)</label>
                  <input
                    id="s-prac"
                    disabled={!canEdit}
                    value={practicas}
                    onChange={(e) => setPracticas(e.target.value)}
                    placeholder="Labranza mínima, terrazas..."
                  />
                </div>
                <div className="field">
                  <label htmlFor="s-ent">Cobertura del entorno (alrededores)</label>
                  <select
                    id="s-ent"
                    disabled={!canEdit}
                    value={entornoCobertura}
                    onChange={(e) => setEntornoCobertura(e.target.value as LandCover)}
                  >
                    {(Object.keys(COBERTURAS) as LandCover[]).map((c) => (
                      <option key={c} value={c}>
                        {COBERTURAS[c].label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {canEdit && (
                <button type="submit" className="btn btn-primary">
                  <Save size={15} />
                  Guardar Características
                </button>
              )}
            </form>
          </div>

          <div className="card">
            <div className="card-header">
              <h3 className="card-title">
                <History size={16} />
                Referencia USDA TR-55 (CN) e Historial
              </h3>
            </div>
            <div className="table-wrap" style={{ marginBottom: 16 }}>
              <table>
                <thead>
                  <tr>
                    <th>Cobertura</th>
                    <th>A</th>
                    <th>B</th>
                    <th>C</th>
                    <th>D</th>
                  </tr>
                </thead>
                <tbody>
                  {(Object.keys(TABLA_CN) as LandCover[]).map((key) => {
                    const row = TABLA_CN[key];
                    const activeRow = key === cobertura;
                    return (
                      <tr
                        key={key}
                        style={{ background: activeRow ? '#f0f9ff' : undefined, fontWeight: activeRow ? 600 : 400 }}
                      >
                        <td>{COBERTURAS[key].label}</td>
                        <td className="mono">{row[0]}</td>
                        <td className="mono">{row[1]}</td>
                        <td className="mono">{row[2]}</td>
                        <td className="mono">{row[3]}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <h4 style={{ margin: '0 0 8px', fontSize: 13.5 }}>Historial de cambios en parcela</h4>
            <div style={{ maxHeight: 165, overflowY: 'auto' }}>
              {activeParcel.historial.map((h) => (
                <div
                  key={h.id}
                  style={{
                    padding: '7px 0',
                    borderBottom: '1px solid var(--border)',
                    fontSize: 12.5,
                  }}
                >
                  <span className="mono" style={{ color: 'var(--text-muted)' }}>
                    {h.fecha}
                  </span>{' '}
                  · <b>{h.usuario}</b>: {h.detalle}
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div>
          <div className="grid grid-sidebar" style={{ marginBottom: 16 }}>
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Registrar Evento de Lluvia</h3>
              </div>

              {rainMsg && (
                <div
                  className={`alert ${rainMsg.type === 'error' ? 'alert-error' : 'alert-success'}`}
                  style={{ marginBottom: 12 }}
                >
                  {rainMsg.text}
                </div>
              )}

              <form onSubmit={handleAddRain}>
                <div className="field-row">
                  <div className="field">
                    <label htmlFor="r-ini">Inicio (fecha y hora)</label>
                    <input
                      id="r-ini"
                      type="datetime-local"
                      disabled={!canEdit}
                      value={fechaInicio}
                      onChange={(e) => setFechaInicio(e.target.value)}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="r-fin">Finalización</label>
                    <input
                      id="r-fin"
                      type="datetime-local"
                      disabled={!canEdit}
                      value={fechaFin}
                      onChange={(e) => setFechaFin(e.target.value)}
                    />
                  </div>
                </div>

                <div className="field-row-3">
                  <div className="field">
                    <label htmlFor="r-mm">Lluvia (mm)</label>
                    <input
                      id="r-mm"
                      type="number"
                      step="0.1"
                      disabled={!canEdit}
                      value={precipMm}
                      onChange={(e) => setPrecipMm(e.target.value)}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="r-dur">Duración (h)</label>
                    <input
                      id="r-dur"
                      type="number"
                      step="0.1"
                      disabled={!canEdit}
                      value={duracionH}
                      onChange={(e) => setDuracionH(e.target.value)}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="r-imax">Int. máx (mm/h)</label>
                    <input
                      id="r-imax"
                      type="number"
                      step="0.1"
                      disabled={!canEdit}
                      value={intensidadMax}
                      onChange={(e) => setIntensidadMax(e.target.value)}
                    />
                  </div>
                </div>

                <div className="field">
                  <label htmlFor="r-est">Estación meteorológica (RF-04.5)</label>
                  <input
                    id="r-est"
                    disabled={!canEdit}
                    value={estacion}
                    onChange={(e) => setEstacion(e.target.value)}
                  />
                </div>

                {canEdit && (
                  <div className="btn-group">
                    <button type="submit" className="btn btn-primary">
                      <Plus size={15} />
                      Registrar Lluvia
                    </button>
                    <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
                      <FileUp size={14} />
                      Importar CSV
                      <input type="file" accept=".csv,.txt" hidden onChange={handleImportRainCsv} />
                    </label>
                  </div>
                )}
              </form>
            </div>

            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Serie Histórica de Precipitación</h3>
                <div className="btn-group">
                  <select
                    aria-label="Filtrar por año"
                    value={filtroAnio}
                    onChange={(e) => setFiltroAnio(e.target.value)}
                    style={{
                      padding: '6px 10px',
                      borderRadius: 7,
                      border: '1px solid var(--border)',
                      fontSize: 12.5,
                    }}
                  >
                    <option value="todos">Todos los años</option>
                    <option value="2026">2026</option>
                    <option value="2025">2025</option>
                  </select>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() =>
                      exportCsvRows(
                        ['Fecha Inicio', 'Precipitacion (mm)', 'Intensidad (mm/h)', 'Duracion (h)', 'Estacion', 'Origen', 'Tipo'],
                        parcelRains.map((r) => [
                          r.fecha_inicio,
                          r.precipitacion_mm,
                          r.intensidad_mm_h,
                          r.duracion_h,
                          r.estacion,
                          r.origen,
                          r.tipo_dato,
                        ]),
                        `lluvias_${activeParcel.id}.csv`
                      )
                    }
                  >
                    <Download size={14} />
                    Exportar CSV
                  </button>
                </div>
              </div>
              <RainfallSeriesChart events={parcelRains} />
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Registros de Precipitación ({parcelRains.length})</h3>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Inicio</th>
                    <th>Precipitación</th>
                    <th>Intensidad media</th>
                    <th>Duración</th>
                    <th>Estación</th>
                    <th>Origen / Tipo de dato</th>
                  </tr>
                </thead>
                <tbody>
                  {parcelRains.map((r) => (
                    <tr key={r.id}>
                      <td className="mono">{r.fecha_inicio.replace('T', ' ')}</td>
                      <td className="mono">
                        <b>{r.precipitacion_mm} mm</b>
                      </td>
                      <td className="mono">{r.intensidad_mm_h} mm/h</td>
                      <td className="mono">{r.duracion_h} h</td>
                      <td>{r.estacion}</td>
                      <td>
                        <span className={`badge ${r.tipo_dato === 'medido' ? 'badge-green' : 'badge-info'}`}>
                          {r.tipo_dato === 'medido' ? 'Medido' : 'Estimado'} · {r.origen}
                        </span>
                      </td>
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
