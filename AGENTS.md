# AGENTS.md — cuadro-turnos-frontend

Guía de arquitectura para agentes de IA que trabajen en este repositorio. Lee esto antes de modificar código.

## Qué es este proyecto

SPA de **gestión de cuadros de turnos** para la E.S.E. Suroccidente. Permite visualizar/editar turnos y novedades, registrar pacientes y demanda SIAU, generar reportes PDF, administrar catálogos/usuarios, otorgar permisos especiales de edición y gestionar **citas** (agenda, alta, cancelación y reprogramación) contra un backend aparte.

**Stack:** React 19 · TypeScript · Vite 7 · Redux Toolkit + redux-thunk + redux-persist · styled-components · react-router-dom 7 · axios · Formik · i18next · lucide-react · recharts (solo informes).

**Puerto dev:** `3000` (`npm run dev`).

---

## Arranque y bootstrap

```
main.tsx
  └─ Provider (Redux store)
       └─ PersistGate (redux-persist)
            └─ BrowserRouter
                 └─ StyleSheetManager (filtra props inválidas al DOM)
                      └─ App.tsx
                           └─ ThemeProvider + GlobalContainerStyled + AppRouter
                                └─ WebSiteAppRouter (rutas reales)
```

Archivos clave:

| Archivo | Rol |
|---|---|
| `src/main.tsx` | Bootstrap React + Redux + Router + i18n |
| `src/App.tsx` | Theme + router |
| `src/router/AppRouter.tsx` | Wrapper trivial → `WebSiteAppRouter` |
| `src/router/WebSiteAppRouter.tsx` | Definición de rutas |
| `src/i18n.tsx` + `src/language/es.json` | Traducciones (solo español) |

---

## Estructura de carpetas

```
src/
├── components/          # UI por feature (+ Common/ y Shared/)
├── config/modules.ts    # Catálogo de módulos del dashboard (fuente de verdad de rutas/roles)
├── constants/           # Tema, breakpoints, RolesDatabase
├── helpers/             # Lógica de dominio (ScheduleHelper, PatientsColor)
├── hooks/               # storeHooks + useSessionTimeout + useNetworkStatus
├── interfaces/          # Tipos de dominio por área
├── layouts/             # MainLayout (Header + Toast)
├── lib/                 # Cliente HTTP (api.ts → apiFacade.ts)
├── pages/HomePage/      # Renderiza Dashboard
├── redux/
│   ├── actions/         # Thunks y action creators por slice
│   ├── reducers/        # Reducers + rootReducer (AppState)
│   └── store/store.ts   # configureStore + persist
├── router/              # Rutas y guards
├── services/            # Llamadas HTTP por dominio
├── types/types.ts       # constants (action types), Module, ThunkResult
└── utils/               # permissions.ts, downloadCsv.ts
```

Convención: cada feature suele tener `Feature.tsx` + `FeatureStyles.tsx` juntos. No hay design system aparte del theme.

---

## Variables de entorno

| Variable | Uso |
|---|---|
| `VITE_APP_BACK_ESE` | URL base del backend principal (con `/` final). Prefijo de la mayoría de services. |
| `VITE_APP_BACK_APPOINTMENTS` | URL base del backend de citas (con `/` final). Solo `services/appointments/`. |
| `VITE_APP_API_KEY` | Header `api` en axios (`lib/apiFacade.ts`). **No está definida** en `.env` / `.env.production` actuales → se envía `undefined`. |

- Dev (`.env`): `VITE_APP_BACK_ESE=http://127.0.0.1:8000/`, `VITE_APP_BACK_APPOINTMENTS=http://127.0.0.1:8001/`
- Prod (`.env.production`): `VITE_APP_BACK_ESE=http://192.168.46.102:8000/`, `VITE_APP_BACK_APPOINTMENTS=http://192.168.46.102:8001/` (Docker copia `.env.production` como `.env` en build)

---

## Autenticación y sesión

### Flujo de login

1. `Login.tsx` → `dispatch(loginUser({ correo, password }))`
2. `userActions.loginUser` → `AuthService.login` → `POST {BACK}auth/login`
3. Si `status === 200` → `setUserInfo(response.data)` → persiste en `localStorage` (slice `user`)
4. `WebSiteAppRouter` considera autenticado si `!!userData?.access_token`
5. Redirect a `/dashboard`

### Qué se guarda

`IUserInfo` (`interfaces/user.ts`):

```ts
{ access_token, token_type, user, roles }
```

Solo el slice `user` está en el whitelist de `redux-persist`.

### Logout

`logoutUser()` despacha el action **y** ejecuta `persistor.purge()` (limpia todo el store persistido). Header llama logout y navega a `/`.

### Sesión por inactividad

Tras **10 minutos** sin actividad en la página abierta (`SESSION_STAY_MODAL_MS`) `useSessionTimeout` (montado en `MainLayout`) abre un `ConfirmDialog`:

- **Sí, permanecer aquí** → reinicia el temporizador y la sesión sigue.
- **No, cerrar sesión** → logout inmediato.
- Si no responde en **60 s** (`SESSION_WARNING_MS`), se cierra sola.

Actividad que **reinicia** el contador (antes del modal): mouse (mover o clic), teclado, scroll o touch. Mientras el modal está abierto, hay que pulsar el botón. Al cerrar: toast `alerts.sessionExpired` (variante warning, fondo pastel naranja y texto oscuro) + `logoutUser()` + redirect a `/`.

**Pestaña cerrada / recarga:** la última actividad se guarda en `localStorage` (`session:lastActivityAt`, helper `helpers/sessionActivity.ts`). Al volver, si ya pasó `SESSION_AWAY_LOGOUT_MS` (**10 horas**) se hace **logout directo** (sin modal). 10 h cubre un turno/noche; un receso de almuerzo no saca. No hace falta caducidad de JWT en backend para este flujo.

### Cambio / reset de contraseña

- Perfil: `FetchChangePassword` → tras éxito **fuerza logout**.
- Login: modal de reset vía `ConfirmDialog` → `FetchResetPassword`.

### Auth HTTP — importante

El interceptor solo pone el header estático `api: VITE_APP_API_KEY`. El resto de módulos **no** envían `Authorization: Bearer`.

**Excepción — Cargue de archivos, Vacaciones y gestión de personal del cuadro:** `validar` / `confirmar`, todo `api/vacaciones/*` y los POST `api/cuadros/agregar-personal`, `cambiar-personal` y `eliminar-personal` mandan `Authorization: Bearer {access_token}` (el JWT del login). Sin eso la API responde `401`. No adjuntes Bearer al resto de peticiones sin confirmar con backend.

### Endpoints auth

| Método | Path | Nota |
|---|---|---|
| POST | `auth/login` | |
| POST | `auth/auth/register` | Prefijo `auth/auth` duplicado (así está en la API) |
| POST | `auth/change-password` | |
| POST | `auth/auth/reset-password` | Prefijo `auth/auth` duplicado |

---

## Rutas y guards

Definidas en `WebSiteAppRouter.tsx`:

| Ruta | Guard | Componente |
|---|---|---|
| `/` | Público | `Login` |
| `/dashboard` | `ProtectedRoute` (token) | `HomePage` → `Dashboard` |
| `/dashboard/profile` | Solo auth (sin guard de módulo) | `Profile` |
| `/dashboard/{módulo}` | Auth + `RequireModuleAccess` | Según `MODULES` |
| `*` | — | Redirect a `/dashboard` o `/` |

### Guards

- **`ProtectedRoute`**: si no hay token → `/`.
- **`RequireModuleAccess`**: busca el módulo por path; si el rol no está en `allowedRoles` → `/dashboard`. Si la ruta **no** coincide con ningún módulo, **deja pasar**.

