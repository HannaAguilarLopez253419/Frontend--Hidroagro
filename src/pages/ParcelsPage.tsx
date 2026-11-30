import {
  Check,
  Download,
  Edit3,
  FileUp,
  MapPin,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import { useState, type ChangeEvent } from 'react';
import { ParcelMap } from '../components/ParcelMap';
import { useApp } from '../context/AppContext';
import { ROLES_INFO } from '../data/constants';
import { buildDemoTerrainAnalysis } from '../data/demoData';
import { downloadTextFile } from '../services/api';
import type { Parcel } from '../types/hydro';
import {
  buildPolygonFromLatLon,
  computePolygonAreaHa,
  computeSideMeasures,
  parseCsvCoordinates,
  validateCoordinatePair,
} from '../utils/geo';

export function ParcelsPage() {
  const {
    parcels,
    activeParcel,
    setActiveParcelId,
    addParcel,
    updateParcel,
    deleteParcel,
    currentUser,
  } = useApp();

  const canEdit = currentUser ? ROLES_INFO[currentUser.rol].puedeEditarParcelas : false;

  const [isDrawing, setIsDrawing] = useState(false);
  const [editingParcelId, setEditingParcelId] = useState<string | null>(null);
  const [nombre, setNombre] = useState('');
  const [ubicacion, setUbicacion] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [fuenteDem, setFuenteDem] = useState<Parcel['fuente_dem']>('Copernicus GLO-30 (~30m)');
  const [demFileName, setDemFileName] = useState('');
  const [draftVertices, setDraftVertices] = useState<Array<{ latitud: number; longitud: number }>>([]);
  const [manualLat, setManualLat] = useState('');
  const [manualLon, setManualLon] = useState('');
  const [formMsg, setFormMsg] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  const terrain = buildDemoTerrainAnalysis(activeParcel);
  const sideMeasures = computeSideMeasures(activeParcel.poligono);

  const startNewPolygon = () => {
    setIsDrawing(true);
    setEditingParcelId(null);
    setNombre('');
    setUbicacion('');
    setDescripcion('');
    setDraftVertices([]);
    setFormMsg(null);
  };

  const startEditActive = () => {
    const ring = activeParcel.poligono.coordinates[0] ?? [];
    const verts = ring.slice(0, -1).map((c) => ({ latitud: c[1], longitud: c[0] }));
    setIsDrawing(true);
    setEditingParcelId(activeParcel.id);
    setNombre(activeParcel.nombre);
    setUbicacion(activeParcel.ubicacion);
    setDescripcion(activeParcel.descripcion);
    setFuenteDem(activeParcel.fuente_dem);
    setDraftVertices(verts);
    setFormMsg(null);
  };

  const handleAddManualVertex = () => {
    const lat = Number(manualLat);
    const lon = Number(manualLon);
    const err = validateCoordinatePair(lat, lon);
    if (err) {
      setFormMsg({ type: 'error', text: err });
      return;
    }
    setDraftVertices((prev) => [...prev, { latitud: lat, longitud: lon }]);
    setManualLat('');
    setManualLon('');
    setFormMsg(null);
  };

  const handleImportCoords = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();

    if (file.name.toLowerCase().endsWith('.geojson') || file.name.toLowerCase().endsWith('.json')) {
      try {
        const parsed = JSON.parse(text);
        const geom = parsed.type === 'Feature' ? parsed.geometry : parsed.type === 'FeatureCollection' ? parsed.features?.[0]?.geometry : parsed;
        if (geom?.type === 'Polygon' && Array.isArray(geom.coordinates?.[0])) {
          const ring: [number, number][] = geom.coordinates[0];
          const verts = ring.slice(0, -1).map((c) => ({ latitud: c[1], longitud: c[0] }));
          setDraftVertices(verts);
          setIsDrawing(true);
          setFormMsg({ type: 'success', text: `Polígono importado desde ${file.name} (${verts.length} vértices).` });
          return;
        }
      } catch {
        setFormMsg({ type: 'error', text: 'El archivo GeoJSON no tiene un polígono válido.' });
        return;
      }
    }

    const res = parseCsvCoordinates(text);
    if (res.error) {
      setFormMsg({ type: 'error', text: res.error });
      return;
    }
    setDraftVertices(res.points.map((p) => ({ latitud: p.latitud, longitud: p.longitud })));
    setIsDrawing(true);
    setFormMsg({
      type: 'success',
      text: `Importadas ${res.points.length} coordenadas desde ${file.name}.`,
    });
  };

  const handleDemSelect = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setDemFileName(file.name);
    setFuenteDem('DEM propio GeoTIFF');
    setFormMsg({
      type: 'success',
      text: `Archivo DEM "${file.name}" preparado para envío al endpoint de carga cuando el backend esté conectado.`,
    });
  };

  const handleSaveParcel = () => {
    if (!nombre.trim()) {
      setFormMsg({ type: 'error', text: 'Ingresa el nombre de la parcela.' });
      return;
    }
    const built = buildPolygonFromLatLon(draftVertices);
    if (built.error || !built.poligono) {
      setFormMsg({ type: 'error', text: built.error ?? 'Polígono inválido.' });
      return;
    }

    const areaHa = computePolygonAreaHa(built.poligono);

    if (editingParcelId) {
      const target = parcels.find((p) => p.id === editingParcelId);
      if (!target) return;
      updateParcel(
        {
          ...target,
          nombre: nombre.trim(),
          ubicacion: ubicacion.trim() || target.ubicacion,
          descripcion: descripcion.trim(),
          poligono: built.poligono,
          area_ha: areaHa,
          fuente_dem: fuenteDem,
        },
        `Actualización de geometría y metadatos (${areaHa} ha, ${fuenteDem}).`
      );
      setIsDrawing(false);
      setFormMsg({ type: 'success', text: 'Parcela actualizada correctamente.' });
      return;
    }

    const nuevo: Parcel = {
      id: `parcela-${Date.now()}`,
      nombre: nombre.trim(),
      ubicacion: ubicacion.trim() || 'Ubicación registrada por usuario',
      descripcion: descripcion.trim() || 'Parcela delimitada sobre el mapa interactivo.',
      poligono: built.poligono,
      area_ha: areaHa,
      elevacion_media_msnm: 2240,
      fuente_dem: fuenteDem,
      suelo: {
        textura: 'franco',
        grupo_hidrologico: 'B',
        capacidad_infiltracion_mm_h: 18,
        permeabilidad: 'media',
        cobertura: 'cultivo_hilera',
        cultivo: 'Por definir',
        condicion_superficie: 'Sin captura detallada',
        practicas_agricolas: [],
      },
      actualizado_en: new Date().toISOString().slice(0, 10),
      historial: [
        {
          id: `h-${Date.now()}`,
          fecha: new Date().toISOString().slice(0, 16).replace('T', ' '),
          usuario: currentUser?.nombre ?? 'Usuario',
          detalle: `Creación de parcela (${areaHa} ha) con ${draftVertices.length} vértices.`,
        },
      ],
    };
    addParcel(nuevo);
    setIsDrawing(false);
    setFormMsg({ type: 'success', text: `Parcela "${nuevo.nombre}" creada (${areaHa} ha).` });
  };

  const draftPreviewArea = (() => {
    if (draftVertices.length < 3) return 0;
    const b = buildPolygonFromLatLon(draftVertices);
    return b.poligono ? computePolygonAreaHa(b.poligono) : 0;
  })();

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Gestión de Parcelas y Mapa con Polígonos (RF-01 / RF-02.1)</h2>
          <p>
            Delimita terrenos sobre imagen satelital, valida coordenadas, calcula superficie automática e importa DEM o CSV/GeoJSON.
          </p>
        </div>
        <div className="btn-group">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() =>
              downloadTextFile(
                JSON.stringify(activeParcel.poligono, null, 2),
                `${activeParcel.id}.geojson`
              )
            }
          >
            <Download size={15} />
            Exportar GeoJSON
          </button>
          {canEdit && !isDrawing && (
            <>
              <button type="button" className="btn btn-secondary" onClick={startEditActive}>
                <Edit3 size={15} />
                Editar Polígono
              </button>
              <button type="button" className="btn btn-primary" onClick={startNewPolygon}>
                <Plus size={15} />
                Nueva Parcela
              </button>
            </>
          )}
        </div>
      </div>

      {formMsg && (
        <div
          className={`alert ${formMsg.type === 'error' ? 'alert-error' : 'alert-success'}`}
          style={{ marginBottom: 16 }}
        >
          {formMsg.text}
        </div>
      )}

      <div className="grid grid-sidebar" style={{ marginBottom: 16 }}>
        <div className="card">
          {isDrawing ? (
            <div>
              <div className="card-header">
                <h3 className="card-title">
                  {editingParcelId ? 'Editar Polígono' : 'Delimitar Nueva Parcela'}
                </h3>
                <span className="badge badge-info">Haz clic en el mapa</span>
              </div>

              <div className="field">
                <label htmlFor="p-nombre">Nombre de la parcela</label>
                <input
                  id="p-nombre"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  placeholder="Ej. Lote Santa María"
                />
              </div>
              <div className="field">
                <label htmlFor="p-ubic">Ubicación / Municipio</label>
                <input
                  id="p-ubic"
                  value={ubicacion}
                  onChange={(e) => setUbicacion(e.target.value)}
                  placeholder="Ej. Querétaro, Qro."
                />
              </div>
              <div className="field">
                <label htmlFor="p-desc">Descripción</label>
                <textarea
                  id="p-desc"
                  rows={2}
                  value={descripcion}
                  onChange={(e) => setDescripcion(e.target.value)}
                />
              </div>

              <div className="field">
                <label htmlFor="p-dem">Fuente de elevación (DEM)</label>
                <select
                  id="p-dem"
                  value={fuenteDem}
                  onChange={(e) => setFuenteDem(e.target.value as Parcel['fuente_dem'])}
                >
                  <option value="Copernicus GLO-30 (~30m)">Copernicus GLO-30 (~30m automático)</option>
                  <option value="DEM propio GeoTIFF">DEM propio GeoTIFF (.tif)</option>
                  <option value="Puntos topográficos">Puntos topográficos (lat, lon, m.s.n.m.)</option>
                </select>
              </div>

              <div className="field">
                <label>Agregar coordenada manual (RF-01.1 / RF-01.8)</label>
                <div className="field-row">
                  <input
                    placeholder="Latitud (ej. 19.441)"
                    value={manualLat}
                    onChange={(e) => setManualLat(e.target.value)}
                  />
                  <input
                    placeholder="Longitud (ej. -100.435)"
                    value={manualLon}
                    onChange={(e) => setManualLon(e.target.value)}
                  />
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  style={{ marginTop: 6 }}
                  onClick={handleAddManualVertex}
                >
                  <MapPin size={13} />
                  Agregar vértice
                </button>
              </div>

              <div className="field">
                <label>Vértices ({draftVertices.length}) · Área estimada: {draftPreviewArea} ha</label>
                <div style={{ maxHeight: 130, overflowY: 'auto', fontSize: 12, border: '1px solid var(--border)', borderRadius: 6, padding: 8 }}>
                  {draftVertices.length === 0 ? (
                    <span style={{ color: 'var(--text-muted)' }}>
                      Haz clic sobre el mapa satelital o importa un CSV/GeoJSON.
                    </span>
                  ) : (
                    draftVertices.map((v, i) => (
                      <div key={i} className="mono" style={{ display: 'flex', justifyContent: 'space-between', padding: '2px 0' }}>
                        <span>#{i + 1}: {v.latitud}, {v.longitud}</span>
                        <button
                          type="button"
                          style={{ border: 0, background: 'transparent', color: 'var(--red)', cursor: 'pointer' }}
                          onClick={() => setDraftVertices((prev) => prev.filter((_, idx) => idx !== i))}
                        >
                          ×
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="btn-group" style={{ marginTop: 10 }}>
                <button type="button" className="btn btn-primary" onClick={handleSaveParcel}>
                  <Check size={15} />
                  Guardar Parcela
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setDraftVertices((prev) => prev.slice(0, -1))}
                  disabled={draftVertices.length === 0}
                >
                  <RotateCcw size={14} />
                  Deshacer vértice
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setIsDrawing(false)}
                >
                  Cancelar
                </button>
              </div>
            </div>
          ) : (
            <div>
              <div className="card-header">
                <h3 className="card-title">Parcelas Registradas ({parcels.length})</h3>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 16 }}>
                {parcels.map((p) => {
                  const selected = p.id === activeParcel.id;
                  return (
                    <div
                      key={p.id}
                      onClick={() => setActiveParcelId(p.id)}
                      style={{
                        border: `1.5px solid ${selected ? 'var(--primary)' : 'var(--border)'}`,
                        background: selected ? '#f0f9ff' : '#fff',
                        borderRadius: 8,
                        padding: 12,
                        cursor: 'pointer',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                        <strong style={{ fontSize: 13.5 }}>{p.nombre}</strong>
                        <span className="badge badge-neutral">{p.area_ha} ha</span>
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 3 }}>
                        {p.ubicacion} · {p.fuente_dem}
                      </div>
                      {canEdit && parcels.length > 1 && (
                        <div style={{ marginTop: 8, display: 'flex', justifyContent: 'flex-end' }}>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={(ev) => {
                              ev.stopPropagation();
                              deleteParcel(p.id);
                            }}
                          >
                            <Trash2 size={12} />
                            Eliminar
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div style={{ borderTop: '1px solid var(--border)', paddingTop: 14 }}>
                <div style={{ fontSize: 12.5, fontWeight: 600, marginBottom: 8 }}>
                  Importar coordenadas o DEM (RF-01.3 / RF-02.1)
                </div>
                <div className="btn-group">
                  <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
                    <FileUp size={14} />
                    CSV / GeoJSON
                    <input
                      type="file"
                      accept=".csv,.txt,.geojson,.json"
                      hidden
                      onChange={handleImportCoords}
                    />
                  </label>
                  <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
                    <Upload size={14} />
                    DEM (.tif)
                    <input type="file" accept=".tif,.tiff" hidden onChange={handleDemSelect} />
                  </label>
                </div>
                {demFileName && (
                  <div style={{ fontSize: 12, color: 'var(--green)', marginTop: 6 }}>
                    DEM seleccionado: <b>{demFileName}</b>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">
                {isDrawing ? 'Editor Interactivo de Polígono' : activeParcel.nombre}
              </h3>
              <p style={{ margin: '2px 0 0', fontSize: 12.5, color: 'var(--text-muted)' }}>
                {isDrawing
                  ? 'Haz clic en el mapa para agregar vértices o arrastra los marcadores azules.'
                  : `${activeParcel.descripcion} · Elevación media: ${activeParcel.elevacion_media_msnm} m s.n.m.`}
              </p>
            </div>
            <span className="badge badge-info">
              {isDrawing ? `${draftPreviewArea} ha (borrador)` : `${activeParcel.area_ha} ha`}
            </span>
          </div>

          <ParcelMap
            poligono={activeParcel.poligono}
            rutas={isDrawing ? undefined : terrain.rutas}
            extremos={isDrawing ? undefined : terrain.puntos_extremos}
            editable={isDrawing}
            draftVertices={draftVertices}
            onAddDraftVertex={(lat, lon) =>
              setDraftVertices((prev) => [...prev, { latitud: lat, longitud: lon }])
            }
            onMoveDraftVertex={(idx, lat, lon) =>
              setDraftVertices((prev) =>
                prev.map((v, i) => (i === idx ? { latitud: lat, longitud: lon } : v))
              )
            }
            height={470}
          />
        </div>
      </div>

      <div className="grid grid-2">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Lados y Vértices del Polígono</h3>
            <span className="badge badge-neutral">WGS84 (EPSG:4326)</span>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Lado</th>
                  <th>Longitud (m)</th>
                  <th>Punto medio (Lat, Lon)</th>
                </tr>
              </thead>
              <tbody>
                {sideMeasures.map((m, idx) => (
                  <tr key={idx}>
                    <td>Tramo {idx + 1}</td>
                    <td className="mono">{m.metros.toFixed(1)} m</td>
                    <td className="mono">
                      {m.latitud.toFixed(5)}, {m.longitud.toFixed(5)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Historial de Modificaciones (RF-03.10)</h3>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Usuario</th>
                  <th>Cambio registrado</th>
                </tr>
              </thead>
              <tbody>
                {activeParcel.historial.map((h) => (
                  <tr key={h.id}>
                    <td className="mono">{h.fecha}</td>
                    <td>{h.usuario}</td>
                    <td>{h.detalle}</td>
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
