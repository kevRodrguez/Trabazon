"use client";
// Mapa 3D real del corredor (MapLibre + OpenFreeMap + AWS Terrain Tiles, sin clave).
// Usar con next/dynamic y ssr:false. Firma: CorridorMapProps (lib/corridor.ts).
import "maplibre-gl/dist/maplibre-gl.css";
import * as maplibregl from "maplibre-gl";
import type { ExpressionSpecification, Map as MLMap, Marker } from "maplibre-gl";
import { useCallback, useEffect, useRef, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import type { CorridorMapProps } from "@/lib/corridor";
import { STATUS_COLOR } from "@/lib/status";
import { Mascot } from "@/components/Mascot";
import { createClient } from "@/lib/supabase/client";
import { useT } from "@/lib/i18n/client";
import { bearingAlong, boundsOf, coordsOf, hasWebGL, midpointOf, type SegmentFC } from "./geo";

const STYLE_URL = "https://tiles.openfreemap.org/styles/liberty";
const TERRAIN_URL = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png";
const LIME = "#C8F23C";
const CREAM = "#F7F1E3";
// MapLibre v6 carga su worker como archivo aparte; Turbopack lo sirve como asset con new URL().
if (typeof window !== "undefined") {
  try {
    maplibregl.setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).href);
  } catch {}
}
const PROBLEM = new Set(["lento", "detenido", "cerrado"]);

type MarkerEntry = { marker: Marker; root: Root; el: HTMLButtonElement };