### Catálogo de módulos (`src/config/modules.ts`)

Esta es la **fuente de verdad** de paths, roles y componentes del menú.

| id | Nombre | Path | Roles | Componente |
|---|---|---|---|---|
| 1 | Visualización Turnos | `/dashboard/vizualizacion-turnos` | 1,2,3,4,5,6,7,8,10,11,12 | `ScheduleViewer` |
| 2 | Editar Turnos y Novedades | `/dashboard/gestion-turnos` | 1,6,8,11 | `ScheduleViewer` con `editable={true}` |
| 3 | Generar Reporte | `/dashboard/reportes` | 1,3,6,7,8,10,11,13 | `Reports` |
| 4 | Registrar Demanda Insatisfecha | `/dashboard/demanda-insatisfecha` | `[]` (nadie) | Placeholder |
| 5 | Configuración de Usuarios | `/dashboard/configuracion-usuarios` | 6,8,11 | `UsersConfig` |
| 6 | Administración | `/dashboard/administracion` | 1,6,8,11,13 | `Administration` (Coordinador solo tab usuarios: crear/editar personal de salud de su municipio) |
| 7 | Citas | `/dashboard/citas` | 4,5,8,11 | `Appointments` |
| 8 | Cargue de archivos | `/dashboard/cargue-archivos` | 8,11 | `FileUpload` |
| 9 | Vacaciones | `/dashboard/vacaciones` | 2 | `Vacations` con `mode="personal"` |
| 10 | Gestión de Vacaciones | `/dashboard/gestion-vacaciones` | 6,7,8,11 | `Vacations` con `mode="admin"` |
| 11 | Avance de cuadros | `/dashboard/avance-cuadros` | 1,3,6,7,8,10,11 (`SCHEDULE_PROGRESS_ROLES`) | `ScheduleProgress` |

Helpers de permisos: `utils/permissions.ts` → `filterModulesByRole`, `hasPermission`, `getModuleByPath`, `hasIngenieroAccess` (Ingeniero **o** Subgerencia administrativa), `canManageScheduleStaff` (Coordinador, Administrador, Gerencia o Ingeniero/Subgerencia; botón Editar cuadro de turnos), `SCHEDULE_PROGRESS_ROLES` / `canViewScheduleProgress` (roles 1, 3, 6, 7, 8, 10, 11; módulo Avance de cuadros).

**Subgerencia administrativa (8) = mismos permisos de UI que Ingeniero (11).** Usar `hasIngenieroAccess(roleId)` en checks de componente; no duplicar el `=== INGENIERO` suelto.

**Typo intencional en producción:** `vizualizacion-turnos` (sin la primera `s`). No lo renombres sin migración de enlaces.

---

## Roles (IDs hardcodeados)

Fuente: `constants/schedule.constants.ts`.

```ts
RolesDatabase = {
  COORDINADOR: 1,
  PERSONAL_SALUD: 2,
  DILIGENCIADOR: 3,
  COORDINADOR_SIAU: 4,
  SIAU: 5,
  ADMINISTRADOR: 6,
  GERENCIA: 7,
  SUBGERENCIA_ADMINISTRATIVA: 8,
  SEGURIDAD_PACIENTE: 9,
  LIDER_PROYECTOS: 10,
  INGENIERO: 11,
  TALENTO_HUMANO: 12,
  COSTOS: 13,
}
```

También existe `Roles` (solo `COORDINADOR` y `PERSONAL_SALUD`) usado **únicamente** para forzar municipio en `ScheduleViewer`. Para permisos generales usa siempre `RolesDatabase`.

Los permisos del frontend dependen de estos IDs numéricos. Un cambio en el seed del backend rompe la UI silenciosamente.

---

## Redux

### Store (`redux/store/store.ts`)

- Persist: whitelist `['user']`, storage = `localStorage`.
- Al refrescar se pierden `schedule`, `administration`, `reports`, `usersConfig` (se vuelven a pedir).

### Slices (`AppState`)

| Slice | Estado | Persistido | Responsabilidad |
|---|---|---|---|
| `user` | `{ userData }` | Sí | Sesión |
| `helpers` | `{ loading, openToast, messageToast, variantToast }` | No | Loading global + toasts |
| `schedule` | `{ options, monthData, attentionTypes, siauTypes }` | No | Cuadro de turnos |
| `reports` | `{ reportTypes, subReportTypes }` | No | Catálogo de reportes (descargas no van al store) |
| `administration` | `{ roles, attentionTypes, personalTypes, municipios, users }` | No | CRUD de config |
| `usersConfig` | `{ specialPermitApprovers }` | No | Permisos especiales |

### Patrón de thunks

1. `dispatch(setLoading(true))`
2. Llamar service
3. Éxito → actualizar slice (si aplica) + toast success
4. Error → toast error
5. `finally` → `setLoading(false)`

Action types: strings en `types/types.ts` → objeto `constants` (formato `"[SLICE] descripción"`).

Algunos thunks **retornan datos sin guardar en el store** (el componente los usa en estado local): p. ej. `fetchTotalPatientsByMonth`, `fetchUnmetDemand`, `fetchSpecialPermitOptions`, descargas de PDF.

### Helpers UI globales

Casi todos los thunks usan el slice `helpers` para loading/toast. El componente `Toast` lee ese slice y se auto-cierra a los 6s.

El spinner de lista y el overlay del cuadro pasan por `useDelayedLoading` (`LOADING_SHOW_DELAY_MS` = 300). Solo se pintan si `helpers.loading` sigue en true pasado ese tiempo. Los botones se deshabilitan al instante. Una respuesta rápida actualiza la tabla sin velo.

---

## Capa HTTP

```
services/*  →  lib/api.ts  →  lib/apiFacade.ts (axios instance)
```

`apiFacade.ts`:

- Timeout 30s
- Header `api: VITE_APP_API_KEY`
- Cancela requests si el navegador está offline
- Si el body es `FormData`, quita el `Content-Type` JSON para que axios ponga `multipart/form-data` con boundary
- Trackea requests pendientes por `method-url` (no cancela duplicados, solo advierte)
- UI offline: banner persistente `OfflineBanner` (`useNetworkStatus` en `MainLayout`). No hay toast duplicado.

No uses `fetch` directo; pasa siempre por `api` / services.

---

## Servicios y endpoints

Base: `${import.meta.env.VITE_APP_BACK_ESE}`

### Schedule — `services/schedule/scheduleService.ts`

| Función | Método | Path |
|---|---|---|
| `getOptions` | GET | `api/cuadros/opciones` |
| `getEditableOptions` | GET | `api/cuadros/opciones-editables` (incluye `periodos_permiso`: meses con permiso especial vigente) |
| `getSchedulesByMonth` | GET | `api/cuadros/cuadros-mes` |
| `getAttentionTypes` | GET | `api/cuadros/tipos-atencion` |
| `getEditScheduleDay` | POST | `api/cuadros/editar-dia` |
| `postEditScheduleDayInterval` | POST | `api/cuadros/editar-dia-intervalo` (`id_cuadro_dia` + `intervalos[]`) |
| `getTotalPatientsByMonth` | GET | `api/reportes/registro-pacientes` |
| `postAddPatients` | POST | `api/reportes/registro-pacientes` |
| `getSiauTypes` | GET | `api/reportes/tipos-siau` |
| `getUnmetDemand` | GET | `api/reportes/demanda-insatisfecha` |
| `postUnmetDemand` | POST | `api/reportes/demanda-insatisfecha` |
| `postCreateSupportStaff` | POST | `api/cuadros/agregar-personal` |
| `postChangeSupportStaff` | POST | `api/cuadros/cambiar-personal` |
| `postDeleteScheduleStaff` | POST | `api/cuadros/eliminar-personal` (`id_cuadro_personal`, `confirmar_eliminacion`) |
| `getScheduleProgress` | GET | `api/cuadros/avance-diligenciamiento` (`anio`+`mes` juntos u omitidos; `id_municipio` / `id_tipo_personal_salud` opcionales) |

