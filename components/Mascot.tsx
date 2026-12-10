import type { SegmentStatus } from "@/lib/status";

const INK = "#1A1613";
const stroke = { stroke: INK, strokeWidth: 4.5, fill: "none", strokeLinecap: "round" as const };

/** Personaje de estado (docs/design/05-mascot-componente.html). Siempre acompáñalo de texto. */
export function Mascot({ status, size = 48, className, title }: { status: SegmentStatus; size?: number; className?: string; title?: string }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={className} role="img" aria-label={title ?? status}>
      {status === "fluido" && (
        <>
          <circle cx="50" cy="52" r="44" fill="#2BC46B" stroke={INK} strokeWidth="3.5" />
          <circle cx="27" cy="60" r="5" fill="#FF8FB1" opacity="0.7" />
          <circle cx="73" cy="60" r="5" fill="#FF8FB1" opacity="0.7" />
          <path d="M29 47q7 -8 14 0" {...stroke} />
          <path d="M57 47q7 -8 14 0" {...stroke} />
          <path d="M36 62q14 15 28 0" {...stroke} />
        </>
      )}
      {status === "lento" && (
        <>
          <path d="M12 42 Q12 18 31 22 Q50 6 69 22 Q88 18 88 42 L88 76 Q88 93 71 93 L29 93 Q12 93 12 76 Z" fill="#FFC53D" stroke={INK} strokeWidth="3.5" />
          <path d="M28 52q8 6 16 0" {...stroke} />
          <path d="M56 52q8 6 16 0" {...stroke} />
          <path d="M40 72h20" {...stroke} />
          <path d="M82 30q4 8 0 12q-4 -4 0 -12z" fill="#3D8BFF" />
        </>
      )}
      {status === "detenido" && (
        <>
          <rect x="9" y="11" width="82" height="82" rx="20" fill="#FF6B2C" stroke={INK} strokeWidth="3.5" />
          <path d="M26 38l17 7" {...stroke} />
          <path d="M74 38l-17 7" {...stroke} />
          <circle cx="36" cy="54" r="5" fill={INK} />
          <circle cx="64" cy="54" r="5" fill={INK} />
          <path d="M38 76q12 -8 24 0" {...stroke} />
        </>
      )}
      {status === "cerrado" && (
        <>
          <polygon points="34,6 66,6 94,34 94,66 66,94 34,94 6,66 6,34" fill="#FF3B4E" stroke={INK} strokeWidth="3.5" strokeLinejoin="round" />
          <circle cx="35" cy="44" r="11" fill="#FFFFFF" />
          <circle cx="65" cy="44" r="11" fill="#FFFFFF" />
          <circle cx="37" cy="46" r="5" fill={INK} />
          <circle cx="63" cy="46" r="5" fill={INK} />
          <ellipse cx="50" cy="72" rx="8" ry="10" fill={INK} />
        </>
      )}
      {status === "sin_datos" && (
        <>
          <path d="M22 82 Q6 82 8 64 Q10 48 28 50 Q30 28 51 28 Q70 28 74 46 Q93 44 93 64 Q93 82 75 82 Z" fill="#CFC8BA" stroke={INK} strokeWidth="3.5" />
          <path d="M32 62h12" {...stroke} />
          <path d="M57 62h12" {...stroke} />
          <path d="M44 72q6 3 12 0" {...stroke} strokeWidth={4} />
          <path d="M78 14h10l-10 12h10" {...stroke} strokeWidth={3.5} strokeLinejoin="round" />
        </>
      )}
    </svg>
  );
}
