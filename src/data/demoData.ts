import { TABLA_C, TABLA_CN, TEXTURAS, UMBRALES_DEFECTO } from './constants';
import type {
  HydroGroup,
  LandCover,
  MapVariable,
  Model3DData,
  Parcel,
  RainEvent,
  ScenarioComparisonRow,
  SimulationResult,
  SoilTexture,
  SusceptibilityThresholds,
  TerrainAnalysisResult,
  UserAccount,
} from '../types/hydro';

export const DEMO_USERS: UserAccount[] = [
  {
    id: 'usr-1',
    nombre: 'Hanna Morales (Admin)',
    email: 'admin@hydroagro.mx',
    rol: 'administrador',
    activo: true,
    parcelasAsignadas: ['parcela-demo', 'parcela-norte', 'parcela-sur'],
    ultimoAcceso: '2026-11-29 19:40',
  },
  {
    id: 'usr-2',
    nombre: 'Ing. Carlos Vega',
    email: 'tecnico@hydroagro.mx',
    rol: 'tecnico_agricola',
    activo: true,
    parcelasAsignadas: ['parcela-demo', 'parcela-norte'],
    ultimoAcceso: '2026-11-29 16:15',
  },
  {
    id: 'usr-3',
    nombre: 'Dra. Sofía Méndez',
    email: 'analista@hydroagro.mx',
    rol: 'analista_hidrologico',
    activo: true,
    parcelasAsignadas: ['parcela-demo', 'parcela-norte', 'parcela-sur'],
    ultimoAcceso: '2026-11-29 18:02',
  },
  {
    id: 'usr-4',
    nombre: 'Juan Pérez (Productor)',
    email: 'productor@hydroagro.mx',
    rol: 'productor_agricola',
    activo: true,
    parcelasAsignadas: ['parcela-demo'],
    ultimoAcceso: '2026-11-28 11:30',
  },
  {
    id: 'usr-5',
    nombre: 'Visitante Consulta',
    email: 'consulta@hydroagro.mx',
    rol: 'usuario_consulta',
    activo: true,
    parcelasAsignadas: ['parcela-demo'],
    ultimoAcceso: '2026-11-27 09:10',
  },
];