### Reports — `services/reports/reports.service.ts`

- Catálogo: `GET api/reportes/reporte/disponibles` (21 combinaciones; 18 disponibles; Oportunidad con `disponible: false` + `motivo`)
- Vista previa: `GET api/reportes/reporte/datos` (JSON: indicadores, secciones, gráficas, advertencias, metodología)
- PDF: `GET api/reportes/reporte/generar.pdf` (`responseType: "blob"`). Params: `id_tipo_reporte`, `id_subtipo_reporte`, `anio`, `id_tipo_personal_salud`; `mes` si `requiere_mes`; `id_municipio` si `requiere_municipio` (el comparativo mensual rechaza municipio)
- Las 7 URLs PDF legacy del back siguen existiendo; el front ya no las usa

### Administration — `services/administration/administration.service.ts`

CRUD bajo `api/config/` (roles, tipos-atencion, tipos-personal-salud, municipios, usuarios-detalle) + `auth/usuarios/:id` + contratos `auth/contrato/*` + búsqueda paginada `POST auth/usuarios/search` (`searchUsers`, usada por Citas para médicos).

### Users config — `services/users-config/users-config.service.ts`

`api/cuadros/permisos-especiales/*` (opciones-coordinadores, opciones-cuadros, POST crear).

### File upload (Cargue de archivos) — `services/fileUpload/fileUpload.service.ts`

Módulo INGENIERO (11) y SUBGERENCIA_ADMINISTRATIVA (8). UI: `components/FileUpload/FileUpload.tsx`. **Solo validación de derechos** (ASMET / NUEVA EPS). RFAST no se muestra todavía.

Flujo: elegir origen → subir CSV → **Validar** (habilitado al haber archivo) → si `valido` y sin errores bloqueantes se habilita **Cargar**.

Base: `{VITE_APP_BACK_ESE}`. Timeout de estas llamadas: 180 s (`FILE_UPLOAD_VALIDATE_TIMEOUT_MS`). Ambas llevan `Authorization: Bearer {access_token}` del slice `user` (la API responde `AUTENTICACION_REQUERIDA` si falta).

| Paso | Método | Path | Body |
|---|---|---|---|
| Validar | POST multipart | `api/pacientes-activos/cargas/validar` | `origen` (`ASMET` \| `NUEVA_EPS`) + `archivo` (csv) |
| Cargar | POST JSON | `api/pacientes-activos/cargas/{carga_id}/confirmar` | `{ token_confirmacion, confirmar_reemplazo: true }` |

Si cambian archivo u origen, se limpia la validación y Cargar vuelve a deshabilitarse.

### Vacaciones — `services/vacations/vacations.service.ts`

Base `{VITE_APP_BACK_ESE}`. Todas las llamadas llevan `Authorization: Bearer {access_token}`. Lista en estado local (no hay slice). Resolver es **PATCH** `/api/vacaciones/{id}/resolver` (el backend no expone POST).

| Función | Método | Path |
|---|---|---|
| `getOptions` | GET | `api/vacaciones/opciones` |
| `getVacations` | GET | `api/vacaciones` (`page` / `page_size`, máx. 100) |
| `getVacation` | GET | `api/vacaciones/{id}` |
| `createVacation` | POST | `api/vacaciones` |
| `resolveVacation` | PATCH | `api/vacaciones/{id}/resolver` |
| `getAlerts` | GET | `api/vacaciones/alertas` |

Personal de salud (rol 2) solo ve las suyas (`id_usuario` del perfil) y crea con `id_municipio` / `id_tipo_personal_salud` del usuario. Gestión (roles 6, 7, 8 y 11) lista, filtra, aprueba/rechaza si `opciones.puede_resolver`. Quien ya tiene municipio no ve ese filtro: la consulta y las alertas van con su `id_municipio`. Las alertas se piden todas (`page_size` 100, páginas siguientes) y se muestran en un modal. El rechazo exige observación. El filtro de usuario usa `POST auth/usuarios/search` (sin Bearer) cuando ya hay municipio y tipo. El listado trae `nombre_usuario` del solicitante y solo `id_resuelto_por` de quien resolvió: la columna y el detalle pintan `Usuario #{id}` (`vacations.detail.resolvedById`). No hay nombre del resolutor en el contrato.

### Appointments (Citas) — `services/appointments/appointments.service.ts`

| Función | Método | Path |
|---|---|---|
| `getAppointments` | GET | `{VITE_APP_BACK_APPOINTMENTS}api/citas/agenda` (query: `id_municipio` obligatorio + filtros + `page`/`per_page`) |
| `createAppointment` | POST | `{VITE_APP_BACK_APPOINTMENTS}api/agendar` |
| `cancelAppointment` | POST | `{VITE_APP_BACK_APPOINTMENTS}api/citas/{id}/cancelar` (`motivo`, `actor_tipo: WEB`) |
| `rescheduleAppointment` | POST | `{VITE_APP_BACK_APPOINTMENTS}api/citas/{id}/reprogramar` (`id_personal_salud`, `fecha`, `hora_inicio`, `motivo`, `actor_tipo: WEB`) |

UI: `components/Appointments/Appointments.tsx`. Roles COORDINADOR_SIAU (4), SIAU (5), SUBGERENCIA_ADMINISTRATIVA (8) e INGENIERO (11) (`allowedRoles: [4, 5, 8, 11]`). Lista en estado local (no slice Redux). Paginador reutilizable: `components/Common/pagination/Pagination.tsx` (opciones 10 / 20 / 50; el frontend **no** sobrescribe `per_page` con el valor de la respuesta). En alta, `id_sede` se digita a mano hasta existir catálogo de sedes.

**Duración de la cita (alta):** no es editable. Se toma de la categoría (`APPOINTMENT_DURATION_BY_CATEGORY`): GENERAL 15 min, GESTANTE 45 min, CRONICO 30 min. El campo se muestra en solo lectura.

**Privacidad en nueva cita:** antes de los datos personales hay un enlace a `/politica-privacidad` (`login.privacyLink`). Se abre en otra pestaña para no perder el formulario. El enlace no incluye documentos, datos personales ni tokens.

**Gestante:** en el formulario de alta hay campo `sexo`. La categoría GESTANTE solo aparece si el paciente es `FEMENINO`. Si se cambia el sexo a masculino con GESTANTE seleccionada, la categoría vuelve a GENERAL.

**Médicos (alta / filtro / reprogramar):** no se usa el listado genérico `GET usuarios-detalle`. Se busca con `POST {BACK_ESE}auth/usuarios/search` (`AdministrationService.searchUsers` / thunk `searchUsers`, retorna lista **sin** guardar en el slice `administration.users`) con body fijo de tipo médico:

```json
{
  "id_municipio": <del filtro o de la cita>,
  "id_tipo_personal_salud": 1,
  "es_personal_salud": true,
  "activo": true,
  "page": 1,
  "per_page": 100,
  "sort_by": "id",
  "sort_dir": "asc"
}
```

(`PersonalTypesDatabase.MEDICO` = 1; `DOCTORS_SEARCH_PER_PAGE` en `appointments.constants.ts`.) El thunk normaliza respuesta `{ items }`, `{ data }` o array plano.

