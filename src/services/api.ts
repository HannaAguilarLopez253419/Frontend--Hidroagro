import {
  buildDemoModel3D,
  buildDemoScenarioComparison,
  buildDemoTerrainAnalysis,
  runDemoSimulationPreview,
} from '../data/demoData';
import type {
  MapVariable,
  Model3DData,
  Parcel,
  ScenarioComparisonRow,
  SimulationResult,
  SusceptibilityThresholds,
  TerrainAnalysisResult,
  UserAccount,
} from '../types/hydro';

export const API_BASE_URL: string = (import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '');
export const TOKEN_STORAGE_KEY = 'hydroagro_token';

export function isApiConfigured(): boolean {
  return API_BASE_URL.trim().length > 0;
}

export class ApiError extends Error {
  status: number;
  codigo?: string;

  constructor(message: string, status: number, codigo?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.codigo = codigo;
  }
}

export interface LoginResponse {
  access_token: string;
  token_type: string;
  expira_en: number;
  usuario: UserAccount;
}

export interface DemMetadata {
  id: string;
  parcela_id: string;
  sha256: string;
  bytes: number;
  origen: string;
  ancho_px: number;
  alto_px: number;
  celdas: number;
  crs: string;
  resolucion_m: number;
  nota_resolucion?: string;
  creado_en: string;
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  const isFormData = init?.body instanceof FormData;
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new ApiError(body.detail || `Error HTTP ${res.status}`, res.status, body.codigo);
  }
  if (res.status === 204) {
    return undefined as T;
  }
  return res.json() as Promise<T>;
}

/**
 * Cliente de integración con el Backend FastAPI (Hidroagro-Backend) y el módulo Hidrografia.
 * Si VITE_API_URL no está configurado, usa los datos de vista previa del Modo Demo.
 */
