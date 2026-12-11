import type { NextRequest } from "next/server";

/**
 * Origen público de la app. Detrás de un proxy (Dokploy/Traefik) `request.nextUrl.origin`
 * es la dirección interna del contenedor (p. ej. https://0.0.0.0:3000), así que se usan
 * las cabeceras X-Forwarded-* y, si faltan, NEXT_PUBLIC_SITE_URL.
 */
export function publicOrigin(request: NextRequest): string {
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  const proto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  if (host && !/^(0\.0\.0\.0|127\.0\.0\.1|\[::\])(:\d+)?$/.test(host)) {
    return `${proto ?? (host.startsWith("localhost") ? "http" : "https")}://${host.split(",")[0].trim()}`;
  }
  return process.env.NEXT_PUBLIC_SITE_URL ?? request.nextUrl.origin;
}
