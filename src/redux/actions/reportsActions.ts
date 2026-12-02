import { t } from "i18next";
import { ThunkResult, constants } from "../../types/types";
import {
  setLoading,
  setMessageToast,
  setOpenToast,
  setVariantToast,
} from "./helpersActions";
import {
  IReportCatalogItem,
  IReportData,
  IReportFiltersData,
  IReportTypes,
  ISubReportTypes,
  InformeCatalogo,
  InformeDatos,
  InformeParametros,
} from "../../interfaces/reports";
import ReportsService from "../../services/reports/reports.service";
import { AxiosResponse } from "axios";

const getErrorDetail = (error: unknown, fallback: string): string => {
  const err = error as {
    message?: string;
    response?: { data?: Blob | { detail?: unknown; message?: string } };
  };

  const data = err?.response?.data;
  if (data && typeof data === "object" && !(data instanceof Blob)) {
    const detail = data.detail;
    if (typeof detail === "string" && detail.trim()) return detail.trim();
    if (Array.isArray(detail)) {
      const messages = detail
        .map((item) =>
          typeof item === "string"
            ? item
            : typeof item?.msg === "string"
              ? item.msg
              : null,
        )
        .filter(Boolean);
      if (messages.length) return messages.join(" ");
    }
    if (typeof data.message === "string" && data.message.trim()) {
      return data.message.trim();
    }
  }

  if (typeof err?.message === "string" && err.message.trim()) {
    return err.message.trim();
  }
  return fallback;
};

const parseBlobErrorDetail = async (
  res: AxiosResponse<Blob>,
  fallback: string,
): Promise<string> => {
  const contentType = res.headers?.["content-type"] ?? "";
  if (!contentType.includes("application/json")) return fallback;
  try {
    const text = await res.data.text();
    const json = JSON.parse(text) as { detail?: unknown; message?: string };
    if (typeof json?.detail === "string" && json.detail.trim()) {
      return json.detail.trim();
    }
    if (typeof json?.message === "string" && json.message.trim()) {
      return json.message.trim();
    }
  } catch {
    // keep fallback
  }
  return fallback;
};

const handleBlobDownload = async (
  res: AxiosResponse<Blob>,
  defaultFilename: string,
): Promise<string> => {
  const contentType = res.headers?.["content-type"] ?? "application/pdf";

  if (contentType.includes("application/json") || res.status >= 400) {
    const msg = await parseBlobErrorDetail(
      res,
      t("alerts.downloadError") as string,
    );
    throw new Error(msg);
  }

  const blob = new Blob([res.data], { type: contentType });

  let filename = defaultFilename;
  const dispo = res.headers?.["content-disposition"];
  if (dispo) {
    const match = /filename\*?=(?:UTF-8'')?["']?([^"';]+)["']?/i.exec(dispo);
    if (match?.[1]) {
      filename = decodeURIComponent(match[1]);
    }
  }

  const url = window.URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(url);

  return filename;
};

export const deriveReportTypes = (
  catalog: IReportCatalogItem[],
): IReportTypes[] => {
  const seen = new Map<number, string>();
  catalog.forEach((item) => {
    if (!seen.has(item.id_tipo_reporte)) {
      seen.set(item.id_tipo_reporte, item.tipo_reporte);
    }
  });
  return Array.from(seen.entries()).map(([id, nombre]) => ({ id, nombre }));
};

export const deriveReportSubTypes = (
  catalog: IReportCatalogItem[],
  idTipoReporte: number,
): ISubReportTypes[] =>
  catalog
    .filter((item) => item.id_tipo_reporte === idTipoReporte)
    .map((item) => ({
      id: item.id_subtipo_reporte,
      nombre: item.subtipo_reporte,
      id_tipo_reporte: item.id_tipo_reporte,
      disponible: item.disponible,
      motivo: item.motivo,
      requiere_mes: item.requiere_mes,
      requiere_municipio: item.requiere_municipio,
      modo: item.modo,
      tema: item.tema,
    }));

/**
 * Carga el catálogo unificado de informes y rellena tipos en el store.
 * Retorna el catálogo completo para la UI.
 */
export const fetchReportCatalog = (): ThunkResult<
  Promise<IReportCatalogItem[]>
> => {
  return async (dispatch) => {
    dispatch(setLoading(true));
    try {
      const response = await ReportsService.fetchReportCatalog();
      if (response.status === 200) {
        const catalog = response.data as IReportCatalogItem[];
        dispatch({
          type: constants.reportsSetTypes,
          payload: deriveReportTypes(catalog),
        });
        return catalog;
      }
      return [];
    } catch (error) {
      dispatch(setOpenToast(true));
      dispatch(setVariantToast("error"));
      dispatch(
        setMessageToast(
          getErrorDetail(error, t("alerts.genericError") as string),
        ),
      );
      console.log((error as Error)?.message || error);
      return [];
    } finally {
      dispatch(setLoading(false));
    }
  };
};

