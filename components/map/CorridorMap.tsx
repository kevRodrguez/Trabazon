"use client";
// STUB del orquestador: el módulo map reemplaza este archivo por el mapa MapLibre real.
// Mantén la firma (CorridorMapProps) para no romper el tablero.
import type { CorridorMapProps } from "@/lib/corridor";
import { STATUS_COLOR } from "@/lib/status";

export function CorridorMap({ segments, selectedId, onSelect, variant = "card", className }: CorridorMapProps) {
  return (
    <div className={`flex items-end gap-1 bg-map p-4 ${variant === "full" ? "h-dvh" : "h-[500px]"} ${className ?? ""}`}>
      {segments.map((s) => (
        <button
          key={s.id}
          type="button"
          onClick={() => onSelect?.(selectedId === s.id ? null : s.id)}
          className="flex-1 rounded-md border-2 border-ink"
          style={{ height: `${40 + s.position * 10}%`, background: STATUS_COLOR[s.status], outline: selectedId === s.id ? "4px solid #C8F23C" : undefined }}
          aria-label={s.name}
        />
      ))}
    </div>
  );
}
