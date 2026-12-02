/* Ejecutar con node scripts/qa-informes.cjs <ruta a playwright> [URL del preview]. */
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const { chromium } = require(process.argv[2] || "playwright");

async function main() {
  const artifacts = path.resolve("../../CUADRO_TURNOS/Manuel-export/vista_previa_informes");
  const read = (name) => fs.readFileSync(path.join(artifacts, name));
  const catalog = JSON.parse(read("catalogo.json"));
  const browser = await chromium.launch({
    executablePath: "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    headless: true,
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.addInitScript(() => {
      const session = { userData: { access_token: "synthetic-browser-test", token_type: "bearer",
        user: { id: 11, nombre: "Usuario", apellidos: "Prueba", correo: "qa@synthetic.test", activo: true,
          id_municipio: 1, id_tipo_personal_salud: 1, es_personal_salud: false }, roles: { id: 11, nombre: "Ingeniero" } } };
      localStorage.setItem("persist:root", JSON.stringify({ user: JSON.stringify(session),
        _persist: JSON.stringify({ version: -1, rehydrated: true }) }));
    });
    const requests = [];
    await page.route("**/api/**", async (route) => {
      const url = new URL(route.request().url());
      if (url.pathname.endsWith("/cuadros/opciones")) return route.fulfill({ json: {
        periodos: [{ anio: 2026, mes: 11 }, { anio: 2026, mes: 10 }, { anio: 2025, mes: 9 }],
        municipios: [{ id: 1, nombre: "Municipio 1" }, { id: 2, nombre: "Municipio 2" }],
        tipos_personal_salud: [{ id: 1, nombre: "Médico" }],
      } });
      if (url.pathname.endsWith("/reporte/disponibles")) return route.fulfill({ json: catalog });
      if (url.pathname.endsWith("/reporte/datos") || url.pathname.endsWith("/reporte/generar.pdf")) {
        requests.push(url);
        const selected = catalog.find((c) => c.id_subtipo_reporte === Number(url.searchParams.get("id_subtipo_reporte")));
        const basename = `${selected.modo}_${selected.tema}`;
        if (url.pathname.endsWith(".pdf")) return route.fulfill({
          contentType: "application/pdf", body: read(`${basename}.pdf`),
          headers: { "Content-Disposition": 'attachment; filename="informe_qa.pdf"',
            "Access-Control-Expose-Headers": "Content-Disposition" },
        });
        return route.fulfill({ json: JSON.parse(read(`${basename}.json`)) });
      }
      return route.fulfill({ status: 404, json: { detail: "Ruta ajena a esta prueba" } });
    });
    await page.goto(`${process.argv[3] || "http://127.0.0.1:4173"}/dashboard/reportes`);
    await page.getByRole("heading", { name: "Centro de informes" }).waitFor();
    await page.locator("#report-type").selectOption("1");
    await page.locator("#report-subtype").selectOption("2");
    await page.getByRole("button", { name: "Consultar informe" }).click();
    await page.locator("#personal table").waitFor();
    assert.equal(await page.locator("#personal tbody tr").count(), 2);
    assert((await page.locator("#personal").innerText()).includes("30"));
    assert(await page.getByRole("img", { name: "Detalle por personal" }).count());
    await page.screenshot({ path: path.join(artifacts, "pantalla_escritorio.png"), fullPage: true });
    const downloaded = page.waitForEvent("download");
    await page.getByRole("button", { name: "Descargar PDF" }).click();
    assert.equal((await downloaded).suggestedFilename(), "informe_qa.pdf");
    await page.getByRole("button", { name: "Descargar PDF" }).waitFor();
    await page.waitForTimeout(6200);
    await page.setViewportSize({ width: 390, height: 844 });
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
    await page.screenshot({ path: path.join(artifacts, "pantalla_movil.png"), fullPage: true });
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.locator("#report-type").selectOption("2");
    await page.locator("#report-subtype").selectOption("9");
    assert.equal(await page.locator("#report-municipality").count(), 0);
    assert.equal(await page.getByRole("button", { name: "Descargar PDF" }).count(), 0);
    await page.getByRole("button", { name: "Consultar informe" }).click();
    await page.locator("#comparativo").waitFor();
    assert.equal(requests.at(-1).searchParams.has("id_municipio"), false);
    await page.locator("#report-type").selectOption("3");
    await page.locator("#report-subtype").selectOption("15");
    assert.equal(await page.locator("#report-month").count(), 0);
    await page.getByRole("button", { name: "Consultar informe" }).click();
    await page.locator("#comparativo").waitFor();
    assert.equal(requests.at(-1).searchParams.has("mes"), false);
    await page.locator("#report-subtype").selectOption("21");
    assert(await page.getByRole("button", { name: "Consultar informe" }).isDisabled());
    assert((await page.locator("aside").innerText()).includes("fechas de solicitud"));
    await page.locator("#report-type").selectOption("1");
    await page.locator("#report-subtype").selectOption("1");
    await page.locator("#report-year").selectOption("2025");
    assert.deepEqual(await page.locator("#report-month option").evaluateAll((opts) => opts.map((o) => o.value)), ["9"]);
    assert.deepEqual(errors, []);
    console.log("QA navegador: vista previa, gráficas, descarga, responsive, anual, comparativos, filtros y opción no disponible: OK");
  } finally { await browser.close(); }
}
main().catch((error) => { console.error(error); process.exitCode = 1; });
