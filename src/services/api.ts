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
} from '../types/hydro';

export const API_BASE_URL: string = import.meta.env.VITE_API_URL ?? '';

export function isApiConfigured(): boolean {
  return API_BASE_URL.trim().length > 0;
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const token = localStorage.getItem('hydroagro_token');
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.detail || `Error HTTP ${res.status}`);
  }
  return res.json() as Promise<T>;
}

/**
 * Cliente de integración con el Backend (Persona A) y el módulo Hidrología (Persona B).
 * Si VITE_API_URL no está configurado, usa los datos de vista previa basados en demo/ejecutar_demo.py.
 */
export const hydroApi = {
  async fetchTerrainAnalysis(parcel: Parcel): Promise<TerrainAnalysisResult> {
    if (isApiConfigured()) {
      return requestJson<TerrainAnalysisResult>(`/parcelas/${parcel.id}/flujo`);
    }
    return buildDemoTerrainAnalysis(parcel);
  },

  async fetchModel3D(
    parcel: Parcel,
    precipitacionMm = 50,
    umbrales?: SusceptibilityThresholds
  ): Promise<Model3DData> {
    if (isApiConfigured()) {
      return requestJson<Model3DData>(`/parcelas/${parcel.id}/modelo3d`);
    }
    return buildDemoModel3D(parcel.id, precipitacionMm, umbrales);
  },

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
          lluvia_anual_mm: params.lluviaAnualMm,
          umbrales: params.umbrales,
        }),
      });
    }
    return runDemoSimulationPreview(params);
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

  getMapPngUrl(parcelaId: string, variable: MapVariable): string | null {
    if (!isApiConfigured()) return null;
    return `${API_BASE_URL}/parcelas/${parcelaId}/mapa?variable=${encodeURIComponent(variable)}`;
  },

  async exportBackendReport(
    format: 'pdf' | 'excel',
    payload: { parcelaId: string; simulacionId?: string; secciones: string[] }
  ): Promise<{ downloaded: boolean; message: string }> {
    if (!isApiConfigured()) {
      return {
        downloaded: false,
        message: `Endpoint de Persona A listo para conectar: POST /reportes/${format}`,
      };
    }
    const token = localStorage.getItem('hydroagro_token');
    const res = await fetch(`${API_BASE_URL}/reportes/${format}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      throw new Error(`No se pudo generar el reporte ${format.toUpperCase()} (HTTP ${res.status})`);
    }
    const blob = await res.blob();
    const ext = format === 'pdf' ? 'pdf' : 'xlsx';
    downloadBlob(blob, `reporte_hydroagro_${payload.parcelaId}.${ext}`);
    return { downloaded: true, message: `Reporte ${format.toUpperCase()} descargado desde el backend.` };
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
