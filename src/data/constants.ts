import type {
  HydroGroup,
  LandCover,
  MapVariable,
  SoilTexture,
  SusceptibilityThresholds,
  UserRole,
} from '../types/hydro';

export const TEXTURAS: Record<
  SoilTexture,
  { label: string; descripcion: string; grupoDefecto: HydroGroup; infiltracionTipica: number }
> = {
  arenoso: {
    label: 'Arenoso',
    descripcion: 'Suelto, drenaje rápido (no forma bola)',
    grupoDefecto: 'A',
    infiltracionTipica: 35,
  },
  franco: {
    label: 'Franco',
    descripcion: 'Equilibrio arena-limo-arcilla (intermedio)',
    grupoDefecto: 'B',
    infiltracionTipica: 18,
  },
  limoso: {
    label: 'Limoso',
    descripcion: 'Suave al tacto, permeabilidad moderada',
    grupoDefecto: 'B',
    infiltracionTipica: 12,
  },
  arcilloso: {
    label: 'Arcilloso',
    descripcion: 'Pegajoso, baja permeabilidad y alto escurrimiento',
    grupoDefecto: 'D',
    infiltracionTipica: 4,
  },
};

export const COBERTURAS: Record<LandCover, { label: string; detalle: string }> = {
  suelo_desnudo: { label: 'Suelo desnudo', detalle: 'Tierra descubierta, sin cultivo ni vegetación' },
  cultivo_hilera: { label: 'Cultivo en hilera', detalle: 'Surco recto (ej. maíz, frijol, sorgo)' },
  cultivo_contorno: { label: 'Cultivo al contorno', detalle: 'Surcado siguiendo curvas de nivel' },
  cultivo_terrazas: { label: 'Cultivo en terrazas', detalle: 'Contorno con terrazas de conservación' },
  grano_pequeno: { label: 'Grano pequeño', detalle: 'Trigo, cebada, avena o similar' },
  pastizal: { label: 'Pastizal', detalle: 'Cobertura herbácea en buena condición' },
  pradera: { label: 'Pradera', detalle: 'Cobertura vegetal densa y continua' },
  bosque: { label: 'Bosque / Arbolado', detalle: 'Cobertura arbórea con hojarasca' },
};

// Exacto de hidrologia/escurrimiento.py (USDA TR-55, AMC II)
export const TABLA_CN: Record<LandCover, [number, number, number, number]> = {
  suelo_desnudo: [77, 86, 91, 94],
  cultivo_hilera: [67, 78, 85, 89],
  cultivo_contorno: [65, 75, 82, 86],
  cultivo_terrazas: [62, 71, 78, 81],
  grano_pequeno: [63, 75, 83, 87],
  pastizal: [39, 61, 74, 80],
  pradera: [30, 58, 71, 78],
  bosque: [30, 55, 70, 77],
};

// Exacto de hidrologia/escurrimiento.py (FAO Cuadro 13)
export const TABLA_C = {
  bosque: [
    [0.1, 0.3, 0.4],
    [0.25, 0.35, 0.5],
    [0.3, 0.5, 0.6],
  ],
  pastizal: [
    [0.1, 0.3, 0.4],
    [0.16, 0.36, 0.55],
    [0.22, 0.42, 0.6],
  ],
  cultivo: [
    [0.3, 0.5, 0.6],
    [0.4, 0.6, 0.7],
    [0.52, 0.72, 0.82],
  ],
};

// Exacto de hidrologia/riesgo.py
export const UMBRALES_DEFECTO: SusceptibilityThresholds = {
  medio: { pendiente_min_pct: 10.0, acumulacion_min_m3: 10.0, erosion_min_t_ha: 10.0 },
  alto: { pendiente_min_pct: 15.0, acumulacion_min_m3: 50.0, erosion_min_t_ha: 50.0 },
};

// Exacto de hidrologia/mapas.py
export const VARIABLES_MAPA: Record<
  MapVariable,
  { titulo: string; unidad: string; descripcion: string; escala: string[] }