/** Actualiza subtipos derivados del catálogo en el store. */
export const setReportSubTypesFromCatalog = (
  catalog: IReportCatalogItem[],
  idTipoReporte: number,
): ThunkResult<void> => {
  return (dispatch) => {
    dispatch({
      type: constants.reportsSetSubTypes,
      payload: deriveReportSubTypes(catalog, idTipoReporte),
    });
  };
};

/**
 * Vista previa estructurada del informe. Retorna datos sin guardar en el store.
 */
export const fetchReportData = (
  params: IReportFiltersData,
): ThunkResult<Promise<IReportData | null>> => {
  return async (dispatch) => {
    dispatch(setLoading(true));
    try {
      const response = await ReportsService.fetchReportData(params);
      if (response.status === 200) {
        return response.data as IReportData;
      }
      return null;
    } catch (error) {
      dispatch(setOpenToast(true));
      dispatch(setVariantToast("error"));
      dispatch(
        setMessageToast(
          getErrorDetail(error, t("alerts.genericError") as string),
        ),
      );
      console.error("Error loading report preview:", error);
      return null;
    } finally {
      dispatch(setLoading(false));
    }
  };
};

/**
 * Descarga el PDF del informe con los mismos filtros de la vista previa.
 */
export const fetchDownloadReportPdf = (
  params: IReportFiltersData,
): ThunkResult<Promise<void>> => {
  return async (dispatch) => {
    dispatch(setLoading(true));
    try {
      const res = await ReportsService.fetchReportPdf(params);
      const defaultFilename = `informe_${params.id_tipo_reporte}_${params.id_subtipo_reporte}_${params.anio}.pdf`;
      await handleBlobDownload(res, defaultFilename);

      dispatch(setOpenToast(true));
      dispatch(setVariantToast("success"));
      dispatch(setMessageToast(t("alerts.downloadSuccess") as string));
    } catch (error) {
      let message = getErrorDetail(error, t("alerts.downloadError") as string);

      const blob = (error as { response?: { data?: Blob } })?.response?.data;
      if (blob instanceof Blob) {
        try {
          const text = await blob.text();
          const json = JSON.parse(text) as {
            detail?: string;
            message?: string;
          };
          if (typeof json?.detail === "string" && json.detail.trim()) {
            message = json.detail.trim();
          } else if (typeof json?.message === "string" && json.message.trim()) {
            message = json.message.trim();
          }
        } catch {
          // keep message
        }
      }

      dispatch(setOpenToast(true));
      dispatch(setVariantToast("error"));
      dispatch(setMessageToast(message));
      console.error("Error downloading report pdf:", error);
    } finally {
      dispatch(setLoading(false));
    }
  };
};

export const clearReportTypes = () => ({
  type: constants.reportsClearTypes,
});

export const clearReportSubTypes = () => ({
  type: constants.reportsClearSubTypes,
});

async function errorInforme(error: unknown): Promise<Error> {
  const response = (error as { response?: { data?: unknown } })?.response;
  let data = response?.data;
  if (data instanceof Blob) {
    try {
      data = JSON.parse(await data.text());
    } catch {
      data = null;
    }
  }
  const detail = (data as { detail?: unknown })?.detail;
  return new Error(
    typeof detail === "string" ? detail : t("reports.requestError"),
  );
}

export const cargarCatalogoInformes =
  (): ThunkResult<Promise<InformeCatalogo[]>> => async () => {
    try {
      return (await ReportsService.catalogo()).data;
    } catch (error) {
      throw await errorInforme(error);
    }
  };

export const consultarInforme =
  (params: InformeParametros): ThunkResult<Promise<InformeDatos>> =>
  async () => {
    try {
      return (await ReportsService.consultar(params)).data;
    } catch (error) {
      throw await errorInforme(error);
    }
  };

export const descargarInforme =
  (params: InformeParametros): ThunkResult<Promise<void>> =>
  async (dispatch) => {
    try {
      const res = await ReportsService.descargar(params);
      await handleBlobDownload(res, `informe-${params.anio}.pdf`);
      dispatch(setVariantToast("success"));
      dispatch(setMessageToast(t("alerts.downloadSuccess")));
      dispatch(setOpenToast(true));
    } catch (error) {
      throw await errorInforme(error);
    }
  };
