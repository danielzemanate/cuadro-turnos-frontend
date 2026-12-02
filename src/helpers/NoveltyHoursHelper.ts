// Horas decimales, con coma o punto, y signo opcional para ajustes de tiempo.
export const isValidNoveltyHoursInput = (raw: string): boolean =>
  /^-?\d*(?:[.,]\d{0,2})?$/.test(raw);

export const parseNoveltyHours = (raw: string | undefined): number => {
  const value = Number((raw ?? "").replace(",", "."));
  return Number.isFinite(value) ? value : 0;
};

export const formatNoveltyHours = (value: number): string =>
  value.toLocaleString("es-CO", {
    useGrouping: false,
    maximumFractionDigits: 2,
  });