> = {
  elevacion: {
    titulo: 'Elevación del terreno',
    unidad: 'm s.n.m.',
    descripcion: 'Altitud sobre el nivel del mar proveniente del DEM (UTM).',
    escala: ['#1b5e20', '#8bc34a', '#fdd835', '#ef6c00', '#6d4c41'],
  },
  pendiente: {
    titulo: 'Pendiente del terreno',
    unidad: '%',
    descripcion: 'Calculada con ventana 3×3 (método de Horn).',
    escala: ['#ffffb2', '#fecc5c', '#fd8d3c', '#f03b20', '#bd0026'],
  },
  direccion: {
    titulo: 'Dirección de flujo / aspecto',
    unidad: '° desde Norte',
    descripcion: 'Orientación de mayor descenso topográfico (D8).',
    escala: ['#264653', '#2a9d8f', '#e9c46a', '#f4a261', '#e76f51'],
  },
  acumulacion: {
    titulo: 'Agua acumulada',
    unidad: 'm³',
    descripcion: 'Volumen de escurrimiento acumulado aguas abajo.',
    escala: ['#eff3ff', '#bdd7e7', '#6baed6', '#3182bd', '#08519c'],
  },
  depresiones: {
    titulo: 'Profundidad de depresiones',
    unidad: 'm',
    descripcion: 'Zonas bajas donde se estanca el agua (Priority-Flood).',
    escala: ['#f7fcfd', '#bfd3e6', '#8c96c6', '#8856a7', '#810f7c'],
  },
  erosion: {
    titulo: 'Erosión hídrica potencial (RUSLE)',
    unidad: 't/ha/año',
    descripcion: 'Pérdida de suelo potencial A = R · K · LS · C · P.',
    escala: ['#fef0d9', '#fdcc8a', '#fc8d59', '#e34a33', '#b30000'],
  },
  susceptibilidad: {
    titulo: 'Susceptibilidad a inundación / erosión',
    unidad: 'Nivel',
    descripcion: 'Clasificación combinada (Bajo, Medio, Alto) según umbrales.',
    escala: ['#4caf50', '#ffc107', '#e53935'],
  },
};

export const ESCENARIOS_DEFECTO = [
  { nombre: 'Baja intensidad', clave: 'baja', precipitacion_mm: 20, duracion_h: 1 },
  { nombre: 'Media intensidad', clave: 'media', precipitacion_mm: 50, duracion_h: 1 },
  { nombre: 'Alta intensidad', clave: 'alta', precipitacion_mm: 90, duracion_h: 1 },
];

export const ROLES_INFO: Record<
  UserRole,
  {
    label: string;
    descripcion: string;
    puedeEditarParcelas: boolean;
    puedeEditarCampo: boolean;
    puedeSimular: boolean;
    puedeAdmin: boolean;
  }
> = {
  administrador: {
    label: 'Administrador',
    descripcion: 'Gestiona usuarios, parcelas agrícolas, configuración y permisos.',
    puedeEditarParcelas: true,
    puedeEditarCampo: true,
    puedeSimular: true,
    puedeAdmin: true,
  },
  tecnico_agricola: {
    label: 'Técnico agrícola',
    descripcion: 'Registra información de terrenos, suelo, cultivos y precipitación.',
    puedeEditarParcelas: true,
    puedeEditarCampo: true,
    puedeSimular: false,
    puedeAdmin: false,
  },
  analista_hidrologico: {
    label: 'Analista hidrológico',
    descripcion: 'Procesa información topográfica, ejecuta simulaciones y genera mapas.',
    puedeEditarParcelas: false,
    puedeEditarCampo: true,
    puedeSimular: true,
    puedeAdmin: false,
  },
  productor_agricola: {
    label: 'Productor agrícola',
    descripcion: 'Consulta análisis de sus terrenos, zonas problemáticas y reportes.',
    puedeEditarParcelas: false,
    puedeEditarCampo: false,
    puedeSimular: false,
    puedeAdmin: false,
  },
  usuario_consulta: {
    label: 'Usuario de consulta',
    descripcion: 'Visualiza mapas, indicadores, resultados de simulaciones y reportes.',
    puedeEditarParcelas: false,
    puedeEditarCampo: false,
    puedeSimular: false,
    puedeAdmin: false,
  },
};
