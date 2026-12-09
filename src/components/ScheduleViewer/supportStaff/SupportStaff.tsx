import React, { useEffect, useMemo, useState, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { useSelector } from "react-redux";

import {
  SupportStaffWrapper,
  SupportStaffCard,
  HeaderRow,
  Title,
  SubTitle,
  TabsRow,
  TabButton,
  FormGrid,
  Field,
  Label,
  Select,
  ActionsRow,
  PrimaryButton,
  Input,
  HelperText,
} from "./SupportStaffStyles";

import { useAppDispatchThunk } from "../../../hooks/storeHooks";
import { AppState } from "../../../redux/reducers/rootReducer";
import { fetchUsers } from "../../../redux/actions/administrationActions";
import {
  IChangeSupportStaff,
  ICreateSupportStaff,
} from "../../../interfaces/schedule";
import {
  changeSupportStaff,
  createSupportStaff,
  deleteScheduleStaff,
} from "../../../redux/actions/scheduleActions";
import LoadingSpinner from "../../Shared/LoadingSpinner/LoadingSpinner";
import ConfirmDialog from "../../Common/confirmDialog/ConfirmDialog";

type IUserListItem = {
  id: number;
  nombre?: string;
  nombres?: string;
  apellidos?: string;
  email?: string;
};

type IScheduleStaffItem = {
  id: number; // id_usuario
  id_cuadro_personal: number;
  nombre?: string;
  apellidos?: string;
};

type SupportStaffMode = "create" | "change" | "delete";

interface SupportStaffProps {
  idCuadroMes: number; // id_cuadro_mes
  idTipoPersonalSalud: number; // id_tipo_personal_salud
  municipioNombre: string;
  tipoPersonalNombre: string;

  // Lista de usuarios que YA están en el cuadro de turnos
  scheduleStaff: IScheduleStaffItem[];

  onSuccess?: () => void;
}

export const SupportStaff: React.FC<SupportStaffProps> = ({
  idCuadroMes,
  idTipoPersonalSalud,
  municipioNombre,
  tipoPersonalNombre,
  scheduleStaff,
  onSuccess,
}) => {
  const { t } = useTranslation();
  const dispatchThunk = useAppDispatchThunk();

  const { loading } = useSelector((state: AppState) => state.helpers);

  const users = useSelector(
    (state: AppState) => (state.administration?.users ?? []) as IUserListItem[],
  );

  const [mode, setMode] = useState<SupportStaffMode>("create");

  // Campos comunes
  const [esApoyo, setEsApoyo] = useState<boolean>(true);

  // Create
  const [selectedUserId, setSelectedUserId] = useState<number | "">("");

  // Change
  const [incomingUserId, setIncomingUserId] = useState<number | "">("");
  const [outgoingUserId, setOutgoingUserId] = useState<number | "">("");
  const [diaEntrada, setDiaEntrada] = useState<string>("");
  const [deleteStaffId, setDeleteStaffId] = useState<number | "">("");
  const [personToDelete, setPersonToDelete] =
    useState<IScheduleStaffItem | null>(null);

  useEffect(() => {
    if (!municipioNombre || !tipoPersonalNombre) return;

    dispatchThunk(
      fetchUsers({
        municipio: municipioNombre,
        tipo_personal: tipoPersonalNombre,
        activos: "true",
      }),
    );
  }, [dispatchThunk, municipioNombre, tipoPersonalNombre]);

  const formatUserLabel = useCallback((u: IUserListItem) => {
    const full =
      `${u.nombres ?? u.nombre ?? ""} ${u.apellidos ?? ""}`.trim() ||
      u.email ||
      `Usuario #${u.id}`;
    return full;
  }, []);

  const formatScheduleStaffLabel = useCallback((s: IScheduleStaffItem) => {
    const full = `${s.nombre ?? ""} ${s.apellidos ?? ""}`.trim();
    return full || `Usuario #${s.id}`;
  }, []);

  const sortedUsers = useMemo(() => {
    const list = [...users];
    list.sort((a, b) =>
      formatUserLabel(a).localeCompare(formatUserLabel(b), "es", {
        sensitivity: "base",
      }),
    );
    return list;
  }, [users, formatUserLabel]);

  const scheduleStaffIds = useMemo(() => {
    return new Set((scheduleStaff ?? []).map((s) => s.id));
  }, [scheduleStaff]);

  const availableUsers = useMemo(() => {
    return sortedUsers.filter((u) => !scheduleStaffIds.has(u.id));
  }, [sortedUsers, scheduleStaffIds]);

  const scheduleStaffOptions = useMemo(() => {
    const list = [...(scheduleStaff ?? [])];
    list.sort((a, b) =>
      formatScheduleStaffLabel(a).localeCompare(
        formatScheduleStaffLabel(b),
        "es",
        {
          sensitivity: "base",
        },
      ),
    );
    return list;
  }, [scheduleStaff, formatScheduleStaffLabel]);

  const outgoingOptions = useMemo(() => {
    if (!incomingUserId) return scheduleStaffOptions;
    return scheduleStaffOptions.filter((s) => s.id !== incomingUserId);
  }, [scheduleStaffOptions, incomingUserId]);

  useEffect(() => {
    if (!incomingUserId || !outgoingUserId) return;
    if (incomingUserId === outgoingUserId) setOutgoingUserId("");
  }, [incomingUserId, outgoingUserId]);

  useEffect(() => {
    setSelectedUserId("");
    setIncomingUserId("");
    setOutgoingUserId("");
    setDiaEntrada("");
    setDeleteStaffId("");
    setPersonToDelete(null);
  }, [mode, idCuadroMes]);

  const canSubmitCreate = useMemo(() => {
    return Boolean(selectedUserId);
  }, [selectedUserId]);

  const canSubmitChange = useMemo(() => {
    const day = parseInt(diaEntrada, 10);
    const isValidDay = !isNaN(day) && day >= 1 && day <= 31;
    return Boolean(incomingUserId && outgoingUserId && isValidDay);
  }, [incomingUserId, outgoingUserId, diaEntrada]);

  const handleSubmit = useCallback(async () => {
    if (loading) return;
    if (mode === "delete") {
      setPersonToDelete(
        scheduleStaff.find((s) => s.id_cuadro_personal === deleteStaffId) ??
          null,
      );
      return;
    }
    if (mode === "create") {
      if (!selectedUserId) return;

      const payload: ICreateSupportStaff = {
        id_cuadro_mes: idCuadroMes,
        id_usuario: Number(selectedUserId),
        es_apoyo: Boolean(esApoyo),
        id_tipo_personal_salud: idTipoPersonalSalud,
      };

      if (await dispatchThunk(createSupportStaff(payload))) {
        setSelectedUserId("");
        onSuccess?.();
      }
      return;
    }

    if (!incomingUserId || !outgoingUserId) return;

    const day = parseInt(diaEntrada, 10);
    if (isNaN(day) || day < 1 || day > 31) return;

    const payload: IChangeSupportStaff = {
      id_cuadro_mes: idCuadroMes,
      id_usuario_entrante: Number(incomingUserId),
      id_usuario_saliente: Number(outgoingUserId),
      dia_entrada: day,
      es_apoyo: Boolean(esApoyo),
      id_tipo_personal_salud: idTipoPersonalSalud,
    };

    if (await dispatchThunk(changeSupportStaff(payload))) {
      setIncomingUserId("");
      setOutgoingUserId("");
      setDiaEntrada("");
      onSuccess?.();
    }
  }, [
    loading,
    scheduleStaff,
    deleteStaffId,
    mode,
    selectedUserId,
    incomingUserId,
    outgoingUserId,
    diaEntrada,
    esApoyo,
    idCuadroMes,
    idTipoPersonalSalud,
    dispatchThunk,
    onSuccess,
  ]);

  const handleConfirmDelete = async () => {
    if (!personToDelete || loading) return;
    const success = await dispatchThunk(
      deleteScheduleStaff({
        id_cuadro_personal: personToDelete.id_cuadro_personal,
        confirmar_eliminacion: true,
      }),
    );
    if (success) {
      setPersonToDelete(null);
      setDeleteStaffId("");
      onSuccess?.();
    }
  };

  return (
    <SupportStaffWrapper>
      <SupportStaffCard>
        <HeaderRow>
          <div>
            <Title>
              {t("scheduleViewer.supportStaff.title").toUpperCase()}
            </Title>
            <SubTitle>
              {municipioNombre} • {tipoPersonalNombre}
            </SubTitle>
          </div>
        </HeaderRow>

        <TabsRow>
          <TabButton
            type="button"
            $active={mode === "create"}
            onClick={() => setMode("create")}
            disabled={loading}
          >
            {t("scheduleViewer.supportStaff.tabCreate").toUpperCase()}
          </TabButton>
          <TabButton
            type="button"
            $active={mode === "change"}
            onClick={() => setMode("change")}
            disabled={loading}
          >
            {t("scheduleViewer.supportStaff.tabChange").toUpperCase()}
          </TabButton>
          <TabButton
            type="button"
            $active={mode === "delete"}
            onClick={() => setMode("delete")}
            disabled={loading}
          >
            {t("scheduleViewer.supportStaff.tabDelete").toUpperCase()}
          </TabButton>
        </TabsRow>

        <FormGrid>
          {mode !== "delete" && (
            <Field>
              <Label>{t("scheduleViewer.supportStaff.isSupportLabel")}</Label>
              <Select
                value={esApoyo ? "true" : "false"}
                onChange={(e) => setEsApoyo(e.target.value === "true")}
                disabled={loading}
              >
                <option value="true">
                  {t("scheduleViewer.supportStaff.yes")}
                </option>
                <option value="false">
                  {t("scheduleViewer.supportStaff.no")}
                </option>
              </Select>
            </Field>
          )}

          {mode === "delete" ? (
            <Field>
              <Label htmlFor="schedule-delete-staff">
                {t("scheduleViewer.supportStaff.deleteUserLabel")}
              </Label>
              <Select
                id="schedule-delete-staff"
                value={deleteStaffId}
                onChange={(e) =>
                  setDeleteStaffId(e.target.value ? Number(e.target.value) : "")
                }
                disabled={loading}
              >
                <option value="">
                  {t("scheduleViewer.supportStaff.selectPlaceholder")}
                </option>
                {scheduleStaffOptions.map((s) => (
                  <option
                    key={s.id_cuadro_personal}
                    value={s.id_cuadro_personal}
                  >
                    {formatScheduleStaffLabel(s)}
                  </option>
                ))}
              </Select>
            </Field>
          ) : mode === "create" ? (
            <Field>
              <Label>{t("scheduleViewer.supportStaff.userLabel")}</Label>
              <Select
                value={selectedUserId}
                onChange={(e) =>
                  setSelectedUserId(
                    e.target.value ? Number(e.target.value) : "",
                  )
                }
                disabled={loading}
              >
                <option value="">
                  {t("scheduleViewer.supportStaff.selectPlaceholder")}
                </option>

                {availableUsers.length === 0 ? (
                  <option value="" disabled>
                    {t("scheduleViewer.supportStaff.noAvailableUsers")}
                  </option>
                ) : (
                  availableUsers.map((u) => (
                    <option key={u.id} value={u.id}>
                      {formatUserLabel(u)}
                    </option>
                  ))
                )}
              </Select>
            </Field>
          ) : (
            <>
              <Field>
                <Label>
                  {t("scheduleViewer.supportStaff.incomingUserLabel")}
                </Label>
                <Select
                  value={incomingUserId}
                  onChange={(e) =>
                    setIncomingUserId(
                      e.target.value ? Number(e.target.value) : "",
                    )
                  }
                  disabled={loading}
                >
                  <option value="">
                    {t("scheduleViewer.supportStaff.selectPlaceholder")}
                  </option>

                  {availableUsers.length === 0 ? (
                    <option value="" disabled>
                      {t("scheduleViewer.supportStaff.noAvailableUsers")}
                    </option>
                  ) : (
                    availableUsers.map((u) => (
                      <option key={u.id} value={u.id}>
                        {formatUserLabel(u)}
                      </option>
                    ))
                  )}
                </Select>
              </Field>

              <Field>
                <Label>
                  {t("scheduleViewer.supportStaff.outgoingUserLabel")}
                </Label>
                <Select
                  value={outgoingUserId}
                  onChange={(e) =>
                    setOutgoingUserId(
                      e.target.value ? Number(e.target.value) : "",
                    )
                  }
                  disabled={loading}
                >
                  <option value="">
                    {t("scheduleViewer.supportStaff.selectPlaceholder")}
                  </option>

                  {outgoingOptions.length === 0 ? (
                    <option value="" disabled>
                      {t("scheduleViewer.supportStaff.noScheduleStaff")}
                    </option>
                  ) : (
                    outgoingOptions.map((s) => (
                      <option key={s.id} value={s.id}>
                        {formatScheduleStaffLabel(s)}
                      </option>
                    ))
                  )}
                </Select>
              </Field>

              <Field>
                <Label>{t("scheduleViewer.supportStaff.entryDayLabel")}</Label>
                <Input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  value={diaEntrada}
                  onChange={(e) =>
                    setDiaEntrada(e.target.value.replace(/\D/g, "").slice(0, 2))
                  }
                  placeholder={t(
                    "scheduleViewer.supportStaff.entryDayPlaceholder",
                  )}
                  disabled={loading}
                />
              </Field>
            </>
          )}
        </FormGrid>
        {mode === "change" && Number(diaEntrada) === 1 && (
          <HelperText>
            {t("scheduleViewer.supportStaff.fullMonthReplacementHint")}
          </HelperText>
        )}

        <ActionsRow>
          <PrimaryButton
            type="button"
            onClick={handleSubmit}
            disabled={
              loading ||
              (mode === "delete"
                ? !deleteStaffId
                : mode === "create"
                  ? !canSubmitCreate
                  : !canSubmitChange)
            }
            aria-busy={loading}
          >
            {loading ? (
              <LoadingSpinner />
            ) : mode === "delete" ? (
              t("scheduleViewer.supportStaff.deletePerson").toUpperCase()
            ) : mode === "create" ? (
              t("scheduleViewer.supportStaff.savePerson").toUpperCase()
            ) : (
              t("scheduleViewer.supportStaff.changePerson").toUpperCase()
            )}
          </PrimaryButton>
        </ActionsRow>
      </SupportStaffCard>
      <ConfirmDialog
        open={personToDelete !== null}
        title={t("scheduleViewer.supportStaff.deleteTitle")}
        description={t("scheduleViewer.supportStaff.deleteWarning", {
          nombre: personToDelete
            ? formatScheduleStaffLabel(personToDelete)
            : "",
        })}
        confirmText={t("scheduleViewer.supportStaff.deletePerson")}
        cancelText={t("scheduleViewer.supportStaff.cancelDelete")}
        onConfirm={handleConfirmDelete}
        onCancel={() => setPersonToDelete(null)}
        loading={loading}
      />
    </SupportStaffWrapper>
  );
};
