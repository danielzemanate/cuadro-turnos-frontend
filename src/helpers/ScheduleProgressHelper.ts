import {
  IAvanceCuadro,
  IConteoDiligenciamiento,
  Municipio,
} from "../interfaces/schedule";

/** Misma familia de colores que pacientes (rojo / amarillo / verde). */
export type ProgressTraffic = "red" | "yellow" | "green" | "empty";

/** Rojo &lt; 50 %, amarillo 50–79 %, verde ≥ 80 %. */
export const getProgressTraffic = (
  porcentaje: number | null | undefined,
): ProgressTraffic => {
  if (porcentaje == null) return "empty";
  if (porcentaje < 50) return "red";
  if (porcentaje < 80) return "yellow";
  return "green";
};

export const percentFromCounts = (
  diligenciadas: number,
  posibles: number,
): number | null => {
  if (!posibles) return null;
  return Math.round((1000 * diligenciadas) / posibles) / 10;
};

export interface MunicipioProgressRow {
  id_municipio: number;
  municipio: string;
  personal_asignado: number;
  casillas_posibles: number;
  casillas_diligenciadas: number;
  casillas_sin_tipo: number;
  porcentaje_diligenciado: number | null;
  sinCuadro: boolean;
  detalles: IAvanceCuadro[];
}

/** Agrupa cuadros por municipio y completa municipios sin fila como "Sin cuadro". */
export const buildMunicipioProgressRows = (
  cuadros: IAvanceCuadro[],
  municipios: Municipio[],
): MunicipioProgressRow[] => {
  const byMun = new Map<number, IAvanceCuadro[]>();
  cuadros.forEach((cuadro) => {
    const list = byMun.get(cuadro.id_municipio) ?? [];
    list.push(cuadro);
    byMun.set(cuadro.id_municipio, list);
  });

  const names = new Map(municipios.map((m) => [m.id, m.nombre]));
  const ids = new Set<number>([
    ...municipios.map((m) => m.id),
    ...byMun.keys(),
  ]);

  const rows: MunicipioProgressRow[] = [];
  ids.forEach((id) => {
    const detalles = byMun.get(id) ?? [];
    if (!detalles.length) {
      rows.push({
        id_municipio: id,
        municipio: names.get(id) ?? `Municipio #${id}`,
        personal_asignado: 0,
        casillas_posibles: 0,
        casillas_diligenciadas: 0,
        casillas_sin_tipo: 0,
        porcentaje_diligenciado: null,
        sinCuadro: true,
        detalles: [],
      });
      return;
    }

    const posibles = detalles.reduce((acc, d) => acc + d.casillas_posibles, 0);
    const diligenciadas = detalles.reduce(
      (acc, d) => acc + d.casillas_diligenciadas,
      0,
    );
    const personal = detalles.reduce((acc, d) => acc + d.personal_asignado, 0);
    rows.push({
      id_municipio: id,
      municipio: detalles[0].municipio || names.get(id) || `Municipio #${id}`,
      personal_asignado: personal,
      casillas_posibles: posibles,
      casillas_diligenciadas: diligenciadas,
      casillas_sin_tipo: Math.max(0, posibles - diligenciadas),
      porcentaje_diligenciado: percentFromCounts(diligenciadas, posibles),
      sinCuadro: false,
      detalles: [...detalles].sort((a, b) =>
        a.tipo_personal_salud.localeCompare(b.tipo_personal_salud, "es"),
      ),
    });
  });

  return rows.sort((a, b) => a.municipio.localeCompare(b.municipio, "es"));
};

export const emptyConteo = (): IConteoDiligenciamiento => ({
  personal_asignado: 0,
  casillas_posibles: 0,
  casillas_diligenciadas: 0,
  casillas_sin_tipo: 0,
  porcentaje_diligenciado: null,
});
