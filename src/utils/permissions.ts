import { Module } from "../types/types";
import { RolesDatabase } from "../constants/schedule.constants";

export const hasIngenieroAccess = (roleId?: number | null): boolean =>
  roleId === RolesDatabase.INGENIERO ||
  roleId === RolesDatabase.SUBGERENCIA_ADMINISTRATIVA;

/** Roles que pueden agregar, cambiar y eliminar personal del cuadro. */
export const canManageScheduleStaff = (roleId?: number | null): boolean =>
  roleId === RolesDatabase.COORDINADOR ||
  roleId === RolesDatabase.ADMINISTRADOR ||
  roleId === RolesDatabase.GERENCIA ||
  hasIngenieroAccess(roleId);

/** Roles del módulo Avance de cuadros (también `canViewScheduleProgress`). */
export const SCHEDULE_PROGRESS_ROLES: number[] = [
  RolesDatabase.COORDINADOR,
  RolesDatabase.DILIGENCIADOR,
  RolesDatabase.ADMINISTRADOR,
  RolesDatabase.GERENCIA,
  RolesDatabase.SUBGERENCIA_ADMINISTRATIVA,
  RolesDatabase.LIDER_PROYECTOS,
  RolesDatabase.INGENIERO,
];

const SCHEDULE_PROGRESS_ROLE_SET = new Set(SCHEDULE_PROGRESS_ROLES);

export const canViewScheduleProgress = (roleId?: number | null): boolean =>
  roleId != null && SCHEDULE_PROGRESS_ROLE_SET.has(roleId);

export const filterModulesByRole = (
  modules: Module[],
  userRoleId: number,
): Module[] => {
  return modules.filter((module) => module.allowedRoles.includes(userRoleId));
};

export const hasPermission = (module: Module, userRoleId: number): boolean => {
  return module.allowedRoles.includes(userRoleId);
};

export const getModuleByPath = (
  modules: Module[],
  fullPath: string,
): Module | undefined =>
  modules.find((m) => m.path === fullPath || fullPath.startsWith(m.path + "/"));
