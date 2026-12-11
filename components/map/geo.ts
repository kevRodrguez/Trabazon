// Utilidades geométricas del mapa (sin dependencias de DOM).
import type { Feature, FeatureCollection, Geometry, Position } from "geojson";

export type SegmentProps = { segment_id: string; position: number; name: string };
export type SegmentFC = FeatureCollection<Geometry, SegmentProps>;

export function coordsOf(g: Geometry | null | undefined): Position[] {
  if (!g) return [];
  switch (g.type) {
    case "Point":
      return [g.coordinates];
    case "LineString":
    case "MultiPoint":
      return g.coordinates;
    case "MultiLineString":
    case "Polygon":
      return g.coordinates.flat();
    case "MultiPolygon":
      return g.coordinates.flat(2);
    case "GeometryCollection":
      return g.geometries.flatMap(coordsOf);
  }
}

export type LngLatBoundsLike = [[number, number], [number, number]];

export function boundsOf(coords: Position[]): LngLatBoundsLike | null {
  if (!coords.length) return null;
  let [minX, minY, maxX, maxY] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [x, y] of coords) {
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  }
  return [[minX, minY], [maxX, maxY]];
}

/** Punto medio (por vértice) de una geometría, para el marcador del tramo. */
export function midpointOf(f: Feature<Geometry, SegmentProps>): [number, number] | null {
  const c = coordsOf(f.geometry);
  if (!c.length) return null;
  const p = c[Math.floor(c.length / 2)];
  return [p[0], p[1]];
}

/** Rumbo (grados, 0 = norte) del inicio al fin del corredor: la cámara mira a lo largo de la carretera. */
export function bearingAlong(coords: Position[]): number {
  if (coords.length < 2) return 0;
  const [a, b] = [coords[0], coords[coords.length - 1]];
  const toRad = Math.PI / 180;
  const φ1 = a[1] * toRad;
  const φ2 = b[1] * toRad;
  const Δλ = (b[0] - a[0]) * toRad;
  const y = Math.sin(Δλ) * Math.cos(φ2);
  const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);
  return ((Math.atan2(y, x) / toRad) + 360) % 360;
}

export function hasWebGL(): boolean {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}
