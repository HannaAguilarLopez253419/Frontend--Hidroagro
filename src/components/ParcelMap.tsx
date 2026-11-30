import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useEffect, useRef } from 'react';
import type {
  GeoJsonFeatureCollection,
  GeoJsonPolygon,
  LatLonPoint,
  OverflowPoint,
  Parcel,
} from '../types/hydro';
import { computeSideMeasures } from '../utils/geo';

interface ParcelMapProps {
  poligono?: GeoJsonPolygon;
  neighborParcels?: Parcel[];
  rutas?: GeoJsonFeatureCollection;
  confluencias?: LatLonPoint[];
  concentracion?: LatLonPoint[];
  extremos?: { mas_alto: LatLonPoint; mas_bajo: LatLonPoint };
  desbordamientos?: OverflowPoint[];
  editable?: boolean;
  draftVertices?: Array<{ latitud: number; longitud: number }>;
  onAddDraftVertex?: (lat: number, lon: number) => void;
  onMoveDraftVertex?: (index: number, lat: number, lon: number) => void;
  showSideMeasures?: boolean;
  height?: number;
}

export function ParcelMap({
  poligono,
  neighborParcels = [],
  rutas,
  confluencias = [],
  concentracion = [],
  extremos,
  desbordamientos = [],
  editable = false,
  draftVertices = [],
  onAddDraftVertex,
  onMoveDraftVertex,
  showSideMeasures = true,
  height = 460,
}: ParcelMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const overlayRef = useRef<L.LayerGroup | null>(null);
  const lastFittedKeyRef = useRef<string>('');

  const addVertexRef = useRef(onAddDraftVertex);
  const moveVertexRef = useRef(onMoveDraftVertex);
  const editableRef = useRef(editable);

  useEffect(() => {
    addVertexRef.current = onAddDraftVertex;
    moveVertexRef.current = onMoveDraftVertex;
    editableRef.current = editable;
  }, [onAddDraftVertex, onMoveDraftVertex, editable]);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [19.4415, -100.4357],
      zoom: 16,
      maxZoom: 21,
    });

    const satelite = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      {
        maxNativeZoom: 18,
        maxZoom: 21,
        attribution: 'Imagen &copy; Esri y colaboradores',
      }
    ).addTo(map);

    const topo = L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', {
      maxNativeZoom: 17,
      maxZoom: 21,
      attribution: '&copy; OpenStreetMap, OpenTopoMap',
    });

    const osm = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxNativeZoom: 19,
      maxZoom: 21,
      attribution: '&copy; OpenStreetMap',
    });

    L.control
      .layers(
        {
          Satélite: satelite,
          Topográfico: topo,
          Callejero: osm,
        },
        undefined,
        { collapsed: false }
      )
      .addTo(map);

    L.control.scale({ imperial: false, maxWidth: 160 }).addTo(map);

    const overlay = L.layerGroup().addTo(map);
    mapRef.current = map;
    overlayRef.current = overlay;

    map.on('click', (e: L.LeafletMouseEvent) => {
      if (editableRef.current && addVertexRef.current) {
        addVertexRef.current(
          Math.round(e.latlng.lat * 1e6) / 1e6,
          Math.round(e.latlng.lng * 1e6) / 1e6
        );
      }
    });

    return () => {
      map.remove();
      mapRef.current = null;
      overlayRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const overlay = overlayRef.current;
    if (!map || !overlay) return;

    overlay.clearLayers();

    // Parcelas vecinas
    for (const vecina of neighborParcels) {
      L.geoJSON(vecina.poligono as GeoJSON.GeoJsonObject, {
        style: {
          color: '#f59e0b',
          weight: 2,
          dashArray: '6 4',
          fillColor: '#fbbf24',
          fillOpacity: 0.14,
        },
      })
        .bindPopup(`<b>Vecina: ${vecina.nombre}</b><br>${vecina.area_ha} ha`)
        .addTo(overlay);
    }

    // Polígono principal o borrador
    let activeBounds: L.LatLngBounds | null = null;
    if (editable && draftVertices.length > 0) {
      const latlngs = draftVertices.map((v) => [v.latitud, v.longitud] as [number, number]);
      if (latlngs.length >= 3) {
        const poly = L.polygon(latlngs, {
          color: '#38bdf8',
          weight: 3,
          fillColor: '#0ea5e9',
          fillOpacity: 0.22,
        }).addTo(overlay);
        activeBounds = poly.getBounds();
      } else if (latlngs.length === 2) {
        L.polyline(latlngs, { color: '#38bdf8', weight: 3 }).addTo(overlay);
      }

      draftVertices.forEach((v, idx) => {
        const marker = L.marker([v.latitud, v.longitud], {
          draggable: true,
          icon: L.divIcon({
            className: 'custom-vertex-pin',
            html: `<div style="width:18px;height:18px;border-radius:50%;background:#0ea5e9;border:2px solid #fff;color:#fff;font-size:10px;font-weight:700;display:grid;place-items:center;box-shadow:0 1px 4px rgba(0,0,0,.4)">${
              idx + 1
            }</div>`,
            iconSize: [18, 18],
            iconAnchor: [9, 9],
          }),
        }).addTo(overlay);

        marker.on('dragend', () => {
          const pos = marker.getLatLng();
          if (moveVertexRef.current) {
            moveVertexRef.current(
              idx,
              Math.round(pos.lat * 1e6) / 1e6,
              Math.round(pos.lng * 1e6) / 1e6
            );
          }
        });
      });
    } else if (poligono) {
      const polyLayer = L.geoJSON(poligono as GeoJSON.GeoJsonObject, {
        style: {
          color: '#ffffff',
          weight: 3,
          fillColor: '#10b981',
          fillOpacity: 0.16,
        },
      }).addTo(overlay);
      activeBounds = polyLayer.getBounds();

      if (showSideMeasures) {
        const sides = computeSideMeasures(poligono);
        sides.forEach((s) => {
          L.tooltip({
            permanent: true,
            direction: 'center',
            className: 'leaflet-side-label',
          })
            .setLatLng([s.latitud, s.longitud])
            .setContent(`${s.metros.toFixed(0)} m`)
            .addTo(overlay);
        });
      }
    }

    // Rutas de escurrimiento D8 (GeoJSON de Persona B)
    if (rutas && rutas.features.length > 0) {
      L.geoJSON(rutas as GeoJSON.GeoJsonObject, {
        style: {
          color: '#00d2ff',
          weight: 3.5,
          opacity: 0.92,
        },
      })
        .bindPopup('Ruta natural de escurrimiento (D8, estimado)')
        .addTo(overlay);
    }

    // Confluencias
    confluencias.forEach((pt, idx) => {
      L.circleMarker([pt.latitud, pt.longitud], {
        radius: 6,
        color: '#ffffff',
        weight: 2,
        fillColor: '#7c3aed',
        fillOpacity: 0.95,
      })
        .bindPopup(`<b>Confluencia #${idx + 1}</b><br>${pt.latitud}, ${pt.longitud}`)
        .addTo(overlay);
    });

    // Puntos de concentración
    concentracion.forEach((pt, idx) => {
      L.circleMarker([pt.latitud, pt.longitud], {
        radius: 7,
        color: '#ffffff',
        weight: 2,
        fillColor: '#0284c7',
        fillOpacity: 0.95,
      })
        .bindPopup(
          `<b>Punto de concentración #${idx + 1}</b><br>` +
            (pt.volumen_m3 !== undefined ? `Volumen: ${pt.volumen_m3} m³` : `Área aporte: ${pt.area_aporte_m2} m²`)
        )
        .addTo(overlay);
    });

    // Puntos extremos (alto y bajo)
    if (extremos) {
      L.circleMarker([extremos.mas_alto.latitud, extremos.mas_alto.longitud], {
        radius: 7,
        color: '#fff',
        weight: 2,
        fillColor: '#ea580c',
        fillOpacity: 1,
      })
        .bindPopup(`<b>Punto más alto</b><br>${extremos.mas_alto.elevacion_msnm ?? '-'} m s.n.m.`)
        .addTo(overlay);

      L.circleMarker([extremos.mas_bajo.latitud, extremos.mas_bajo.longitud], {
        radius: 7,
        color: '#fff',
        weight: 2,
        fillColor: '#0d9488',
        fillOpacity: 1,
      })
        .bindPopup(`<b>Punto más bajo</b><br>${extremos.mas_bajo.elevacion_msnm ?? '-'} m s.n.m.`)
        .addTo(overlay);
    }

    // Puntos de desbordamiento
    desbordamientos.forEach((d, idx) => {
      L.circleMarker([d.latitud, d.longitud], {
        radius: 8,
        color: '#fff',
        weight: 2,
        fillColor: d.se_desborda ? '#dc2626' : '#f59e0b',
        fillOpacity: 0.95,
      })
        .bindPopup(
          `<b>Depresión #${idx + 1} (${d.se_desborda ? 'SE DESBORDA' : 'Contenida'})</b><br>` +
            `Capacidad: ${d.capacidad_m3} m³<br>Agua recibida: ${d.agua_recibida_m3} m³<br>` +
            `Profundidad máx: ${d.profundidad_max_m} m`
        )
        .addTo(overlay);
    });

    const fitKey = poligono ? JSON.stringify(poligono.coordinates[0]?.slice(0, 3)) : '';
    if (activeBounds && activeBounds.isValid() && !editable && fitKey !== lastFittedKeyRef.current) {
      lastFittedKeyRef.current = fitKey;
      map.fitBounds(activeBounds.pad(0.45));
    }
  }, [
    poligono,
    neighborParcels,
    rutas,
    confluencias,
    concentracion,
    extremos,
    desbordamientos,
    editable,
    draftVertices,
    showSideMeasures,
  ]);

  return <div ref={containerRef} className="map-container" style={{ height }} />;
}
