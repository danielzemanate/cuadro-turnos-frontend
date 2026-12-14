export interface IScheduleMonthParams {
  anio: number;
  mes: number;
  id_tipo_personal_salud: number;
  id_municipio: number;
}

export interface IScheduleResponse {
  anio: number;
  /** Mes calendario 1..12 (no es el id de BD). */
  mes: number;
  /**
   * Id real del cuadro_mes en BD. Si un backend anterior lo omite,
   * el frontend lo resuelve vía opciones-cuadros al cargar el mes.
   */
  id_cuadro_mes?: number | null;
  tipo_personal_salud: string;
  municipio: string;
  personal_de_salud: PersonalDeSalud[];
  /** Personal de apoyo del cuadro (misma forma que personal_de_salud). */
  personal_de_apoyo?: PersonalDeSalud[];
}

export interface PersonalDeSalud {
  id_cuadro_personal: number;
  id_usuario: number;
  nombre: string;
  apellidos: string;
  dias: Dia[];
  total_horas: number;
}

export interface Dia {
  num_dia: number;
  es_novedad: boolean;
  tipo_atencion: string | null;
  horas: number;
  justificacion: string;
}

export interface IOptionsResponse {
  periodos: Periodo[];
  /**
   * Meses con permiso especial vigente del usuario.
   * Solo lo envía `opciones-editables`. Vacío en la vista de solo lectura.
   */
  periodos_permiso?: Periodo[];
  /**
   * Permisos especiales vigentes con su alcance: cuadro, tipo de personal,
   * municipio y si autorizan novedades. Si viene, manda sobre `periodos_permiso`.
   */
  permisos_especiales?: PermisoEspecialAlcance[];
  tipos_personal_salud: TipoPersonalSalud[];
  municipios: Municipio[];
}

export interface PermisoEspecialAlcance {
  anio: number;
  mes: number;
  id_cuadro_mes: number;
  id_tipo_personal_salud: number;
  id_municipio: number;
  es_novedad: boolean;
}

export interface Periodo {
  anio: number;
  mes: number;
}

export interface TipoPersonalSalud {
  id: number;
  nombre: string;
}

export interface Municipio {
  id: number;
  nombre: string;
}

export interface DayBucket {
  normal?: Dia;
  novedades: Dia[];
}

export interface FormState {
  selectedPeriodo: Periodo | null;
  selectedTipo: number | null;
  selectedMunicipio: number | null;
}

export interface PeriodoLike {
  anio: number;
  mes: number;
}

export interface IParamsGenericQuery {
  [key: string]: string | number | boolean | undefined;
}

export interface IAttentionTypesResponse {
  id: number;
  nombre: string;
  sigla: string;
  horas: number;
}

export interface IDataEditScheduleData {
  id_cuadro_personal: number;
  dia: number;
  id_tipo_atencion: number;
  horas: number;
  es_novedad: boolean;
  justificacion?: string;
  editor_user_id: number;
}

export interface IScheduleDayInterval {
  hora_inicio: string;
  hora_fin: string;
  activo: boolean;
}

export interface IDataEditScheduleDayInterval {
  id_cuadro_dia: number;
  intervalos: IScheduleDayInterval[];
}

export interface IEditScheduleDayResponse {
  id?: number;
  id_cuadro_dia?: number;
}

export interface IDataAddPatient {
  id_usuario: number;
  id_cuadro_mes: number;
  dia: number;
  total_pacientes: number;
}

export interface IPatientsData {
  id: number;
  id_usuario: number;
  mes: number;
  dia: number;
  total_pacientes: number;
}

export interface ISiauTypesResponse {
  id: number;
  nombre: string;
}

export interface IDataAddUnmetDemand {
  id_usuario: number;
  id_cuadro_mes: number;
  dia: number;
  id_tipos_siau: number;
  valor: number;
}

export interface ICreateSupportStaff {
  id_cuadro_mes: number;
  id_usuario: number;
  es_apoyo: boolean;
  id_tipo_personal_salud: number;
}

export interface IChangeSupportStaff {
  id_cuadro_mes: number;
  id_usuario_entrante: number;
  id_usuario_saliente: number;
  dia_entrada: number;
  es_apoyo: boolean;
  id_tipo_personal_salud: number;
}

export interface IDeleteScheduleStaff {
  id_cuadro_personal: number;
  confirmar_eliminacion: boolean;
}

export interface IConteoDiligenciamiento {
  personal_asignado: number;
  casillas_posibles: number;
  casillas_diligenciadas: number;
  casillas_sin_tipo: number;
  porcentaje_diligenciado: number | null;
}

export interface IAvanceCuadro extends IConteoDiligenciamiento {
  id_cuadro_mes: number;
  id_municipio: number;
  municipio: string;
  id_tipo_personal_salud: number;
  tipo_personal_salud: string;
}

export interface IAvanceDiligenciamiento {
  anio: number | null;
  mes: number | null;
  totales: IConteoDiligenciamiento;
  cuadros: IAvanceCuadro[];
}

export interface IAvanceDiligenciamientoParams {
  anio?: number;
  mes?: number;
  id_municipio?: number;
  id_tipo_personal_salud?: number;
}