// Polígono basado en la geometría de demo/ejecutar_demo.py (UTM 14N cerca de Querétaro / Centro de México)
export const DEMO_PARCELS: Parcel[] = [
  {
    id: 'parcela-demo',
    nombre: 'Parcela El Mirador (Demo Persona B)',
    descripcion: 'Terreno agrícola experimental con cauce central, loma noroeste y depresión al sureste.',
    ubicacion: 'Centro de México (UTM 14N)',
    poligono: {
      type: 'Polygon',
      coordinates: [
        [
          [-100.43682, 19.44088],
          [-100.43453, 19.44089],
          [-100.43454, 19.44215],
          [-100.43683, 19.44214],
          [-100.43682, 19.44088],
        ],
      ],
    },
    area_ha: 3.36,
    elevacion_media_msnm: 2244.8,
    fuente_dem: 'DEM propio GeoTIFF',
    suelo: {
      textura: 'franco',
      grupo_hidrologico: 'B',
      capacidad_infiltracion_mm_h: 18,
      permeabilidad: 'media',
      cobertura: 'cultivo_hilera',
      cultivo: 'Maíz temporal',
      condicion_superficie: 'Surcos rectos en buena condición',
      practicas_agricolas: ['Labranza mínima'],
      entorno_textura: 'franco',
      entorno_cobertura: 'pastizal',
    },
    vecina_de: ['parcela-norte'],
    actualizado_en: '2026-11-28',
    historial: [
      {
        id: 'h-1',
        fecha: '2026-11-20 10:15',
        usuario: 'Ing. Carlos Vega',
        detalle: 'Registro inicial de parcela y carga de DEM GeoTIFF (2 m/celda).',
      },
      {
        id: 'h-2',
        fecha: '2026-11-28 14:40',
        usuario: 'Ing. Carlos Vega',
        detalle: 'Actualización de cultivo a Maíz temporal (cultivo_hilera, grupo B).',
      },
    ],
  },
  {
    id: 'parcela-norte',
    nombre: 'Lote Norte — Ladera Alta',
    descripcion: 'Parcela colindante aguas arriba con suelo arcilloso y escorrentía hacia El Mirador.',
    ubicacion: 'Centro de México (UTM 14N)',
    poligono: {
      type: 'Polygon',
      coordinates: [
        [
          [-100.43683, 19.44214],
          [-100.43454, 19.44215],
          [-100.43455, 19.44305],
          [-100.43684, 19.44304],
          [-100.43683, 19.44214],
        ],
      ],
    },
    area_ha: 2.4,
    elevacion_media_msnm: 2249.5,
    fuente_dem: 'Copernicus GLO-30 (~30m)',
    suelo: {
      textura: 'arcilloso',
      grupo_hidrologico: 'D',
      capacidad_infiltracion_mm_h: 4.5,
      permeabilidad: 'baja',
      cobertura: 'suelo_desnudo',
      cultivo: 'Barbecho (sin cobertura)',
      condicion_superficie: 'Suelo desnudo compactado',
      practicas_agricolas: ['Sin prácticas de conservación'],
      entorno_textura: 'franco',
      entorno_cobertura: 'cultivo_hilera',
    },
    actualizado_en: '2026-11-25',
    historial: [
      {
        id: 'h-3',
        fecha: '2026-11-25 09:00',
        usuario: 'Ing. Carlos Vega',
        detalle: 'Alta de parcela vecina aguas arriba (suelo arcilloso desnudo).',
      },
    ],
  },
  {
    id: 'parcela-sur',
    nombre: 'Parcela San Isidro — Terrazas',
    descripcion: 'Lote agrícola con terrazas al contorno y buena retención hídrica.',
    ubicacion: 'El Marqués, Querétaro',
    poligono: {
      type: 'Polygon',
      coordinates: [
        [
          [-100.4343, 19.4398],
          [-100.4319, 19.4399],
          [-100.43195, 19.4414],
          [-100.43435, 19.4413],
          [-100.4343, 19.4398],
        ],
      ],
    },
    area_ha: 4.18,
    elevacion_media_msnm: 2236.2,
    fuente_dem: 'Puntos topográficos',
    suelo: {
      textura: 'limoso',
      grupo_hidrologico: 'B',
      capacidad_infiltracion_mm_h: 12.5,
      permeabilidad: 'media',
      cobertura: 'cultivo_terrazas',
      cultivo: 'Sorgo en terrazas',
      condicion_superficie: 'Surcado al contorno con terrazas',
      practicas_agricolas: ['Terrazas de formación sucesiva', 'Surcado al contorno'],
      entorno_textura: 'limoso',
      entorno_cobertura: 'pastizal',
    },
    actualizado_en: '2026-11-22',
    historial: [
      {
        id: 'h-4',
        fecha: '2026-11-22 12:20',
        usuario: 'Dra. Sofía Méndez',
        detalle: 'Interpolación de 48 puntos topográficos (celda 2 m).',
      },
    ],
  },
];

