import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useSelector } from "react-redux";
import { AppState } from "../../redux/reducers/rootReducer";
import { useAppDispatchThunk } from "../../hooks/storeHooks";
import { fetchScheduleProgress } from "../../redux/actions/scheduleActions";
import {
  setOpenToast,
  setVariantToast,
  setMessageToast,
} from "../../redux/actions/helpersActions";
import ScheduleService from "../../services/schedule/scheduleService";
import {
  IAvanceDiligenciamiento,
  IOptionsResponse,
  Periodo,
} from "../../interfaces/schedule";
import { RolesDatabase } from "../../constants/schedule.constants";
import {
  sortPeriodos,
  periodosForYear,
  resolvePeriodoSelection,
} from "../../helpers/ScheduleHelper";
import {
  buildMunicipioProgressRows,
  getProgressTraffic,
} from "../../helpers/ScheduleProgressHelper";
import {
  Page,
  Card,
  Title,
  Subtitle,
  ProgressHeader,
  ProgressFilters,
  ProgressFilterGroup,
  ProgressSelect,
  ProgressKpi,
  ProgressKpiItem,
  ProgressKpiLabel,
  ProgressKpiValue,
  ProgressList,
  ProgressRow,
  ProgressRowHeader,
  ProgressMunicipio,
  ProgressMunicipioName,
  ProgressBarTrack,
  ProgressBarFill,
  ProgressPct,
  ProgressDetails,
  ProgressDetailRow,
  ProgressEmpty,
} from "./ScheduleProgressStyles";

const formatPct = (value: number | null | undefined): string => {
  if (value == null) return "N/D";
  return `${value.toLocaleString("es-CO", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })} %`;
};

