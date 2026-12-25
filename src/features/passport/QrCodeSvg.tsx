"use client";

import { useMemo } from "react";
import { encodeQrMatrix } from "./qrEncoder";

const QUIET_ZONE = 4;

interface QrCodeSvgProps {
  value: string;
  title?: string;
  className?: string;
}

export function QrCodeSvg({ value, title, className }: QrCodeSvgProps) {
  const path = useMemo(() => {
    const matrix = encodeQrMatrix(value);
    let d = "";
    matrix.forEach((row, y) => {
      row.forEach((on, x) => {
        if (on) d += `M${x + QUIET_ZONE} ${y + QUIET_ZONE}h1v1h-1z`;
      });
    });
    return { d, size: matrix.length };
  }, [value]);

  const extent = path.size + QUIET_ZONE * 2;
  return (
    <svg
      viewBox={`0 0 ${extent} ${extent}`}
      role="img"
      aria-label={title ?? `QR code: ${value}`}
      className={className}
      shapeRendering="crispEdges"
    >
      <rect width={extent} height={extent} fill="#FFFFFF" />
      <path d={path.d} fill="currentColor" />
    </svg>
  );
}
