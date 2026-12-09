# cuadro-turnos

Sistema de gestión de turnos para la E.S.E. Suroccidente. Módulos activos: visualización y edición de turnos, reportes PDF, administración de catálogos y usuarios, permisos especiales, citas, cargue de archivos (ASMET / NUEVA EPS) y vacaciones (solicitud del personal de salud y gestión de aprobación).

La guía para cambiar código está en `AGENTS.md`. El comportamiento de cara al usuario está en `docs/briefing-manual-usuario-para-agente.md`.

## Despliegue del frontend en el servidor

El frontend se construye localmente desde su Dockerfile y se publica como el
contenedor `cuadro-turnos`, con puerto `8080:80`, red `bridge`, sin volúmenes y
sin política de reinicio automático. Ejecutar una línea por vez; si falla la
compilación, detenerse antes de reemplazar el contenedor actual.

```bash
cd /home/hp/cuadro-turnos-frontend
git pull --ff-only origin main
docker tag "$(docker inspect --format '{{.Image}}' cuadro-turnos)" "cuadro-turnos:respaldo-$(date +%Y%m%d-%H%M%S)"
docker build -t cuadro-turnos:latest .
docker stop cuadro-turnos
docker rm cuadro-turnos
docker run -d --name cuadro-turnos -p 8080:80 cuadro-turnos:latest
curl --fail --show-error -I http://127.0.0.1:8080/
```

Después de unos 30 segundos, comprobar la salud:

```bash
docker inspect cuadro-turnos --format '{{.State.Health.Status}}'
```

El resultado esperado es `healthy`. Conservar la imagen de respaldo hasta
comprobar el inicio de sesión y las pantallas actualizadas. Las URLs `VITE_*`
se incorporan durante la compilación desde `.env.production`. El backend se
actualiza por separado con su propio procedimiento.

## Sesión

Tras **10 minutos** de inactividad en la página aparece un modal: **Sí, permanecer aquí** o **No, cerrar sesión**. Si no hay respuesta en 60 segundos, la sesión se cierra sola. El contador se reinicia con mouse, clic, teclado, scroll o touch. Si se cierra la pestaña y se vuelve después de **10 horas** (`SESSION_AWAY_LOGOUT_MS`), la sesión se cierra al reabrir. Los tiempos están en `src/constants/session.constants.ts`.