**Municipio en crear cita:** se toma del filtro aplicado de la tabla (`appliedFilters.id_municipio`); en el formulario se muestra solo lectura. No se permite elegir otro municipio al crear (cambiar el filtro de la lista primero).

Columnas de la tabla: código, paciente, número de documento, categoría, médico, tipo atención, fecha, inicio, fin, estado, origen (+ Acciones). No se muestran municipio, sede ni dirección de atención.

Acciones por fila (**Reprogramar** / **Cancelar**): solo si `estado === "PENDIENTE"`. En cualquier otro estado no se renderizan. Si **ninguna** fila de la página actual es accionable, la columna Acciones **no se muestra**. Usa `DataTable` con `layout="fill"`, `editLabel`, `deleteLabel`, `canEdit` y `canDelete`.

Toasts de éxito específicos (no reusar `alerts.deleteSuccess` / `alerts.updateSuccess`):
- Cancelar → `appointments.cancel.success` (“Cita cancelada correctamente”)
- Reprogramar → `appointments.reschedule.success` (“Cita reprogramada correctamente”)
- Crear → `alerts.createSuccess`

Filtro de estado: `PENDIENTE` | `CONFIRMADA` | `CANCELADA` | `ATENDIDA` (sin `NO_ASISTIO` en el filtro aunque pueda llegar en datos).

### Utils — `services/utils/utilsService.ts`

`GET api/cuadros/descargar` (PDF del cuadro).

---

## Módulos de feature (comportamiento)

### Dashboard (`components/Dashboard/Dashboard.tsx`)

- En `/dashboard`: grilla de módulos filtrados por rol (sin bloque de avance encima).
- En rutas hijas: breadcrumb (`Inicio › {módulo}`) + `<Outlet />`. Clic en **Inicio** limpia `schedule.monthData` / `schedule.options` y vuelve al home.
- Al volver al home limpia `schedule.monthData` y `schedule.options` para no arrastrar datos entre módulos.

### Avance de cuadros (`components/ScheduleProgress/ScheduleProgress.tsx`)

Módulo `/dashboard/avance-cuadros` (`allowedRoles` = `SCHEDULE_PROGRESS_ROLES`: 1, 3, 6, 7, 8, 10, 11). Coordinador y Diligenciador fuerzan `id_municipio` al suyo; el resto ve todos. Llama `GET api/cuadros/avance-diligenciamiento` (estado local; opciones de periodo/tipo también locales). KPI total + barras por municipio (agrupa `cuadros[]`; % = diligenciadas/posibles; sin fila → “Sin cuadro”). Semáforo (misma familia de colores que pacientes): &lt;50 % rojo, 50–79 % amarillo, ≥80 % verde. Una casilla = persona-día del cuadro base con tipo de atención (sin novedades).

### ScheduleViewer (`components/ScheduleViewer/ScheduleViewer.tsx`)

Componente monolítico (~1360 líneas) que sirve **vista y edición**:

- Prop `editable?: boolean` — el módulo de edición lo monta con `editable={true}` vía alias en `modules.ts`. **No** uses `ScheduleManagement.tsx` (es placeholder vacío).
- Selectores: periodo / mes / año / tipo personal / municipio.
- Roles `COORDINADOR` / `PERSONAL_SALUD`: municipio forzado al del usuario.
- Rol **PERSONAL_SALUD (2)** en Visualización: ve toggles de novedades y total pacientes **solo lectura** (no edita); **no** ve tipos de SIAU.
- Flags de capacidad (calculados por rol):
  - `canManagePatients`: COORDINADOR (1), DILIGENCIADOR (3) o `hasIngenieroAccess` (11 u 8). En Visualización el diligenciador edita meses pasados y el mes en curso hasta hoy (`canEditPatientsDay`); los demás roles de este flag solo el mes anterior en la ventana de gracia
  - `canManageSiau`: COORDINADOR_SIAU (4), SIAU (5) o `hasIngenieroAccess` — solo en modo viewer
  - Editar cuadro de turnos (agregar, cambiar y eliminar personal): COORDINADOR (1), ADMINISTRADOR (6), GERENCIA (7) o `hasIngenieroAccess` (8/11), solo en modo editable (`canManageScheduleStaff`)
  - Toggle y tabla SIAU: solo si el tipo de personal seleccionado es **Médico** (`PersonalTypesDatabase.MEDICO` = 1) y el rol del usuario **no** es PERSONAL_SALUD
- Subcomponentes: `siau/SiauTypesTable.tsx`, `supportStaff/SupportStaff.tsx`
- Helpers: `helpers/ScheduleHelper.ts` (días, buckets normal/novedades, CSV, orden de periodos), `helpers/PatientsColor.ts` (semáforo de carga)

Edición de celdas → `editScheduleDay` con `IDataEditScheduleData`. Una sola novedad por día/persona; sigla obligatoria.

**Guardado fiable por celda:** el cuadro guarda al elegir cada día (turnos, novedades, CE, pacientes y SIAU). No hay botón Guardar del mes ni cola offline. `editScheduleDay`, `editScheduleDayWithInterval`, `addPatients` y `addUnmetDemand` devuelven `true`/`false`. El éxito **no** muestra toast. Si falla, se revierte la celda al valor anterior y sale `alerts.saveFailed`. Recargar el mes o fijar el valor local solo ocurre si el servidor confirmó. Hay **un** reintento automático solo si es error de red, cancelación o timeout (sin respuesta HTTP); un 4xx/5xx no se reintenta. Mientras la petición está en curso la celda queda deshabilitada (`$pending`, título `scheduleViewer.cellSaving`).

**Editar cuadro de turnos** (`supportStaff/SupportStaff.tsx`): reemplaza el rótulo “Personal de apoyo”. La eliminación pide confirmación por pérdida de turnos/novedades/intervalos y envía el `id_cuadro_personal` de la fila; el backend bloquea citas vinculadas y pacientes registrados con 409, cuyo mensaje se muestra en el toast. Agregar/cambiar/eliminar usan JWT y solo refrescan el cuadro tras éxito. Cambiar desde el día 1 traslada los días al entrante y elimina la fila del saliente; desde otro día conserva su fila. El panel sigue disponible en cuadros existentes vacíos. `opciones-editables` ofrece el mes actual y todos los futuros ya creados, además de los meses con permiso vigente.

**Edición de turnos** (`canEditTurnos`, comparando `anio*12 + mes`): en **Editar Turnos y Novedades** la fila de siglas es editable si el mes seleccionado es **posterior** al mes calendario actual, si es el **mes en curso** y hoy es día `1..CURRENT_MONTH_TURNOS_EDIT_THROUGH_DAY` (**10** inclusive), o si hay permiso especial vigente para el cuadro seleccionado (también después del día 10 y en meses que ya no entran por la ventana normal). Si `opciones-editables` trae `permisos_especiales`, el permiso solo aplica cuando coinciden año, mes, `id_tipo_personal_salud`, `id_municipio` y, si el cuadro ya cargó, `id_cuadro_mes`. `es_novedad: false` habilita la fila de turnos y el total de pacientes de ese cuadro, todos los días. `es_novedad: true` habilita solo las novedades de ese cuadro, todos los días, y no abre turnos, pacientes ni otro tipo de personal. Si `permisos_especiales` no viene, se usa el respaldo anterior: `periodos_permiso` por año/mes, o un mes **pasado** presente en `periodos`, y ese respaldo sigue abriendo turnos, novedades y pacientes del mes. Si no se cumple, las celdas muestran el texto del backend y aparece `scheduleViewer.turnosReadOnlyHint`. `handleAttentionChange` y las columnas de totales respetan `canEditTurnos`.

