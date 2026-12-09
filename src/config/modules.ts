import {
  CalendarDays,
  Edit3,
  FileBarChart,
  FilePlus,
  Settings,
  Shield,
  CalendarCheck2,
  Upload,
  Palmtree,
  ClipboardList,
  Gauge,
} from "lucide-react";
import { Module } from "../types/types";
import ScheduleViewer from "../components/ScheduleViewer/ScheduleViewer";
import Reports from "../components/Reports/Reports";
import UnsatisfiedDemand from "../components/Unsatisfied-demand/UnsatisfiedDemand";
import React, { ComponentType } from "react";
import UsersConfig from "../components/UsersConfig/UsersConfig";
import Administration from "../components/Administration/Administration";
import Appointments from "../components/Appointments/Appointments";
import FileUpload from "../components/FileUpload/FileUpload";
import Vacations from "../components/Vacations/Vacations";
import ScheduleProgress from "../components/ScheduleProgress/ScheduleProgress";
import { SCHEDULE_PROGRESS_ROLES } from "../utils/permissions";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const ScheduleViewerEditable: ComponentType<any> = (props) =>
  React.createElement(ScheduleViewer, { ...props, editable: true });

const VacationsPersonal: React.FC = () =>
  React.createElement(Vacations, { mode: "personal" });

const VacationsAdmin: React.FC = () =>
  React.createElement(Vacations, { mode: "admin" });

export const MODULES: Module[] = [
  {
    id: 1,
    name: "Visualización Turnos",
    icon: CalendarDays,
    allowedRoles: [1, 2, 3, 4, 5, 6, 7, 8, 10, 11, 12],
    component: ScheduleViewer,
    path: "/dashboard/vizualizacion-turnos",
    bgColor: "#DBEAFE",
    hoverColor: "#2563EB",
  },
  {
    id: 2,
    name: "Editar Turnos y Novedades",
    icon: Edit3,
    allowedRoles: [1, 6, 8, 11],
    component: ScheduleViewerEditable,
    path: "/dashboard/gestion-turnos",
    bgColor: "#FDE68A",
    hoverColor: "#F59E0B",
  },
  {
    id: 3,
    name: "Generar Reporte",
    icon: FileBarChart,
    allowedRoles: [1, 3, 6, 7, 8, 10, 11, 13],
    component: Reports,
    path: "/dashboard/reportes",
    bgColor: "#D1FAE5",
    hoverColor: "#10B981",
  },
  {
    id: 4,
    name: "Registrar Demanda Insatisfecha",
    icon: FilePlus,
    allowedRoles: [],
    component: UnsatisfiedDemand,
    path: "/dashboard/demanda-insatisfecha",
    bgColor: "#FCE7F3",
    hoverColor: "#DB2777",
  },
  {
    id: 5,
    name: "Configuración de Usuarios",
    icon: Settings,
    allowedRoles: [6, 8, 11],
    component: UsersConfig,
    path: "/dashboard/configuracion-usuarios",
    bgColor: "#F3E8FF",
    hoverColor: "#7C3AED",
  },
  {
    id: 6,
    name: "Administración",
    icon: Shield,
    allowedRoles: [1, 6, 8, 11, 13],
    component: Administration,
    path: "/dashboard/administracion",
    bgColor: "#DBEAFE",
    hoverColor: "#1E40AF",
  },
  {
    id: 7,
    name: "Citas",
    icon: CalendarCheck2,
    allowedRoles: [4, 5, 8, 11],
    component: Appointments,
    path: "/dashboard/citas",
    bgColor: "#E0F2FE",
    hoverColor: "#0284C7",
  },
  {
    id: 8,
    name: "Cargue de archivos",
    icon: Upload,
    allowedRoles: [8, 11],
    component: FileUpload,
    path: "/dashboard/cargue-archivos",
    bgColor: "#FFEDD5",
    hoverColor: "#EA580C",
  },
  {
    id: 9,
    name: "Vacaciones",
    icon: Palmtree,
    allowedRoles: [2],
    component: VacationsPersonal,
    path: "/dashboard/vacaciones",
    bgColor: "#CFFAFE",
    hoverColor: "#0891B2",
  },
  {
    id: 10,
    name: "Gestión de Vacaciones",
    icon: ClipboardList,
    allowedRoles: [6, 7, 8, 11],
    component: VacationsAdmin,
    path: "/dashboard/gestion-vacaciones",
    bgColor: "#FEF3C7",
    hoverColor: "#D97706",
  },
  {
    id: 11,
    name: "Avance de cuadros",
    icon: Gauge,
    allowedRoles: [...SCHEDULE_PROGRESS_ROLES],
    component: ScheduleProgress,
    path: "/dashboard/avance-cuadros",
    bgColor: "#E0E7FF",
    hoverColor: "#4F46E5",
  },
];