export const hydroApi = {
  // --- Autenticación ---
  async login(email: string, password: string): Promise<LoginResponse> {
    const data = await requestJson<LoginResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    localStorage.setItem(TOKEN_STORAGE_KEY, data.access_token);
    return data;
  },

  async register(payload: { nombre: string; email: string; password: string }): Promise<UserAccount> {
    return requestJson<UserAccount>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async getMe(): Promise<UserAccount> {
    return requestJson<UserAccount>('/auth/me');
  },

  async logout(): Promise<void> {
    try {
      if (isApiConfigured() && localStorage.getItem(TOKEN_STORAGE_KEY)) {
        await requestJson<void>('/auth/logout', { method: 'POST' });
      }
    } finally {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  },

  // --- Parcelas ---
  async listParcels(): Promise<Parcel[]> {
    return requestJson<Parcel[]>('/parcelas');
  },

  async getParcel(parcelaId: string): Promise<Parcel> {
    return requestJson<Parcel>(`/parcelas/${parcelaId}`);
  },

  async createParcel(parcel: Omit<Parcel, 'id' | 'historial' | 'actualizado_en'> | Parcel): Promise<Parcel> {
    return requestJson<Parcel>('/parcelas', {
      method: 'POST',
      body: JSON.stringify({
        nombre: parcel.nombre,
        descripcion: parcel.descripcion,
        ubicacion: parcel.ubicacion,
        poligono: parcel.poligono,
        area_ha: parcel.area_ha,
        elevacion_media_msnm: parcel.elevacion_media_msnm,
        fuente_dem: parcel.fuente_dem,
        suelo: parcel.suelo,
        vecina_de: parcel.vecina_de ?? [],
      }),
    });
  },

  async updateParcel(parcelaId: string, parcel: Parcel): Promise<Parcel> {
    return requestJson<Parcel>(`/parcelas/${parcelaId}`, {
      method: 'PUT',
      body: JSON.stringify({
        nombre: parcel.nombre,
        descripcion: parcel.descripcion,
        ubicacion: parcel.ubicacion,
        poligono: parcel.poligono,
        area_ha: parcel.area_ha,
        elevacion_media_msnm: parcel.elevacion_media_msnm,
        fuente_dem: parcel.fuente_dem,
        suelo: parcel.suelo,
        vecina_de: parcel.vecina_de ?? [],
      }),
    });
  },

  async deleteParcel(parcelaId: string): Promise<void> {
    return requestJson<void>(`/parcelas/${parcelaId}`, {
      method: 'DELETE',
    });
  },

  // --- DEM ---
  async uploadDem(parcelaId: string, file: File): Promise<DemMetadata> {
    const formData = new FormData();
    formData.append('archivo', file);
    return requestJson<DemMetadata>(`/parcelas/${parcelaId}/dem`, {
      method: 'POST',
      body: formData,
    });
  },

  async fetchCopernicusDem(parcelaId: string): Promise<DemMetadata> {
    return requestJson<DemMetadata>(`/parcelas/${parcelaId}/dem/copernicus`, {
      method: 'POST',
    });
  },

  async generateDemFromPoints(
    parcelaId: string,
    puntos: Array<{ lat: number; lon: number; elevacion_m: number }>
  ): Promise<DemMetadata> {
    return requestJson<DemMetadata>(`/parcelas/${parcelaId}/puntos-topograficos`, {
      method: 'POST',
      body: JSON.stringify({ puntos }),
    });
  },

  async getDemMetadata(parcelaId: string): Promise<DemMetadata> {
    return requestJson<DemMetadata>(`/parcelas/${parcelaId}/dem`);
  },

  async deleteDem(parcelaId: string): Promise<void> {
    return requestJson<void>(`/parcelas/${parcelaId}/dem`, {
      method: 'DELETE',
    });
  },

  // --- Análisis hidrológico ---
  async fetchTerrainAnalysis(parcel: Parcel): Promise<TerrainAnalysisResult> {
    if (isApiConfigured()) {
      return requestJson<TerrainAnalysisResult>(`/parcelas/${parcel.id}/flujo`);
    }
    return buildDemoTerrainAnalysis(parcel);
  },

  async fetchSlopes(parcelaId: string): Promise<Record<string, unknown>> {
    return requestJson<Record<string, unknown>>(`/parcelas/${parcelaId}/pendientes`);
  },

  async fetchNeighborEffects(parcelaId: string): Promise<Record<string, unknown>> {
    return requestJson<Record<string, unknown>>(`/parcelas/${parcelaId}/afectaciones-vecinas`);
  },

  async fetchModel3D(
    parcel: Parcel,
    precipitacionMm = 50,
    umbrales?: SusceptibilityThresholds,
    simulacionId?: string
  ): Promise<Model3DData> {
    if (isApiConfigured()) {
      const query = simulacionId ? `?simulacion_id=${encodeURIComponent(simulacionId)}` : '';
      return requestJson<Model3DData>(`/parcelas/${parcel.id}/modelo3d${query}`);
    }
    return buildDemoModel3D(parcel.id, precipitacionMm, umbrales);
  },

  // --- Simulaciones ---
  async runSimulation(params: {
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
  }): Promise<SimulationResult> {
    if (isApiConfigured()) {
      return requestJson<SimulationResult>('/simulaciones', {
        method: 'POST',
        body: JSON.stringify({
          parcela_id: params.parcel.id,
          suelo: {
            textura: params.parcel.suelo.textura,
            cobertura: params.parcel.suelo.cobertura,
            grupo_hidrologico: params.parcel.suelo.grupo_hidrologico,
          },
          lluvia: params.lluvia,
          lluvia_anual_mm: params.lluviaAnualMm ?? null,
          umbrales: params.umbrales ?? null,
          incluir_vecinas: params.incluirVecinas ?? false,
        }),
      });
    }
    return runDemoSimulationPreview(params);
  },

  async listSimulations(parcelaId?: string): Promise<SimulationResult[]> {
    const query = parcelaId ? `?parcela_id=${encodeURIComponent(parcelaId)}` : '';
    return requestJson<SimulationResult[]>(`/simulaciones${query}`);
  },

  async getSimulation(simulacionId: string): Promise<SimulationResult> {
    return requestJson<SimulationResult>(`/simulaciones/${simulacionId}`);
  },

  async deleteSimulation(simulacionId: string): Promise<void> {
    return requestJson<void>(`/simulaciones/${simulacionId}`, {
      method: 'DELETE',
    });
  },

  async getSimulationZones(simulacionId: string): Promise<Record<string, unknown>> {
    return requestJson<Record<string, unknown>>(`/simulaciones/${simulacionId}/zonas`);
  },

  async compareScenarios(
    parcel: Parcel,
    escenarios: Array<{ nombre: string; precipitacion_mm: number; duracion_h: number }>,
    lluviaAnualMm = 700
  ): Promise<ScenarioComparisonRow[]> {
    if (isApiConfigured()) {
      return requestJson<ScenarioComparisonRow[]>('/simulaciones/comparar', {
        method: 'POST',
        body: JSON.stringify({
          parcela_id: parcel.id,
          suelo: {
            textura: parcel.suelo.textura,
            cobertura: parcel.suelo.cobertura,
            grupo_hidrologico: parcel.suelo.grupo_hidrologico,
          },
          escenarios: Object.fromEntries(
            escenarios.map((e) => [
              e.nombre,
              { precipitacion_mm: e.precipitacion_mm, duracion_h: e.duracion_h },
            ])
          ),
          lluvia_anual_mm: lluviaAnualMm,
        }),
      });
    }
    return buildDemoScenarioComparison(parcel, escenarios, lluviaAnualMm);
  },

  // --- Mapas PNG con autenticación JWT ---
  async fetchMapPngBlobUrl(
    parcelaId: string,
    variable: MapVariable,
    simulacionId?: string
  ): Promise<string | null> {
    if (!isApiConfigured()) return null;
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    const params = new URLSearchParams({ variable });
    if (simulacionId) {
      params.set('simulacion_id', simulacionId);
    }
    const res = await fetch(`${API_BASE_URL}/parcelas/${parcelaId}/mapa?${params.toString()}`, {
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new ApiError(body.detail || `Error HTTP ${res.status}`, res.status, body.codigo);
    }
    const blob = await res.blob();
    return URL.createObjectURL(blob);
  },

  // --- Reportes (pendientes en el backend) ---
  async exportBackendReport(
    format: 'pdf' | 'excel',
    _payload: { parcelaId: string; simulacionId?: string; secciones: string[] }
  ): Promise<{ downloaded: boolean; message: string }> {
    if (!isApiConfigured()) {
      return {
        downloaded: false,
        message: `Modo Demo: exportación local (${format.toUpperCase()}).`,
      };
    }
    return {
      downloaded: false,
      message: `Exportación ${format.toUpperCase()} generada localmente desde el frontend (endpoint de backend pendiente).`,
    };
  },
};

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function downloadTextFile(content: string, filename: string, mime = 'application/json'): void {
  downloadBlob(new Blob([content], { type: `${mime};charset=utf-8` }), filename);
}

export function exportCsvRows(
  headers: string[],
  rows: Array<Array<string | number | boolean | null | undefined>>,
  filename: string
): void {
  const escape = (v: unknown) => {
    const str = v === null || v === undefined ? '' : String(v);
    return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
  };
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  downloadTextFile('\uFEFF' + csv, filename, 'text/csv');
}
