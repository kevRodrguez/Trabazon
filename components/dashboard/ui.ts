import type { ReportType, SegmentStatus } from "@/lib/status";

/** Fondo suave por estado (docs/design/01-tablero.html). */
export const STATUS_SOFT: Record<SegmentStatus, string> = {
  fluido: "#D6F5E1",
  lento: "#FFF0C7",
  detenido: "#FFE0D1",
  cerrado: "#FFD7DB",
  sin_datos: "#EDE7DA",
};

/** Color de los botones de tipo en la hoja de reporte. */
export const TYPE_BG: Record<ReportType, string> = {
  accidente: "#FF6B2C",
  trafico: "#FFC53D",
  deslave: "#C98A55",
  obra: "#5B9BFF",
  cierre: "#FF3B4E",
  despejado: "#2BC46B",
};

export function minutesSince(iso: string, now: number) {
  return Math.max(0, Math.floor((now - new Date(iso).getTime()) / 60000));
}
