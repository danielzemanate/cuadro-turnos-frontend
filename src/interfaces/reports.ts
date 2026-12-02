import { Types } from "../types/types";

export interface IReportTypes {
  id: number;
  nombre: string;
}

export interface ISubReportTypes {
  id: number;
  nombre: string;
  id_tipo_reporte: number;
}

export interface IReportFiltersData {
  anio?: number;
  mes?: number;
  id_municipio: number;
  id_tipo_personal_salud?: number;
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
