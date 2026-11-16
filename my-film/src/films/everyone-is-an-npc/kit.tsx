import React from "react";
import { AbsoluteFill, random } from "remotion";
import { P } from "../../style/palettes";

/** World layer offset by the camera (near layer = 1x parallax). */
export const W: React.FC<{ camX: number; camY?: number; children: React.ReactNode }> = ({ camX, camY = 0, children }) => (
  <g transform={`translate(${-camX},${-camY})`}>{children}</g>
);

/** Waving arm angle. */
export const wave = (f: number, speed = 0.45) => 125 + Math.sin(f * speed) * 28;

/** Walk phase helper: returns phase while moving. */
export const phase = (f: number, speed = 0.32) => f * speed;

/** Horizontal glitch bars overlay. */
export const GlitchBars: React.FC<{ frame: number; from: number; to: number }> = ({ frame, from, to }) => {
  if (frame < from || frame >= to) return null;
  return (
    <AbsoluteFill style={{ mixBlendMode: "screen" }}>
      <svg width={1920} height={1080}>
        {Array.from({ length: 9 }, (_, i) => {
          const r = random(`gb${i}-${frame}`);
          return (
            <rect
              key={i}
              x={-50 + random(`gbx${i}-${frame}`) * 200}
              y={r * 1080}
              width={1920 * (0.4 + random(`gbw${i}-${frame}`) * 0.8)}
              height={6 + random(`gbh${i}-${frame}`) * 40}
              fill={i % 2 ? "#FF4FD8" : "#4CC9F0"}
              opacity={0.45}
            />
          );
        })}
      </svg>
    </AbsoluteFill>
  );
};

/** Vignette + dim for freeze-frame reveals. */
export const FreezeTint: React.FC<{ on: boolean }> = ({ on }) =>
  on ? <AbsoluteFill style={{ background: `radial-gradient(ellipse at center, rgba(0,0,0,0) 45%, ${P.ink}AA 100%)` }} /> : null;
