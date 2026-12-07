import { Download, FileText } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { VARIABLES_MAPA } from '../data/constants';
import { hydroApi, isApiConfigured } from '../services/api';
import type { MapVariable, Model3DData } from '../types/hydro';

interface MapPreviewCardProps {
  parcelaId: string;
  variable: MapVariable;
  model3D: Model3DData;
  onVariableChange: (v: MapVariable) => void;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function interpolatePalette(palette: string[], t: number): [number, number, number] {
  const clamped = Math.max(0, Math.min(1, t));
  const pos = clamped * (palette.length - 1);
  const i0 = Math.floor(pos);
  const i1 = Math.min(palette.length - 1, i0 + 1);
  const f = pos - i0;
  const c0 = hexToRgb(palette[i0]);
  const c1 = hexToRgb(palette[i1]);
  return [
    Math.round(c0[0] + (c1[0] - c0[0]) * f),
    Math.round(c0[1] + (c1[1] - c0[1]) * f),
    Math.round(c0[2] + (c1[2] - c0[2]) * f),
  ];
}

export function MapPreviewCard({
  parcelaId,
  variable,
  model3D,
  onVariableChange,
}: MapPreviewCardProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [backendPngUrl, setBackendPngUrl] = useState<string | null>(null);
  const [mapError, setMapError] = useState<string>('');
  const apiConfigured = isApiConfigured();
  const meta = VARIABLES_MAPA[variable];

  useEffect(() => {
    if (!apiConfigured) {
      setBackendPngUrl(null);
      setMapError('');
      return;
    }

    let cancelled = false;
    let objectUrl: string | null = null;
    setMapError('');

    hydroApi
      .fetchMapPngBlobUrl(parcelaId, variable)
      .then((url) => {
        if (cancelled) {
          if (url) URL.revokeObjectURL(url);
          return;
        }
        objectUrl = url;
        setBackendPngUrl(url);
      })
      .catch((err) => {
        if (!cancelled) {
          setBackendPngUrl(null);
          setMapError(err instanceof Error ? err.message : 'No se pudo cargar el mapa.');
        }
      });

    return () => {
      cancelled = true;
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [apiConfigured, parcelaId, variable]);

  useEffect(() => {
    if (apiConfigured || backendPngUrl) return;
    const canvas = canvasRef.current;
    const matrix = model3D.capas?.[variable] ?? model3D.z;
    if (!canvas || !matrix || matrix.length === 0) return;

    const rows = matrix.length;
    const cols = matrix[0].length;
    const scale = 10;
    canvas.width = cols * scale;
    canvas.height = rows * scale;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let min = Infinity;
    let max = -Infinity;
    for (const row of matrix) {
      for (const v of row) {
        if (v !== null && Number.isFinite(v)) {
          if (v < min) min = v;
          if (v > max) max = v;
        }
      }
    }
    const span = max - min || 1;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const val = matrix[r][c];
        if (val === null || !Number.isFinite(val)) continue;
        let rgb: [number, number, number];
        if (variable === 'susceptibilidad') {
          rgb =
            val >= 3
              ? hexToRgb('#e53935')
              : val >= 2
              ? hexToRgb('#ffc107')
              : hexToRgb('#4caf50');
        } else {
          const norm =
            variable === 'acumulacion'
              ? Math.log1p(Math.max(0, val)) / Math.log1p(Math.max(1, max))
              : (val - min) / span;
          rgb = interpolatePalette(meta.escala, norm);
        }
        ctx.fillStyle = `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})`;
        ctx.fillRect(c * scale, r * scale, scale, scale);
      }
    }

    // Contorno referencial de la parcela (igual que mapa_png en mapas.py)
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(
      Math.round(cols * scale * 0.14),
      Math.round(rows * scale * 0.14),
      Math.round(cols * scale * 0.72),
      Math.round(rows * scale * 0.72)
    );
  }, [backendPngUrl, model3D, variable, meta.escala]);

  const handleDownloadPng = () => {
    if (backendPngUrl) {
      const a = document.createElement('a');
      a.href = backendPngUrl;
      a.download = `mapa_${variable}_${parcelaId}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      return;
    }
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `mapa_${variable}_${parcelaId}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <h3 className="card-title">{meta.titulo}</h3>
          <p style={{ margin: '2px 0 0', fontSize: 12.5, color: 'var(--text-muted)' }}>
            {meta.descripcion} · Unidad: <b>{meta.unidad}</b>
          </p>
        </div>
        <div className="btn-group">
          <select
            aria-label="Variable hidrológica del mapa"
            value={variable}
            onChange={(e) => onVariableChange(e.target.value as MapVariable)}
            style={{
              padding: '7px 10px',
              borderRadius: 7,
              border: '1px solid var(--border)',
              fontSize: 13,
            }}
          >
            {Object.entries(VARIABLES_MAPA).map(([key, item]) => (
              <option key={key} value={key}>
                {item.titulo}
              </option>
            ))}
          </select>
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleDownloadPng}>
            <Download size={14} />
            Exportar PNG
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => window.print()}>
            <FileText size={14} />
            Imprimir / PDF
          </button>
        </div>
      </div>

      <div className="raster-preview">
        {mapError ? (
          <div className="alert alert-error">{mapError}</div>
        ) : backendPngUrl ? (
          <img
            src={backendPngUrl}
            alt={`Mapa de ${meta.titulo}`}
            className="raster-canvas"
          />
        ) : (
          <canvas ref={canvasRef} className="raster-canvas" />
        )}

        {variable === 'susceptibilidad' ? (
          <div style={{ display: 'flex', gap: 16, fontSize: 12.5, flexWrap: 'wrap' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <i style={{ width: 12, height: 12, background: '#4caf50', display: 'inline-block', borderRadius: 2 }} />
              Bajo
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <i style={{ width: 12, height: 12, background: '#ffc107', display: 'inline-block', borderRadius: 2 }} />
              Medio
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <i style={{ width: 12, height: 12, background: '#e53935', display: 'inline-block', borderRadius: 2 }} />
              Alto
            </span>
            <span style={{ color: 'var(--text-muted)' }}>| Contorno negro: límite de parcela</span>
          </div>
        ) : (
          <div className="legend-bar">
            <span>Mínimo</span>
            <div
              className="legend-gradient"
              style={{
                background: `linear-gradient(90deg, ${meta.escala.join(', ')})`,
              }}
            />
            <span>Máximo ({meta.unidad})</span>
          </div>
        )}
      </div>
    </div>
  );
}