**Intervalo CE (solo Editar Turnos, cualquier tipo de personal):** al elegir la sigla **CE** en la celda normal (no novedad), se abre un modal de horario (`FormScheduleDayInterval`) **antes** de persistir. CEC y CED se guardan como cualquier otra sigla, sin modal. Se pueden agregar varios intervalos (“Agregar intervalo”) en formato **12 h AM/PM**. Horas CE: **sin mínimo ni tope**; la suma debe ir en bloques de 15 min (`INTERVAL_EXTRA_STEP_MINUTES`: 7, 7,25, 8, 8,5…; 7:01 se rechaza con `stepError`). Si el total supera la jornada estándar de 8 h (`INTERVAL_STANDARD_HOURS`) el modal muestra una alerta naranja (`scheduleViewer.interval.exceedsWarning`) y deja guardar. El campo `horas` de `POST editar-dia` lleva la suma de minutos de los intervalos dividida entre 60 y redondeada a dos decimales (`roundedIntervalHours`, no el valor fijo del tipo de atención), con `es_novedad: false`. En edición y visualización, las horas programadas de una sigla ya guardada salen de `cuadros-mes`, no del catálogo de atención, y se muestran con coma y hasta dos decimales (`formatSignedDecimal`). Cada intervalo: fin > inicio; el siguiente **no puede empezar antes** del fin del anterior (si el primero termina a las 11:00 AM, el siguiente empieza ≥ 11:00 AM). Si no cumple, Guardar queda deshabilitado. Flujo: `editScheduleDayWithInterval` → `POST editar-dia` → `id_cuadro_dia` → `POST editar-dia-intervalo` con `intervalos[]` (`HH:MM:SS.0000`, `activo: true`). Cancelar revierte la sigla. Helpers: `ScheduleIntervalHelper.ts`; constantes: `INTERVAL_REQUIRED_SIGLAS`, `requiresScheduleInterval`.

Descarga del cuadro: solo en modo viewer, un botón PDF → `fetchDownloadSchedule`. El archivo se llama `cuadro_turnos_{tipo}_{mes}_{año}_{municipio}.pdf` (el navegador no lee `Content-Disposition` si CORS no lo expone, por eso el nombre se arma en el cliente con `schedulePdfFilename`).

#### Estado "sin datos"

`GET api/cuadros/cuadros-mes` responde **404** con `{"detail":"Cuadro no encontrado para esos filtros"}` cuando no existe cuadro para el mes/tipo/municipio elegidos. Eso **no es un error**: es un resultado vacío.

- `fetchScheduleByMonth` intercepta `error.response.status === 404`, despacha `scheduleClearMonth` y **no** dispara toast de error. Cualquier otro status sí muestra `alerts.genericError`.
- `ScheduleViewer` calcula `hasScheduleData` (`monthData.personal_de_salud.length > 0`). Si es `false` pinta `EmptyState` (`scheduleViewer.noDataTitle` / `noDataDescription` con `{{tipoPersonal}}` y `{{municipio}}`) en lugar de la tabla, y oculta descargar PDF, personal de apoyo, toggles y tabla SIAU.

Si agregas otro endpoint donde "vacío" llegue como 404, replica este patrón en lugar de mostrar toast rojo.

#### Filas de novedades

Cuando el toggle **Novedades** está activo se pintan dos filas por persona:

| Fila | Comportamiento |
|---|---|
| `TIPO DE ATENCION *` | Select de sigla. Obligatoria: sin sigla no se envía nada y la fila de horas queda deshabilitada. |
| `HORAS NOVEDADES` | Input **digitado a mano** (estado `noveltyHoursByCell`). **Admite decimales con coma y negativos** para restar horas del total (hasta 2 decimales, como `NUMERIC(12,2)`). No se calcula desde `horas` del tipo de atención. |

- Las horas se sanean con `sanitizeSignedDecimal` (coma o punto, hasta 2 decimales, un `-` inicial) y se parsean con `parseSignedDecimal` (vacío o incompleto → `0`). Al mostrar, `formatSignedDecimal` usa coma (`0,5`, `-0,25`). Al guardar se envía el número ya redondeado.
- `submitNovelty` centraliza el envío a `editScheduleDay`: lo llaman el cambio de sigla y el blur de horas.
- **No existe fila de “Justificación Novedades”** en el cuadro. El campo `justificacion` sigue en el backend y se **reenvía tal cual** desde `submitNovelty` para no borrar lo guardado.
- En **Visualización Turnos**, el toggle de novedades se muestra (cualquier mes). Las celdas son solo lectura **excepto** el **mes anterior** durante los primeros `PREVIOUS_MONTH_EDIT_GRACE_DAYS` días del mes en curso (hoy = 5): en esa ventana **todos** los días del mes anterior son editables (el mes anterior no aparece en opciones-editables).
- En **Editar Turnos y Novedades**, el toggle de novedades solo aparece para el mes calendario actual (o un mes con permiso de novedades vigente para el cuadro seleccionado). Se pueden editar los días desde el 1 hasta la fecha actual (`day <= todayDay`); los días posteriores se muestran en modo lectura. Con permiso de novedades (`hasNoveltyEditPermit`) el toggle aparece y se editan todos los días del mes. Para otros meses futuros el toggle no se renderiza y `showNovedades` se fuerza a `false`.
- `canEditNoveltyDay` / `canShowNoveltyToggle` centralizan esas reglas. Los handlers también lo validan antes de modificar estado o llamar al backend.
- Al final de los días hay tres columnas: **Total programados**, **Total novedades** y **Total**. Los tres números van en la fila del nombre de cada persona (salud y apoyo) y suman el mes. El resto de filas de esa persona deja esas celdas vacías.
- Al pie hay tres filas, siempre visibles (también con el toggle de novedades apagado): **Total programados**, **Total novedades** y **Total**. Cada una suma, por día, a todo el personal de la tabla. La suma del mes queda en la columna del mismo nombre. La columna Total de la fila Total es el total del cuadro.
- Esas sumas usan lo mismo que la celda: si `canEditTurnos`, las horas de la sigla elegida; si no, las horas guardadas. La novedad sin sigla aporta 0. Si `canEditNoveltyDay`, entra lo digitado (coma, negativos y hasta 2 decimales); si no, lo guardado. Se muestra con coma.
- Esos totales de la pantalla incluyen personal de salud y de apoyo. El PDF lo arma el backend y solo lista `personal_de_salud`, así que el total del archivo puede ser menor.

#### Total pacientes atendidos

Visible en **Visualización Turnos** y en **Editar Turnos y Novedades**.

| Concern | Visualización (`editable=false`) | Editar Turnos (`editable=true`) |
|---|---|---|
| Mostrar toggle | Siempre (`canShowPatientsToggle`) | Mes calendario actual o cuadro con permiso de turnos vigente (`hasPatientsEditPermit`); en otros meses se oculta y `showPacientes` se fuerza a `false` |
| Editar celda | Coordinador e Ingeniero/Subgerencia: solo mes anterior si hoy ≤ `PREVIOUS_MONTH_EDIT_GRACE_DAYS` (5), todos los días. Diligenciador (3): cualquier mes pasado (todos los días) y el mes en curso con `day <= todayDay`. Mes futuro: solo lectura | Mes actual: `day <= todayDay`. Cuadro con permiso de turnos: todos los días. Otros meses: no |
| Quién edita | Además del día, rol `canManagePatients`: COORDINADOR (1), DILIGENCIADOR (3) o Ingeniero/Subgerencia (11/8). La ventana amplia (meses pasados + mes en curso hasta hoy) es solo del diligenciador, porque no tiene el módulo de edición | Igual: rol `canManagePatients` |

