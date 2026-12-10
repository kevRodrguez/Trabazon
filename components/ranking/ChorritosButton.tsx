"use client";
// STUB del orquestador: el módulo ranking lo reemplaza (saldo real, +10 Ch animado, enlace a entrar/ranking).
import Link from "next/link";

export function ChorritosButton({ slug }: { slug: string }) {
  return (
    <Link href={`/c/${slug}/ranking`} className="sticker-sm press inline-flex min-h-11 items-center gap-1 rounded-full bg-purple px-3 font-bold text-white">
      💧 0
    </Link>
  );
}
