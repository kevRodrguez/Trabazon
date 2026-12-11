import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getT } from "@/lib/i18n/server";
import { Avatar } from "@/components/Avatar";

const INK = "#1A1613";

/** Historia de Instagram 1080×1920 con tu puesto semanal en un tramo. Zonas seguras: 230 px arriba, 260 px abajo. */
export async function GET(request: NextRequest) {
  const slug = request.nextUrl.searchParams.get("slug") ?? "";
  const tramo = request.nextUrl.searchParams.get("tramo") ?? "";
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user || auth.user.is_anonymous) return new Response("Unauthorized", { status: 401 });

  const [{ data: profile }, { data: seg }, { data: rank }, { data: corridor }] = await Promise.all([
    supabase.from("profiles").select("username, avatar_id").maybeSingle(),
    supabase.from("segments").select("name").eq("id", tramo).maybeSingle(),
    supabase.rpc("my_rank", { p_segment_id: tramo }),
    supabase.from("corridors").select("name").eq("slug", slug).maybeSingle(),
  ]);
  if (!profile || !seg) return new Response("Not found", { status: 404 });
  const { t } = await getT();
  const r = Array.isArray(rank) ? rank[0] : null;

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: "#6B3DF5", padding: "230px 80px 260px", color: "#fff" }}>
        <div style={{ display: "flex", fontSize: 48, fontWeight: 800, letterSpacing: 4 }}>{(corridor?.name ?? "").toUpperCase()}</div>
        <div style={{ display: "flex", fontSize: 64, marginTop: 12 }}>{seg.name}</div>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
          <div style={{ display: "flex", background: "#F7F1E3", border: `8px solid ${INK}`, borderRadius: 999, padding: 40, boxShadow: `0 16px 0 ${INK}` }}>
            <Avatar id={profile.avatar_id} size={360} />
          </div>
          <div style={{ display: "flex", fontSize: 80, marginTop: 48, fontWeight: 800 }}>@{profile.username}</div>
          <div style={{ display: "flex", marginTop: 40, background: "#C8F23C", color: INK, border: `8px solid ${INK}`, borderRadius: 48, padding: "24px 56px", fontSize: 140, fontWeight: 800, boxShadow: `0 16px 0 ${INK}` }}>
            {r?.rank ? t("ranking.story.rank", { rank: r.rank }) : "—"}
          </div>
          <div style={{ display: "flex", fontSize: 56, marginTop: 32 }}>
            {t("ranking.story.points", { n: r?.points ?? 0 })} · {t("ranking.story.week")}
          </div>
        </div>
        <div style={{ display: "flex", justifyContent: "center", fontSize: 44, opacity: 0.9 }}>💧 {t("ranking.story.cta", { corridor: corridor?.name ?? "" })}</div>
      </div>
    ),
    { width: 1080, height: 1920 },
  );
}
