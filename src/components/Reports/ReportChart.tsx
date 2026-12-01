import React, { useMemo } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { IReportChart } from "../../interfaces/reports";
import { ChartWrap, ChartUnit } from "./ReportsStyles";

const CHART_COLORS = ["#011e62", "#6fb830", "#0F2167", "#5da028"];

interface ReportChartProps {
  chart: IReportChart;
}

const ReportChart: React.FC<ReportChartProps> = ({ chart }) => {
  const data = useMemo(
    () =>
      (chart.etiquetas || []).map((label, index) => {
        const point: Record<string, string | number | null> = {
          etiqueta: label,
        };
        (chart.series || []).forEach((serie) => {
          const raw = serie.valores?.[index];
          point[serie.nombre] = raw === null || raw === undefined ? null : raw;
        });
        return point;
      }),
    [chart],
  );

  if (!data.length || !chart.series?.length) return null;

  const isLine = chart.tipo === "lineas";

  return (
    <ChartWrap>
      {chart.unidad ? <ChartUnit>{chart.unidad}</ChartUnit> : null}
      <ResponsiveContainer width="100%" height={320}>
        {isLine ? (
          <LineChart
            data={data}
            margin={{ top: 8, right: 16, left: 0, bottom: 8 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
            <XAxis dataKey="etiqueta" tick={{ fontSize: 12 }} />
            <YAxis tick={{ fontSize: 12 }} />
            <Tooltip />
            <Legend />
            {chart.series.map((serie, idx) => (
              <Line
                key={serie.nombre}
                type="monotone"
                dataKey={serie.nombre}
                stroke={CHART_COLORS[idx % CHART_COLORS.length]}
                strokeWidth={2}
                connectNulls={false}
                dot={{ r: 3 }}
              />
            ))}
          </LineChart>
        ) : (
          <BarChart
            data={data}
            margin={{ top: 8, right: 16, left: 0, bottom: 8 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
            <XAxis dataKey="etiqueta" tick={{ fontSize: 12 }} />
            <YAxis tick={{ fontSize: 12 }} />
            <Tooltip />
            <Legend />
            {chart.series.map((serie, idx) => (
              <Bar
                key={serie.nombre}
                dataKey={serie.nombre}
                fill={CHART_COLORS[idx % CHART_COLORS.length]}
                maxBarSize={48}
              />
            ))}
          </BarChart>
        )}
      </ResponsiveContainer>
    </ChartWrap>
  );
};

export default ReportChart;
