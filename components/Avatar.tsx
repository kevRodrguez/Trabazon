/** Mascota de perfil 0–19 (docs/design/10-avatar-componente.html). Sin relación con el estado. */
const INK = "#1A1613";
const SH = [
  "M50 6a44 44 0 1 0 0.01 0z",
  "M26 8h48q18 0 18 18v48q0 18 -18 18H26q-18 0 -18 -18V26q0 -18 18 -18z",
  "M50 10 L93 86 Q95 92 88 92 H12 Q5 92 7 86 Z",
  "M50 8 A20 20 0 0 1 92 50 A20 20 0 0 1 50 92 A20 20 0 0 1 8 50 A20 20 0 0 1 50 8z",
  "M10 92V46a40 40 0 0 1 80 0v46z",
  "M29 10h42l22 40 -22 40H29L7 50z",
  "M8 92V8a84 84 0 0 1 84 84z",
  "M22 84 Q6 84 8 66 Q10 50 28 52 Q30 30 51 30 Q70 30 74 48 Q93 46 93 66 Q93 84 75 84 Z",
];
const C = { teal: "#22C7B8", lime: "#C8F23C", peach: "#FFB38A", pink: "#FF7AB6", purple: "#8B5CF6", lilac: "#B9A3FF", blue: "#3D8BFF" } as const;
type Eyes = "h" | "d" | "b";
type Mouth = "s" | "o" | "t";
export const AVATARS: [string, number, keyof typeof C, Eyes, Mouth][] = [
  ["Torogoz", 0, "teal", "h", "s"], ["Garrobo", 1, "lime", "d", "o"], ["Tucán", 2, "peach", "b", "s"], ["Colibrí", 3, "pink", "h", "t"],
  ["Pupusa", 0, "peach", "d", "s"], ["Volcán", 2, "purple", "b", "o"], ["Mango", 4, "lime", "h", "o"], ["Coco", 5, "lilac", "d", "t"],
  ["Jocote", 3, "purple", "d", "s"], ["Loroco", 6, "teal", "b", "t"], ["Iguana", 5, "lime", "b", "s"], ["Tortuga", 4, "teal", "d", "s"],
  ["Cusuco", 1, "peach", "h", "o"], ["Tacuacín", 7, "lilac", "h", "t"], ["Zanate", 0, "blue", "b", "o"], ["Perico", 6, "lime", "d", "s"],
  ["Mapache", 1, "lilac", "b", "s"], ["Sapo", 4, "blue", "h", "s"], ["Quesadilla", 5, "peach", "h", "o"], ["Lucero", 3, "blue", "b", "s"],
];

export function Avatar({ id, size = 48, className }: { id: number; size?: number; className?: string }) {
  const [name, shape, color, eyes, mouth] = AVATARS[Math.min(Math.max(id, 0), 19)];
  const line = { stroke: INK, strokeWidth: 4.5, fill: "none", strokeLinecap: "round" as const };
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={className} role="img" aria-label={name}>
      <path d={SH[shape]} fill={C[color]} stroke={INK} strokeWidth="3.5" strokeLinejoin="round" />
      {eyes === "h" && (<><path d="M31 52q6 -7 12 0" {...line} /><path d="M57 52q6 -7 12 0" {...line} /></>)}
      {eyes === "d" && (<><circle cx="37" cy="52" r="5" fill={INK} /><circle cx="63" cy="52" r="5" fill={INK} /></>)}
      {eyes === "b" && (
        <>
          <circle cx="37" cy="50" r="10" fill="#fff" stroke={INK} strokeWidth="2.5" />
          <circle cx="63" cy="50" r="10" fill="#fff" stroke={INK} strokeWidth="2.5" />
          <circle cx="39" cy="52" r="4.5" fill={INK} />
          <circle cx="65" cy="52" r="4.5" fill={INK} />
        </>
      )}
      {mouth === "s" && <path d="M40 66q10 10 20 0" {...line} />}
      {mouth === "o" && <path d="M40 64h20q0 14 -10 14q-10 0 -10 -14z" fill={INK} />}
      {mouth === "t" && <path d="M45 67q5 4 10 0" {...line} strokeWidth={4} />}
    </svg>
  );
}
