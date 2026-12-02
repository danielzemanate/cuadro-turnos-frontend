import { Types } from "../types/types";

export interface IReportTypes {
  id: number;
  nombre: string;
}

export interface ISubReportTypes {
  id: number;
  nombre: string;
  id_tipo_reporte: number;
  disponible?: boolean;
  motivo?: string | null;
  requiere_mes?: boolean;
  requiere_municipio?: boolean;
  modo?: string | null;
  tema?: string | null;
}

export interface IReportCatalogItem {
  id_tipo_reporte: number;
  tipo_reporte: string;
  id_subtipo_reporte: number;
  subtipo_reporte: string;
  modo: string | null;
  tema: string | null;
  disponible: boolean;
  motivo: string | null;
  requiere_mes: boolean;
  requiere_municipio: boolean;
  endpoint_pdf?: string;
  endpoint_base?: string;
  endpoint_datos?: string;
}

export interface IReportFiltersData {
  id_tipo_reporte: number;
  id_subtipo_reporte: number;
  anio: number;
  id_tipo_personal_salud: number;
  mes?: number;
  id_municipio?: number;
}

export type ReportValueFormat =
  | "numero"
  | "entero"
  | "texto"
  | "horas"
  | "porcentaje"
  | "moneda";

export interface IReportIndicator {
  label: string;
  valor: number | null;
  formato: ReportValueFormat;
}

export interface IReportColumn {
  key: string;
  label: string;
  formato: ReportValueFormat;
}

export interface IReportChartSeries {
  nombre: string;
  valores: Array<number | null>;
}

export interface IReportChart {
  etiquetas: string[];
  series: IReportChartSeries[];
  unidad: string;
  tipo: "barras" | "lineas";
}

export interface IReportSection {
  id: string;
  titulo: string;
  columnas: IReportColumn[];
  filas: Array<Record<string, unknown>>;
  grafica?: IReportChart | null;
  nota?: string | null;
}

export interface IReportContext {
  anio: number;
  mes: number | null;
  municipio: string;
  tipo_personal: string;
  id_municipio: number | null;
  id_tipo_personal_salud: number;
}

export interface IReportData {
  titulo: string;
  modo: string;
  tema: string;
  contexto: IReportContext;
  generado_en: string;
  sin_datos: boolean;
  indicadores: IReportIndicator[];
  secciones: IReportSection[];
  advertencias: string[];
  metodologia: string[];
}

export interface IReportsActions {
  type: Types;
  payload?: IReportTypes | ISubReportTypes | null;
}

export interface InformeCatalogo {
  id_tipo_reporte: number;
  tipo_reporte: string;
  id_subtipo_reporte: number;
  subtipo_reporte: string;
  modo: "detalle" | "municipios" | "anual";
  tema: string;
  disponible: boolean;
  motivo: string | null;
  requiere_mes: boolean;
  requiere_municipio: boolean;
}

export interface InformeParametros {
  id_tipo_reporte: number;
  id_subtipo_reporte: number;
  anio: number;
  mes?: number;
  id_municipio?: number;
  id_tipo_personal_salud: number;
}

export type InformeFormato =
  | "texto"
  | "numero"
  | "entero"
  | "horas"
  | "moneda"
  | "porcentaje";
export type InformeFila = Record<string, string | number | boolean | null>;
export interface InformeGrafica {
  etiquetas: string[];
  series: { nombre: string; valores: (number | null)[] }[];
  unidad: string;
  tipo: "lineas" | "barras";
}
export interface InformeSeccion {
  id: string;
  titulo: string;
  columnas: { key: string; label: string; formato: InformeFormato }[];
  filas: InformeFila[];
  grafica: InformeGrafica | null;
  nota: string | null;
}
export interface InformeDatos {
  titulo: string;
  modo: string;
  tema: string;
  contexto: {
    anio: number;
    mes: number | null;
    municipio: string;
    tipo_personal: string;
  };
  generado_en: string;
  sin_datos: boolean;
  indicadores: {
    label: string;
    valor: number | null;
    formato: InformeFormato;
  }[];
  secciones: InformeSeccion[];
  advertencias: string[];
  metodologia: string[];
}
