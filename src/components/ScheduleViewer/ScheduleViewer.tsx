import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useSelector } from "react-redux";
import { Download, ArrowLeft } from "lucide-react";

import LoadingSpinner from "../Shared/LoadingSpinner/LoadingSpinner";
import {
  FormState,
  IScheduleMonthParams,
  PersonalDeSalud,
  IParamsGenericQuery,
  IAttentionTypesResponse,
  IDataEditScheduleData,
  IDataAddPatient,
  IPatientsData,
  IDataAddUnmetDemand,
} from "../../interfaces/schedule";

import {
  PageContainer,
  ContentWrapper,
  FormCard,
  PageTitle,
  PageSubtitle,
  ScheduleTitle,
  FormGrid,
  FormSelect,
  FormButton,
  FormCheckbox,
  FormLabel,
  TableSection,
  TableHeader,
  TableControls,
  TableContainer,
  DataTable,
  TableHead,
  TableBody,
  HeaderCell,
  DataCell,
  StaffNameCell,
  HoursDataRow,
  NoveltyDataRow,
  PatientsDataRow,
  TotalDataRow,
  BackButton,
  DownloadButton,
  LoadingOverlay,
  HintWrapper,
  InputField,
  SelectField,
  SupportStaffButton,
  EmptyState,
  EmptyStateTitle,
  EmptyStateText,
} from "./ScheduleViewerStyles";

import { AppState } from "../../redux/reducers/rootReducer";
import {
  fetchScheduleByMonth,
  fetchScheduleOptions,
  clearScheduleMonth,
  clearScheduleOptions,
  fetchEditableOptions,
  fetchAttentionTypes,
  editScheduleDay,
  editScheduleDayWithInterval,
  addPatients,
  fetchTotalPatientsByMonth,
  fetchSiauTypes,
  fetchUnmetDemand,
  addUnmetDemand,
} from "../../redux/actions/scheduleActions";
import { useAppDispatchThunk } from "../../hooks/storeHooks";
import { useDelayedLoading } from "../../hooks/useDelayedLoading";
import {
  getDayAbbreviation,
  daysInMonth,
  generateDaysArray,
  createDayBuckets,
  isValidFormState,
  formatPersonName,
  formatSignedDecimal,
  getNoveltyJustifications,
  parseSignedDecimal,
  sanitizeSignedDecimal,
  sumNoveltyHours,
  sortPeriodos,
  mesesDisponibles,
  resolvePeriodoSelection,
  schedulePdfFilename,
} from "../../helpers/ScheduleHelper";
import { IDownloadSchedule } from "../../interfaces/utils";
import { fetchDownloadSchedule } from "../../redux/actions/utilsActions";
import {
  CURRENT_MONTH_TURNOS_EDIT_THROUGH_DAY,
  PersonalTypesDatabase,
  PREVIOUS_MONTH_EDIT_GRACE_DAYS,
  RoleId,
  Roles,
  RolesDatabase,
  requiresScheduleInterval,
} from "../../constants/schedule.constants";
import { SiauTypesTable } from "./siau/SiauTypesTable";
import { SupportStaff } from "./supportStaff/SupportStaff";
import { getPatientsTraffic } from "../../helpers/PatientsColor";
import {
  canManageScheduleStaff,
  hasIngenieroAccess,
} from "../../utils/permissions";
import ConfirmDialog from "../Common/confirmDialog/ConfirmDialog";
import FormScheduleDayInterval from "./forms/FormScheduleDayInterval";
import {
  createEmptyInterval,
  IntervalHhMm,
  isValidScheduleIntervals,
  roundedIntervalHours,
  toApiTime,
} from "../../helpers/ScheduleIntervalHelper";

interface ScheduleViewerProps {
  editable?: boolean;
}

type PendingIntervalEdit = {
  cellKey: string;
  previousSigla: string;
  payload: IDataEditScheduleData;
  sigla: string;
};

interface FetchPatientsResponse {
  data: IPatientsData[];
}

interface FetchDataAddUnmetDemandResponse {
  data: IDataAddUnmetDemand[];
}

type DayHourSplit = {
  programmed: number;
  novelty: number;
};

type PersonHourTotals = DayHourSplit & {
  total: number;
  byDay: Record<number, DayHourSplit>;
};

type ScheduleHourTotals = {
  byPerson: Record<number, PersonHourTotals>;
  byDay: Record<number, DayHourSplit & { total: number }>;
  programmed: number;
  novelty: number;
  total: number;
};

const EMPTY_SUMMARY: Array<number | null> = [null, null, null];

function addHours(left: number, right: number): number {
  return Math.round((left + right) * 100) / 100;
}

function SummaryCells({
  cellKey,
  values,
}: {
  cellKey: string;
  values: Array<number | null>;
}) {
  return (
    <>
      {values.map((value, index) => (
        <DataCell key={`${cellKey}-${index}`} $center $summary>
          {value == null ? "" : formatSignedDecimal(value)}
        </DataCell>
      ))}
    </>
  );
}