export const DEMO_RAIN_EVENTS: RainEvent[] = [
  {
    id: 'll-1',
    parcela_id: 'parcela-demo',
    fecha_inicio: '2026-09-14T16:00',
    fecha_fin: '2026-09-14T17:00',
    precipitacion_mm: 50,
    intensidad_mm_h: 50,
    duracion_h: 1,
    intensidad_max_mm_h: 54,
    estacion: 'Estación Agro-01 (Centro)',
    latitud: 19.4415,
    longitud: -100.4357,
    origen: 'capturada por el usuario',
    tipo_dato: 'medido',
  },
  {
    id: 'll-2',
    parcela_id: 'parcela-demo',
    fecha_inicio: '2026-08-22T18:00',
    fecha_fin: '2026-08-22T20:00',
    precipitacion_mm: 90,
    intensidad_mm_h: 45,
    duracion_h: 2,
    intensidad_max_mm_h: 68,
    estacion: 'Open-Meteo ERA5',
    latitud: 19.4415,
    longitud: -100.4357,
    origen: 'Open-Meteo (reanálisis, estimado)',
    tipo_dato: 'estimado',
  },
  {
    id: 'll-3',
    parcela_id: 'parcela-demo',
    fecha_inicio: '2026-07-09T15:30',
    fecha_fin: '2026-07-09T16:30',
    precipitacion_mm: 20,
    intensidad_mm_h: 20,
    duracion_h: 1,
    intensidad_max_mm_h: 22,
    estacion: 'Estación Agro-01 (Centro)',
    latitud: 19.4415,
    longitud: -100.4357,
    origen: 'capturada por el usuario',
    tipo_dato: 'medido',
  },
  {
    id: 'll-4',
    parcela_id: 'parcela-norte',
    fecha_inicio: '2026-09-02T17:00',
    fecha_fin: '2026-09-02T18:30',
    precipitacion_mm: 64.5,
    intensidad_mm_h: 43,
    duracion_h: 1.5,
    intensidad_max_mm_h: 55,
    estacion: 'Estación Ladera Norte',
    latitud: 19.4426,
    longitud: -100.4357,
    origen: 'Importado CSV/Excel',
    tipo_dato: 'medido',
  },
  {
    id: 'll-5',
    parcela_id: 'parcela-sur',
    fecha_inicio: '2026-09-19T14:00',
    fecha_fin: '2026-09-19T15:30',
    precipitacion_mm: 38,
    intensidad_mm_h: 25.3,
    duracion_h: 1.5,
    intensidad_max_mm_h: 31,
    estacion: 'Estación San Isidro',
    latitud: 19.4406,
    longitud: -100.4331,
    origen: 'capturada por el usuario',
    tipo_dato: 'medido',
  },
];

/**
 * Construye los datos 3D sintéticos idénticos a la fórmula matemática de `demo/ejecutar_demo.py`:
 * ladera + cauce sinuoso + hondonada + loma, más capas derivadas para overlay en Plotly y Mapas.
 */
export function buildDemoModel3D(
  parcelaId = 'parcela-demo',
  precipitacionMm = 50,
  umbrales: SusceptibilityThresholds = UMBRALES_DEFECTO
): Model3DData {
  const cols = 45;
  const rows = 38;
  const stepM = 8; // 360m x 304m
  const x = Array.from({ length: cols }, (_, c) => c * stepM);
  const y = Array.from({ length: rows }, (_, r) => (rows - 1 - r) * stepM);

  const z: number[][] = [];
  const elevacion: number[][] = [];
  const pendiente: number[][] = [];
  const direccion: number[][] = [];
  const depresiones: number[][] = [];
  const acumulacion: number[][] = [];
  const erosion: number[][] = [];
  const susceptibilidad: number[][] = [];

  const shift = parcelaId === 'parcela-sur' ? -8 : parcelaId === 'parcela-norte' ? 5 : 0;

  for (let r = 0; r < rows; r++) {
    const yy = y[r];
    const zRow: number[] = [];
    const depRow: number[] = [];
    for (let c = 0; c < cols; c++) {
      const xx = x[c];
      const cauce = 3.0 * Math.min(Math.abs(xx - (180 + 30 * Math.sin(yy / 60))) / 80, 1) - 3.0;
      const hondonada = -2.2 * Math.exp(-(((xx - 260) ** 2 + (yy - 90) ** 2) / (2 * 14 ** 2)));
      const loma = 5.0 * Math.exp(-(((xx - 80) ** 2 + (yy - 220) ** 2) / (2 * 30 ** 2)));
      const val = 2240 + shift + 0.04 * yy + 0.01 * xx + cauce + hondonada + loma;
      zRow.push(Math.round(val * 100) / 100);
      const dep = Math.max(0, 1.45 * Math.exp(-(((xx - 260) ** 2 + (yy - 90) ** 2) / (2 * 14 ** 2))) - 0.12);
      depRow.push(Math.round(dep * 100) / 100);
    }
    z.push(zRow);
    elevacion.push([...zRow]);
    depresiones.push(depRow);
  }

  for (let r = 0; r < rows; r++) {
    const pendRow: number[] = [];
    const dirRow: number[] = [];
    const accRow: number[] = [];
    const eroRow: number[] = [];
    const susRow: number[] = [];
    for (let c = 0; c < cols; c++) {
      const rUp = Math.max(0, r - 1);
      const rDn = Math.min(rows - 1, r + 1);
      const cLf = Math.max(0, c - 1);
      const cRt = Math.min(cols - 1, c + 1);
      const dzDx = (z[r][cRt] - z[r][cLf]) / (2 * stepM);
      const dzDy = (z[rUp][c] - z[rDn][c]) / (2 * stepM);
      const slopePct = Math.hypot(dzDx, dzDy) * 100;
      const asp = ((Math.atan2(-dzDx, -dzDy) * 180) / Math.PI + 360) % 360;

      const xx = x[c];
      const yy = y[r];
      const distCauce = Math.abs(xx - (180 + 30 * Math.sin(yy / 60)));
      const distHondonada = Math.hypot(xx - 260, yy - 90);
      const runoffScale = Math.max(0.2, precipitacionMm / 50);
      const acc =
        (Math.exp(-distCauce / 22) * 85 * (1 + (304 - yy) / 220) +
          Math.exp(-distHondonada / 16) * 110 +
          2.5) *
        runoffScale;
      const ero = Math.max(0.4, slopePct * 2.1 * (1 + acc / 140));

      let level = 1;
      if (
        slopePct >= umbrales.alto.pendiente_min_pct ||
        acc >= umbrales.alto.acumulacion_min_m3 ||
        ero >= umbrales.alto.erosion_min_t_ha
      ) {
        level = 3;
      } else if (
        slopePct >= umbrales.medio.pendiente_min_pct ||
        acc >= umbrales.medio.acumulacion_min_m3 ||
        ero >= umbrales.medio.erosion_min_t_ha ||
        depresiones[r][c] >= 0.05
      ) {
        level = 2;
      }

      pendRow.push(Math.round(slopePct * 100) / 100);
      dirRow.push(Math.round(asp * 10) / 10);
      accRow.push(Math.round(acc * 100) / 100);
      eroRow.push(Math.round(ero * 100) / 100);
      susRow.push(level);
    }
    pendiente.push(pendRow);
    direccion.push(dirRow);
    acumulacion.push(accRow);
    erosion.push(eroRow);
    susceptibilidad.push(susRow);
  }

  return {
    x,
    y,
    z,
    color: acumulacion,
    capas: {
      elevacion,
      pendiente,
      direccion,
      acumulacion,
      depresiones,
      erosion,
      susceptibilidad,
    } as Record<MapVariable, number[][]>,
  };
}