- Fila: una por persona con label `scheduleViewer.totalPatientsTreated`; input numérico (semáforo vía `PatientsColor`) solo si `canManagePatients && canEditPatientsDay(day)`; si no, texto del valor guardado.
- Persistencia: blur → `addPatients` (`POST api/reportes/registro-pacientes`). Carga al abrir toggle: `fetchTotalPatientsByMonth`.
- Los handlers `handlePatientsChange` / `handlePatientsBlur` hacen early-return si `!canEditPatientsDay(day)`.

En Visualización, coordinador e ingeniero/subgerencia editan pacientes del mes anterior solo en la ventana de gracia. El diligenciador edita cualquier mes pasado completo y el mes en curso hasta hoy; los días posteriores a hoy y los meses futuros quedan en solo lectura. Las novedades siguen en la gracia de 5 días.

#### Tabla SIAU (`siau/SiauTypesTable.tsx`)

Solo visible en modo viewer cuando `selectedTipo === PersonalTypesDatabase.MEDICO` (id `1`). Para cualquier otro tipo de personal el toggle y la tabla no se renderizan (y `showSiau` se fuerza a `false`).

Filas persistidas/editables = `siauTypes` del backend, **menos** los ids de `HIDDEN_SIAU_IDS` (hoy `1` = Solicitudes C.E. atendidas: se sigue guardando pero no se muestra ni se usa en cálculos).

Filas calculadas (`calculatedByDay`, ids en `SIAU_IDS`):

| Fila | Fórmula |
|---|---|
| N° TOTAL DE TURNOS | `crónicos × 1.33 + gestantes × 3 + medicina general + PEYDT × 2 + inasistentes × 1` (redondeado a 2 decimales) |
| N° TOTAL DE MÉDICO GENERAL ASIGNADOS A C.E | Conteo de siglas `CE` por día (`ceDoctorsByDay`, calculado en `ScheduleViewer`) |
| N° DE CITAS OFERTADAS | `médicos C.E. × 32` |
| TASA DE EFICIENCIA (%) | `(total turnos / citas ofertadas) × 100` — `0` si no hay citas ofertadas |
| INDICADOR DEMANDA INSATISFECHA (%) | `((total solicitudes − total turnos) / total solicitudes) × 100` — `0` si no hay solicitudes |

`total solicitudes` = tipo SIAU id `2`. No hay fila “N° AMBULATORIOS PROGRAMADOS” (se eliminó).

Si cambias una fórmula, actualiza esta tabla en el mismo commit.

### Reports (`components/Reports/Reports.tsx`)

Usa el catálogo unificado (`fetchReportCatalog`). Subtipos no disponibles se deshabilitan y muestran `motivo`. Oculta mes si `!requiere_mes` y municipio si `!requiere_municipio`. **Ver vista previa** (`fetchReportData`) es opcional; **Descargar PDF** (`fetchDownloadReportPdf`) funciona con los mismos filtros sin haber consultado (el back recalcula). Preview en estado local: KPIs, tablas, gráficas recharts, advertencias, metodología. `null` en valores/series se muestra como N/D o hueco, nunca como cero inventado. Helpers: `ReportFormatHelper`, componentes `ReportKpis` / `ReportSectionTable` / `ReportChart`.

### Administration (`components/Administration/Administration.tsx`)

Tabs: `roles` | `usuarios` | `tiposAtencion` | `tiposPersonal`.

- Rol COSTOS (13): solo tab usuarios, solo “Ver contrato” (sin CRUD).
- Rol COORDINADOR (1): solo tab usuarios. Lista filtrada a su municipio y personal de salud. Puede crear/editar (municipio fijo, rol fijo Personal de salud, tipo de personal obligatorio); no elimina ni cambia roles.
- Patrón: `DataTable` + form dedicado + `ConfirmDialog`.
- Crear usuario: `registerUser` (de `userActions`) + opcionalmente `updateUserRol`.
- Alta de usuario: nombre, apellidos, correo y celular se guardan en **minúsculas**. Tipo de personal de salud y municipio **no son obligatorios** salvo Coordinador (sí lo son). Para el resto se envía `null` si van vacíos.
- Contratos: `FormUserContracts.tsx` (visible para INGENIERO / Subgerencia administrativa / COSTOS). COSTOS solo lectura.
- Selectores de periodo (cuadro / avance / reportes): el mes lista los meses presentes en las opciones (`mesesDisponibles`). `resolvePeriodoSelection` conserva siempre una combinación año/mes existente. Si el año actual no tiene el mes elegido, usa el año disponible más cercano que sí lo tenga (diciembre 2026 + enero → enero 2027).

### FileUpload (`components/FileUpload/FileUpload.tsx`)

Validación de derechos (ASMET / NUEVA EPS). Flujo Validar → Cargar. Roles 8 y 11. RFAST oculto.

### Vacations (`components/Vacations/Vacations.tsx`)

Dos módulos, un componente (`mode`):

- **Vacaciones** (rol 2): listado propio, detalle y alta. Municipio y tipo salen del perfil, no se eligen.
- **Gestión de Vacaciones** (roles 6, 7, 8, 11): listado con filtros, detalle, aprobar/rechazar solo si está `PENDIENTE` y `puede_resolver`. Si el usuario tiene municipio, ese filtro no se muestra y el listado queda en ese municipio. Las alertas no son una pestaña: al entrar, si el endpoint trae alguna, se abre un modal con todas; un botón de campana con el conteo vuelve a abrirlo. **Resuelto por** muestra `Usuario #{id_resuelto_por}`: la API no envía el nombre.

Estados: `PENDIENTE`, `APROBADA`, `RECHAZADA`. Niveles de alerta: `SIN_PERSONAL`, `SIN_ALERTA`, `ADVERTENCIA`, `ALTO`.

### UsersConfig (`components/UsersConfig/UsersConfig.tsx`)

Flujo en 2 pasos:

1. Elegir coordinador aprobador
2. Formulario: fecha `hasta`, checkbox `es_novedad`, cuadro → `createSpecialPermit`

La fecha `hasta` se envía como fin del día local (23:59:59.999) en ISO, para que el permiso cubra la fecha elegida completa. El backend lo considera vigente mientras `desde <= ahora <= hasta` (`America/Bogota`) y lo devuelve en `periodos_permiso`.

### Profile

Datos de solo lectura + cambio de contraseña (checklist de validación en vivo). Éxito → logout forzado.

### Placeholders (no implementar sobre ellos sin pedido explícito)

- `ScheduleManagement.tsx` → `<div>ScheduleManagement</div>` (no está en `MODULES`)
- `UnsatisfiedDemand.tsx` → placeholder; módulo con `allowedRoles: []`
- `NotFoundComponent` → existe pero **no está enrutado**

---

## UI compartida

| Componente | Uso |
|---|---|
| `MainLayout` | Header (si hay user y no es login) + `OfflineBanner` + children + `Toast` + modal de inactividad (`useSessionTimeout`) |
| `Header` | Logo → dashboard, dropdown Perfil / Salir. Bajo el nombre: tipo de personal de salud si el perfil lo tiene (`fetchAccountLabels`); si no, el rol. Si tiene municipio, va en la misma línea (`Auxiliar enfermeria · Argelia`) |
| `Breadcrumb` | `components/Common/breadcrumb/`; en rutas hijas del dashboard (`Inicio › módulo`). Clic en Inicio limpia schedule y vuelve a `/dashboard` |
| `DataTable` | Tabla genérica tipada. Acciones: `onAdd` / `onEdit` / `onDelete` / `onViewContract`. Labels opcionales: `editLabel`, `deleteLabel`. Visibilidad por fila: `canEdit` / `canDelete` (si ninguna fila tiene acción, la columna Acciones se oculta). Layout: `fill` (default, ancho 100%) o `fit` (ancho al contenido) |
| `Pagination` | `components/Common/pagination/`; página + `perPage` + total |
| `ConfirmDialog` | Modal genérico; `description` acepta `ReactNode` (formularios embebidos) |
| `Toast` | Lee slice `helpers`; auto-cierre 6s |
| `LoadingSpinner` | Spinner sin props. En listas y en el cuadro se muestra con `useDelayedLoading` (300 ms) |
| `NormalButton` | Botón compartido |

