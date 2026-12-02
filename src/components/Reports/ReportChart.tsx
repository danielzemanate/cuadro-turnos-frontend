import { useId } from "react";
import type { InformeGrafica } from "../../interfaces/reports";
import { formatoInforme } from "../../helpers/ReportsHelper";
import { ChartBox } from "./ReportsWorkspaceStyles";

const palette = ["#187e73", "#365d9d", "#bf7b2a", "#96577f"];

export default function ReportChart({
  chart,
  label,
}: {
  chart: InformeGrafica;
  label: string;
}) {
  const id = useId();
  const line = chart.tipo === "lineas";
  const values = chart.series
    .flatMap((s) => s.valores)
    .filter((v): v is number => v !== null && Number.isFinite(v));
  if (!values.length) return null;
  const width = 900,
    height = line ? 300 : Math.max(180, chart.etiquetas.length * 44 + 80);
  const left = line ? 70 : 245,
    right = line ? 30 : 85,
    bottom = 45,
    top = 48;
  const pw = width - left - right,
    ph = height - bottom - top;
  const lo = Math.min(0, ...values),
    hi = Math.max(0, ...values);
  const span = hi - lo || 1;
  const magnitude = (v: number) => (v - lo) / span;
  const compact = (v: number) =>
    new Intl.NumberFormat("es-CO", {
      notation: "compact",
      maximumFractionDigits: 1,
    }).format(v);
  const xFor = (i: number) =>
    left + (i / Math.max(1, chart.etiquetas.length - 1)) * pw;
  return (
    <ChartBox>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-labelledby={`${id}-title ${id}-desc`}
      >
        <title id={`${id}-title`}>{label}</title>
        <desc id={`${id}-desc`}>
          {chart.unidad}. {chart.series.map((s) => s.nombre).join(", ")}
        </desc>
        {chart.series.map((s, index) => (
          <g key={s.nombre}>
            <rect
              x={18 + index * 230}
              y={14}
              width={9}
              height={9}
              rx={2}
              fill={palette[index % palette.length]}
            />
            <text x={34 + index * 230} y={23} fontSize={11} fill="#385563">
              {s.nombre}
            </text>
          </g>
        ))}
        {Array.from({ length: 5 }, (_, i) => {
          const val = lo + (span * i) / 4;
          const x = left + (i / 4) * pw,
            y = height - bottom - (i / 4) * ph;
          return (
            <g key={i}>
              <line
                x1={line ? left : x}
                x2={line ? left + pw : x}
                y1={line ? y : top}
                y2={line ? y : height - bottom}
                stroke="#dfe8ed"
              />
              <text
                x={line ? left - 12 : x}
                y={line ? y + 4 : height - bottom + 20}
                textAnchor={line ? "end" : "middle"}
                fontSize={10}
                fill="#69808d"
              >
                {compact(val)}
              </text>
            </g>
          );
        })}
        {chart.etiquetas.map((e, i) => {
          const y = top + ((i + 0.5) * ph) / chart.etiquetas.length;
          if (
            line &&
            chart.etiquetas.length > 16 &&
            i % 2 !== 0 &&
            i !== chart.etiquetas.length - 1
          )
            return null;
          return (
            <text
              key={`${e}-${i}`}
              x={line ? xFor(i) : left - 14}
              y={line ? height - bottom + 20 : y + 4}
              textAnchor={line ? "middle" : "end"}
              fontSize={11}
              fill="#3c5865"
            >
              <title>{e}</title>
              {line
                ? e.substring(0, 8)
                : e.length > 29
                  ? `${e.substring(0, 28)}…`
                  : e}
            </text>
          );
        })}
        {chart.series.map((s, si) => {
          const color = palette[si % palette.length];
          const paths: string[] = [];
          let path = "";
          if (line)
            s.valores.forEach((v, i) => {
              if (v === null) {
                if (path) paths.push(path);
                path = "";
              } else
                path += `${path ? "L" : "M"}${xFor(i)},${height - bottom - magnitude(v) * ph} `;
            });
          if (path) paths.push(path);
          return (
            <g key={s.nombre}>
              {paths.map((d, i) => (
                <path
                  key={i}
                  d={d}
                  fill="none"
                  stroke={color}
                  strokeWidth={2.5}
                />
              ))}
              {s.valores.map((v, i) => {
                if (v === null) return null;
                const description = `${chart.etiquetas[i]} · ${s.nombre}: ${formatoInforme(v)} ${chart.unidad}`;
                if (line)
                  return (
                    <circle
                      key={i}
                      cx={xFor(i)}
                      cy={height - bottom - magnitude(v) * ph}
                      r={3.5}
                      fill={color}
                    >
                      <title>{description}</title>
                    </circle>
                  );
                const zero = left + magnitude(0) * pw,
                  x = left + magnitude(v) * pw;
                const y =
                  top +
                  ((i + 0.5) * ph) / chart.etiquetas.length +
                  (si - (chart.series.length - 1) / 2) * 13 -
                  5;
                return (
                  <g key={i}>
                    <rect
                      x={Math.min(zero, x)}
                      y={y}
                      width={Math.max(1, Math.abs(x - zero))}
                      height={10}
                      rx={2}
                      fill={color}
                    >
                      <title>{description}</title>
                    </rect>
                    <text
                      x={v >= 0 ? x + 7 : x - 7}
                      y={y + 9}
                      textAnchor={v >= 0 ? "start" : "end"}
                      fontSize={10}
                      fill="#35535f"
                    >
                      {compact(v)}
                    </text>
                  </g>
                );
              })}
            </g>
          );
        })}
        <text
          x={width - 12}
          y={height - 8}
          textAnchor="end"
          fontSize={10}
          fill="#69808d"
        >
          {chart.unidad}
        </text>
      </svg>
    </ChartBox>
  );
}
