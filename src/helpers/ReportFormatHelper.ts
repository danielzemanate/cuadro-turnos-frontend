import { ReportValueFormat } from "../interfaces/reports";

/** Formatea valores del informe para UI (coma decimal, N/D, moneda, %). */
export const formatReportValue = (
  value: unknown,
  formato: ReportValueFormat = "numero",
): string => {
  if (value === null || value === undefined) return "N/D";
  if (formato === "texto") return String(value);

  const numeric = typeof value === "number" ? value : Number(value);
  if (Number.isNaN(numeric)) return "N/D";

  const decimals = formato === "entero" ? 0 : 2;
  const formatted = numeric.toLocaleString("es-CO", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });

  if (formato === "moneda") return `$ ${formatted}`;
  if (formato === "porcentaje") return `${formatted} %`;
  return formatted;
};