Estilos: styled-components + theme (`constants/theme.tsx`). Props transient con prefijo `$` (`$active`, `$sticky`, etc.). Fuentes Poppins vía `@font-face` en `GlobalStyled.tsx`.

---

## i18n

- Solo idioma `es`, archivo único `language/es.json`.
- En componentes: `useTranslation()` → `t('seccion.clave')`.
- En thunks (fuera de React): `import { t } from "i18next"`.
- No hay selector de idioma ni namespaces.

Al agregar UI nueva, añade claves en `es.json` (no hardcodees strings de usuario).

Al **quitar** UI, borra también su clave en `es.json`: no dejes texto muerto. Verifica con `rg -n 'claveABorrar' src/` antes de cerrar el cambio.

---

## Tipos de dominio importantes

| Archivo | Contenido |
|---|---|
| `interfaces/user.ts` | `IUserInfo`, `IUser`, `IRoles`, contratos |
| `interfaces/schedule.ts` | Cuadro (`personal_de_salud` + `personal_de_apoyo`), días, novedades, pacientes, SIAU, personal apoyo |
| `interfaces/administration.ts` | Roles config, tipos, municipios, usuarios lista, contratos |
| `interfaces/reports.ts` | Tipos/subtipos y filtros de descarga |
| `interfaces/users-config.interface.ts` | Permisos especiales |
| `interfaces/appointments.ts` | Citas (lista, filtros, alta, cancelar, reprogramar) |
| `interfaces/signIn.ts` | Login, register, change/reset password |
| `types/types.ts` | `Module`, `constants`, `ThunkResult` |

---

## Despliegue

- `Dockerfile`: multi-stage Node 22 Alpine → build → `nginx:stable-alpine`. Copia `.env.production` como `.env` antes del build. Instala el binario Rollup musl según `TARGETARCH` (`arm64` en Mac Apple Silicon, `amd64`/`x64` en servidores). `HUSKY=0` en build para no fallar sin `.git`. El healthcheck consulta `127.0.0.1:80`, acorde con la escucha IPv4 de Nginx.
- `nginx.conf`: SPA `try_files`; cache largo e `immutable` en `/assets/` (archivos con hash); `index.html` con `Cache-Control: no-cache` (se revalida siempre, así cada despliegue se ve sin borrar caché; también cubre el fallback SPA); proxy `/api/` comentado (no activo).
- `vite-plugin-remove-console` elimina `console.*` en build.

---

## Convenciones para agentes

### Hacer

- Seguir el flujo **UI → action/thunk → service → api**.
- Reusar `helpers` slice para loading/toasts.
- Reusar `DataTable` / `ConfirmDialog` / `Toast` en CRUDs.
- Registrar módulos nuevos en `config/modules.ts` + ruta vía `getModuleRoutes`.
- Usar `RolesDatabase` para checks de rol. Para permisos de Ingeniero incluir Subgerencia administrativa con `hasIngenieroAccess`.
- Para el módulo Avance de cuadros usar `SCHEDULE_PROGRESS_ROLES` / `canViewScheduleProgress`; no hardcodear la lista de roles en el componente ni en `modules.ts`.
- Props de styled-components con prefijo `$`.
- Textos de UI vía `t(...)` y `es.json`.
- Escribir comentarios en texto plano, sin emojis ni decoraciones (`// ✅`, `// 🚫`, banners de `====`).
- Borrar la clave de `es.json` cuando se elimina la UI que la usaba.
- Commits con Conventional Commits (husky + commitlint). Ramas y redacción en Convenciones de Git.

### No hacer

- No adjuntar `Authorization` Bearer en módulos que no sea Cargue de archivos, salvo que backend lo pida.
- No “arreglar” paths `auth/auth/*` ni el typo `vizualizacion-turnos` sin pedido explícito.
- No usar `ScheduleManagement` para edición de turnos (usar `ScheduleViewer` + `editable`).
- No persistir slices distintos de `user` sin discusión.
- No inventar IDs de rol; usar `RolesDatabase`.
- No dar permisos de Ingeniero sin incluir Subgerencia administrativa (`hasIngenieroAccess`).
- No meter `fetch`/`axios` directo en componentes; pasar por services.
- No usar emojis en comentarios ni en nombres de variables. Los únicos glifos permitidos son los que el usuario ve en pantalla (p. ej. el `⚠` de contrato vencido en `FormUserContracts.tsx`).
- No dejar claves huérfanas en `es.json` tras eliminar UI.
- No derivar las horas de novedad desde el tipo de atención: las digita el usuario, con coma y hasta 2 decimales, y pueden ser negativas. No recortarlas a entero.
- No permitir editar la **duración** de una cita: se calcula por categoría (GENERAL 15, GESTANTE 45, CRONICO 30).
- No mostrar categoría **GESTANTE** si el sexo del paciente no es femenino.
- No permitir editar **novedades** del mes actual desde Visualización Turnos (eso va en Editar Turnos, días ≤ hoy). En Visualización el **mes anterior** sí se edita durante los primeros `PREVIOUS_MONTH_EDIT_GRACE_DAYS` días del mes en curso (no viene en opciones-editables). **Total pacientes** del mes actual tampoco se edita desde Visualización, salvo el diligenciador (rol 3), que no tiene el módulo de edición: en Visualización edita meses pasados completos y el mes en curso hasta hoy. Pacientes además requieren rol Coordinador, Diligenciador o Ingeniero/Subgerencia.
- No cargar médicos de citas con `GET usuarios-detalle`; usar `POST auth/usuarios/search` con `id_tipo_personal_salud: 1` y el municipio del filtro/cita.
- No crear archivos markdown extra salvo que te lo pidan.
- No commitear `.env` con secretos; no tocar git config.

### Dónde tocar qué

