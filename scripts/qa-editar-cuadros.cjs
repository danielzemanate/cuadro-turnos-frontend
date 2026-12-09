/* node scripts/qa-editar-cuadros.cjs <ruta a playwright> [URL del preview].
 * API simulada y datos sintéticos: no escribe en el backend de despliegue.
 */
const assert = require("node:assert/strict");
const { chromium } = require(process.argv[2] || "playwright");

async function main() {
  const browser = await chromium.launch({
    executablePath:
      "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    headless: true,
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 1440, height: 1000 },
    });
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.addInitScript(() => {
      const session = {
        userData: {
          access_token: "synthetic-browser-test",
          token_type: "bearer",
          user: {
            id: 11,
            nombre: "Usuario",
            apellidos: "Prueba",
            correo: "qa@synthetic.test",
            activo: true,
            id_municipio: 1,
            id_tipo_personal_salud: 1,
            es_personal_salud: false,
          },
          roles: { id: 11, nombre: "Ingeniero" },
        },
      };
      localStorage.setItem(
        "persist:root",
        JSON.stringify({
          user: JSON.stringify(session),
          _persist: JSON.stringify({ version: -1, rehydrated: true }),
        }),
      );
    });
    const users = [1, 2, 3].map((id) => ({
      id,
      nombre: `Persona ${id}`,
      apellidos: "Prueba",
    }));
    const staffItem = (id) => ({
      id_usuario: id,
      id_cuadro_personal: 100 + id,
      nombre: `Persona ${id}`,
      apellidos: "Prueba",
      dias: [],
      total_horas: 0,
    });
    let staff = [staffItem(1)];
    let blockDelete = true;
    let monthReads = 0;
    const mutations = [];
    const periods = [
      { anio: 2026, mes: 12 },
      { anio: 2027, mes: 1 },
    ];
    await page.route("**/api/**", async (route) => {
      const request = route.request();
      const url = new URL(request.url());
      const pathname = url.pathname;
      if (pathname.endsWith("/opciones-editables"))
        return route.fulfill({
          json: {
            periodos: periods,
            municipios: [{ id: 1, nombre: "Municipio 1" }],
            tipos_personal_salud: [{ id: 1, nombre: "Médico" }],
          },
        });
      if (pathname.endsWith("/cuadros-mes")) {
        monthReads++;
        assert.equal(url.searchParams.get("anio"), "2027");
        assert.equal(url.searchParams.get("mes"), "1");
        return route.fulfill({
          json: {
            anio: 2027,
            mes: 1,
            id_cuadro_mes: 91,
            municipio: "Municipio 1",
            tipo_personal_salud: "Médico",
            personal_de_salud: staff,
            personal_de_apoyo: [],
          },
        });
      }
      if (pathname.endsWith("/usuarios-detalle"))
        return route.fulfill({ json: users });
      if (pathname.endsWith("/tipos-personal-salud"))
        return route.fulfill({ json: [{ id: 1, nombre: "Médico" }] });
      if (pathname.endsWith("/municipios"))
        return route.fulfill({ json: [{ id: 1, nombre: "Municipio 1" }] });
      if (pathname.endsWith("/tipos-atencion"))
        return route.fulfill({
          json: [{ id: 1, nombre: "Consulta", sigla: "CE", horas: 8 }],
        });
      if (request.method() === "POST") {
        const body = request.postDataJSON();
        assert.equal(
          request.headers().authorization,
          "Bearer synthetic-browser-test",
        );
        mutations.push({ pathname, body });
        if (pathname.endsWith("/agregar-personal")) {
          staff.push(staffItem(body.id_usuario));
          return route.fulfill({ json: { id: 100 + body.id_usuario } });
        }
        if (pathname.endsWith("/cambiar-personal")) {
          assert.equal(body.dia_entrada, 1);
          staff = staff.filter(
            (p) => p.id_usuario !== body.id_usuario_saliente,
          );
          staff.push(staffItem(body.id_usuario_entrante));
          return route.fulfill({
            json: {
              id_cuadro_personal_entrante: 100 + body.id_usuario_entrante,
              dias_movidos: 0,
            },
          });
        }
        if (pathname.endsWith("/eliminar-personal")) {
          assert.equal(body.confirmar_eliminacion, true);
          if (blockDelete)
            return route.fulfill({
              status: 409,
              json: {
                detail:
                  "Existen citas vinculadas; se debe conservar su trazabilidad",
              },
            });
          const removed = staff.find(
            (p) => p.id_cuadro_personal === body.id_cuadro_personal,
          );
          assert(removed);
          staff = staff.filter((p) => p !== removed);
          return route.fulfill({
            json: {
              id_cuadro_personal: removed.id_cuadro_personal,
              id_cuadro_mes: 91,
              id_usuario: removed.id_usuario,
              turnos_eliminados: 0,
              novedades_eliminadas: 0,
              intervalos_eliminados: 0,
            },
          });
        }
      }
      return route.fulfill({ json: [] });
    });
    await page.goto(
      `${process.argv[3] || "http://127.0.0.1:4175"}/dashboard/gestion-turnos`,
    );
    await page
      .getByRole("combobox", { name: "Año", exact: true })
      .selectOption("2027");
    await page
      .getByRole("combobox", { name: "Mes", exact: true })
      .selectOption("1");
    await page
      .getByRole("button", { name: "SELECCIONAR", exact: true })
      .click();
    await page
      .getByRole("button", { name: "EDITAR CUADRO DE TURNOS", exact: true })
      .click();
    const panel = page
      .getByRole("button", {
        name: "AGREGAR PERSONAL ASISTENCIAL",
        exact: true,
      })
      .locator("..")
      .locator("..");
    await panel
      .getByRole("heading", { name: "EDITAR CUADRO DE TURNOS", exact: true })
      .waitFor();
    assert.equal(
      await page
        .getByRole("button", { name: "PERSONAL DE APOYO", exact: true })
        .count(),
      0,
    );
    await panel.locator("select").nth(1).selectOption("2");
    let refresh = page.waitForResponse((response) =>
      response.url().includes("/cuadros-mes"),
    );
    await panel
      .getByRole("button", { name: "AGREGAR PERSONA", exact: true })
      .click();
    await refresh;
    await panel
      .getByRole("button", {
        name: "CAMBIAR PERSONAL ASISTENCIAL",
        exact: true,
      })
      .click();
    await panel.locator("select").nth(1).selectOption("3");
    await panel.locator("select").nth(2).selectOption("2");
    await panel.locator("input").fill("1");
    await panel.getByText(/el saliente se elimina de este cuadro/).waitFor();
    refresh = page.waitForResponse((response) =>
      response.url().includes("/cuadros-mes"),
    );
    await panel
      .getByRole("button", { name: "CAMBIAR PERSONA", exact: true })
      .click();
    await refresh;
    await panel
      .getByRole("button", {
        name: "ELIMINAR PERSONAL DEL CUADRO",
        exact: true,
      })
      .click();
    await page
      .getByLabel("Personal a eliminar", { exact: true })
      .selectOption("101");
    const beforeDelete = mutations.length;
    await panel
      .getByRole("button", { name: "ELIMINAR DEL CUADRO", exact: true })
      .click();
    const dialog = page
      .getByRole("dialog")
      .filter({ hasText: "¿Desea continuar?" });
    await dialog
      .getByText(/puede borrar información y no se puede deshacer/)
      .waitFor();
    assert.equal(mutations.length, beforeDelete);
    await dialog.getByRole("button", { name: "Cancelar", exact: true }).click();
    assert.equal(mutations.length, beforeDelete);
    await panel
      .getByRole("button", { name: "ELIMINAR DEL CUADRO", exact: true })
      .click();
    const readsBeforeBlock = monthReads;
    await dialog
      .getByRole("button", { name: "Eliminar del cuadro", exact: true })
      .click();
    await page
      .getByText(
        "Existen citas vinculadas; se debe conservar su trazabilidad",
        { exact: true },
      )
      .waitFor();
    assert(await dialog.isVisible());
    assert.equal(monthReads, readsBeforeBlock);
    assert.equal(staff.length, 2);
    blockDelete = false;
    refresh = page.waitForResponse((response) =>
      response.url().includes("/cuadros-mes"),
    );
    await dialog
      .getByRole("button", { name: "Eliminar del cuadro", exact: true })
      .click();
    await refresh;
    await page
      .getByLabel("Personal a eliminar", { exact: true })
      .selectOption("103");
    await panel
      .getByRole("button", { name: "ELIMINAR DEL CUADRO", exact: true })
      .click();
    refresh = page.waitForResponse((response) =>
      response.url().includes("/cuadros-mes"),
    );
    await dialog
      .getByRole("button", { name: "Eliminar del cuadro", exact: true })
      .click();
    await refresh;
    assert.equal(staff.length, 0);
    await panel
      .getByRole("button", {
        name: "AGREGAR PERSONAL ASISTENCIAL",
        exact: true,
      })
      .click();
    await panel.locator("select").nth(1).selectOption("1");
    refresh = page.waitForResponse((response) =>
      response.url().includes("/cuadros-mes"),
    );
    await panel
      .getByRole("button", { name: "AGREGAR PERSONA", exact: true })
      .click();
    await refresh;
    assert.equal(staff.length, 1);
    assert.deepEqual(errors, []);
    console.log(
      "QA navegador OK: enero, agregar/cambiar con JWT, confirmación, cancelar, bloqueo por citas, eliminación y recuperación del cuadro vacío.",
    );
  } finally {
    await browser.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