export function buildDemoTerrainAnalysis(parcel: Parcel): TerrainAnalysisResult {
  const ring = parcel.poligono.coordinates[0];
  const lons = ring.map((p) => p[0]);
  const lats = ring.map((p) => p[1]);
  const minLon = Math.min(...lons);
  const maxLon = Math.max(...lons);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const midLon = (minLon + maxLon) / 2;
  const midLat = (minLat + maxLat) / 2;

  return {
    tipo_dato: 'estimado',
    resolucion_m: parcel.fuente_dem === 'Copernicus GLO-30 (~30m)' ? 10 : 2,
    area_ha: parcel.area_ha,
    pendiente_media_pct: parcel.id === 'parcela-sur' ? 4.85 : parcel.id === 'parcela-norte' ? 8.15 : 6.42,
    pendiente_max_pct: parcel.id === 'parcela-sur' ? 14.2 : 19.8,
    puntos_extremos: {
      mas_alto: {
        latitud: Math.round((minLat + (maxLat - minLat) * 0.82) * 1e6) / 1e6,
        longitud: Math.round((minLon + (maxLon - minLon) * 0.22) * 1e6) / 1e6,
        elevacion_msnm: Math.round((parcel.elevacion_media_msnm + 7.4) * 100) / 100,
      },
      mas_bajo: {
        latitud: Math.round((minLat + (maxLat - minLat) * 0.12) * 1e6) / 1e6,
        longitud: Math.round((minLon + (maxLon - minLon) * 0.62) * 1e6) / 1e6,
        elevacion_msnm: Math.round((parcel.elevacion_media_msnm - 4.9) * 100) / 100,
      },
    },
    rutas: {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          properties: { tipo: 'ruta_escurrimiento' },
          geometry: {
            type: 'LineString',
            coordinates: [
              [minLon + (maxLon - minLon) * 0.45, maxLat - (maxLat - minLat) * 0.05],
              [minLon + (maxLon - minLon) * 0.52, minLat + (maxLat - minLat) * 0.68],
              [midLon, midLat],
              [minLon + (maxLon - minLon) * 0.56, minLat + (maxLat - minLat) * 0.28],
              [minLon + (maxLon - minLon) * 0.6, minLat + (maxLat - minLat) * 0.04],
            ],
          },
        },
        {
          type: 'Feature',
          properties: { tipo: 'ruta_escurrimiento' },
          geometry: {
            type: 'LineString',
            coordinates: [
              [minLon + (maxLon - minLon) * 0.18, minLat + (maxLat - minLat) * 0.72],
              [minLon + (maxLon - minLon) * 0.34, minLat + (maxLat - minLat) * 0.58],
              [midLon, midLat],
            ],
          },
        },
        {
          type: 'Feature',
          properties: { tipo: 'ruta_escurrimiento' },
          geometry: {
            type: 'LineString',
            coordinates: [
              [minLon + (maxLon - minLon) * 0.84, minLat + (maxLat - minLat) * 0.62],
              [minLon + (maxLon - minLon) * 0.76, minLat + (maxLat - minLat) * 0.36],
              [minLon + (maxLon - minLon) * 0.56, minLat + (maxLat - minLat) * 0.28],
            ],
          },
        },
      ],
    },
    confluencias: [
      {
        latitud: Math.round(midLat * 1e6) / 1e6,
        longitud: Math.round(midLon * 1e6) / 1e6,
      },
      {
        latitud: Math.round((minLat + (maxLat - minLat) * 0.28) * 1e6) / 1e6,
        longitud: Math.round((minLon + (maxLon - minLon) * 0.56) * 1e6) / 1e6,
      },
    ],
    puntos_concentracion: [
      {
        latitud: Math.round((minLat + (maxLat - minLat) * 0.12) * 1e6) / 1e6,
        longitud: Math.round((minLon + (maxLon - minLon) * 0.59) * 1e6) / 1e6,
        area_aporte_m2: 14280,
      },
      {
        latitud: Math.round((minLat + (maxLat - minLat) * 0.31) * 1e6) / 1e6,
        longitud: Math.round((minLon + (maxLon - minLon) * 0.76) * 1e6) / 1e6,
        area_aporte_m2: 5640,
      },
    ],
  };
}