const ScheduleViewer: React.FC<ScheduleViewerProps> = ({
  editable = false,
}) => {
  const { t } = useTranslation();
  const dispatchThunk = useAppDispatchThunk();

  const { loading } = useSelector((state: AppState) => state.helpers);
  const showLoading = useDelayedLoading(loading);
  const { userData } = useSelector((state: AppState) => state.user);
  const { options, monthData, attentionTypes, siauTypes } = useSelector(
    (state: AppState) => state.schedule,
  );
  //SUPPORT STAFF
  const [showSupportStaff, setShowSupportStaff] = useState<boolean>(false);

  const editableParams: IParamsGenericQuery = {
    id_user: userData.user.id,
  };

  const rolesQueForzanMunicipio = [Roles.COORDINADOR, Roles.PERSONAL_SALUD];

  const roleIdNum = userData?.roles?.id as number | undefined;

  const canEditScheduleStaff = canManageScheduleStaff(roleIdNum);

  const isSiauRole =
    roleIdNum === RolesDatabase.COORDINADOR_SIAU ||
    hasIngenieroAccess(roleIdNum) ||
    roleIdNum === RolesDatabase.SIAU;

  // Personal Salud (médico): ve novedades/pacientes en solo lectura; no ve SIAU
  const isPersonalSaludRole = roleIdNum === RolesDatabase.PERSONAL_SALUD;
  // Registra el total de pacientes desde Visualización.
  const isDiligenciadorRole = roleIdNum === RolesDatabase.DILIGENCIADOR;

  const canManagePatients = useMemo(() => {
    return (
      userData?.roles?.id === RolesDatabase.COORDINADOR ||
      userData?.roles?.id === RolesDatabase.DILIGENCIADOR ||
      hasIngenieroAccess(userData?.roles?.id)
    );
  }, [userData?.roles?.id]);

  // Permisos para SIAU: sólo roles 4 o 5 y únicamente en viewer (no en modo editable de turnos)
  const canManageSiau = useMemo(
    () => !editable && !!isSiauRole,
    [editable, isSiauRole],
  );

  const forceMunicipio = useMemo(() => {
    const rId = userData?.roles?.id as RoleId | undefined;
    return rId && rolesQueForzanMunicipio.includes(rId)
      ? (userData?.user?.id_municipio ?? null)
      : null;
  }, [userData]);

  // --- Form state ---
  const [formState, setFormState] = useState<FormState>({
    selectedPeriodo: null,
    selectedTipo: null,
    selectedMunicipio: null,
  });

  // SIAU solo aplica cuando el tipo de personal seleccionado es Médico
  const isMedicoSelected =
    formState.selectedTipo === PersonalTypesDatabase.MEDICO;

  const today = new Date();
  const todayYear = today.getFullYear();
  const todayMonth = today.getMonth() + 1;
  const todayDay = today.getDate();
  const selectedPeriod = formState.selectedPeriodo;
  const isCurrentSelectedMonth =
    selectedPeriod?.anio === todayYear && selectedPeriod?.mes === todayMonth;

  // Mes calendario anterior (incluye cambio de año: enero → diciembre del año previo).
  // El mes anterior no viene en opciones-editables: su edición de novedades/pacientes
  // se hace en Visualización, solo durante la ventana de gracia del mes en curso.
  // Excepción de pacientes: el diligenciador edita cualquier mes pasado y el mes
  // en curso hasta hoy (canEditPatientsDay).
  const previousMonth = todayMonth === 1 ? 12 : todayMonth - 1;
  const previousYear = todayMonth === 1 ? todayYear - 1 : todayYear;
  const isPreviousSelectedMonth =
    selectedPeriod?.anio === previousYear &&
    selectedPeriod?.mes === previousMonth;
  const isInPreviousMonthGracePeriod =
    todayDay <= PREVIOUS_MONTH_EDIT_GRACE_DAYS;
  // Solo en Visualización (no editable): mes anterior + días 1..N del mes actual.
  const canEditPreviousMonthInViewer =
    !editable && isPreviousSelectedMonth && isInPreviousMonthGracePeriod;

  // Turnos: meses futuros, el mes en curso hasta el día 10, o un permiso
  // especial vigente para el año/mes seleccionado (también después del día 10).
  const selectedMonthValue = selectedPeriod
    ? selectedPeriod.anio * 12 + selectedPeriod.mes
    : null;
  const currentMonthValue = todayYear * 12 + todayMonth;
  const isFutureSelectedMonth =
    selectedMonthValue !== null && selectedMonthValue > currentMonthValue;
  const isPastSelectedMonth =
    selectedMonthValue !== null && selectedMonthValue < currentMonthValue;
  // Las ventanas normales del backend solo cubren el mes actual y los
  // siguientes, así que un mes pasado en las opciones editables solo puede
  // venir de un permiso especial (respaldo si no llega el alcance del permiso).
  const hasLegacyPermitForSelectedMonth =
    (options?.periodos_permiso ?? []).some(
      (periodo) =>
        periodo.anio === selectedPeriod?.anio &&
        periodo.mes === selectedPeriod?.mes,
    ) ||
    (editable &&
      isPastSelectedMonth &&
      (options?.periodos ?? []).some(
        (periodo) =>
          periodo.anio === selectedPeriod?.anio &&
          periodo.mes === selectedPeriod?.mes,
      ));

  // Si el backend envía el alcance, el permiso solo aplica al cuadro elegido:
  // mismo año, mes, tipo de personal y municipio. `es_novedad` separa turnos
  // de novedades. Sin esa lista se conserva el respaldo por año y mes.
  const hasScopedPermits = Array.isArray(options?.permisos_especiales);
  const selectedMunicipioForPermit =
    forceMunicipio ?? formState.selectedMunicipio;
  const selectedTipoNombreForPermit = (
    options?.tipos_personal_salud ?? []
  ).find((tipo) => tipo.id === formState.selectedTipo)?.nombre;
  const selectedMunicipioNombreForPermit = (options?.municipios ?? []).find(
    (municipio) => municipio.id === selectedMunicipioForPermit,
  )?.nombre;
  const loadedCuadroMatchesSelection =
    monthData != null &&
    monthData.anio === selectedPeriod?.anio &&
    monthData.mes === selectedPeriod?.mes &&
    monthData.tipo_personal_salud === selectedTipoNombreForPermit &&
    monthData.municipio === selectedMunicipioNombreForPermit;
  const scopedPermitsForSelection = hasScopedPermits
    ? (options?.permisos_especiales ?? []).filter((permiso) => {
        if (
          permiso.anio !== selectedPeriod?.anio ||
          permiso.mes !== selectedPeriod?.mes
        ) {
          return false;
        }
        if (permiso.id_tipo_personal_salud !== formState.selectedTipo) {
          return false;
        }
        if (permiso.id_municipio !== selectedMunicipioForPermit) {
          return false;
        }
        if (
          loadedCuadroMatchesSelection &&
          monthData?.id_cuadro_mes != null &&
          permiso.id_cuadro_mes !== monthData.id_cuadro_mes
        ) {
          return false;
        }
        return true;
      })
    : [];

  const hasTurnosPermit = hasScopedPermits
    ? scopedPermitsForSelection.some((permiso) => !permiso.es_novedad)
    : hasLegacyPermitForSelectedMonth;
  const hasNoveltyPermit = hasScopedPermits
    ? scopedPermitsForSelection.some((permiso) => permiso.es_novedad)
    : hasLegacyPermitForSelectedMonth;
  // Pacientes no forman parte del permiso de novedades. Con alcance, solo el
  // permiso de turnos del mismo cuadro los habilita fuera de la ventana normal.
  const hasPatientsPermit = hasScopedPermits
    ? hasTurnosPermit
    : hasLegacyPermitForSelectedMonth;

  const canEditTurnos =
    editable &&
    (isFutureSelectedMonth ||
      (isCurrentSelectedMonth &&
        todayDay <= CURRENT_MONTH_TURNOS_EDIT_THROUGH_DAY) ||
      hasTurnosPermit);

  // Permiso de turnos vigente en Editar Turnos: ese cuadro se edita completo
  // en la fila de siglas, todos los días, sin las restricciones por fecha.
  const hasFullEditPermit = editable && hasTurnosPermit;
  const hasNoveltyEditPermit = editable && hasNoveltyPermit;
  const hasPatientsEditPermit = editable && hasPatientsPermit;

  // Novedades: Editar Turnos = mes actual o permiso de novedades de ese cuadro.
  // Un permiso solo de turnos no abre novedades fuera de la ventana normal.
  const canShowNoveltyToggle =
    !editable ||
    isCurrentSelectedMonth ||
    hasNoveltyEditPermit ||
    (!hasScopedPermits && hasFullEditPermit);

  const canEditNoveltyDay = useCallback(
    (day: number) => {
      if (isPersonalSaludRole) return false;
      if (editable) {
        if (hasNoveltyEditPermit) return true;
        if (!hasScopedPermits && hasFullEditPermit) return true;
        return isCurrentSelectedMonth && day <= todayDay;
      }
      return canEditPreviousMonthInViewer;
    },
    [
      isPersonalSaludRole,
      editable,
      hasNoveltyEditPermit,
      hasScopedPermits,
      hasFullEditPermit,
      isCurrentSelectedMonth,
      canEditPreviousMonthInViewer,
      todayDay,
    ],
  );

  // Total pacientes: mismas reglas de visibilidad; Personal Salud solo lectura.
  // En Visualización el diligenciador edita meses pasados (todos los días) y el
  // mes en curso hasta hoy. El resto de roles sigue en la ventana de gracia.
  const canShowPatientsToggle =
    !editable || isCurrentSelectedMonth || hasPatientsEditPermit;

  const canEditPatientsDay = useCallback(
    (day: number) => {
      if (isPersonalSaludRole) return false;
      if (editable) {
        if (hasPatientsEditPermit) return true;
        return isCurrentSelectedMonth && day <= todayDay;
      }
      if (isDiligenciadorRole) {
        if (selectedMonthValue === null) return false;
        if (selectedMonthValue < currentMonthValue) return true;
        if (isCurrentSelectedMonth) return day <= todayDay;
        return false;
      }
      return canEditPreviousMonthInViewer;
    },
    [
      isPersonalSaludRole,
      editable,
      hasPatientsEditPermit,
      isDiligenciadorRole,
      selectedMonthValue,
      currentMonthValue,
      isCurrentSelectedMonth,
      canEditPreviousMonthInViewer,
      todayDay,
    ],
  );

  // --- UI toggles ---
  const [showTable, setShowTable] = useState<boolean>(false);
  const [showNovedades, setShowNovedades] = useState<boolean>(false);
  const [showPacientes, setShowPacientes] = useState<boolean>(false);
  const [showSiau, setShowSiau] = useState<boolean>(false);

  // --- Attention (editable) ---
  const [attentionByCell, setAttentionByCell] = useState<
    Record<string, string>
  >({});
  const [pendingTurnosByCell, setPendingTurnosByCell] = useState<
    Record<string, boolean>
  >({});
  const [pendingNoveltyByCell, setPendingNoveltyByCell] = useState<
    Record<string, boolean>
  >({});
  const [pendingPatientsByCell, setPendingPatientsByCell] = useState<
    Record<string, boolean>
  >({});
  const [pendingSiauByCell, setPendingSiauByCell] = useState<
    Record<string, boolean>
  >({});
  const [pendingIntervalEdit, setPendingIntervalEdit] =
    useState<PendingIntervalEdit | null>(null);
  const [intervalForm, setIntervalForm] = useState<IntervalHhMm[]>([
    createEmptyInterval(),
  ]);
  // Horas guardadas con intervalo (CE puede ser 8 a 8,5) hasta que el cuadro se recargue
  const [intervalHoursByCell, setIntervalHoursByCell] = useState<
    Record<string, { sigla: string; horas: number }>
  >({});

  // --- Novedades: tipo por celda (sigla) ---
  // Nota: solo hay 1 novedad por día y se guarda tipo_atencion en novedades
  const [noveltyByCell, setNoveltyByCell] = useState<Record<string, string>>(
    {},
  );

  // --- Novedades: horas digitadas por celda (decimales con coma y negativos) ---
  const [noveltyHoursByCell, setNoveltyHoursByCell] = useState<
    Record<string, string>
  >({});

  // --- Patients (por usuario/día) ---
  const [patientsDataByKey, setPatientsDataByKey] = useState<
    Record<string, IPatientsData>
  >({});
  const [patientsInput, setPatientsInput] = useState<Record<string, string>>(
    {},
  );

  // --- SIAU unmet demand (por tipo/día) ---
  const [siauUnmetByKey, setSiauUnmetByKey] = useState<Record<string, number>>(
    {},
  );
  const [siauInputs, setSiauInputs] = useState<Record<string, string>>({});

  const attentionMapBySigla = useMemo(() => {
    const map = new Map<string, IAttentionTypesResponse>();
    (attentionTypes || []).forEach((a) => map.set(a.sigla, a));
    return map;
  }, [attentionTypes]);

  /**
   * Horas programadas de una celda. Si la sigla coincide con la guardada,
   * se usan las horas de cuadros-mes. El valor del catálogo solo aplica
   * mientras la sigla nueva todavía no está guardada.
   */
  const resolveEditableProgrammedHours = useCallback(
    (
      cellKey: string,
      selectedSigla: string,
      backendSigla: string,
      backendHoras: number,
    ): number => {
      if (selectedSigla && selectedSigla === backendSigla) {
        return backendHoras;
      }
      const saved = intervalHoursByCell[cellKey];
      if (saved && saved.sigla === selectedSigla) return saved.horas;
      if (!selectedSigla) return backendHoras;
      return attentionMapBySigla.get(selectedSigla)?.horas ?? backendHoras;
    },
    [attentionMapBySigla, intervalHoursByCell],
  );

  const MONTHS = useMemo(
    () => t("scheduleViewer.months", { returnObjects: true }) as string[],
    [t],
  );

  const sortedPeriodos = useMemo(() => {
    if (!options?.periodos) return [];
    return sortPeriodos(options.periodos);
  }, [options?.periodos]);

  const { year, monthIndex0, days } = useMemo(() => {
    const currentYear =
      formState.selectedPeriodo?.anio ?? new Date().getFullYear();
    const currentMonthIndex =
      (formState.selectedPeriodo?.mes ?? new Date().getMonth() + 1) - 1;
    const totalDays = daysInMonth(currentYear, currentMonthIndex);
    const currentDays = generateDaysArray(totalDays);
    return {
      year: currentYear,
      monthIndex0: currentMonthIndex,
      days: currentDays,
    };
  }, [formState.selectedPeriodo]);

  const allSchedulePeople = useMemo(
    () => [
      ...(monthData?.personal_de_salud ?? []),
      ...(monthData?.personal_de_apoyo ?? []),
    ],
    [monthData?.personal_de_salud, monthData?.personal_de_apoyo],
  );

  const hourTotals = useMemo<ScheduleHourTotals>(() => {
    const byPerson: ScheduleHourTotals["byPerson"] = {};
    const byDay: ScheduleHourTotals["byDay"] = {};
    days.forEach((day) => {
      byDay[day] = { programmed: 0, novelty: 0, total: 0 };
    });

    let programmed = 0;
    let novelty = 0;

    allSchedulePeople.forEach((person) => {
      const buckets = createDayBuckets(person.dias);
      const personDays: Record<number, DayHourSplit> = {};
      let personProgrammed = 0;
      let personNovelty = 0;

      days.forEach((day) => {
        const key = `${person.id_usuario}-${day}`;
        const selectedSigla = attentionByCell[key] || "";
        const backendHoras = buckets[day]?.normal?.horas || 0;
        const backendSigla = buckets[day]?.normal?.tipo_atencion || "";
        const dayProgrammed = canEditTurnos
          ? resolveEditableProgrammedHours(
              key,
              selectedSigla,
              backendSigla,
              backendHoras,
            )
          : backendHoras;

        const noveltySigla =
          noveltyByCell[key] ??
          (buckets[day]?.novedades || [])[0]?.tipo_atencion ??
          "";
        const backendNoveltyHours = noveltySigla
          ? Number(
              (buckets[day]?.novedades || [])[0]?.horas ??
                sumNoveltyHours(buckets[day]?.novedades || []),
            ) || 0
          : 0;
        const dayNovelty = !noveltySigla
          ? 0
          : canEditNoveltyDay(day)
            ? parseSignedDecimal(noveltyHoursByCell[key])
            : backendNoveltyHours;

        personDays[day] = {
          programmed: dayProgrammed,
          novelty: dayNovelty,
        };
        personProgrammed = addHours(personProgrammed, dayProgrammed);
        personNovelty = addHours(personNovelty, dayNovelty);
        byDay[day].programmed = addHours(byDay[day].programmed, dayProgrammed);
        byDay[day].novelty = addHours(byDay[day].novelty, dayNovelty);
        byDay[day].total = addHours(
          byDay[day].total,
          addHours(dayProgrammed, dayNovelty),
        );
      });

      byPerson[person.id_usuario] = {
        byDay: personDays,
        programmed: personProgrammed,
        novelty: personNovelty,
        total: addHours(personProgrammed, personNovelty),
      };
      programmed = addHours(programmed, personProgrammed);
      novelty = addHours(novelty, personNovelty);
    });

    return {
      byPerson,
      byDay,
      programmed,
      novelty,
      total: addHours(programmed, novelty),
    };
  }, [
    allSchedulePeople,
    attentionByCell,
    resolveEditableProgrammedHours,
    canEditNoveltyDay,
    canEditTurnos,
    days,
    noveltyByCell,
    noveltyHoursByCell,
  ]);

  const findSchedulePerson = useCallback(
    (idUsuario: number) =>
      allSchedulePeople.find((p) => p.id_usuario === idUsuario),
    [allSchedulePeople],
  );

  const isFormValid = useMemo(
    () =>
      isValidFormState(
        formState.selectedPeriodo,
        formState.selectedTipo,
        forceMunicipio ?? formState.selectedMunicipio,
      ),
    [formState, forceMunicipio],
  );

  const getPatientsForPersonDay = useCallback(
    (userId: number, day: number): number => {
      const key = `${userId}-${day}`;
      return patientsDataByKey[key]?.total_pacientes || 0;
    },
    [patientsDataByKey],
  );

  // ===== Effects =====
  useEffect(() => {
    if (editable) {
      dispatchThunk(fetchEditableOptions(editableParams ?? {}));
    } else {
      dispatchThunk(fetchScheduleOptions());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatchThunk, editable, JSON.stringify(editableParams)]);

  useEffect(() => {
    if (editable && formState.selectedTipo) {
      const attentionParams = {
        id_tipo_personal_salud: formState.selectedTipo,
      };
      dispatchThunk(fetchAttentionTypes(attentionParams));
    }
  }, [dispatchThunk, editable, formState.selectedTipo]);

  // Cargar pacientes al abrir la vista de pacientes (PARA TODOS LOS ROLES: ver/editar según permiso)
  useEffect(() => {
    if (showPacientes && monthData?.id_cuadro_mes) {
      dispatchThunk(fetchTotalPatientsByMonth(String(monthData.id_cuadro_mes)))
        .then((response: FetchPatientsResponse) => {
          if (response && response.data) {
            const byKey: Record<string, IPatientsData> = {};
            const initialInputs: Record<string, string> = {};
            (response.data as IPatientsData[]).forEach((item) => {
              const key = `${item.id_usuario}-${item.dia}`;
              byKey[key] = item;
              initialInputs[key] = item.total_pacientes.toString();
            });
            setPatientsDataByKey(byKey);
            setPatientsInput(initialInputs);
          }
        })
        .catch((error) => {
          console.error("Error cargando datos de pacientes:", error);
          setPatientsDataByKey({});
          setPatientsInput({});
        });
    }
  }, [showPacientes, monthData?.id_cuadro_mes, dispatchThunk]);

  // Inicializar selects por defecto
  useEffect(() => {
    if (!options) return;
    setFormState((prev) => ({
      ...prev,
      selectedPeriodo: prev.selectedPeriodo || sortedPeriodos[0] || null,
      selectedTipo:
        prev.selectedTipo || options.tipos_personal_salud?.[0]?.id || null,
      selectedMunicipio:
        prev.selectedMunicipio ??
        forceMunicipio ??
        options.municipios?.[0]?.id ??
        null,
    }));
  }, [options, sortedPeriodos, forceMunicipio]);

  // Cargar mapa de atenciones inicial desde backend + novedad (sigla) por celda
  useEffect(() => {
    if (!monthData) return;

    const nextNormal: Record<string, string> = {};
    const nextNovelty: Record<string, string> = {};
    const nextNoveltyHours: Record<string, string> = {};

    const allPeople = [
      ...(monthData.personal_de_salud ?? []),
      ...(monthData.personal_de_apoyo ?? []),
    ];

    allPeople.forEach((p) => {
      const buckets = createDayBuckets(p.dias);
      days.forEach((d) => {
        const key = `${p.id_usuario}-${d}`;

        // Normal
        nextNormal[key] = buckets[d]?.normal?.tipo_atencion || "";

        // Novedad (solo una novedad por día y guarda tipo_atencion)
        const nov = (buckets[d]?.novedades || [])[0];
        nextNovelty[key] = nov?.tipo_atencion || "";
        nextNoveltyHours[key] = nov
          ? formatSignedDecimal(Number(nov.horas ?? 0))
          : "";
      });
    });

    setAttentionByCell(nextNormal);
    setNoveltyByCell(nextNovelty);
    setNoveltyHoursByCell(nextNoveltyHours);
    setIntervalHoursByCell({});
  }, [monthData, days]);

  // Forzar ocultar toggle SIAU al entrar a modo editable, si no es Médico, o si es Personal Salud
  useEffect(() => {
    if ((editable || !isMedicoSelected || isPersonalSaludRole) && showSiau) {
      setShowSiau(false);
    }
  }, [editable, isMedicoSelected, isPersonalSaludRole, showSiau]);

  // En gestión, las novedades solo se muestran para el mes actual
  useEffect(() => {
    if (!canShowNoveltyToggle && showNovedades) setShowNovedades(false);
  }, [canShowNoveltyToggle, showNovedades]);

  // Pacientes: en gestión solo mes actual; en viewer el toggle siempre puede mostrarse
  useEffect(() => {
    if (!canShowPatientsToggle && showPacientes) setShowPacientes(false);
  }, [canShowPatientsToggle, showPacientes]);

  // Cargar tipos SIAU al activar el toggle (si no hay)
  useEffect(() => {
    if (showSiau && (!siauTypes || siauTypes.length === 0)) {
      dispatchThunk(fetchSiauTypes());
    }
  }, [showSiau, siauTypes, dispatchThunk]);

  // Cargar DEMANDA INSATISFECHA SIAU al activar el toggle y con mes listo (todos ven; editan según permiso)
  useEffect(() => {
    if (showSiau && monthData?.id_cuadro_mes) {
      dispatchThunk(fetchUnmetDemand(String(monthData.id_cuadro_mes)))
        .then((response: FetchDataAddUnmetDemandResponse) => {
          const list = (response?.data ?? []) as Array<{
            id: number;
            id_usuario: number;
            id_cuadro_mes: number;
            dia: number;
            id_tipos_siau: number;
            valor: number;
          }>;

          const byKey: Record<string, number> = {};
          const inputs: Record<string, string> = {};
          list.forEach((item) => {
            const key = `${item.id_tipos_siau}-${item.dia}`;
            byKey[key] = item.valor ?? 0;
            inputs[key] = String(item.valor ?? 0);
          });
          setSiauUnmetByKey(byKey);
          setSiauInputs(inputs);
        })
        .catch((err) => {
          console.error("Error cargando demanda insatisfecha SIAU:", err);
          setSiauUnmetByKey({});
          setSiauInputs({});
        });
    }
  }, [showSiau, monthData?.id_cuadro_mes, dispatchThunk]);

  // ===== Handlers =====
  const monthsForSelectedYear = useMemo(
    () => mesesDisponibles(sortedPeriodos),
    [sortedPeriodos],
  );

  const handlePeriodoChange = useCallback(
    (field: "mes" | "anio", value: number) => {
      if (!sortedPeriodos.length) return;
      const foundPeriodo = resolvePeriodoSelection(
        sortedPeriodos,
        formState.selectedPeriodo,
        field,
        value,
      );
      setFormState((prev) => ({ ...prev, selectedPeriodo: foundPeriodo }));
    },
    [sortedPeriodos, formState.selectedPeriodo],
  );

  const handleTipoChange = useCallback((value: number) => {
    setFormState((prev) => ({ ...prev, selectedTipo: value }));
  }, []);

  const handleConsultar = useCallback(() => {
    if (!isFormValid) return;
    const municipioId = forceMunicipio ?? formState.selectedMunicipio!;
    const params: IScheduleMonthParams = {
      anio: formState.selectedPeriodo!.anio,
      mes: formState.selectedPeriodo!.mes,
      id_tipo_personal_salud: formState.selectedTipo!,
      id_municipio: municipioId,
    };
    dispatchThunk(fetchScheduleByMonth(params));
    setShowTable(true);
  }, [dispatchThunk, formState, isFormValid, forceMunicipio]);

  const handleBack = useCallback(() => {
    // Desde personal de apoyo, volver al cuadro (no al filtro).
    if (showSupportStaff) {
      setShowSupportStaff(false);
      return;
    }

    dispatchThunk(clearScheduleMonth());
    dispatchThunk(clearScheduleOptions());

    setFormState({
      selectedPeriodo: null,
      selectedTipo: null,
      selectedMunicipio: null,
    });
    setShowNovedades(false);
    setShowPacientes(false);
    setShowSiau(false);
    setShowTable(false);
    setAttentionByCell({});
    setNoveltyByCell({});
    setNoveltyHoursByCell({});
    setPatientsDataByKey({});
    setPatientsInput({});
    setSiauUnmetByKey({});
    setSiauInputs({});
    setShowSupportStaff(false);

    if (editable) {
      dispatchThunk(fetchEditableOptions(editableParams ?? {}));
    } else {
      dispatchThunk(fetchScheduleOptions());
    }
  }, [dispatchThunk, editable, editableParams, showSupportStaff]);

  const refetchMonthAfterEdit = useCallback(() => {
    if (!isFormValid) return;
    const municipioId = forceMunicipio ?? formState.selectedMunicipio!;
    const params: IScheduleMonthParams = {
      anio: formState.selectedPeriodo!.anio,
      mes: formState.selectedPeriodo!.mes,
      id_tipo_personal_salud: formState.selectedTipo!,
      id_municipio: municipioId,
    };
    setTimeout(() => {
      dispatchThunk(fetchScheduleByMonth(params));
    }, 300);
  }, [dispatchThunk, forceMunicipio, formState, isFormValid]);

  const handleAttentionChange = useCallback(
    (idUsuario: number, day: number, newSigla: string) => {
      if (!canEditTurnos) return;
      const key = `${idUsuario}-${day}`;
      if (pendingTurnosByCell[key]) return;
      const person = findSchedulePerson(idUsuario);
      const dayBuckets = person ? createDayBuckets(person.dias) : {};
      const previousSigla =
        attentionByCell[key] ?? dayBuckets[day]?.normal?.tipo_atencion ?? "";

      setAttentionByCell((prev) => ({ ...prev, [key]: newSigla }));

      const selectedType = attentionMapBySigla.get(newSigla) || null;
      const id_cuadro_personal = person?.id_cuadro_personal;

      if (!selectedType || !id_cuadro_personal) return;

      const payload: IDataEditScheduleData = {
        id_cuadro_personal,
        dia: day,
        id_tipo_atencion: selectedType.id,
        horas: selectedType.horas,
        es_novedad: false,
        editor_user_id: userData.user.id,
      };

      // CE: pedir el intervalo horario antes de guardar, en cualquier tipo de personal
      if (requiresScheduleInterval(newSigla)) {
        setIntervalForm([createEmptyInterval(newSigla)]);
        setPendingIntervalEdit({
          cellKey: key,
          previousSigla,
          payload,
          sigla: newSigla,
        });
        return;
      }

      setIntervalHoursByCell((prev) => {
        if (!(key in prev)) return prev;
        const next = { ...prev };
        delete next[key];
        return next;
      });
      setPendingTurnosByCell((prev) => ({ ...prev, [key]: true }));
      void Promise.resolve(dispatchThunk(editScheduleDay(payload))).then(
        (ok) => {
          setPendingTurnosByCell((prev) => {
            const next = { ...prev };
            delete next[key];
            return next;
          });
          if (ok) {
            refetchMonthAfterEdit();
            return;
          }
          setAttentionByCell((prev) => ({ ...prev, [key]: previousSigla }));
        },
      );
    },
    [
      attentionByCell,
      attentionMapBySigla,
      canEditTurnos,
      dispatchThunk,
      findSchedulePerson,
      pendingTurnosByCell,
      refetchMonthAfterEdit,
      userData.user.id,
    ],
  );

  const handleCancelIntervalEdit = useCallback(() => {
    if (!pendingIntervalEdit) return;
    setAttentionByCell((prev) => ({
      ...prev,
      [pendingIntervalEdit.cellKey]: pendingIntervalEdit.previousSigla,
    }));
    setPendingIntervalEdit(null);
  }, [pendingIntervalEdit]);

  const handleConfirmIntervalEdit = useCallback(async () => {
    if (!pendingIntervalEdit) return;
    if (pendingTurnosByCell[pendingIntervalEdit.cellKey]) return;
    if (!isValidScheduleIntervals(intervalForm)) {
      return;
    }

    // Las horas de editar-dia son las calculadas con los intervalos (CE), no el valor fijo del tipo
    const horasCalculadas = roundedIntervalHours(intervalForm);

    setPendingTurnosByCell((prev) => ({
      ...prev,
      [pendingIntervalEdit.cellKey]: true,
    }));
    const ok = await dispatchThunk(
      editScheduleDayWithInterval(
        { ...pendingIntervalEdit.payload, horas: horasCalculadas },
        intervalForm.map((item) => ({
          hora_inicio: toApiTime(item.horaInicio),
          hora_fin: toApiTime(item.horaFin),
          activo: true,
        })),
      ),
    );
    setPendingTurnosByCell((prev) => {
      const next = { ...prev };
      delete next[pendingIntervalEdit.cellKey];
      return next;
    });

    if (ok) {
      setIntervalHoursByCell((prev) => ({
        ...prev,
        [pendingIntervalEdit.cellKey]: {
          sigla: pendingIntervalEdit.sigla,
          horas: horasCalculadas,
        },
      }));
      setPendingIntervalEdit(null);
      refetchMonthAfterEdit();
    } else {
      setAttentionByCell((prev) => ({
        ...prev,
        [pendingIntervalEdit.cellKey]: pendingIntervalEdit.previousSigla,
      }));
      setPendingIntervalEdit(null);
    }
  }, [
    dispatchThunk,
    intervalForm,
    pendingIntervalEdit,
    pendingTurnosByCell,
    refetchMonthAfterEdit,
  ]);

  // ===== NOVEDADES: sigla obligatoria; las horas se digitan (coma y negativos) =====
  const submitNovelty = useCallback(
    (
      person: PersonalDeSalud,
      day: number,
      sigla: string,
      horas: number,
      previous?: { sigla: string; horas: string },
    ) => {
      if (!canEditNoveltyDay(day)) return;

      const selectedType = attentionMapBySigla.get(sigla);
      if (!selectedType) return;

      const key = `${person.id_usuario}-${day}`;
      // La justificación ya no se edita en el cuadro: se reenvía la guardada
      const novedades = createDayBuckets(person.dias)[day]?.novedades || [];
      const justificacion =
        (novedades[0]?.justificacion ?? getNoveltyJustifications(novedades)) ||
        "";

      const payload: IDataEditScheduleData = {
        id_cuadro_personal: person.id_cuadro_personal,
        dia: day,
        id_tipo_atencion: selectedType.id,
        horas,
        es_novedad: true,
        justificacion,
        editor_user_id: userData.user.id,
      };

      setPendingNoveltyByCell((prev) => ({ ...prev, [key]: true }));
      void Promise.resolve(dispatchThunk(editScheduleDay(payload))).then(
        (ok) => {
          setPendingNoveltyByCell((prev) => {
            const next = { ...prev };
            delete next[key];
            return next;
          });
          if (ok) {
            refetchMonthAfterEdit();
            return;
          }
          if (!previous) return;
          setNoveltyByCell((prev) => ({ ...prev, [key]: previous.sigla }));
          setNoveltyHoursByCell((prev) => ({
            ...prev,
            [key]: previous.horas,
          }));
        },
      );
    },
    [
      attentionMapBySigla,
      canEditNoveltyDay,
      dispatchThunk,
      refetchMonthAfterEdit,
      userData.user.id,
    ],
  );

  const handleNoveltyTypeChange = useCallback(
    (person: PersonalDeSalud, day: number, newSigla: string) => {
      if (!canEditNoveltyDay(day)) return;

      const key = `${person.id_usuario}-${day}`;
      if (pendingNoveltyByCell[key]) return;
      const previousSigla =
        noveltyByCell[key] ??
        (createDayBuckets(person.dias)[day]?.novedades || [])[0]
          ?.tipo_atencion ??
        "";
      const previousHoras = noveltyHoursByCell[key] ?? "";
      setNoveltyByCell((prev) => ({ ...prev, [key]: newSigla }));

      // Sigla obligatoria: si la limpian, solo bloqueamos edición (no enviamos)
      if (!newSigla) return;

      const horas = parseSignedDecimal(noveltyHoursByCell[key]);
      setNoveltyHoursByCell((prev) => ({
        ...prev,
        [key]: formatSignedDecimal(horas),
      }));
      submitNovelty(person, day, newSigla, horas, {
        sigla: previousSigla,
        horas: previousHoras,
      });
    },
    [
      canEditNoveltyDay,
      noveltyByCell,
      noveltyHoursByCell,
      pendingNoveltyByCell,
      submitNovelty,
    ],
  );

  const handleNoveltyHoursChange = useCallback(
    (userId: number, day: number, value: string) => {
      if (!canEditNoveltyDay(day)) return;

      const key = `${userId}-${day}`;
      setNoveltyHoursByCell((prev) => ({
        ...prev,
        [key]: sanitizeSignedDecimal(value),
      }));
    },
    [canEditNoveltyDay],
  );

  const handleNoveltyHoursBlur = useCallback(
    (person: PersonalDeSalud, day: number) => {
      if (!canEditNoveltyDay(day)) return;

      const key = `${person.id_usuario}-${day}`;
      if (pendingNoveltyByCell[key]) return;
      const sigla = noveltyByCell[key];
      if (!sigla) return;

      const horas = parseSignedDecimal(noveltyHoursByCell[key]);
      const previousHoras = noveltyHoursByCell[key] ?? "";
      setNoveltyHoursByCell((prev) => ({
        ...prev,
        [key]: formatSignedDecimal(horas),
      }));
      submitNovelty(person, day, sigla, horas, {
        sigla,
        horas: previousHoras,
      });
    },
    [
      canEditNoveltyDay,
      noveltyByCell,
      noveltyHoursByCell,
      pendingNoveltyByCell,
      submitNovelty,
    ],
  );

  // Patients handlers
  const handlePatientsChange = useCallback(
    (userId: number, day: number, value: string) => {
      if (!canEditPatientsDay(day)) return;
      const key = `${userId}-${day}`;
      setPatientsInput((prev) => ({ ...prev, [key]: value }));
    },
    [canEditPatientsDay],
  );

  const handlePatientsBlur = useCallback(
    (userId: number, day: number) => {
      if (!canEditPatientsDay(day) || !monthData?.id_cuadro_mes) return;
      const key = `${userId}-${day}`;
      if (pendingPatientsByCell[key]) return;
      const value = patientsInput[key] || "0";
      const numericValue = parseInt(value, 10);

      if (isNaN(numericValue) || numericValue < 0) {
        setPatientsInput((prev) => ({ ...prev, [key]: "0" }));
        return;
      }

      const payload: IDataAddPatient = {
        id_usuario: userId,
        id_cuadro_mes: monthData.id_cuadro_mes,
        dia: day,
        total_pacientes: numericValue,
      };

      const previousValue = getPatientsForPersonDay(userId, day);
      setPendingPatientsByCell((prev) => ({ ...prev, [key]: true }));
      void Promise.resolve(dispatchThunk(addPatients(payload))).then((ok) => {
        setPendingPatientsByCell((prev) => {
          const next = { ...prev };
          delete next[key];
          return next;
        });
        if (ok) {
          setPatientsDataByKey((prev) => ({
            ...prev,
            [key]: {
              id: prev[key]?.id ?? Date.now(),
              id_usuario: userId,
              mes: monthData.id_cuadro_mes!,
              dia: day,
              total_pacientes: numericValue,
            },
          }));
          return;
        }
        setPatientsInput((prev) => ({
          ...prev,
          [key]: previousValue.toString(),
        }));
      });
    },
    [
      canEditPatientsDay,
      monthData?.id_cuadro_mes,
      patientsInput,
      dispatchThunk,
      getPatientsForPersonDay,
      pendingPatientsByCell,
    ],
  );

  const handleDownload = useCallback(() => {
    if (!isFormValid) return;
    const municipioId = forceMunicipio ?? formState.selectedMunicipio!;
    const params: IDownloadSchedule = {
      anio: formState.selectedPeriodo!.anio,
      mes: formState.selectedPeriodo!.mes,
      id_tipo_personal_salud: formState.selectedTipo!,
      id_municipio: municipioId,
    };
    dispatchThunk(
      fetchDownloadSchedule(
        params,
        schedulePdfFilename(
          monthData?.tipo_personal_salud ?? "",
          monthData?.municipio ?? "",
          formState.selectedPeriodo!.anio,
          MONTHS[monthIndex0] ?? "",
        ),
      ),
    );
  }, [
    dispatchThunk,
    formState,
    isFormValid,
    forceMunicipio,
    monthData?.tipo_personal_salud,
    monthData?.municipio,
    MONTHS,
    monthIndex0,
  ]);

  // SIAU unmet handlers (por tipo/día)
  const handleSiauChange = useCallback(
    (tipoId: number, day: number, value: string) => {
      const key = `${tipoId}-${day}`;
      setSiauInputs((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  const handleSiauBlur = useCallback(
    (tipoId: number, day: number) => {
      if (!monthData?.id_cuadro_mes) return;
      const key = `${tipoId}-${day}`;
      if (pendingSiauByCell[key]) return;
      const raw = siauInputs[key] ?? "0";
      const numericValue = parseInt(raw, 10);

      if (isNaN(numericValue) || numericValue < 0) {
        setSiauInputs((prev) => ({ ...prev, [key]: "0" }));
        return;
      }

      const payload: IDataAddUnmetDemand = {
        id_usuario: userData.user.id,
        id_cuadro_mes: monthData.id_cuadro_mes,
        dia: day,
        id_tipos_siau: tipoId,
        valor: numericValue,
      };

      const previous = siauUnmetByKey[key] ?? 0;
      setPendingSiauByCell((prev) => ({ ...prev, [key]: true }));
      void Promise.resolve(dispatchThunk(addUnmetDemand(payload))).then(
        (ok) => {
          setPendingSiauByCell((prev) => {
            const next = { ...prev };
            delete next[key];
            return next;
          });
          if (ok) {
            setSiauUnmetByKey((prev) => ({ ...prev, [key]: numericValue }));
            return;
          }
          setSiauInputs((prev) => ({ ...prev, [key]: String(previous) }));
        },
      );
    },
    [
      monthData?.id_cuadro_mes,
      siauInputs,
      siauUnmetByKey,
      dispatchThunk,
      pendingSiauByCell,
      userData.user.id,
    ],
  );

  //CALCULO DOCTORES POR DIA CON CE
  const ceDoctorsByDay = useMemo(() => {
    const counts: Record<number, number> = {};

    // Inicializar en 0 para cada día
    (days || []).forEach((d) => (counts[d] = 0));

    allSchedulePeople.forEach((person) => {
      const buckets = createDayBuckets(person.dias);

      (days || []).forEach((d) => {
        const sigla = buckets[d]?.normal?.tipo_atencion || "";
        if (sigla === "CE") counts[d] += 1;
      });
    });

    return counts; // { 1: 3, 2: 5, ... }
  }, [allSchedulePeople, days]);

  // El backend responde 404 cuando no existe cuadro para los filtros elegidos
  const hasScheduleData = useMemo(
    () => allSchedulePeople.length > 0,
    [allSchedulePeople],
  );

  const staffInSchedule = useMemo(() => {
    return allSchedulePeople.map((p) => ({
      id: p.id_usuario,
      id_cuadro_personal: p.id_cuadro_personal,
      nombre: p.nombre,
      apellidos: p.apellidos,
    }));
  }, [allSchedulePeople]);
  // ===== Render helpers =====
  const renderPatientsRow = useCallback(
    (person: PersonalDeSalud) => {
      if (!showPacientes) return null;
      return (
        <PatientsDataRow key={`patients-row-${person.id_usuario}`}>
          <StaffNameCell>
            {t("scheduleViewer.totalPatientsTreated")}
          </StaffNameCell>
          {days.map((day) => {
            const key = `${person.id_usuario}-${day}`;
            const raw = patientsInput[key] ?? "";
            const currentPatients = raw === "" ? 0 : parseInt(raw, 10);
            const traffic = getPatientsTraffic(
              Number.isNaN(currentPatients) ? 0 : currentPatients,
            );
            const canEditDay = canManagePatients && canEditPatientsDay(day);
            const isSaving = Boolean(pendingPatientsByCell[key]);

            return (
              <DataCell key={`patients-${person.id_usuario}-${day}`} $center>
                {canEditDay ? (
                  <InputField
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    value={raw}
                    $traffic={traffic}
                    $pending={isSaving}
                    disabled={isSaving}
                    title={
                      isSaving ? t("scheduleViewer.cellSaving") : undefined
                    }
                    onChange={(e) =>
                      handlePatientsChange(
                        person.id_usuario,
                        day,
                        e.target.value.replace(/\D/g, ""),
                      )
                    }
                    onBlur={() => handlePatientsBlur(person.id_usuario, day)}
                    aria-label={`Total pacientes día ${day} - ${formatPersonName(
                      person.nombre,
                      person.apellidos,
                    )}`}
                  />
                ) : (
                  getPatientsForPersonDay(person.id_usuario, day)
                )}
              </DataCell>
            );
          })}
          <SummaryCells
            cellKey={`patients-sum-${person.id_usuario}`}
            values={EMPTY_SUMMARY}
          />
        </PatientsDataRow>
      );
    },
    [
      showPacientes,
      days,
      canManagePatients,
      canEditPatientsDay,
      patientsInput,
      getPatientsForPersonDay,
      handlePatientsChange,
      handlePatientsBlur,
      pendingPatientsByCell,
      t,
    ],
  );

  const renderPersonRows = useCallback(
    (person: PersonalDeSalud, isSupport = false) => {
      const dayBuckets = createDayBuckets(person.dias);
      const personTotals = hourTotals.byPerson[person.id_usuario];
      const displayName = isSupport
        ? `${formatPersonName(person.nombre, person.apellidos)} (${t(
            "scheduleViewer.supportStaffBadge",
          )})`
        : formatPersonName(person.nombre, person.apellidos);

      return (
        <React.Fragment key={person.id_cuadro_personal}>
          <tr>
            <StaffNameCell>{displayName}</StaffNameCell>
            {days.map((day) => {
              const cellKey = `${person.id_usuario}-${day}`;
              const currentBackendSigla =
                dayBuckets[day]?.normal?.tipo_atencion || "";
              const currentSigla =
                attentionByCell[cellKey] ?? currentBackendSigla;
              const isSaving = Boolean(pendingTurnosByCell[cellKey]);

              return (
                <DataCell key={`${person.id_usuario}-${day}`} $center>
                  {canEditTurnos ? (
                    attentionTypes && attentionTypes.length > 0 ? (
                      <SelectField
                        value={currentSigla || ""}
                        $pending={isSaving}
                        disabled={isSaving}
                        title={
                          isSaving ? t("scheduleViewer.cellSaving") : undefined
                        }
                        onChange={(e) =>
                          handleAttentionChange(
                            person.id_usuario,
                            day,
                            e.target.value,
                          )
                        }
                        aria-label={`Tipo de atención día ${day} - ${formatPersonName(
                          person.nombre,
                          person.apellidos,
                        )}`}
                      >
                        <option value="">{"-"}</option>
                        {attentionTypes.map((a) => (
                          <option
                            key={a.id}
                            value={a.sigla}
                            title={`${a.sigla} - ${a.nombre}`}
                          >
                            {a.sigla}
                          </option>
                        ))}
                      </SelectField>
                    ) : (
                      <small style={{ color: "#6b7280" }}>
                        {t("common.loading") || "Cargando…"}
                      </small>
                    )
                  ) : (
                    currentBackendSigla
                  )}
                </DataCell>
              );
            })}
            <SummaryCells
              cellKey={`name-sum-${person.id_usuario}`}
              values={[
                personTotals?.programmed ?? 0,
                personTotals?.novelty ?? 0,
                personTotals?.total ?? 0,
              ]}
            />
          </tr>

          <HoursDataRow>
            <StaffNameCell>
              {t("scheduleViewer.rowHours").toUpperCase()}
            </StaffNameCell>
            {days.map((day) => {
              const key = `${person.id_usuario}-${day}`;
              const selectedSigla = attentionByCell[key] || "";
              const backendHoras = dayBuckets[day]?.normal?.horas || 0;
              const backendSigla = dayBuckets[day]?.normal?.tipo_atencion || "";
              const value = canEditTurnos
                ? resolveEditableProgrammedHours(
                    key,
                    selectedSigla,
                    backendSigla,
                    backendHoras,
                  )
                : backendHoras;

              return (
                <DataCell key={`hn-${person.id_usuario}-${day}`} $center>
                  {formatSignedDecimal(Number(value) || 0)}
                </DataCell>
              );
            })}
            <SummaryCells
              cellKey={`hours-sum-${person.id_usuario}`}
              values={EMPTY_SUMMARY}
            />
          </HoursDataRow>

          {showNovedades && (
            <>
              {/* === SIGLA NOVEDAD (OBLIGATORIA) === */}
              <NoveltyDataRow>
                <StaffNameCell>{"TIPO DE ATENCION *"}</StaffNameCell>
                {days.map((day) => {
                  const key = `${person.id_usuario}-${day}`;
                  const backendNoveltySigla =
                    (dayBuckets[day]?.novedades || [])[0]?.tipo_atencion || "";
                  const currentNoveltySigla =
                    noveltyByCell[key] ?? backendNoveltySigla;
                  const canEditDay = canEditNoveltyDay(day);
                  const isSaving = Boolean(pendingNoveltyByCell[key]);

                  return (
                    <DataCell key={`sn-${person.id_usuario}-${day}`} $center>
                      {canEditDay ? (
                        <SelectField
                          value={currentNoveltySigla || ""}
                          $pending={isSaving}
                          disabled={isSaving}
                          title={
                            isSaving
                              ? t("scheduleViewer.cellSaving")
                              : undefined
                          }
                          onChange={(e) =>
                            handleNoveltyTypeChange(person, day, e.target.value)
                          }
                          aria-label={`Sigla novedad día ${day} - ${formatPersonName(
                            person.nombre,
                            person.apellidos,
                          )}`}
                        >
                          <option value="">{"-"}</option>
                          {(attentionTypes || []).map((a) => (
                            <option
                              key={`nov-${a.id}`}
                              value={a.sigla}
                              title={`${a.sigla} - ${a.nombre}`}
                            >
                              {a.sigla}
                            </option>
                          ))}
                        </SelectField>
                      ) : (
                        currentNoveltySigla
                      )}
                    </DataCell>
                  );
                })}
                <SummaryCells
                  cellKey={`nov-type-sum-${person.id_usuario}`}
                  values={EMPTY_SUMMARY}
                />
              </NoveltyDataRow>

              {/* === HORAS NOVEDADES (digitadas: coma y negativos) === */}
              <NoveltyDataRow $hours>
                <StaffNameCell>
                  {t("scheduleViewer.hoursUpdates").toUpperCase()}
                </StaffNameCell>
                {days.map((day) => {
                  const novedades = dayBuckets[day]?.novedades || [];
                  const nov = novedades[0];
                  const key = `${person.id_usuario}-${day}`;
                  const noveltySigla =
                    noveltyByCell[key] ?? nov?.tipo_atencion ?? "";
                  const canEditDay = canEditNoveltyDay(day);
                  const canEditCell = canEditDay && !!noveltySigla;
                  const isSaving = Boolean(pendingNoveltyByCell[key]);
                  const backendHoras =
                    Number(nov?.horas ?? sumNoveltyHours(novedades)) || 0;

                  return (
                    <DataCell key={`hnv-${person.id_usuario}-${day}`} $center>
                      {canEditDay ? (
                        <HintWrapper
                          $hint={
                            !canEditCell
                              ? t("scheduleViewer.selectSiglaFirst")
                              : undefined
                          }
                        >
                          <InputField
                            type="text"
                            inputMode="decimal"
                            $decimal
                            $pending={isSaving}
                            value={noveltyHoursByCell[key] ?? ""}
                            disabled={!canEditCell || isSaving}
                            title={
                              isSaving
                                ? t("scheduleViewer.cellSaving")
                                : undefined
                            }
                            placeholder={!canEditCell ? "-" : ""}
                            onChange={(e) =>
                              handleNoveltyHoursChange(
                                person.id_usuario,
                                day,
                                e.target.value,
                              )
                            }
                            onBlur={() => handleNoveltyHoursBlur(person, day)}
                            aria-label={`Horas novedad día ${day} - ${formatPersonName(
                              person.nombre,
                              person.apellidos,
                            )}`}
                          />
                        </HintWrapper>
                      ) : (
                        formatSignedDecimal(backendHoras)
                      )}
                    </DataCell>
                  );
                })}
                <SummaryCells
                  cellKey={`nov-hours-sum-${person.id_usuario}`}
                  values={EMPTY_SUMMARY}
                />
              </NoveltyDataRow>
            </>
          )}

          {renderPatientsRow(person)}
        </React.Fragment>
      );
    },
    [
      attentionByCell,
      resolveEditableProgrammedHours,
      attentionTypes,
      canEditNoveltyDay,
      canEditTurnos,
      days,
      handleAttentionChange,
      handleNoveltyHoursBlur,
      handleNoveltyHoursChange,
      handleNoveltyTypeChange,
      hourTotals.byPerson,
      noveltyByCell,
      noveltyHoursByCell,
      pendingNoveltyByCell,
      pendingTurnosByCell,
      renderPatientsRow,
      showNovedades,
      t,
    ],
  );

  const renderTotalRows = useCallback(() => {
    const rows: Array<{
      key: string;
      label: string;
      dayValue: (_day: number) => number;
      summary: Array<number | null>;
    }> = [
      {
        key: "programmed",
        label: t("scheduleViewer.totalProgramados"),
        dayValue: (day) => hourTotals.byDay[day]?.programmed ?? 0,
        summary: [hourTotals.programmed, null, null],
      },
      {
        key: "novelty",
        label: t("scheduleViewer.totalNovedades"),
        dayValue: (day) => hourTotals.byDay[day]?.novelty ?? 0,
        summary: [null, hourTotals.novelty, null],
      },
      {
        key: "total",
        label: t("scheduleViewer.total"),
        dayValue: (day) => hourTotals.byDay[day]?.total ?? 0,
        summary: [null, null, hourTotals.total],
      },
    ];

    return rows.map((row) => (
      <TotalDataRow key={`total-row-${row.key}`}>
        <StaffNameCell>{row.label.toUpperCase()}</StaffNameCell>
        {days.map((day) => (
          <DataCell key={`total-${row.key}-${day}`} $center>
            {formatSignedDecimal(row.dayValue(day))}
          </DataCell>
        ))}
        <SummaryCells cellKey={`total-sum-${row.key}`} values={row.summary} />
      </TotalDataRow>
    ));
  }, [days, hourTotals, t]);

  // ===== Main render =====
  if (!showTable) {
    return (
      <PageContainer>
        <ContentWrapper>
          <FormCard>
            <PageTitle>
              {editable
                ? t("scheduleViewer.titleEditable").toUpperCase()
                : t("scheduleViewer.title").toUpperCase()}
            </PageTitle>
            <PageSubtitle>
              {editable
                ? t("scheduleViewer.subtitleEditable")
                : t("scheduleViewer.subtitle")}
            </PageSubtitle>

            <FormGrid $columns={forceMunicipio ? 4 : 5}>
              <FormSelect
                aria-label="Año"
                value={formState.selectedPeriodo?.anio ?? ""}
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
              </FormSelect>

              <FormSelect
                aria-label="Mes"
                value={formState.selectedPeriodo?.mes ?? ""}
                onChange={(e) =>
                  handlePeriodoChange("mes", parseInt(e.target.value, 10))
                }
              >
                {monthsForSelectedYear.map((mes) => (
                  <option key={mes} value={mes}>
                    {MONTHS[(mes - 1 + 12) % 12]}
                  </option>
                ))}
              </FormSelect>

              <FormSelect
                aria-label="Tipo de personal de salud"
                value={formState.selectedTipo ?? ""}
                onChange={(e) => handleTipoChange(parseInt(e.target.value, 10))}
              >
                {(options?.tipos_personal_salud || []).map((tipo) => (
                  <option key={tipo.id} value={tipo.id}>
                    {tipo.nombre}
                  </option>
                ))}
              </FormSelect>

              {!forceMunicipio && (
                <FormSelect
                  aria-label="Municipio"
                  value={formState.selectedMunicipio ?? ""}
                  onChange={(e) =>
                    setFormState((prev) => ({
                      ...prev,
                      selectedMunicipio: parseInt(e.target.value, 10),
                    }))
                  }
                >
                  {(options?.municipios || []).map((municipio) => (
                    <option key={municipio.id} value={municipio.id}>
                      {municipio.nombre}
                    </option>
                  ))}
                </FormSelect>
              )}

              <FormButton
                onClick={handleConsultar}
                disabled={loading || !isFormValid}
                aria-busy={loading}
              >
                {showLoading ? (
                  <LoadingSpinner />
                ) : (
                  (t("scheduleViewer.select")?.toUpperCase() ?? "CONSULTAR")
                )}
              </FormButton>
            </FormGrid>
          </FormCard>
        </ContentWrapper>
      </PageContainer>
    );
  }

  const siteHeader = monthData
    ? t("scheduleViewer.tableHeader", {
        profession: monthData.tipo_personal_salud,
        site: monthData.municipio,
      }).toUpperCase()
    : "";

  const selectedTipoNombre =
    (options?.tipos_personal_salud || []).find(
      (tipo) => tipo.id === formState.selectedTipo,
    )?.nombre || t("scheduleViewer.healthPersonnelType");

  const selectedMunicipioId = forceMunicipio ?? formState.selectedMunicipio;
  const selectedMunicipioNombre =
    (options?.municipios || []).find(
      (municipio) => municipio.id === selectedMunicipioId,
    )?.nombre || "";

  return (
    <PageContainer>
      <ContentWrapper>
        <TableSection>
          <TableHeader>
            <BackButton onClick={handleBack}>
              <ArrowLeft size={18} />
            </BackButton>

            <ScheduleTitle>
              {siteHeader}
              <span>{MONTHS[monthIndex0]}</span>
            </ScheduleTitle>

            {!editable && hasScheduleData && (
              <DownloadButton
                onClick={handleDownload}
                disabled={!isFormValid || loading}
              >
                <Download size={18} />
                {t("scheduleViewer.download").toUpperCase()}
              </DownloadButton>
            )}
            {editable && canEditScheduleStaff && monthData?.id_cuadro_mes && (
              <SupportStaffButton
                type="button"
                onClick={() => setShowSupportStaff((prev) => !prev)}
                disabled={loading}
                style={{ marginLeft: "auto" }}
              >
                {showSupportStaff
                  ? t("scheduleViewer.closeSupportStaff").toUpperCase()
                  : t("scheduleViewer.supportStaffTitle").toUpperCase()}
              </SupportStaffButton>
            )}
          </TableHeader>
          {!hasScheduleData &&
          !(showSupportStaff && monthData?.id_cuadro_mes) ? (
            <EmptyState>
              {loading ? (
                showLoading ? (
                  <LoadingSpinner />
                ) : null
              ) : (
                <>
                  <EmptyStateTitle>
                    {t("scheduleViewer.noDataTitle")}
                  </EmptyStateTitle>
                  <EmptyStateText>
                    {t("scheduleViewer.noDataDescription", {
                      tipoPersonal: selectedTipoNombre,
                      municipio: selectedMunicipioNombre,
                    })}
                  </EmptyStateText>
                </>
              )}
            </EmptyState>
          ) : showSupportStaff && monthData.id_cuadro_mes ? (
            <SupportStaff
              idCuadroMes={monthData.id_cuadro_mes}
              idTipoPersonalSalud={formState.selectedTipo!}
              municipioNombre={monthData.municipio}
              tipoPersonalNombre={
                (options?.tipos_personal_salud || []).find(
                  (t) => t.id === formState.selectedTipo,
                )?.nombre || ""
              }
              scheduleStaff={staffInSchedule}
              onSuccess={refetchMonthAfterEdit}
            />
          ) : (
            <>
              <TableControls>
                {canShowNoveltyToggle && (
                  <FormLabel>
                    <FormCheckbox
                      type="checkbox"
                      checked={showNovedades}
                      onChange={(e) => setShowNovedades(e.target.checked)}
                    />
                    <span>{t("scheduleViewer.news")}</span>
                  </FormLabel>
                )}

                {/* Pacientes: visible en viewer (solo lectura) y en Editar Turnos (mes actual) */}
                {canShowPatientsToggle && (
                  <FormLabel>
                    <FormCheckbox
                      type="checkbox"
                      checked={showPacientes}
                      onChange={(e) => setShowPacientes(e.target.checked)}
                    />
                    <span>{t("scheduleViewer.totalPatientsTreated")}</span>
                  </FormLabel>
                )}

                {/* SIAU: solo para tipo Médico en viewer; Personal Salud no lo ve */}
                {!editable && isMedicoSelected && !isPersonalSaludRole && (
                  <FormLabel>
                    <FormCheckbox
                      type="checkbox"
                      checked={showSiau}
                      onChange={(e) => setShowSiau(e.target.checked)}
                    />
                    <span>
                      {t("scheduleViewer.siauTypes") ?? "Tipos de SIAU"}
                    </span>
                  </FormLabel>
                )}
              </TableControls>

              {editable && !canEditTurnos && (
                <EmptyStateText style={{ margin: "0 0 0.75rem" }}>
                  {t("scheduleViewer.turnosReadOnlyHint")}
                </EmptyStateText>
              )}

              <TableContainer>
                {showLoading && (
                  <LoadingOverlay>
                    <LoadingSpinner />
                  </LoadingOverlay>
                )}

                <DataTable aria-busy={loading}>
                  <TableHead>
                    <tr>
                      <HeaderCell $sticky>{year}</HeaderCell>
                      {days.map((day) => (
                        <HeaderCell key={`h-${day}`}>
                          <div>{day}</div>
                          <div>
                            {getDayAbbreviation(day, monthIndex0, year)}
                          </div>
                        </HeaderCell>
                      ))}
                      <HeaderCell $summary>
                        {t("scheduleViewer.totalProgramados").toUpperCase()}
                      </HeaderCell>
                      <HeaderCell $summary>
                        {t("scheduleViewer.totalNovedades").toUpperCase()}
                      </HeaderCell>
                      <HeaderCell $summary>
                        {t("scheduleViewer.total").toUpperCase()}
                      </HeaderCell>
                    </tr>
                  </TableHead>

                  <TableBody>
                    <tr>
                      <StaffNameCell>{MONTHS[monthIndex0]}</StaffNameCell>
                      {days.map((day) => (
                        <DataCell key={`m-${day}`} />
                      ))}
                      <SummaryCells
                        cellKey="month-sum"
                        values={EMPTY_SUMMARY}
                      />
                    </tr>

                    {(monthData?.personal_de_salud || []).map((person) =>
                      renderPersonRows(person, false),
                    )}
                    {(monthData?.personal_de_apoyo || []).map((person) =>
                      renderPersonRows(person, true),
                    )}

                    {renderTotalRows()}
                  </TableBody>
                </DataTable>
              </TableContainer>
            </>
          )}
        </TableSection>

        {/* === Tabla SIAU (solo Médico) === */}
        {!editable && isMedicoSelected && showSiau && hasScheduleData && (
          <TableSection>
            <TableHeader>
              <div />
              <ScheduleTitle>
                {(
                  t("scheduleViewer.siauSectionTitle") ?? "SIAU – TIPOS"
                ).toUpperCase()}
                <span>{MONTHS[monthIndex0]}</span>
              </ScheduleTitle>
              <div />
            </TableHeader>

            <SiauTypesTable
              loading={loading}
              year={year}
              monthIndex0={monthIndex0}
              days={days}
              monthLabel={MONTHS[monthIndex0]}
              siauTypes={siauTypes ?? []}
              canEdit={canManageSiau}
              valuesByKey={siauUnmetByKey}
              inputsByKey={siauInputs}
              onChangeCell={handleSiauChange}
              onBlurCell={handleSiauBlur}
              pendingByKey={pendingSiauByCell}
              ceDoctorsByDay={ceDoctorsByDay}
            />
          </TableSection>
        )}
      </ContentWrapper>

      <ConfirmDialog
        open={Boolean(pendingIntervalEdit)}
        title={t("scheduleViewer.interval.title")}
        description={
          pendingIntervalEdit ? (
            <FormScheduleDayInterval
              sigla={pendingIntervalEdit.sigla}
              values={intervalForm}
              onChange={setIntervalForm}
            />
          ) : null
        }
        confirmText={t("scheduleViewer.interval.confirm")}
        cancelText={t("common.cancel")}
        onConfirm={handleConfirmIntervalEdit}
        onCancel={handleCancelIntervalEdit}
        loading={loading}
        confirmDisabled={
          !pendingIntervalEdit || !isValidScheduleIntervals(intervalForm)
        }
      />
    </PageContainer>
  );
};

export default ScheduleViewer;
