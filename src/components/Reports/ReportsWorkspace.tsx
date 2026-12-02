import { useEffect, useMemo, useState } from "react";
import { useSelector } from "react-redux";
import { useTranslation } from "react-i18next";
import {
  BarChart3,
  Download,
  FileText,
  Filter,
  Info,
  RefreshCw,
} from "lucide-react";
import { AppState } from "../../redux/reducers/rootReducer";
import { useAppDispatchThunk } from "../../hooks/storeHooks";
import { fetchScheduleOptions } from "../../redux/actions/scheduleActions";
import {
  cargarCatalogoInformes,
  consultarInforme,
  descargarInforme,
} from "../../redux/actions/reportsActions";
import type {
  InformeCatalogo,
  InformeDatos,
  InformeParametros,
  InformeSeccion,
} from "../../interfaces/reports";
import { formatoInforme } from "../../helpers/ReportsHelper";
import ReportChart from "./ReportChart";
import * as S from "./ReportsWorkspaceStyles";

function Section({ section }: { section: InformeSeccion }) {
  const { t } = useTranslation();
  const [page, setPage] = useState(0);
  const perPage = 12;
  const rows = section.filas.slice(page * perPage, (page + 1) * perPage);
  const chart = section.grafica;
  const pagedChart =
    chart && chart.tipo === "barras"
      ? {
          ...chart,
          etiquetas: chart.etiquetas.slice(
            page * perPage,
            (page + 1) * perPage,
          ),
          series: chart.series.map((s) => ({
            ...s,
            valores: s.valores.slice(page * perPage, (page + 1) * perPage),
          })),
        }
      : chart;
  return (
    <S.Card id={section.id}>
      <h2>{section.titulo}</h2>
      {section.nota && <p>{section.nota}</p>}
      {pagedChart && <ReportChart chart={pagedChart} label={section.titulo} />}
      {section.filas.length ? (
        <>
          <S.TableWrap>
            <table aria-label={section.titulo}>
              <thead>
                <tr>
                  {section.columnas.map((c) => (
                    <th
                      scope="col"
                      className={c.formato === "texto" ? "" : "numeric"}
                      key={c.key}
                    >
                      {c.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row, i) => (
                  <tr key={page * perPage + i}>
                    {section.columnas.map((c) => (
                      <td
                        key={c.key}
                        className={c.formato === "texto" ? "" : "numeric"}
                      >
                        {formatoInforme(row[c.key], c.formato)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </S.TableWrap>
          <S.Pager>
            <span>
              {t("reports.rowCount", {
                from: page * perPage + 1,
                to: Math.min((page + 1) * perPage, section.filas.length),
                total: section.filas.length,
              })}
            </span>
            {section.filas.length > perPage && (
              <div>
                <S.Button
                  $secondary
                  disabled={page === 0}
                  onClick={() => setPage(page - 1)}
                  aria-label={t("reports.previous")}
                >
                  &larr;
                </S.Button>
                <S.Button
                  $secondary
                  disabled={(page + 1) * perPage >= section.filas.length}
                  onClick={() => setPage(page + 1)}
                  aria-label={t("reports.next")}
                >
                  &rarr;
                </S.Button>
              </div>
            )}
          </S.Pager>
        </>
      ) : (
        <p>{t("reports.noRecords")}</p>
      )}
    </S.Card>
  );
}

export default function ReportsWorkspace() {
  const { t } = useTranslation();
  const dispatch = useAppDispatchThunk();
  const options = useSelector((s: AppState) => s.schedule.options);
  const [catalog, setCatalog] = useState<InformeCatalogo[]>([]);
  const [catalogBusy, setCatalogBusy] = useState(true);
  const [catalogError, setCatalogError] = useState("");
  const [retry, setRetry] = useState(0);
  const [typeId, setTypeId] = useState(0);
  const [subtypeId, setSubtypeId] = useState(0);
  const [year, setYear] = useState(0);
  const [month, setMonth] = useState(0);
  const [municipality, setMunicipality] = useState(0);
  const [staffType, setStaffType] = useState(0);
  const [busy, setBusy] = useState(false);
  const [downloadBusy, setDownloadBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{
    key: string;
    data: InformeDatos;
    params: InformeParametros;
  } | null>(null);
  const months = t("scheduleViewer.months", {
    returnObjects: true,
  }) as string[];

  useEffect(() => {
    let active = true;
    setCatalogBusy(true);
    setCatalogError("");
    dispatch(cargarCatalogoInformes())
      .then((data) => {
        if (active) setCatalog(data);
      })
      .catch((e: Error) => {
        if (active) setCatalogError(e.message);
      })
      .finally(() => {
        if (active) setCatalogBusy(false);
      });
    dispatch(fetchScheduleOptions());
    return () => {
      active = false;
    };
  }, [dispatch, retry]);

  const periods = useMemo(
    () =>
      [...(options?.periodos || [])].sort(
        (a, b) => b.anio - a.anio || b.mes - a.mes,
      ),
    [options],
  );
  const years = [...new Set(periods.map((p) => p.anio))];
  const availableMonths = [
    ...new Set(periods.filter((p) => p.anio === year).map((p) => p.mes)),
  ];
  const types = [
    ...new Map(
      catalog.map((c) => [c.id_tipo_reporte, c.tipo_reporte]),
    ).entries(),
  ];
  const subtypes = catalog.filter((c) => c.id_tipo_reporte === typeId);
  const selected = subtypes.find((c) => c.id_subtipo_reporte === subtypeId);

  useEffect(() => {
    if (!year && periods.length) {
      setYear(periods[0].anio);
      setMonth(periods[0].mes);
    }
    if (!municipality && options?.municipios?.length)
      setMunicipality(options.municipios[0].id);
    if (!staffType && options?.tipos_personal_salud?.length)
      setStaffType(options.tipos_personal_salud[0].id);
  }, [periods, options, year, municipality, staffType]);

  const key = JSON.stringify([
    typeId,
    subtypeId,
    year,
    selected?.requiere_mes ? month : null,
    selected?.requiere_municipio ? municipality : null,
    staffType,
  ]);
  const current = result?.key === key ? result : null;
  const valid = !!(
    selected?.disponible &&
    year &&
    staffType &&
    (!selected.requiere_mes || month) &&
    (!selected.requiere_municipio || municipality)
  );

  async function preview() {
    if (!valid || !selected) return;
    const params: InformeParametros = {
      id_tipo_reporte: typeId,
      id_subtipo_reporte: subtypeId,
      anio: year,
      id_tipo_personal_salud: staffType,
      ...(selected.requiere_mes ? { mes: month } : {}),
      ...(selected.requiere_municipio ? { id_municipio: municipality } : {}),
    };
    setBusy(true);
    setError("");
    try {
      setResult({
        key,
        data: await dispatch(consultarInforme(params)),
        params,
      });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function download() {
    if (!current) return;
    setDownloadBusy(true);
    setError("");
    try {
      await dispatch(descargarInforme(current.params));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setDownloadBusy(false);
    }
  }

  return (
    <S.Page>
      <S.Wrap>
        <S.Header>
          <div>
            <span className="eyebrow">{t("reports.eyebrow")}</span>
            <h1>{t("reports.title")}</h1>
            <p>{t("reports.subtitle")}</p>
          </div>
          <BarChart3 size={42} strokeWidth={1.4} aria-hidden="true" />
        </S.Header>
        <S.Shell>
          <S.Panel aria-label={t("reports.filters")}>
            <h2>
              <Filter size={18} />
              {t("reports.filters")}
            </h2>
            {catalogError && (
              <S.Notice $error role="alert">
                {catalogError}
                <button onClick={() => setRetry(retry + 1)}>
                  {t("reports.retry")}
                </button>
              </S.Notice>
            )}
            <label htmlFor="report-type">{t("reports.type")}</label>
            <select
              id="report-type"
              disabled={busy || catalogBusy}
              value={typeId || ""}
              onChange={(e) => {
                setTypeId(Number(e.target.value));
                setSubtypeId(0);
                setError("");
              }}
            >
              <option value="">
                {catalogBusy ? t("reports.loadingCatalog") : t("common.select")}
              </option>
              {types.map(([id, name]) => (
                <option value={id} key={id}>
                  {name}
                </option>
              ))}
            </select>
            <label htmlFor="report-subtype">{t("reports.subtype")}</label>
            <select
              id="report-subtype"
              disabled={busy || !typeId}
              value={subtypeId || ""}
              onChange={(e) => {
                setSubtypeId(Number(e.target.value));
                setError("");
              }}
            >
              <option value="">{t("common.select")}</option>
              {subtypes.map((s) => (
                <option value={s.id_subtipo_reporte} key={s.id_subtipo_reporte}>
                  {s.subtipo_reporte}
                  {!s.disponible ? ` · ${t("reports.unavailable")}` : ""}
                </option>
              ))}
            </select>
            {selected && !selected.disponible && (
              <p role="status">{selected.motivo}</p>
            )}
            <label htmlFor="report-year">{t("common.year")}</label>
            <select
              id="report-year"
              disabled={busy}
              value={year || ""}
              onChange={(e) => {
                const y = Number(e.target.value);
                setYear(y);
                setMonth(periods.find((p) => p.anio === y)?.mes || 0);
              }}
            >
              {!years.length && (
                <option value="">{t("reports.noPeriods")}</option>
              )}
              {years.map((y) => (
                <option value={y} key={y}>
                  {y}
                </option>
              ))}
            </select>
            {selected?.requiere_mes && (
              <>
                <label htmlFor="report-month">{t("common.month")}</label>
                <select
                  id="report-month"
                  disabled={busy}
                  value={month || ""}
                  onChange={(e) => setMonth(Number(e.target.value))}
                >
                  {availableMonths.map((m) => (
                    <option value={m} key={m}>
                      {months[m - 1]}
                    </option>
                  ))}
                </select>
              </>
            )}
            {selected?.requiere_municipio ? (
              <>
                <label htmlFor="report-municipality">
                  {t("common.municipality")}
                </label>
                <select
                  id="report-municipality"
                  disabled={busy}
                  value={municipality || ""}
                  onChange={(e) => setMunicipality(Number(e.target.value))}
                >
                  {(options?.municipios || []).map((m) => (
                    <option value={m.id} key={m.id}>
                      {m.nombre}
                    </option>
                  ))}
                </select>
              </>
            ) : (
              selected && (
                <p>
                  <Info size={13} /> {t("reports.allMunicipalities")}
                </p>
              )
            )}
            <label htmlFor="report-staff">
              {t("scheduleViewer.healthPersonnelType")}
            </label>
            <select
              id="report-staff"
              disabled={busy}
              value={staffType || ""}
              onChange={(e) => setStaffType(Number(e.target.value))}
            >
              {(options?.tipos_personal_salud || []).map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nombre}
                </option>
              ))}
            </select>
            <S.Button
              style={{ width: "100%", marginTop: 24 }}
              disabled={!valid || busy}
              onClick={preview}
            >
              {busy ? <RefreshCw size={16} /> : <BarChart3 size={16} />}
              {busy ? t("reports.generating") : t("reports.preview")}
            </S.Button>
            <p>{t("reports.filtersHelp")}</p>
          </S.Panel>
          <S.Content aria-busy={busy}>
            {error && (
              <S.Notice $error role="alert">
                <Info size={16} />
                {error}
              </S.Notice>
            )}
            {busy ? (
              <S.Card>
                <S.Empty role="status">
                  <RefreshCw size={38} />
                  <h2>{t("reports.generating")}</h2>
                  <p>{t("reports.generatingHelp")}</p>
                </S.Empty>
              </S.Card>
            ) : current ? (
              <>
                <S.Card>
                  <S.Toolbar>
                    <div>
                      <h2>{current.data.titulo}</h2>
                      <p className="meta">
                        {current.data.contexto.municipio} ·{" "}
                        {current.data.contexto.tipo_personal} ·{" "}
                        {current.data.contexto.mes
                          ? `${months[current.data.contexto.mes - 1]} `
                          : ""}
                        {current.data.contexto.anio}
                      </p>
                    </div>
                    <div className="buttons">
                      <S.Button disabled={downloadBusy} onClick={download}>
                        <Download size={16} />
                        {downloadBusy
                          ? t("reports.downloading")
                          : t("reports.downloadPdf")}
                      </S.Button>
                    </div>
                  </S.Toolbar>
                </S.Card>
                <S.KPIs>
                  {current.data.indicadores.map((k) => (
                    <S.KPI key={k.label}>
                      <span>{k.label}</span>
                      <strong>{formatoInforme(k.valor, k.formato)}</strong>
                    </S.KPI>
                  ))}
                </S.KPIs>
                {!!current.data.advertencias.length && (
                  <S.Notice>
                    <Info size={17} />
                    <ul>
                      {current.data.advertencias.map((n, i) => (
                        <li key={i}>{n}</li>
                      ))}
                    </ul>
                  </S.Notice>
                )}
                <S.Card>
                  <p style={{ margin: 0 }}>{t("reports.readingHelp")}</p>
                </S.Card>
                {current.data.secciones.map((s) => (
                  <Section
                    key={`${current.key}-${s.id}-${current.data.generado_en}`}
                    section={s}
                  />
                ))}
                <S.Card>
                  <S.Method>
                    <summary>{t("reports.methodology")}</summary>
                    {current.data.metodologia.map((m, i) => (
                      <p key={i}>{m}</p>
                    ))}
                    <p>
                      {t("reports.generatedAt", {
                        date: new Date(current.data.generado_en).toLocaleString(
                          "es-CO",
                          { timeZone: "America/Bogota" },
                        ),
                      })}
                    </p>
                  </S.Method>
                </S.Card>
              </>
            ) : (
              <S.Card>
                <S.Empty>
                  <FileText size={46} strokeWidth={1.2} />
                  <h2>{t("reports.emptyTitle")}</h2>
                  <p>{t("reports.emptyDescription")}</p>
                </S.Empty>
              </S.Card>
            )}
          </S.Content>
        </S.Shell>
      </S.Wrap>
    </S.Page>
  );
}
