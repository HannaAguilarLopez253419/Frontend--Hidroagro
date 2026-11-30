import type { GeoJsonPolygon, ParcelSideMeasure } from '../types/hydro';

const EARTH_RADIUS_M = 6371000;

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

/** Distancia aproximada en metros entre dos puntos [lon, lat] (Haversine). */
export function haversineMeters(a: [number, number], b: [number, number]): number {
  const [lon1, lat1] = a;
  const [lon2, lat2] = b;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const sinLat = Math.sin(dLat / 2);
  const sinLon = Math.sin(dLon / 2);
  const h =
    sinLat * sinLat + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * sinLon * sinLon;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Medidas de cada lado del polígono (equivalente frontend a mapa_web.py -> medidas). */
export function computeSideMeasures(poligono: GeoJsonPolygon): ParcelSideMeasure[] {
  const ring = poligono.coordinates[0] ?? [];
  if (ring.length < 2) return [];
  const measures: ParcelSideMeasure[] = [];
  for (let i = 0; i < ring.length - 1; i++) {
    const a = ring[i];
    const b = ring[i + 1];
    measures.push({
      metros: Math.round(haversineMeters(a, b) * 10) / 10,
      longitud: (a[0] + b[0]) / 2,
      latitud: (a[1] + b[1]) / 2,
    });
  }
  return measures;
}

/** Superficie geodésica aproximada en hectáreas (RF-01.7). */
export function computePolygonAreaHa(poligono: GeoJsonPolygon): number {
  const ring = poligono.coordinates[0] ?? [];
  if (ring.length < 4) return 0;
  let areaRad = 0;
  for (let i = 0; i < ring.length - 1; i++) {
    const [lon1, lat1] = ring[i];
    const [lon2, lat2] = ring[i + 1];
    areaRad += toRad(lon2 - lon1) * (2 + Math.sin(toRad(lat1)) + Math.sin(toRad(lat2)));
  }
  const areaM2 = Math.abs((areaRad * EARTH_RADIUS_M * EARTH_RADIUS_M) / 2);
  return Math.round((areaM2 / 10000) * 1000) / 1000;
}

export function polygonCentroid(poligono: GeoJsonPolygon): [number, number] {
  const ring = poligono.coordinates[0] ?? [];
  if (ring.length === 0) return [20.5888, -100.3899];
  const pts = ring.slice(0, -1);
  if (pts.length === 0) return [ring[0][1], ring[0][0]];
  const lon = pts.reduce((acc, p) => acc + p[0], 0) / pts.length;
  const lat = pts.reduce((acc, p) => acc + p[1], 0) / pts.length;
  return [lat, lon];
}

export function validateCoordinatePair(lat: number, lon: number): string | null {
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    return 'Las coordenadas deben ser valores numéricos.';
  }
  if (lat < -90 || lat > 90) {
    return `Latitud ${lat} fuera de rango (-90 a 90).`;
  }
  if (lon < -180 || lon > 180) {
    return `Longitud ${lon} fuera de rango (-180 a 180).`;
  }
  return null;
}

export function buildPolygonFromLatLon(
  points: Array<{ latitud: number; longitud: number }>
): { poligono?: GeoJsonPolygon; error?: string } {
  if (points.length < 3) {
    return { error: 'Se necesitan al menos 3 vértices para delimitar una parcela.' };
  }
  for (const p of points) {
    const err = validateCoordinatePair(p.latitud, p.longitud);
    if (err) return { error: err };
  }
  const ring: [number, number][] = points.map((p) => [
    Math.round(p.longitud * 1e6) / 1e6,
    Math.round(p.latitud * 1e6) / 1e6,
  ]);
  const first = ring[0];
  const last = ring[ring.length - 1];
  if (first[0] !== last[0] || first[1] !== last[1]) {
    ring.push([first[0], first[1]]);
  }
  const poligono: GeoJsonPolygon = { type: 'Polygon', coordinates: [ring] };
  if (computePolygonAreaHa(poligono) <= 0) {
    return { error: 'El polígono no tiene área válida. Revisa el orden de los vértices.' };
  }
  return { poligono };
}

export function parseCsvCoordinates(
  text: string
): { points: Array<{ latitud: number; longitud: number; elevacion_msnm?: number }>; error?: string } {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return { points: [], error: 'El archivo está vacío.' };

  const points: Array<{ latitud: number; longitud: number; elevacion_msnm?: number }> = [];
  for (let i = 0; i < lines.length; i++) {
    const parts = lines[i].split(/[,;\t]/).map((s) => s.trim());
    const lat = Number(parts[0]);
    const lon = Number(parts[1]);
    if (i === 0 && (Number.isNaN(lat) || Number.isNaN(lon))) {
      // Encabezado CSV
      continue;
    }
    const err = validateCoordinatePair(lat, lon);
    if (err) {
      return { points: [], error: `Línea ${i + 1}: ${err}` };
    }
    const elev = parts[2] !== undefined && parts[2] !== '' ? Number(parts[2]) : undefined;
    points.push({
      latitud: lat,
      longitud: lon,
      ...(elev !== undefined && Number.isFinite(elev) ? { elevacion_msnm: elev } : {}),
    });
  }
  if (points.length < 3) {
    return { points: [], error: 'Se requieren al menos 3 coordenadas válidas en el archivo.' };
  }
  return { points };
}
