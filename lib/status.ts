import type { Enums } from "@/lib/database.types";

export type SegmentStatus = Enums<"segment_status">;
export type ReportType = Enums<"report_type">;
export type Confidence = Enums<"confidence_level">;

export const STATUSES: SegmentStatus[] = ["fluido", "lento", "detenido", "cerrado", "sin_datos"];
export const REPORT_TYPES: ReportType[] = ["accidente", "trafico", "deslave", "obra", "cierre", "despejado"];

export const STATUS_COLOR: Record<SegmentStatus, string> = {
  fluido: "#2BC46B",
  lento: "#FFC53D",
  detenido: "#FF6B2C",
  cerrado: "#FF3B4E",
  sin_datos: "#CFC8BA",
};

/** Clase Tailwind de fondo por estado */
export const STATUS_BG: Record<SegmentStatus, string> = {
  fluido: "bg-fluido",
  lento: "bg-lento",
  detenido: "bg-detenido",
  cerrado: "bg-cerrado text-white",
  sin_datos: "bg-sin-datos",
};

export const STATUS_RANK: Record<SegmentStatus, number> = { sin_datos: 0, fluido: 1, lento: 2, detenido: 3, cerrado: 4 };

export const TYPE_STATUS: Record<ReportType, SegmentStatus> = {
  accidente: "detenido",
  trafico: "lento",
  deslave: "cerrado",
  obra: "lento",
  cierre: "cerrado",
  despejado: "fluido",
};

export const TYPE_EMOJI: Record<ReportType, string> = {
  accidente: "💥",
  trafico: "🚗",
  deslave: "🪨",
  obra: "🚧",
  cierre: "⛔",
  despejado: "✅",
};

export function worstStatus(list: SegmentStatus[]): SegmentStatus {
  return list.reduce<SegmentStatus>((w, s) => (STATUS_RANK[s] > STATUS_RANK[w] ? s : w), "sin_datos");
}
