import React, {
  useEffect,
  useMemo,
  useState,
  useCallback,
  useRef,
} from "react";
import { useTranslation } from "react-i18next";
import { useSelector } from "react-redux";
import { ChevronUp } from "lucide-react";

import { AppState } from "../../redux/reducers/rootReducer";
import { useAppDispatchThunk } from "../../hooks/storeHooks";

import {
  fetchReportCatalog,
  setReportSubTypesFromCatalog,
  fetchReportData,
  fetchDownloadReportPdf,
} from "../../redux/actions/reportsActions";
import { fetchScheduleOptions } from "../../redux/actions/scheduleActions";
import {
  setOpenToast,
  setVariantToast,
  setMessageToast,
} from "../../redux/actions/helpersActions";

import { sortPeriodos, findPeriodo } from "../../helpers/ScheduleHelper";

import {
  IReportCatalogItem,
  IReportData,
  IReportFiltersData,
  IReportTypes,
  ISubReportTypes,
} from "../../interfaces/reports";
import { Periodo } from "../../interfaces/schedule";

import ReportKpis from "./ReportKpis";
import ReportSectionTable from "./ReportSectionTable";
import ReportChart from "./ReportChart";

import {
  Page,
  Wrap,
  Card,
  Title,
  Subtitle,
  Grid,
  FormGroup,
  Label,
  Select,
  Button,
  SecondaryButton,
  Actions,
  ActionsHint,
  Section,
  SectionTitle,
  Spacer,
  Hint,
  PreviewCard,
  PreviewTitle,
  PreviewMeta,
  SectionBlock,
  SectionHeading,
  SectionNote,
  AlertList,
  MethodologyDetails,
  EmptyPreview,
  BackToFiltersButton,
  BackToFiltersLabel,
} from "./ReportsStyles";

