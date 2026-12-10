// Contratos compartidos entre módulos. Cambios aquí: solo el orquestador.
import type { Confidence, ReportType, SegmentStatus } from "@/lib/status";

export type CorridorInfo = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  is_sample: boolean;
  region: { name: string; country: string; timezone: string };
};

/** Un tramo con su estado actual, tal como lo consume la UI (lista, mapa, hojas). */
export type SegmentView = {
  id: string;
  position: number;
  name: string;
  landmark: string | null;
  status: SegmentStatus;
  confidence: Confidence;
  top_type: ReportType | null;
  report_count: number;
  updated_at: string;
};

/** Props del mapa 3D (implementado por el módulo map en components/map/CorridorMap.tsx). */
export type CorridorMapProps = {
  slug: string;
  /** Estado en vivo: el mapa colorea con esto (no consulta segment_state por su cuenta). */
  segments: SegmentView[];
  /** Tramo resaltado en lima con zoom; null = ver todo. */
  selectedId?: string | null;
  onSelect?: (segmentId: string | null) => void;
  /** Tramo donde está el usuario (pin y "Estás aquí"). */
  userSegmentId?: string | null;
  /** "card" = tarjeta de ~500px en el tablero; "full" = pantalla completa en /c/[slug]/3d. */
  variant?: "card" | "full";
  className?: string;
};