function getHydroGroup(textura: SoilTexture, explicit?: HydroGroup): HydroGroup {
  return explicit ?? TEXTURAS[textura].grupoDefecto;
}

function getCn(cobertura: LandCover, grupo: HydroGroup): number {
  const idx = ['A', 'B', 'C', 'D'].indexOf(grupo);
  return TABLA_CN[cobertura][idx >= 0 ? idx : 1];
}

function getC(cobertura: LandCover, textura: SoilTexture, pendientePct: number): number {
  const clase =
    cobertura === 'bosque' ? 'bosque' : cobertura === 'pastizal' || cobertura === 'pradera' ? 'pastizal' : 'cultivo';
  const fila = pendientePct <= 5 ? 0 : pendientePct <= 10 ? 1 : 2;
  const col = textura === 'arenoso' ? 0 : textura === 'arcilloso' ? 2 : 1;
  return TABLA_C[clase][fila][col];
}

function scsCnMm(pMm: number, cn: number): number {
  const s = 25400 / cn - 254;
  const ia = 0.2 * s;
  return pMm > ia ? (pMm - ia) ** 2 / (pMm + 0.8 * s) : 0;
}

/**
 * Simulación de vista previa local usando exactamente las fórmulas de Persona B
 * (escurrimiento.py, erosion.py, riesgo.py) para que el frontend sea interactivo en Modo Demo.
 */
