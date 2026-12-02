import { AxiosResponse } from "axios";
import {
  InformeCatalogo,
  InformeDatos,
  InformeParametros,
  IReportCatalogItem,
  IReportData,
  IReportFiltersData,
} from "../../interfaces/reports";
import api from "../../lib/api";

const buildReportParams = (data: IReportFiltersData): URLSearchParams => {
  const params = new URLSearchParams({
    id_tipo_reporte: String(data.id_tipo_reporte),
    id_subtipo_reporte: String(data.id_subtipo_reporte),
    anio: String(data.anio),
    id_tipo_personal_salud: String(data.id_tipo_personal_salud),
  });
  if (data.mes != null) params.set("mes", String(data.mes));
  if (data.id_municipio != null) {
    params.set("id_municipio", String(data.id_municipio));
  }
  return params;
};

const ReportsService = {
  catalogo: () =>
    api.get<InformeCatalogo[]>(
      `${import.meta.env.VITE_APP_BACK_ESE}api/reportes/reporte/disponibles`,
    ),
  consultar: (params: InformeParametros) =>
    api.get<InformeDatos>(
      `${import.meta.env.VITE_APP_BACK_ESE}api/reportes/reporte/datos`,
      { params },
    ),
  descargar: (params: InformeParametros) =>
    api.get<Blob>(
      `${import.meta.env.VITE_APP_BACK_ESE}api/reportes/reporte/generar.pdf`,
      { params, responseType: "blob", timeout: 120000 },
    ),

  fetchReportCatalog: async (): Promise<
    AxiosResponse<IReportCatalogItem[]>
  > => {
    return await api.get(
      `${import.meta.env.VITE_APP_BACK_ESE}api/reportes/reporte/disponibles`,
    );
  },

  fetchReportData: async (
    data: IReportFiltersData,
  ): Promise<AxiosResponse<IReportData>> => {
    const params = buildReportParams(data);
    return await api.get(
      `${import.meta.env.VITE_APP_BACK_ESE}api/reportes/reporte/datos?${params}`,
    );
  },

  fetchReportPdf: async (
    data: IReportFiltersData,
  ): Promise<AxiosResponse<Blob>> => {
    const params = buildReportParams(data);
    return await api.get(
      `${import.meta.env.VITE_APP_BACK_ESE}api/reportes/reporte/generar.pdf?${params}`,
      { responseType: "blob" },
    );
  },
};

export default ReportsService;
