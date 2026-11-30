import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { RainEvent, ScenarioComparisonRow, SimulationResult } from '../types/hydro';

export function WaterBalanceChart({ sim }: { sim: SimulationResult }) {
  const data = [
    { name: 'Lluvia total', mm: sim.lluvia.precipitacion_mm, fill: '#0284c7' },
    { name: 'Infiltración est.', mm: sim.scs_cn.infiltracion_mm, fill: '#16a34a' },
    { name: 'Escurrimiento (Q)', mm: sim.scs_cn.escurrimiento_mm, fill: '#ea580c' },
  ];

  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={data} margin={{ top: 10, right: 16, left: 0, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
        <XAxis dataKey="name" tick={{ fontSize: 12 }} />
        <YAxis unit=" mm" tick={{ fontSize: 12 }} />
        <Tooltip formatter={(val) => [`${val} mm`, 'Lámina']} />
        <Bar dataKey="mm" radius={[6, 6, 0, 0]}>
          {data.map((entry) => (
            <Cell key={entry.name} fill={entry.fill} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function SusceptibilityPieChart({ sim }: { sim: SimulationResult }) {
  const data = [
    { name: 'Bajo', value: sim.susceptibilidad.bajo.porcentaje, ha: sim.susceptibilidad.bajo.hectareas, color: '#4caf50' },
    { name: 'Medio', value: sim.susceptibilidad.medio.porcentaje, ha: sim.susceptibilidad.medio.hectareas, color: '#ffc107' },
    { name: 'Alto', value: sim.susceptibilidad.alto.porcentaje, ha: sim.susceptibilidad.alto.hectareas, color: '#e53935' },
  ];

  return (
    <ResponsiveContainer width="100%" height={240}>
      <PieChart>
        <Pie
          data={data}
          dataKey="value"
          nameKey="name"
          cx="50%"
          cy="50%"
          innerRadius={52}
          outerRadius={84}
          paddingAngle={3}
          label={({ name, value }) => `${name}: ${value}%`}
        >
          {data.map((entry) => (
            <Cell key={entry.name} fill={entry.color} />
          ))}
        </Pie>
        <Tooltip
          formatter={(value, _name, item) => [
            `${value}% (${(item.payload as { ha: number }).ha} ha)`,
            'Superficie',
          ]}
        />
        <Legend />
      </PieChart>
    </ResponsiveContainer>
  );
}

export function RainfallSeriesChart({ events }: { events: RainEvent[] }) {
  const data = [...events]
    .sort((a, b) => a.fecha_inicio.localeCompare(b.fecha_inicio))
    .map((ev) => ({
      fecha: ev.fecha_inicio.slice(0, 10),
      precipitacion_mm: ev.precipitacion_mm,
      intensidad_mm_h: ev.intensidad_mm_h,
    }));

  return (
    <ResponsiveContainer width="100%" height={250}>
      <ComposedChart data={data} margin={{ top: 10, right: 16, left: 0, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
        <XAxis dataKey="fecha" tick={{ fontSize: 11.5 }} />
        <YAxis tick={{ fontSize: 12 }} />
        <Tooltip />
        <Legend />
        <Bar dataKey="precipitacion_mm" name="Precipitación (mm)" fill="#0ea5e9" radius={[5, 5, 0, 0]} />
        <Line
          type="monotone"
          dataKey="intensidad_mm_h"
          name="Intensidad (mm/h)"
          stroke="#f59e0b"
          strokeWidth={2.5}
          dot={{ r: 4 }}
        />
      </ComposedChart>
    </ResponsiveContainer>
  );
}

export function ScenarioRunoffChart({ rows }: { rows: ScenarioComparisonRow[] }) {
  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={rows} margin={{ top: 10, right: 16, left: 0, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
        <XAxis dataKey="escenario" tick={{ fontSize: 12 }} />
        <YAxis unit=" mm" tick={{ fontSize: 12 }} />
        <Tooltip />
        <Legend />
        <Bar dataKey="precipitacion_mm" name="Lluvia (mm)" fill="#38bdf8" radius={[4, 4, 0, 0]} />
        <Bar dataKey="infiltracion_mm" name="Infiltración (mm)" fill="#22c55e" radius={[4, 4, 0, 0]} />
        <Bar dataKey="escurrimiento_mm" name="Escurrimiento (mm)" fill="#ef4444" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function ScenarioVolumePeakChart({ rows }: { rows: ScenarioComparisonRow[] }) {
  return (
    <ResponsiveContainer width="100%" height={280}>
      <ComposedChart data={rows} margin={{ top: 10, right: 16, left: 0, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
        <XAxis dataKey="escenario" tick={{ fontSize: 12 }} />
        <YAxis yAxisId="left" tick={{ fontSize: 12 }} />
        <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 12 }} />
        <Tooltip />
        <Legend />
        <Bar
          yAxisId="left"
          dataKey="volumen_m3"
          name="Volumen escurrido (m³)"
          fill="#0e7490"
          radius={[4, 4, 0, 0]}
        />
        <Line
          yAxisId="right"
          type="monotone"
          dataKey="gasto_pico_m3_s"
          name="Gasto pico (m³/s)"
          stroke="#dc2626"
          strokeWidth={2.5}
          dot={{ r: 4 }}
        />
      </ComposedChart>
    </ResponsiveContainer>
  );
}
