import React from "react";
import { AbsoluteFill } from "remotion";
import { shake } from "../lib/anim";

const Defs: React.FC = () => (
  <defs>
    <filter id="soft" x="-50%" y="-50%" width="200%" height="200%">
      <feGaussianBlur stdDeviation="5" />
    </filter>
    <filter id="tintRed">
      <feColorMatrix type="matrix" values="1 0 0 0 0.3  0 0 0 0 0  0 0 0 0 0.1  0 0 0 1 0" />
    </filter>
    <filter id="tintCyan">
      <feColorMatrix type="matrix" values="0 0 0 0 0  0 1 0 0 0.2  0 0 1 0 0.3  0 0 0 1 0" />
    </filter>
    <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
      <feGaussianBlur stdDeviation="10" />
    </filter>
  </defs>
);

/**
 * A camera + SVG stage. Pass `center` to frame a stage point (it moves to screen centre as zoom grows),
 * otherwise zoom happens around focusX/focusY. `world` is SVG content in 1920x1080 screen space,
 * `html` is HTML (speech bubbles) that moves with the camera.
 */
export const Scene: React.FC<{
  frame: number;
  zoom?: number;
  focusX?: number;
  focusY?: number;
  hits?: number[];
  shakeAmp?: number;
  desat?: number;
  center?: [number, number];
  world: React.ReactNode;
  html?: React.ReactNode;
  children?: React.ReactNode;
}> = ({ frame, zoom = 1, focusX = 960, focusY = 540, hits = [], shakeAmp = 26, desat = 0, center, world, html, children }) => {
  const s = shake(frame, hits, shakeAmp);
  const overscan = hits.length ? 1.04 : 1;
  if (center) {
    // Bring `center` (a stage point) to the middle of the screen as zoom grows.
    const k = Math.min(1, Math.max(0, (zoom - 1) * 4));
    const px = 960 + (center[0] - 960) * k;
    const py = 540 + (center[1] - 540) * k;
    const z = zoom * overscan;
    const tx = 960 - px * z + s.x;
    const ty = 540 - py * z + s.y;
    return (
      <AbsoluteFill style={{ overflow: "hidden", backgroundColor: "#7CC8F5" }}>
        <AbsoluteFill style={{ transformOrigin: "0 0", transform: `translate(${tx}px,${ty}px) scale(${z})`, filter: desat ? `grayscale(${desat})` : undefined }}>
          <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: "absolute", overflow: "visible" }}>
            <Defs />
            {world}
          </svg>
          {html}
        </AbsoluteFill>
        {children}
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill style={{ overflow: "hidden", backgroundColor: "#7CC8F5" }}>
      <AbsoluteFill
        style={{
          transformOrigin: `${focusX}px ${focusY}px`,
          transform: `translate(${s.x}px,${s.y}px) scale(${zoom * overscan})`,
          filter: desat ? `grayscale(${desat})` : undefined,
        }}
      >
        <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: "absolute", overflow: "visible" }}>
          <Defs />
          {world}
        </svg>
        {html}
      </AbsoluteFill>
      {children}
    </AbsoluteFill>
  );
};