export function runDemoSimulationPreview(params: {
  parcel: Parcel;
  lluvia: {
    precipitacion_mm: number;
    duracion_h: number;
    intensidad_max_mm_h?: number;
    origen?: string;
    fecha?: string | null;
  };
  lluviaAnualMm?: number | null;
  umbrales?: SusceptibilityThresholds;
  incluirVecinas?: boolean;
}): SimulationResult {
  const { parcel, lluvia } = params;
  const p = Math.max(0.1, lluvia.precipitacion_mm);
  const d = Math.max(0.1, lluvia.duracion_h);
  const i = p / d;
  const iMax = lluvia.intensidad_max_mm_h ?? i;
  const analisis = buildDemoTerrainAnalysis(parcel);

  const grupo = getHydroGroup(parcel.suelo.textura, parcel.suelo.grupo_hidrologico);
  const cn = getCn(parcel.suelo.cobertura, grupo);
  const qMm = scsCnMm(p, cn);
  const infMm = Math.max(0, p - qMm);
  const volM3 = (qMm / 1000) * parcel.area_ha * 10000;

  const c = getC(parcel.suelo.cobertura, parcel.suelo.textura, analisis.pendiente_media_pct);
  const tcRaw = 0.0195 * Math.pow(240, 0.77) * Math.pow(Math.max(analisis.pendiente_media_pct / 100, 0.001), -0.385);
  const tc = Math.max(10, tcRaw);
  const gastoPico = 0.00278 * c * iMax * parcel.area_ha;

  const advertencias: string[] = [];
  if (tcRaw < 10) {
    advertencias.push(
      `Tiempo de concentración calculado de ${tcRaw.toFixed(0)} min; para el método racional se toma un mínimo de 10 min.`
    );
  }
  if (d * 60 < tc) {
    advertencias.push(
      `La lluvia (${(d * 60).toFixed(0)} min) dura menos que el tiempo de concentración (${tc.toFixed(0)} min): el gasto pico puede estar sobrestimado.`
    );
  }
  if (!params.lluviaAnualMm) {
    advertencias.push('Sin lluvia media anual: no se estimó la erosión RUSLE.');
  }

  const ring = parcel.poligono.coordinates[0];
  const minLon = Math.min(...ring.map((pt) => pt[0]));
  const maxLon = Math.max(...ring.map((pt) => pt[0]));
  const minLat = Math.min(...ring.map((pt) => pt[1]));
  const maxLat = Math.max(...ring.map((pt) => pt[1]));

  const entradaVecina = params.incluirVecinas ? Math.round(volM3 * 0.42 * 10) / 10 : 0;
  if (entradaVecina > 0) {
    advertencias.push(
      `Entran cerca de ${entradaVecina.toFixed(0)} m³ desde terrenos vecinos. El volumen SCS-CN y el gasto pico solo consideran la lluvia sobre la parcela.`
    );
  }

  const erosionFactor = params.lluviaAnualMm
    ? (params.lluviaAnualMm / 700) *
      (parcel.suelo.textura === 'limoso' ? 1.25 : parcel.suelo.textura === 'arenoso' ? 0.15 : 1.0) *
      (parcel.suelo.cobertura === 'suelo_desnudo'
        ? 2.2
        : parcel.suelo.cobertura === 'bosque'
        ? 0.02
        : parcel.suelo.cobertura === 'cultivo_terrazas'
        ? 0.45
        : 1.0)
    : null;

  const model = buildDemoModel3D(parcel.id, p, params.umbrales ?? UMBRALES_DEFECTO);
  const susGrid = model.capas!.susceptibilidad;
  let c1 = 0;
  let c2 = 0;
  let c3 = 0;
  for (const row of susGrid) {
    for (const v of row) {
      if (v === 3) c3++;
      else if (v === 2) c2++;
      else c1++;
    }
  }
  const totalC = c1 + c2 + c3 || 1;
  const pct1 = Math.round((c1 / totalC) * 1000) / 10;
  const pct2 = Math.round((c2 / totalC) * 1000) / 10;
  const pct3 = Math.round((100 - pct1 - pct2) * 10) / 10;

  const aguaRecibida = Math.round((115 + volM3 * 0.36) * 10) / 10;
  const capacidadDepresion = 168.5;

  return {
    id: `sim-${Date.now()}`,
    parcela_id: parcel.id,
    fecha_simulacion: new Date().toISOString().slice(0, 16).replace('T', ' '),
    tipo_dato: 'estimado',
    lluvia: {
      precipitacion_mm: Math.round(p * 100) / 100,
      intensidad_mm_h: Math.round(i * 100) / 100,
      duracion_h: Math.round(d * 1000) / 1000,
      intensidad_max_mm_h: Math.round(iMax * 100) / 100,
      origen: lluvia.origen ?? 'capturada por el usuario',
      fecha: lluvia.fecha ?? null,
    },
    erosion:
      erosionFactor !== null && params.lluviaAnualMm
        ? {
            metodo: 'RUSLE',
            lluvia_anual_mm: params.lluviaAnualMm,
            media_t_ha_anio: Math.round(11.4 * erosionFactor * 100) / 100,
            maxima_t_ha_anio: Math.round(42.8 * erosionFactor * 100) / 100,
          }
        : null,
    parametros: {
      umbrales: params.umbrales ?? UMBRALES_DEFECTO,
      grupo_hidrologico: grupo,
      cn,
      c,
      humedad_antecedente: 'II (media)',
      tc_min: Math.round(tc * 10) / 10,
    },
    scs_cn: {
      escurrimiento_mm: Math.round(qMm * 100) / 100,
      infiltracion_mm: Math.round(infMm * 100) / 100,
      volumen_m3: Math.round(volM3 * 10) / 10,
    },
    racional: {
      gasto_pico_m3_s: Math.round(gastoPico * 10000) / 10000,
    },
    area_acumulacion_ha: Math.round(parcel.area_ha * Math.min(0.45, 0.08 + qMm / 120) * 1000) / 1000,
    rutas: analisis.rutas,
    puntos_concentracion: analisis.puntos_concentracion.map((pt, idx) => ({
      latitud: pt.latitud,
      longitud: pt.longitud,
      volumen_m3: Math.round(volM3 * (idx === 0 ? 0.58 : 0.24) * 10) / 10,
    })),
    susceptibilidad: {
      bajo: {
        hectareas: Math.round((parcel.area_ha * pct1) / 100 * 1000) / 1000,
        porcentaje: pct1,
      },
      medio: {
        hectareas: Math.round((parcel.area_ha * pct2) / 100 * 1000) / 1000,
        porcentaje: pct2,
      },
      alto: {
        hectareas: Math.round((parcel.area_ha * pct3) / 100 * 1000) / 1000,
        porcentaje: pct3,
      },
    },
    desbordamientos: [
      {
        latitud: Math.round((minLat + (maxLat - minLat) * 0.31) * 1e6) / 1e6,
        longitud: Math.round((minLon + (maxLon - minLon) * 0.76) * 1e6) / 1e6,
        area_m2: 412.0,
        profundidad_max_m: 1.45,
        capacidad_m3: capacidadDepresion,
        agua_recibida_m3: aguaRecibida,
        se_desborda: aguaRecibida > capacidadDepresion,
      },
    ],
    flujo_entre_parcelas: params.incluirVecinas
      ? [
          { desde: 'parcela_norte', hacia: 'parcela', volumen_m3: entradaVecina },
          { desde: 'parcela', hacia: 'exterior', volumen_m3: Math.round(volM3 * 0.88 * 10) / 10 },
        ]
      : [{ desde: 'parcela', hacia: 'exterior', volumen_m3: Math.round(volM3 * 0.91 * 10) / 10 }],
    advertencias,
  };
}

export function buildDemoScenarioComparison(
  parcel: Parcel,
  escenarios: Array<{ nombre: string; precipitacion_mm: number; duracion_h: number }>,
  lluviaAnualMm = 700
): ScenarioComparisonRow[] {
  return escenarios.map((esc) => {
    const sim = runDemoSimulationPreview({
      parcel,
      lluvia: {
        precipitacion_mm: esc.precipitacion_mm,
        duracion_h: esc.duracion_h,
        origen: 'escenario comparativo',
      },
      lluviaAnualMm,
      incluirVecinas: false,
    });
    return {
      escenario: esc.nombre,
      ...sim.lluvia,
      ...sim.scs_cn,
      ...sim.racional,
      area_acumulacion_ha: sim.area_acumulacion_ha,
      area_riesgo_alto_ha: sim.susceptibilidad.alto.hectareas,
      numero_tramos_ruta: sim.rutas.features.length,
      depresiones_desbordadas: sim.desbordamientos.filter((d) => d.se_desborda).length,
    };
  });
}
