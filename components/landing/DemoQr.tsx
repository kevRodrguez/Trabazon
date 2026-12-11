"use client";
import { QRCodeSVG } from "qrcode.react";

export function DemoQr({ url, size = 360 }: { url: string; size?: number }) {
  return (
    <div className="sticker-lg rounded-[32px] bg-white p-5">
      <QRCodeSVG value={url} size={size} level="M" marginSize={0} bgColor="#FFFFFF" fgColor="#1A1613" />
    </div>
  );
}