export function CorridorMap({ slug, segments, selectedId = null, onSelect, userSegmentId, variant = "card", className }: CorridorMapProps) {
  const { t } = useT();
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MLMap | null>(null);
  const fcRef = useRef<SegmentFC | null>(null);
  const markersRef = useRef<Map<string, MarkerEntry>>(new Map());
  const userMarkerRef = useRef<Marker | null>(null);
  const userPosRef = useRef<[number, number] | null>(null);
  const followRef = useRef(false);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;

  const [ready, setReady] = useState(false);
  const [noGL, setNoGL] = useState(false);
  const [failed, setFailed] = useState(false);
  const [follow, setFollow] = useState(false);
  const [hasPos, setHasPos] = useState(false);

  const pad = variant === "full" ? { top: 90, bottom: 280, left: 40, right: 70 } : { top: 50, bottom: 50, left: 50, right: 50 };
  const padRef = useRef(pad);
  padRef.current = pad;

  const fitAll = useCallback((animate = true) => {
    const map = mapRef.current;
    const fc = fcRef.current;
    if (!map || !fc) return;
    const coords = fc.features.flatMap((f) => coordsOf(f.geometry));
    const b = boundsOf(coords);
    if (!b) return;
    map.fitBounds(b, { padding: padRef.current, pitch: 60, bearing: bearingAlong(coords), duration: animate ? 1200 : 0, maxZoom: 15 });
  }, []);

  const fitSegment = useCallback((id: string) => {
    const map = mapRef.current;
    const f = fcRef.current?.features.find((x) => x.properties.segment_id === id);
    if (!map || !f) return;
    const coords = coordsOf(f.geometry);
    const b = boundsOf(coords);
    if (!b) return;
    map.fitBounds(b, { padding: padRef.current, pitch: 60, bearing: bearingAlong(coords), duration: 1200, maxZoom: 16 });
  }, []);

  // Crear el mapa (una vez).
  useEffect(() => {
    if (!containerRef.current) return;
    if (!hasWebGL()) {
      setNoGL(true);
      return;
    }
    let cancelled = false;
    let map: MLMap;
    try {
      map = new maplibregl.Map({
        container: containerRef.current,
        style: STYLE_URL,
        center: [-89.33, 13.69],
        zoom: 12,
        pitch: 60,
        maxPitch: 75,
        attributionControl: { compact: true },
      });
    } catch {
      setNoGL(true);
      return;
    }
    mapRef.current = map;
    const markers = markersRef.current;

    map.on("dragstart", () => {
      followRef.current = false;
      setFollow(false);
    });

    map.on("load", async () => {
      map.addSource("terrain", { type: "raster-dem", tiles: [TERRAIN_URL], encoding: "terrarium", tileSize: 256, maxzoom: 15 });
      map.setTerrain({ source: "terrain", exaggeration: 1.5 });
      map.addLayer({ id: "hillshade", type: "hillshade", source: "terrain", paint: { "hillshade-exaggeration": 0.3 } });

      const { data, error } = await createClient().rpc("corridor_geojson", { p_slug: slug });
      if (cancelled) return;
      if (error || !data) {
        setFailed(true);
        return;
      }
      const fc = data as unknown as SegmentFC;
      fcRef.current = fc;
      map.addSource("segments", { type: "geojson", data: fc });
      map.addLayer({
        id: "seg-casing",
        type: "line",
        source: "segments",
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": CREAM, "line-width": ["interpolate", ["linear"], ["zoom"], 10, 8, 16, 20] },
      });
      map.addLayer({
        id: "seg-line",
        type: "line",
        source: "segments",
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": STATUS_COLOR.sin_datos, "line-width": ["interpolate", ["linear"], ["zoom"], 10, 4.5, 16, 13] },
      });
      map.on("click", "seg-line", (e) => {
        const id = e.features?.[0]?.properties?.segment_id as string | undefined;
        if (id) onSelectRef.current?.(id);
      });
      map.on("mouseenter", "seg-line", () => (map.getCanvas().style.cursor = "pointer"));
      map.on("mouseleave", "seg-line", () => (map.getCanvas().style.cursor = ""));

      for (const f of fc.features) {
        const pos = midpointOf(f);
        if (!pos) continue;
        const el = document.createElement("button");
        el.type = "button";
        el.className = "flex flex-col items-center gap-0.5 min-h-11 min-w-11 bg-transparent";
        el.addEventListener("click", (ev) => {
          ev.stopPropagation();
          onSelectRef.current?.(f.properties.segment_id);
        });
        const root = createRoot(el);
        const marker = new maplibregl.Marker({ element: el, anchor: "bottom" }).setLngLat(pos).addTo(map);
        markers.set(f.properties.segment_id, { marker, root, el });
      }
      fitAll(false);
      setReady(true);
    });
    map.on("error", (e) => console.warn("[map]", e.error?.message ?? e));

    return () => {
      cancelled = true;
      const roots = [...markers.values()].map((m) => m.root);
      markers.clear();
      // Desmontar raíces fuera del render en curso.
      setTimeout(() => roots.forEach((r) => r.unmount()), 0);
      map.remove();
      mapRef.current = null;
    };
  }, [slug, fitAll]);

  // Colores por estado + resaltado + marcadores (cada vez que cambia el estado en vivo o la selección).
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    const match: unknown[] = ["match", ["get", "segment_id"]];
    for (const s of segments) match.push(s.id, s.id === selectedId ? LIME : STATUS_COLOR[s.status]);
    match.push(STATUS_COLOR.sin_datos);
    const color = (segments.length ? match : STATUS_COLOR.sin_datos) as ExpressionSpecification;
    map.setPaintProperty("seg-line", "line-color", color);
    const dim: ExpressionSpecification | number = selectedId
      ? ["case", ["==", ["get", "segment_id"], selectedId], 1, 0.3]
      : 1;
    map.setPaintProperty("seg-line", "line-opacity", dim);
    map.setPaintProperty("seg-casing", "line-opacity", dim);

    for (const [id, m] of markersRef.current) {
      const s = segments.find((x) => x.id === id);
      if (!s) continue;
      const selected = id === selectedId;
      const here = id === userSegmentId;
      m.el.setAttribute("aria-label", `${t("common.segment", { n: s.position })}: ${t(`common.status.${s.status}`)}`);
      m.el.style.opacity = selectedId && !selected ? "0.45" : "1";
      m.root.render(
        <>
          {PROBLEM.has(s.status) && <Mascot status={s.status} size={selected ? 44 : 34} title={t(`common.status.${s.status}`)} />}
          {here && <span className="rounded-full bg-blue px-2 text-[11px] font-bold text-white">{t("map.youAreHere")}</span>}
          <span
            className="grid h-8 min-w-8 place-items-center rounded-full border-[2.5px] border-ink px-1.5 text-xs font-black text-ink"
            style={{ background: selected ? LIME : STATUS_COLOR[s.status], boxShadow: "0 3px 0 #1A1613" }}
          >
            {t("common.segmentShort", { n: s.position })}
          </span>
        </>,
      );
    }
  }, [segments, selectedId, userSegmentId, ready, t]);

  // Zoom al tramo seleccionado / ver todo.
  useEffect(() => {
    if (!ready) return;
    if (selectedId) fitSegment(selectedId);
    else fitAll();
  }, [selectedId, ready, fitSegment, fitAll]);

  // Ubicación del usuario.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready || !("geolocation" in navigator)) return;
    const id = navigator.geolocation.watchPosition(
      (p) => {
        const pos: [number, number] = [p.coords.longitude, p.coords.latitude];
        userPosRef.current = pos;
        setHasPos(true);
        if (!userMarkerRef.current) {
          const el = document.createElement("div");
          el.className = "h-5 w-5 rounded-full border-[3px] border-white bg-blue shadow-[0_0_0_6px_rgba(61,139,255,0.3)]";
          el.setAttribute("aria-label", t("map.you"));
          userMarkerRef.current = new maplibregl.Marker({ element: el }).setLngLat(pos).addTo(map);
        } else userMarkerRef.current.setLngLat(pos);
        if (followRef.current) map.easeTo({ center: pos, duration: 800 });
      },
      () => {},
      { enableHighAccuracy: true, maximumAge: 5000 },
    );
    return () => {
      navigator.geolocation.clearWatch(id);
      userMarkerRef.current?.remove();
      userMarkerRef.current = null;
    };
  }, [ready, t]);

  const toggleFollow = () => {
    const next = !followRef.current;
    followRef.current = next;
    setFollow(next);
    const pos = userPosRef.current;
    if (next && pos) mapRef.current?.easeTo({ center: pos, zoom: Math.max(mapRef.current.getZoom(), 15), duration: 800 });
  };

  const height = variant === "full" ? "h-dvh" : "h-[500px]";
  const btn = "sticker-sm press grid min-h-11 min-w-11 place-items-center rounded-full bg-cream px-3 text-sm font-bold text-ink";

  if (noGL) {
    return (
      <div className={`flex flex-col justify-end gap-3 bg-map p-4 ${height} ${className ?? ""}`}>
        <p className="rounded-xl bg-cream p-3 text-sm font-semibold text-ink">{t("map.noWebGL")}</p>
        <div className="flex gap-1">
          {segments.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => onSelect?.(selectedId === s.id ? null : s.id)}
              className="min-h-11 flex-1 rounded-md border-2 border-ink text-xs font-black"
              style={{ background: s.id === selectedId ? LIME : STATUS_COLOR[s.status] }}
            >
              {t("common.segmentShort", { n: s.position })}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-map ${height} ${className ?? ""}`}>
      <div ref={containerRef} style={{ position: "absolute", inset: 0 }} />
      {!ready && !failed && (
        <div className="pointer-events-none absolute inset-0 grid place-items-center text-sm font-bold text-cream">{t("common.loading")}</div>
      )}
      {failed && <div className="absolute inset-x-4 top-4 rounded-xl bg-cream p-3 text-sm font-semibold text-ink">{t("map.loadError")}</div>}
      <div className={`absolute right-3 flex flex-col gap-2 ${variant === "full" ? "top-20" : "top-3"}`}>
        {variant === "full" && (
          <>
            <button type="button" className={btn} aria-label={t("map.zoomIn")} onClick={() => mapRef.current?.zoomIn()}>
              +
            </button>
            <button type="button" className={btn} aria-label={t("map.zoomOut")} onClick={() => mapRef.current?.zoomOut()}>
              −
            </button>
          </>
        )}
        {hasPos && (
          <button type="button" className={`${btn} ${follow ? "!bg-blue text-white" : ""}`} aria-pressed={follow} onClick={toggleFollow}>
            {t("map.follow")}
          </button>
        )}
      </div>
      {(selectedId || variant === "full") && (
        <button type="button" className={`${btn} absolute left-3 ${variant === "full" ? "top-20" : "top-3"}`} onClick={() => (selectedId ? onSelect?.(null) : fitAll())}>
          {t("map.seeAll")}
        </button>
      )}
    </div>
  );
}

export default CorridorMap;