| Quiero… | Archivos típicos |
|---|---|
| Nueva pantalla del menú | `config/modules.ts`, componente en `components/`, permisos |
| Nueva llamada API | `services/<dominio>/`, action en `redux/actions/`, tipos en `interfaces/` |
| Cambiar permisos de un módulo | `config/modules.ts` → `allowedRoles` |
| Cambiar lógica de celdas del cuadro | `ScheduleViewer.tsx` + `ScheduleHelper.ts` + `scheduleActions.ts` |
| Reglas de novedades / total pacientes (días editables) | `ScheduleViewer.tsx` (`canEditNoveltyDay`, `canShowPatientsToggle`, `canEditPatientsDay`, gracia `PREVIOUS_MONTH_EDIT_GRACE_DAYS`) + esta sección en AGENTS.md |
| Hasta cuándo se editan los turnos del mes en curso | `ScheduleViewer.tsx` (`canEditTurnos`) + `CURRENT_MONTH_TURNOS_EDIT_THROUGH_DAY` + `periodos_permiso` de `opciones-editables` |
| Cambiar fórmulas o filas de la tabla SIAU | `ScheduleViewer/siau/SiauTypesTable.tsx` (`SIAU_IDS`, `HIDDEN_SIAU_IDS`, `calculatedByDay`) + tabla de fórmulas en este archivo |
| Informes (catálogo / preview / PDF) | `reports.service.ts` + `reportsActions.ts` + `Reports.tsx` + `ReportKpis` / `ReportSectionTable` / `ReportChart` + `interfaces/reports.ts` |
| Avance de cuadros | `config/modules.ts` + `ScheduleProgress/` + `scheduleService.getScheduleProgress` + `fetchScheduleProgress` + `SCHEDULE_PROGRESS_ROLES` |
| Nuevo tab de administración | `Administration.tsx` + form en `forms/` + service/actions |
| Citas (agenda / cancelar / reprogramar) | `Appointments.tsx` + forms + `appointmentsActions.ts` + `appointments.service.ts` + `interfaces/appointments.ts` + `constants/appointments.constants.ts` |
| Cargue de archivos (ASMET / NUEVA EPS) | `FileUpload.tsx` + `fileUploadActions.ts` + `fileUpload.service.ts` + `constants/fileUpload.constants.ts` |
| Vacaciones | `Vacations.tsx` + `vacationsActions.ts` + `vacations.service.ts` + `interfaces/vacations.ts` + `constants/vacations.constants.ts` |
| Tiempo / modal de sesión | `constants/session.constants.ts` + `helpers/sessionActivity.ts` + `hooks/useSessionTimeout.ts` + `MainLayout.tsx` + `es.json` (`session.*`) |
| Búsqueda de médicos para citas | `administration.service.ts` (`searchUsers`) + `administrationActions.searchUsers` + `Appointments.tsx` |
| Estilos / colores | `constants/theme.tsx` + `*Styles.tsx` de la feature |
| Textos | `language/es.json` |

---

## Convenciones de Git

Ramas y commits en español. Husky y commitlint exigen Conventional Commits; el detalle de redacción está aquí.

### Convenciones de ramas

- Todos los nombres de ramas deben estar en español.
- Utilizar letras minúsculas, sin tildes, espacios ni caracteres especiales.
- Separar las palabras mediante guiones (`kebab-case`).
- Utilizar los siguientes prefijos:
  - `feat/`: nuevas funcionalidades.
  - `fix/`: corrección de errores.
  - `chore/`: mantenimiento, configuración y actualización de dependencias.
  - `refactor/`: reestructuración del código sin alterar su funcionalidad.
  - `docs/`: cambios en documentación.
  - `test/`: incorporación o modificación de pruebas.
  - `perf/`: mejoras de rendimiento.

Ejemplos:

- `feat/asignar-bono-a-jugador`
- `fix/validacion-vencimiento-bono`
- `chore/actualizar-dependencias`

### Convenciones de commits

Todos los commits deben seguir Conventional Commits:

`<tipo>(alcance-opcional): <descripcion>`

Tipos permitidos:

- `feat`: nuevas funcionalidades.
- `fix`: correcciones de errores.
- `chore`: mantenimiento y configuraciones.
- `refactor`: reestructuración del código.
- `docs`: documentación.
- `test`: pruebas.
- `perf`: mejoras de rendimiento.
- `style`: cambios de formato sin afectar la lógica.
- `build`: cambios en compilación y dependencias.
- `ci`: cambios en integración continua.
- `revert`: reversión de cambios anteriores.

### Reglas de redacción

- Todos los mensajes de commit deben estar en español.
- Utilizar minúsculas en las descripciones.
- No utilizar tildes, emojis ni caracteres especiales.
- Redactar los mensajes de forma breve, clara y descriptiva.
- Utilizar verbos en infinitivo: implementar, corregir, actualizar, agregar, eliminar, optimizar, etc.
- No finalizar los mensajes con punto.
- Evitar mensajes genéricos como "actualizar", "cambios" o "correcciones".
- Incluir un alcance opcional cuando permita identificar mejor el módulo afectado.

Ejemplos:

- `feat: implementar asignacion de bonos a jugadores`
- `fix: corregir validacion de vencimiento de bonos`
- `chore: actualizar dependencias del proyecto`
- `refactor(bonos): simplificar logica de calculo`
- `docs: actualizar documentacion de endpoints`

### Comportamiento del agente

Cuando el usuario solicite crear una rama o realizar un commit:

1. Analizar los cambios para determinar su naturaleza.
2. Seleccionar el prefijo y tipo correspondiente.
3. Generar nombres de ramas y mensajes de commit en español.
4. Mantener coherencia entre la rama y el tipo de commit.
5. Revisar los cambios preparados antes de proponer el mensaje.
6. No ejecutar `git commit`, `git push` ni crear ramas sin autorización explícita del usuario.
7. No utilizar convenciones ni referencias específicas de Azure DevOps, Work Items u otras plataformas de gestión de tareas.

---

## Quirks conocidos (no “arreglar” de paso)

1. Token no va en headers salvo Cargue de archivos, Vacaciones y agregar/cambiar/eliminar personal del cuadro (`Authorization: Bearer`); el resto solo header `api` (y `VITE_APP_API_KEY` no está en los `.env`).
2. Path tipográfico `vizualizacion-turnos`.
3. `ScheduleManagement` y `UnsatisfiedDemand` son placeholders; el segundo tiene `allowedRoles: []`.
4. Dos catálogos de roles: `Roles` vs `RolesDatabase`.
5. `ScheduleViewer` es monolítico a propósito (vista + edición + pacientes + SIAU + apoyo).
6. `RequireModuleAccess` deja pasar rutas que no matchean un módulo.
7. `deleteUserRol` reutiliza `DELETE api/config/roles/{id}` (mismo path que borrar rol).
8. Lógica de descarga blob duplicada entre `reportsActions` y `utilsActions`.
9. Utilidades CSV duplicadas (`utils/downloadCsv.ts` vs `ScheduleHelper`).
10. ~~Typo en i18n deleteTitle “Eliminar usuarip”~~ (corregido a “Eliminar usuario”).
11. Toast puede solapar timeouts si se disparan en ráfaga (sin `clearTimeout`).
12. `getNoveltyJustifications` (en `ScheduleHelper`) ya no alimenta ninguna fila: solo se usa para reenviar la justificación guardada en `submitNovelty`.
13. El tipo SIAU id `1` (Solicitudes C.E. atendidas) se sigue enviando/guardando aunque esté oculto y fuera de los cálculos.
14. `SIAU_IDS.SOL_EXTRAMURALES` (id `3`) está declarado pero no se usa en ninguna fórmula.
15. En alta de citas, `id_sede` se ingresa a mano (no hay catálogo de sedes en el frontend todavía).
16. `DataTable` con `layout="fill"` estira al 100% (admin y citas). Con `layout="fit"` el ancho sigue al contenido; reservar para tablas muy anchas que deban scrollear sin estirar huecos.
17. Flujo CE (intervalo): si `editar-dia` ok pero `editar-dia-intervalo` falla, el turno ya pudo guardarse en backend; la UI revierte la sigla local.
18. `GET cuadros-mes` devuelve `id_cuadro_mes`; `mes` sigue siendo el mes calendario (1..12). Si un backend anterior omite el ID, el frontend lo resuelve con `opciones-coordinadores` + `opciones-cuadros` (`resolveCuadroMesId`). Se usa en gestión de personal, pacientes y SIAU.
19. RFAST no se muestra en Cargue de archivos hasta que backend entregue ese flujo.

---

## Scripts útiles

```bash
npm run dev       # Vite en :3000
npm run build     # Build de producción
npm run lint      # ESLint
npm run preview   # Preview del build
```

Hooks: `pre-commit` (lint-staged: eslint --fix + prettier), `commit-msg` (commitlint conventional), `pre-push`.
