import React, { useId } from "react";
import { shade } from "../style/palettes";

/** Flat-shaded block: highlight band on top, base, dark band at the bottom, darker outline. */
export const Block: React.FC<{
  x: number;
  y: number;
  w: number;
  h: number;
  r?: number;
  fill: string;
  light?: number;
  dark?: number;
  outline?: boolean;
  opacity?: number;
  bands?: [number, number];
}> = ({ x, y, w, h, r = 12, fill, light = 0.25, dark = 0.16, outline = true, opacity = 1, bands = [0.18, 0.8] }) => {
  const id = "g" + useId().replace(/[^a-zA-Z0-9]/g, "");
  const hi = shade(fill, light);
  const lo = shade(fill, -dark);
  return (
    <g opacity={opacity}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={hi} />
          <stop offset={bands[0]} stopColor={hi} />
          <stop offset={bands[0]} stopColor={fill} />
          <stop offset={bands[1]} stopColor={fill} />
          <stop offset={bands[1]} stopColor={lo} />
          <stop offset="1" stopColor={lo} />
        </linearGradient>
      </defs>
      <rect
        x={x}
        y={y}
        width={Math.max(0, w)}
        height={Math.max(0, h)}
        rx={Math.min(r, w / 2, h / 2)}
        fill={`url(#${id})`}
        stroke={outline ? shade(fill, -0.38) : "none"}
        strokeWidth={outline ? 4 : 0}
      />
    </g>
  );
};

/** Soft ground shadow. Requires the Scene's #soft filter. */
export const Shadow: React.FC<{ x: number; y: number; rx: number; ry?: number; o?: number }> = ({ x, y, rx, ry = 14, o = 0.22 }) => (
  <ellipse cx={x} cy={y} rx={rx} ry={ry} fill="#1b1b3a" opacity={o} filter="url(#soft)" />
);
