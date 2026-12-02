import type { InformeFormato } from "../interfaces/reports";

export function formatoInforme(
  value: unknown,
  formato: InformeFormato = "numero",
): string {
  if (value == null) return "N/D";
  if (formato === "texto") return String(value);
  const n = Number(value);
  if (!Number.isFinite(n)) return "N/D";
  if (formato === "moneda")
    return new Intl.NumberFormat("es-CO", {
      style: "currency",
      currency: "COP",
      maximumFractionDigits: 2,
    }).format(n);
  const numero = new Intl.NumberFormat("es-CO", {
    minimumFractionDigits: formato === "entero" ? 0 : 2,
    maximumFractionDigits: formato === "entero" ? 0 : 2,
  }).format(n);
  return formato === "porcentaje"
    ? `${numero} %`
    : formato === "horas"
      ? `${numero} h`
      : numero;
}