const Reports: React.FC = () => {
  const { t } = useTranslation();
  const dispatchThunk = useAppDispatchThunk();

  const { loading } = useSelector((s: AppState) => s.helpers);
  const { reportTypes, subReportTypes } = useSelector(
    (s: AppState) => s.reports,
  );
  const { options } = useSelector((s: AppState) => s.schedule);

  const [catalog, setCatalog] = useState<IReportCatalogItem[]>([]);
  const [selectedType, setSelectedType] = useState<number | null>(null);
  const [selectedSubType, setSelectedSubType] = useState<number | null>(null);
  const [selectedPeriodo, setSelectedPeriodo] = useState<Periodo | null>(null);
  const [selectedMunicipio, setSelectedMunicipio] = useState<number | null>(
    null,
  );
  const [selectedTipoPersonal, setSelectedTipoPersonal] = useState<
    number | null
  >(null);
  const [preview, setPreview] = useState<IReportData | null>(null);
  const [previewHighlight, setPreviewHighlight] = useState(false);
  const [showBackToFilters, setShowBackToFilters] = useState(false);
  const previewRef = useRef<HTMLDivElement>(null);
  const filtersRef = useRef<HTMLDivElement>(null);

  const MONTHS = useMemo(
    () => t("scheduleViewer.months", { returnObjects: true }) as string[],
    [t],
  );

  const sortedPeriodos = useMemo(() => {
    if (!options?.periodos) return [];
    return sortPeriodos(options.periodos);
  }, [options?.periodos]);

  const selectedCatalogItem = useMemo(() => {
    if (selectedType == null || selectedSubType == null) return null;
    return (
      catalog.find(
        (item) =>
          item.id_tipo_reporte === selectedType &&
          item.id_subtipo_reporte === selectedSubType,
      ) ?? null
    );
  }, [catalog, selectedType, selectedSubType]);

  const requiresMonth = selectedCatalogItem?.requiere_mes ?? true;
  const requiresMunicipio = selectedCatalogItem?.requiere_municipio ?? true;
  const subtypeUnavailable =
    selectedCatalogItem != null && !selectedCatalogItem.disponible;

  useEffect(() => {
    if (!options) dispatchThunk(fetchScheduleOptions());
    dispatchThunk(fetchReportCatalog()).then((items) => {
      setCatalog(items ?? []);
    });
  }, [dispatchThunk, options]);

  useEffect(() => {
    if (selectedType != null && catalog.length) {
      dispatchThunk(setReportSubTypesFromCatalog(catalog, selectedType));
      setSelectedSubType(null);
      setPreview(null);
    }
  }, [dispatchThunk, selectedType, catalog]);

  useEffect(() => {
    if (!options) return;
    setSelectedPeriodo((prev) => prev || sortedPeriodos[0] || null);
    setSelectedMunicipio((prev) => prev ?? options.municipios?.[0]?.id ?? null);
    setSelectedTipoPersonal(
      (prev) => prev ?? options.tipos_personal_salud?.[0]?.id ?? null,
    );
  }, [options, sortedPeriodos]);

  const clearPreview = useCallback(() => {
    setPreview(null);
    setPreviewHighlight(false);
  }, []);

  const handlePeriodoChange = useCallback(
    (field: "mes" | "anio", value: number) => {
      if (!sortedPeriodos.length) return;
      const current = selectedPeriodo;
      let found: Periodo | null = null;

      if (field === "mes") {
        found = findPeriodo(
          sortedPeriodos,
          current?.anio ?? sortedPeriodos[0].anio,
          value,
          undefined,
          value,
        );
      } else {
        found = findPeriodo(
          sortedPeriodos,
          value,
          current?.mes ?? sortedPeriodos[0].mes,
          value,
          undefined,
        );
      }
      setSelectedPeriodo(found);
      clearPreview();
    },
    [sortedPeriodos, selectedPeriodo, clearPreview],
  );

  const canShowFilters = selectedType != null && selectedSubType != null;

  const buildFilters = useCallback((): IReportFiltersData | null => {
    if (
      !selectedPeriodo ||
      selectedTipoPersonal == null ||
      selectedType == null ||
      selectedSubType == null
    ) {
      return null;
    }
    if (requiresMunicipio && selectedMunicipio == null) return null;

    const payload: IReportFiltersData = {
      id_tipo_reporte: selectedType,
      id_subtipo_reporte: selectedSubType,
      anio: selectedPeriodo.anio,
      id_tipo_personal_salud: selectedTipoPersonal,
    };
    if (requiresMonth) payload.mes = selectedPeriodo.mes;
    if (requiresMunicipio && selectedMunicipio != null) {
      payload.id_municipio = selectedMunicipio;
    }
    return payload;
  }, [
    selectedPeriodo,
    selectedTipoPersonal,
    selectedType,
    selectedSubType,
    selectedMunicipio,
    requiresMonth,
    requiresMunicipio,
  ]);

  const showMissingFiltersToast = useCallback(() => {
    dispatchThunk((dispatch) => {
      dispatch(setOpenToast(true));
      dispatch(setVariantToast("error"));
      dispatch(setMessageToast(t("alerts.missingFilters") as string));
    });
  }, [dispatchThunk, t]);

  const handleConsult = async () => {
    if (subtypeUnavailable) {
      dispatchThunk((dispatch) => {
        dispatch(setOpenToast(true));
        dispatch(setVariantToast("error"));
        dispatch(
          setMessageToast(
            selectedCatalogItem?.motivo || (t("reports.unavailable") as string),
          ),
        );
      });
      return;
    }

    const payload = buildFilters();
    if (!payload) {
      showMissingFiltersToast();
      return;
    }

    const data = await dispatchThunk(fetchReportData(payload));
    if (!data) return;

    setPreview(data);
    setPreviewHighlight(true);
  };

  useEffect(() => {
    if (!preview) return;

    let cancelled = false;

    const scrollToPreview = () => {
      if (cancelled || !previewRef.current) return;
      previewRef.current.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
      previewRef.current.focus({ preventScroll: true });
    };

    // Primer scroll al montar la tarjeta; segundo por si las gráficas estiran el layout.
    const firstScroll = window.setTimeout(scrollToPreview, 50);
    const secondScroll = window.setTimeout(scrollToPreview, 400);
    const highlightTimer = window.setTimeout(
      () => setPreviewHighlight(false),
      1800,
    );

    return () => {
      cancelled = true;
      window.clearTimeout(firstScroll);
      window.clearTimeout(secondScroll);
      window.clearTimeout(highlightTimer);
    };
  }, [preview]);

  useEffect(() => {
    if (!preview) {
      setShowBackToFilters(false);
      return;
    }

    const updateVisibility = () => {
      const filtersEl = filtersRef.current;
      if (!filtersEl) return;
      const rect = filtersEl.getBoundingClientRect();
      setShowBackToFilters(rect.bottom < 96);
    };

    updateVisibility();
    window.addEventListener("scroll", updateVisibility, { passive: true });
    window.addEventListener("resize", updateVisibility);
    return () => {
      window.removeEventListener("scroll", updateVisibility);
      window.removeEventListener("resize", updateVisibility);
    };
  }, [preview]);

  const scrollToFilters = useCallback(() => {
    // Sube al tope para no dejar visible un pedazo de la vista previa.
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const handleDownload = async () => {
    if (subtypeUnavailable) return;
    const payload = buildFilters();
    if (!payload) {
      showMissingFiltersToast();
      return;
    }
    await dispatchThunk(fetchDownloadReportPdf(payload));
  };

  return (
    <Page>
      <Wrap>
        <Card ref={filtersRef}>
          <Title>{t("reports.title")}</Title>
          <Subtitle>{t("reports.subtitle")}</Subtitle>

          <Grid $cols={2}>
            <FormGroup>
              <Label>{t("reports.type")}</Label>
              <Select
                value={selectedType ?? ""}
                onChange={(e) => {
                  setSelectedType(Number(e.target.value) || null);
                  clearPreview();
                }}
              >
                <option value="">{t("common.select")}</option>
                {(reportTypes ?? []).map((rt: IReportTypes) => (
                  <option key={rt.id} value={rt.id}>
                    {rt.nombre}
                  </option>
                ))}
              </Select>
            </FormGroup>

            <FormGroup>
              <Label>{t("reports.subtype")}</Label>
              <Select
                disabled={selectedType == null}
                value={selectedSubType ?? ""}
                onChange={(e) => {
                  setSelectedSubType(Number(e.target.value) || null);
                  clearPreview();
                }}
              >
                <option value="">{t("common.select")}</option>
                {(subReportTypes ?? []).map((st: ISubReportTypes) => (
                  <option
                    key={st.id}
                    value={st.id}
                    disabled={st.disponible === false}
                  >
                    {st.nombre}
                    {st.disponible === false
                      ? ` (${t("reports.unavailableShort")})`
                      : ""}
                  </option>
                ))}
              </Select>
              {subtypeUnavailable && selectedCatalogItem?.motivo ? (
                <Hint>{selectedCatalogItem.motivo}</Hint>
              ) : null}
            </FormGroup>
          </Grid>

          {canShowFilters && !subtypeUnavailable && (
            <>
              <Spacer $size="lg" />

              <Section>
                <SectionTitle>{t("common.period")}</SectionTitle>
                <Grid $cols={requiresMonth ? 2 : 1}>
                  <FormGroup>
                    <Label>{t("common.year")}</Label>
                    <Select
                      value={selectedPeriodo?.anio ?? ""}
                      onChange={(e) =>
                        handlePeriodoChange(
                          "anio",
                          parseInt(e.target.value, 10),
                        )
                      }
                    >
                      {Array.from(
                        new Set(sortedPeriodos.map((p) => p.anio)),
                      ).map((anio) => (
                        <option key={anio} value={anio}>
                          {anio}
                        </option>
                      ))}
                    </Select>
                  </FormGroup>

                  {requiresMonth && (
                    <FormGroup>
                      <Label>{t("common.month")}</Label>
                      <Select
                        value={selectedPeriodo?.mes ?? ""}
                        onChange={(e) =>
                          handlePeriodoChange(
                            "mes",
                            parseInt(e.target.value, 10),
                          )
                        }
                      >
                        {sortedPeriodos.map((p) => (
                          <option key={`${p.anio}-${p.mes}`} value={p.mes}>
                            {MONTHS[(p.mes - 1 + 12) % 12]}
                          </option>
                        ))}
                      </Select>
                    </FormGroup>
                  )}
                </Grid>
              </Section>

              <Spacer $size="md" />

              <Grid $cols={requiresMunicipio ? 2 : 1}>
                {requiresMunicipio && (
                  <FormGroup>
                    <Label>{t("common.municipality")}</Label>
                    <Select
                      value={selectedMunicipio ?? ""}
                      onChange={(e) => {
                        setSelectedMunicipio(parseInt(e.target.value, 10));
                        clearPreview();
                      }}
                    >
                      {(options?.municipios || []).map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.nombre}
                        </option>
                      ))}
                    </Select>
                  </FormGroup>
                )}

                <FormGroup>
                  <Label>{t("scheduleViewer.healthPersonnelType")}</Label>
                  <Select
                    value={selectedTipoPersonal ?? ""}
                    onChange={(e) => {
                      setSelectedTipoPersonal(parseInt(e.target.value, 10));
                      clearPreview();
                    }}
                  >
                    {(options?.tipos_personal_salud || []).map((tp) => (
                      <option key={tp.id} value={tp.id}>
                        {tp.nombre}
                      </option>
                    ))}
                  </Select>
                </FormGroup>
              </Grid>

              <Actions>
                <ActionsHint>{t("reports.actionsHint")}</ActionsHint>
                <SecondaryButton
                  type="button"
                  onClick={handleConsult}
                  disabled={loading}
                >
                  {t("reports.consult")}
                </SecondaryButton>
                <Button
                  type="button"
                  onClick={handleDownload}
                  disabled={loading}
                >
                  {t("reports.downloadPdf")}
                </Button>
              </Actions>
            </>
          )}
        </Card>

        {preview && (
          <PreviewCard
            ref={previewRef}
            tabIndex={-1}
            $highlight={previewHighlight}
            aria-live="polite"
          >
            <PreviewTitle>{preview.titulo}</PreviewTitle>
            <PreviewMeta>
              {preview.contexto.municipio}
              {" · "}
              {preview.contexto.tipo_personal}
              {" · "}
              {preview.contexto.anio}
              {preview.contexto.mes != null
                ? ` · ${MONTHS[(preview.contexto.mes - 1 + 12) % 12]}`
                : ""}
            </PreviewMeta>

            {preview.advertencias?.length > 0 && (
              <AlertList>
                {preview.advertencias.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </AlertList>
            )}

            {preview.sin_datos ? (
              <EmptyPreview>{t("reports.noData")}</EmptyPreview>
            ) : (
              <>
                <ReportKpis indicators={preview.indicadores} />

                {preview.secciones.map((section) => (
                  <SectionBlock key={section.id}>
                    <SectionHeading>{section.titulo}</SectionHeading>
                    {section.nota ? (
                      <SectionNote>{section.nota}</SectionNote>
                    ) : null}
                    {section.grafica ? (
                      <ReportChart chart={section.grafica} />
                    ) : null}
                    <ReportSectionTable
                      columns={section.columnas}
                      rows={section.filas}
                    />
                  </SectionBlock>
                ))}
              </>
            )}

            {preview.metodologia?.length > 0 && (
              <MethodologyDetails>
                <summary>{t("reports.methodology")}</summary>
                <ul>
                  {preview.metodologia.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </MethodologyDetails>
            )}
          </PreviewCard>
        )}
      </Wrap>

      {preview ? (
        <BackToFiltersButton
          type="button"
          $visible={showBackToFilters}
          onClick={scrollToFilters}
          aria-label={t("reports.backToFilters")}
          title={t("reports.backToFilters")}
          aria-hidden={!showBackToFilters}
          tabIndex={showBackToFilters ? 0 : -1}
        >
          <ChevronUp size={18} aria-hidden />
          <BackToFiltersLabel>{t("reports.backToFilters")}</BackToFiltersLabel>
        </BackToFiltersButton>
      ) : null}
    </Page>
  );
};

export default Reports;
