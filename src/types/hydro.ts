export type UserRole =
  | 'administrador'
  | 'tecnico_agricola'
  | 'analista_hidrologico'
  | 'productor_agricola'
  | 'usuario_consulta';

export interface UserAccount {
  id: string;
  nombre: string;
  email: string;
  rol: UserRole;
  activo: boolean;
  parcelasAsignadas: string[];
  ultimoAcceso: string;
}

export type SoilTexture = 'arenoso' | 'franco' | 'limoso' | 'arcilloso';

export type LandCover =
  | 'suelo_desnudo'
  | 'cultivo_hilera'
  | 'cultivo_contorno'
  | 'cultivo_terrazas'
  | 'grano_pequeno'
  | 'pastizal'
  | 'pradera'
  | 'bosque';

export type HydroGroup = 'A' | 'B' | 'C' | 'D';

export type MapVariable =
  | 'elevacion'
  | 'pendiente'
  | 'direccion'
  | 'acumulacion'
  | 'depresiones'
  | 'erosion'
  | 'susceptibilidad';

export interface GeoJsonPolygon {
  type: 'Polygon';
  coordinates: [number, number][][]; // [lon, lat]
}

export interface GeoJsonLineFeature {
  type: 'Feature';
  properties: {
    tipo: string;
  };
  geometry: {
    type: 'LineString';
    coordinates: [number, number][];
  };
}

export interface GeoJsonFeatureCollection {
  type: 'FeatureCollection';
  features: GeoJsonLineFeature[];
}

export interface LatLonPoint {
  latitud: number;
  longitud: number;
  elevacion_msnm?: number;
  area_aporte_m2?: number;
  volumen_m3?: number;
}

export interface ParcelSideMeasure {
  metros: number;
  latitud: number;
  longitud: number;
}

export interface SoilProfile {
  textura: SoilTexture;
  grupo_hidrologico?: HydroGroup;
  capacidad_infiltracion_mm_h: number;
  permeabilidad: 'alta' | 'media' | 'baja' | 'muy_baja';
  cobertura: LandCover;
  cultivo: string;
  condicion_superficie: string;
  practicas_agricolas: string[];
  entorno_textura?: SoilTexture;
  entorno_cobertura?: LandCover;
}

export interface ParcelChangeLog {
  id: string;
  fecha: string;
  usuario: string;
  detalle: string;
}

export interface Parcel {
  id: string;
  nombre: string;
  descripcion: string;
  ubicacion: string;
  poligono: GeoJsonPolygon;
  area_ha: number;
  elevacion_media_msnm: number;
  fuente_dem: 'Copernicus GLO-30 (~30m)' | 'DEM propio GeoTIFF' | 'Puntos topográficos';
  suelo: SoilProfile;
  historial: ParcelChangeLog[];
  vecina_de?: string[];
  actualizado_en: string;
}

export interface RainEvent {
  id: string;
  parcela_id: string;
  fecha_inicio: string;
  fecha_fin: string;
  precipitacion_mm: number;
  intensidad_mm_h: number;
  duracion_h: number;
  intensidad_max_mm_h?: number;
  estacion: string;
  latitud: number;
  longitud: number;
  origen: 'capturada por el usuario' | 'Open-Meteo (reanálisis, estimado)' | 'Importado CSV/Excel';
  tipo_dato: 'medido' | 'estimado';
}

// --- Contratos exactos de Persona B (Hidrografia/hidrologia/servicio.py & terreno.py) ---

export interface TerrainAnalysisResult {
  tipo_dato: 'estimado';
  resolucion_m: number;
  area_ha: number;
  pendiente_media_pct: number;
  pendiente_max_pct: number;
  puntos_extremos: {
    mas_alto: LatLonPoint;
    mas_bajo: LatLonPoint;
  };
  rutas: GeoJsonFeatureCollection;
  confluencias: LatLonPoint[];
  puntos_concentracion: LatLonPoint[];
}

export interface SusceptibilityThresholdLevel {
  pendiente_min_pct: number;
  acumulacion_min_m3: number;
  erosion_min_t_ha: number;
}

export interface SusceptibilityThresholds {
  medio: SusceptibilityThresholdLevel;
  alto: SusceptibilityThresholdLevel;
}

export interface SusceptibilityStat {
  hectareas: number;
  porcentaje: number;
}

export interface OverflowPoint {
  latitud: number;
  longitud: number;
  area_m2: number;
  profundidad_max_m: number;
  capacidad_m3: number;
  agua_recibida_m3: number;
  se_desborda: boolean;
}

export interface InterParcelFlow {
  desde: string;
  hacia: string;
  volumen_m3: number;
}

export interface SimulationResult {
  id?: string;
  parcela_id?: string;
  fecha_simulacion?: string;
  tipo_dato: 'estimado';
  lluvia: {
    precipitacion_mm: number;
    intensidad_mm_h: number;
    duracion_h: number;
    intensidad_max_mm_h: number;
    origen: string;
    fecha: string | null;
  };
  erosion: {
    metodo: 'RUSLE';
    lluvia_anual_mm: number;
    media_t_ha_anio: number;
    maxima_t_ha_anio: number;
  } | null;
  parametros: {
    umbrales: SusceptibilityThresholds;
    grupo_hidrologico: HydroGroup;
    cn: number;
    c: number;
    humedad_antecedente: string;
    tc_min: number;
  };
  scs_cn: {
    escurrimiento_mm: number;
    infiltracion_mm: number;
    volumen_m3: number;
  };
  racional: {
    gasto_pico_m3_s: number;
  };
  area_acumulacion_ha: number;
  rutas: GeoJsonFeatureCollection;
  puntos_concentracion: LatLonPoint[];
  susceptibilidad: {
    bajo: SusceptibilityStat;
    medio: SusceptibilityStat;
    alto: SusceptibilityStat;
  };
  desbordamientos: OverflowPoint[];
  flujo_entre_parcelas: InterParcelFlow[];
  advertencias: string[];
}

export interface ScenarioComparisonRow {
  escenario: string;
  precipitacion_mm: number;
  intensidad_mm_h: number;
  duracion_h: number;
  intensidad_max_mm_h: number;
  origen: string;
  fecha: string | null;
  escurrimiento_mm: number;
  infiltracion_mm: number;
  volumen_m3: number;
  gasto_pico_m3_s: number;
  area_acumulacion_ha: number;
  area_riesgo_alto_ha: number;
  numero_tramos_ruta: number;
  depresiones_desbordadas: number;
}

export interface Model3DData {
  x: number[];
  y: number[];
  z: (number | null)[][];
  color?: (number | null)[][];
  capas?: Record<MapVariable, (number | null)[][]>;
}
