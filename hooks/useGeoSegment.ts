"use client";
import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export type GeoSegment = { segmentId: string | null; onSite: boolean; distanceM: number | null; lat: number | null; lng: number | null };

const EMPTY: GeoSegment = { segmentId: null, onSite: false, distanceM: null, lat: null, lng: null };

/** Tramo más cercano al usuario (RPC nearest_segment). Sin permiso de ubicación devuelve vacío y todo sigue funcionando. */
export function useGeoSegment(corridorId: string) {
  const [geo, setGeo] = useState<GeoSegment>(EMPTY);
  const [locating, setLocating] = useState(false);

  const locate = useCallback(() => {
    if (typeof navigator === "undefined" || !navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        const { data } = await createClient().rpc("nearest_segment", { p_lat: lat, p_lng: lng, p_corridor_id: corridorId });
        const row = data?.[0];
        setGeo({ segmentId: row?.on_site ? row.segment_id : null, onSite: !!row?.on_site, distanceM: row?.distance_m ?? null, lat, lng });
        setLocating(false);
      },
      () => setLocating(false),
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 },
    );
  }, [corridorId]);

  // Si el permiso ya fue concedido antes, ubica al entrar sin preguntar.
  useEffect(() => {
    navigator.permissions
      ?.query({ name: "geolocation" as PermissionName })
      .then((p) => { if (p.state === "granted") locate(); })
      .catch(() => {});
  }, [locate]);

  return { ...geo, locating, locate };
}
