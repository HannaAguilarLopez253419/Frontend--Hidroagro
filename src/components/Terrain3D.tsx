import Plotly from 'plotly.js-dist-min';
import { useEffect, useRef } from 'react';
import { VARIABLES_MAPA } from '../data/constants';
import type { MapVariable, Model3DData } from '../types/hydro';

interface Terrain3DProps {
  data: Model3DData;
  overlayVariable: MapVariable;
  verticalExaggeration?: number;
  showContours?: boolean;
  cameraPreset?: 'perspective' | 'top' | 'side';
  onExportReady?: (exportFn: () => Promise<void>) => void;
}

const COLOR_SCALES: Record<MapVariable, string | Array<[number, string]>> = {
  elevacion: 'Earth',
  pendiente: 'YlOrRd',
  direccion: 'Portland',
  acumulacion: 'Blues',
  depresiones: 'PuBu',
  erosion: 'Hot',
  susceptibilidad: [
    [0, '#4caf50'],
    [0.5, '#ffc107'],
    [1, '#e53935'],
  ],
};

export function Terrain3D({
  data,
  overlayVariable,
  verticalExaggeration = 2.2,
  showContours = true,
  cameraPreset = 'perspective',
  onExportReady,
}: Terrain3DProps) {
  const plotRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = plotRef.current;
    if (!el) return;

    const surfaceColor = data.capas?.[overlayVariable] ?? data.color ?? data.z;
    const varMeta = VARIABLES_MAPA[overlayVariable];

    const eye =
      cameraPreset === 'top'
        ? { x: 0.01, y: 0.01, z: 2.3 }
        : cameraPreset === 'side'
        ? { x: 2.1, y: 0.2, z: 0.55 }
        : { x: 1.55, y: -1.55, z: 1.15 };

    const trace: Plotly.Data = {
      type: 'surface',
      x: data.x,
      y: data.y,
      z: data.z,
      surfacecolor: surfaceColor,
      colorscale: COLOR_SCALES[overlayVariable],
      colorbar: {
        title: { text: `${varMeta.titulo} (${varMeta.unidad})`, font: { size: 11 } },
        thickness: 14,
        len: 0.78,
      },
      contours: {
        z: {
          show: showContours,
          usecolormap: false,
          color: 'rgba(15, 23, 42, 0.35)',
          highlightcolor: '#0ea5e9',
          project: { z: true },
        },
      },
      hovertemplate:
        'Este: %{x} m<br>Norte: %{y} m<br>Elevación: %{z} m s.n.m.<br>' +
        `${varMeta.titulo}: %{surfacecolor} ${varMeta.unidad}<extra></extra>`,
    } as Plotly.Data;

    const layout: Partial<Plotly.Layout> = {
      autosize: true,
      margin: { l: 10, r: 10, t: 28, b: 10 },
      paper_bgcolor: '#ffffff',
      scene: {
        xaxis: { title: { text: 'Este (m)' } },
        yaxis: { title: { text: 'Norte (m)' } },
        zaxis: { title: { text: 'Elevación (m s.n.m.)' } },
        aspectmode: 'manual',
        aspectratio: { x: 1.2, y: 1.0, z: 0.28 * verticalExaggeration },
        camera: { eye },
      },
    };

    Plotly.newPlot(el, [trace], layout, {
      responsive: true,
      displaylogo: false,
      locale: 'es',
    });

    if (onExportReady) {
      onExportReady(async () => {
        const uri = await Plotly.toImage(el, {
          format: 'png',
          width: 1200,
          height: 800,
        });
        const a = document.createElement('a');
        a.href = uri;
        a.download = `modelo_3d_${overlayVariable}.png`;
        document.body.appendChild(a);
        a.click();
        a.remove();
      });
    }

    return () => {
      Plotly.purge(el);
    };
  }, [data, overlayVariable, verticalExaggeration, showContours, cameraPreset, onExportReady]);

  return (
    <div
      ref={plotRef}
      style={{
        width: '100%',
        height: 490,
        borderRadius: 8,
        border: '1px solid var(--border)',
        overflow: 'hidden',
      }}
    />
  );
}