const ScheduleProgress: React.FC = () => {
  const { t } = useTranslation();
  const dispatchThunk = useAppDispatchThunk();
  const { userData } = useSelector((state: AppState) => state.user);
  const { loading } = useSelector((state: AppState) => state.helpers);

  const roleId = userData?.roles?.id as number | undefined;
  const isMunicipioScoped =
    roleId === RolesDatabase.COORDINADOR ||
    roleId === RolesDatabase.DILIGENCIADOR;
  const forcedMunicipio = isMunicipioScoped
    ? (userData?.user?.id_municipio ?? null)
    : null;

  const [localOptions, setLocalOptions] = useState<IOptionsResponse | null>(
    null,
  );
  const [progress, setProgress] = useState<IAvanceDiligenciamiento | null>(
    null,
  );
  const [selectedPeriodo, setSelectedPeriodo] = useState<Periodo | null>(null);
  const [selectedTipo, setSelectedTipo] = useState<number | "">("");
  const [expanded, setExpanded] = useState<Record<number, boolean>>({});
  const [periodTouched, setPeriodTouched] = useState(false);

  const MONTHS = useMemo(
    () => t("scheduleViewer.months", { returnObjects: true }) as string[],
    [t],
  );

  const sortedPeriodos = useMemo(() => {
    if (!localOptions?.periodos) return [];
    return sortPeriodos(localOptions.periodos);
  }, [localOptions?.periodos]);

  const municipios = useMemo(() => {
    const all = localOptions?.municipios ?? [];
    if (forcedMunicipio != null) {
      return all.filter((m) => m.id === forcedMunicipio);
    }
    return all;
  }, [localOptions?.municipios, forcedMunicipio]);

  const loadProgress = useCallback(
    async (
      periodo: Periodo | null,
      tipo: number | "",
      useDefaultPeriod: boolean,
    ) => {
      const params: {
        anio?: number;
        mes?: number;
        id_municipio?: number;
        id_tipo_personal_salud?: number;
      } = {};

      if (!useDefaultPeriod && periodo) {
        params.anio = periodo.anio;
        params.mes = periodo.mes;
      }
      if (forcedMunicipio != null) params.id_municipio = forcedMunicipio;
      if (tipo !== "") params.id_tipo_personal_salud = tipo;

      const data = await dispatchThunk(fetchScheduleProgress(params));
      setProgress(data);
      if (data?.anio != null && data?.mes != null) {
        setSelectedPeriodo({ anio: data.anio, mes: data.mes });
      }
    },
    [dispatchThunk, forcedMunicipio],
  );

  useEffect(() => {
    let active = true;

    (async () => {
      try {
        const res = await ScheduleService.getOptions();
        if (!active || res.status !== 200) return;
        setLocalOptions(res.data as IOptionsResponse);
      } catch {
        if (!active) return;
        dispatchThunk((dispatch) => {
          dispatch(setOpenToast(true));
          dispatch(setVariantToast("error"));
          dispatch(setMessageToast(t("alerts.genericError")));
        });
      }
    })();

    loadProgress(null, "", true);

    return () => {
      active = false;
    };
  }, [dispatchThunk, loadProgress, t]);

  const rows = useMemo(
    () => buildMunicipioProgressRows(progress?.cuadros ?? [], municipios),
    [progress?.cuadros, municipios],
  );

  const monthsForSelectedYear = useMemo(
    () => periodosForYear(sortedPeriodos, selectedPeriodo?.anio),
    [sortedPeriodos, selectedPeriodo?.anio],
  );

  const handlePeriodoChange = (field: "anio" | "mes", value: number) => {
    if (!sortedPeriodos.length) return;
    const found = resolvePeriodoSelection(
      sortedPeriodos,
      selectedPeriodo ?? sortedPeriodos[0],
      field,
      value,
    );
    setSelectedPeriodo(found);
    setPeriodTouched(true);
    loadProgress(found, selectedTipo, false);
  };

  const handleTipoChange = (value: string) => {
    const next: number | "" = value === "" ? "" : parseInt(value, 10);
    setSelectedTipo(next);
    loadProgress(selectedPeriodo, next, !periodTouched);
  };

  const periodLabel =
    progress?.anio != null && progress?.mes != null
      ? `${MONTHS[(progress.mes - 1 + 12) % 12]} ${progress.anio}`
      : t("scheduleProgress.noPeriod");

  const totales = progress?.totales;

  return (
    <Page>
      <Card>
        <Title>{t("scheduleProgress.title")}</Title>
        <Subtitle>
          {t("scheduleProgress.subtitle", { period: periodLabel })}
        </Subtitle>

        <ProgressHeader>
          <ProgressFilters>
            <ProgressFilterGroup>
              {t("common.year")}
              <ProgressSelect
                value={selectedPeriodo?.anio ?? ""}
                disabled={!sortedPeriodos.length || loading}
                onChange={(e) =>
                  handlePeriodoChange("anio", parseInt(e.target.value, 10))
                }
              >
                {Array.from(new Set(sortedPeriodos.map((p) => p.anio))).map(
                  (anio) => (
                    <option key={anio} value={anio}>
                      {anio}
                    </option>
                  ),
                )}
              </ProgressSelect>
            </ProgressFilterGroup>

            <ProgressFilterGroup>
              {t("common.month")}
              <ProgressSelect
                value={selectedPeriodo?.mes ?? ""}
                disabled={!sortedPeriodos.length || loading}
                onChange={(e) =>
                  handlePeriodoChange("mes", parseInt(e.target.value, 10))
                }
              >
                {monthsForSelectedYear.map((p) => (
                  <option key={`${p.anio}-${p.mes}`} value={p.mes}>
                    {MONTHS[(p.mes - 1 + 12) % 12]}
                  </option>
                ))}
              </ProgressSelect>
            </ProgressFilterGroup>

            <ProgressFilterGroup>
              {t("scheduleViewer.healthPersonnelType")}
              <ProgressSelect
                value={selectedTipo}
                disabled={loading}
                onChange={(e) => handleTipoChange(e.target.value)}
              >
                <option value="">{t("common.all")}</option>
                {(localOptions?.tipos_personal_salud || []).map((tp) => (
                  <option key={tp.id} value={tp.id}>
                    {tp.nombre}
                  </option>
                ))}
              </ProgressSelect>
            </ProgressFilterGroup>
          </ProgressFilters>
        </ProgressHeader>

        <ProgressKpi>
          <ProgressKpiItem>
            <ProgressKpiLabel>
              {t("scheduleProgress.totalPct")}
            </ProgressKpiLabel>
            <ProgressKpiValue>
              {formatPct(totales?.porcentaje_diligenciado)}
            </ProgressKpiValue>
          </ProgressKpiItem>
          <ProgressKpiItem>
            <ProgressKpiLabel>
              {t("scheduleProgress.filledCells")}
            </ProgressKpiLabel>
            <ProgressKpiValue>
              {totales
                ? `${totales.casillas_diligenciadas} / ${totales.casillas_posibles}`
                : "N/D"}
            </ProgressKpiValue>
          </ProgressKpiItem>
          <ProgressKpiItem>
            <ProgressKpiLabel>
              {t("scheduleProgress.assignedStaff")}
            </ProgressKpiLabel>
            <ProgressKpiValue>
              {totales?.personal_asignado ?? "N/D"}
            </ProgressKpiValue>
          </ProgressKpiItem>
        </ProgressKpi>

        {!rows.length ? (
          <ProgressEmpty>{t("scheduleProgress.empty")}</ProgressEmpty>
        ) : (
          <ProgressList>
            {rows.map((row) => {
              const traffic = getProgressTraffic(row.porcentaje_diligenciado);
              const pct = row.porcentaje_diligenciado ?? 0;
              const isOpen = !!expanded[row.id_municipio];

              return (
                <ProgressRow key={row.id_municipio}>
                  <ProgressRowHeader
                    type="button"
                    onClick={() =>
                      setExpanded((prev) => ({
                        ...prev,
                        [row.id_municipio]: !prev[row.id_municipio],
                      }))
                    }
                    aria-expanded={isOpen}
                  >
                    <ProgressMunicipio>
                      <ProgressMunicipioName>
                        {row.municipio}
                        {row.sinCuadro
                          ? ` · ${t("scheduleProgress.noSchedule")}`
                          : ""}
                      </ProgressMunicipioName>
                      <ProgressBarTrack>
                        <ProgressBarFill
                          $pct={row.sinCuadro ? 0 : pct}
                          $traffic={row.sinCuadro ? "empty" : traffic}
                        />
                      </ProgressBarTrack>
                    </ProgressMunicipio>
                    <ProgressPct>
                      {row.sinCuadro
                        ? t("scheduleProgress.noSchedule")
                        : formatPct(row.porcentaje_diligenciado)}
                    </ProgressPct>
                  </ProgressRowHeader>

                  {isOpen && !row.sinCuadro && (
                    <ProgressDetails>
                      {row.detalles.map((detalle) => (
                        <ProgressDetailRow key={detalle.id_cuadro_mes}>
                          <span>{detalle.tipo_personal_salud}</span>
                          <strong>
                            {formatPct(detalle.porcentaje_diligenciado)}
                            {" · "}
                            {detalle.casillas_diligenciadas}/
                            {detalle.casillas_posibles}
                          </strong>
                        </ProgressDetailRow>
                      ))}
                    </ProgressDetails>
                  )}
                </ProgressRow>
              );
            })}
          </ProgressList>
        )}
      </Card>
    </Page>
  );
};

export default ScheduleProgress;
