import type React from "react";
import { AbsoluteFill } from "remotion";
import { GlowDefs } from "./primitives";

/**
 * TikTok profile picture: glowing figure pressing a barbell under a spotlight.
 * Designed for a circular crop and to read at ~50px. Render at 1080x1080.
 */
export type ProfilePicProps = { readonly ring: boolean };

const S = 1080;
const C = S / 2;
const GROUND = 800;

export const ProfilePic: React.FC<ProfilePicProps> = ({ ring }) => {
  // figure geometry
  const k = 2.5;
  const bw = 64 * k;
  const bh = 92 * k;
  const hr = 23 * k;
  const top = GROUND - bh;
  const headY = top - hr - 10 * k;
  const body = `M ${C - bw / 2} ${GROUND} L ${C - bw / 2} ${top + bw / 2} A ${bw / 2} ${bw / 2} 0 0 1 ${C + bw / 2} ${top + bw / 2} L ${C + bw / 2} ${GROUND} Z`;
  const shoulderY = top + bw * 0.42;
  const barY = headY - hr - 70;
  const gripX = 150;
  const armW = 15 * k;

  return (
    <AbsoluteFill
      style={{
        background:
          "radial-gradient(circle at 50% 46%, #1c1c1c 0%, #0a0a0a 48%, #000 72%)",
      }}
    >
      <svg viewBox={`0 0 ${S} ${S}`} style={{ width: "100%", height: "100%" }}>
        <GlowDefs />
        <defs>
          <pattern
            id="pfp-dots"
            width="40"
            height="40"
            patternUnits="userSpaceOnUse"
          >
            <circle cx="20" cy="20" r="1.6" fill="#fff" fillOpacity="0.05" />
          </pattern>
          <linearGradient id="pfp-beam" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="0.03" />
            <stop offset="1" stopColor="#fff" stopOpacity="0.26" />
          </linearGradient>
          <radialGradient id="pfp-pool" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#fff" stopOpacity="0.45" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width={S} height={S} fill="url(#pfp-dots)" />

        <g
          transform={`translate(${C} ${C}) scale(1.15) translate(${-C} ${-C - 8})`}
        >
          {/* spotlight */}
          <polygon
            points={`${C - 60},0 ${C + 60},0 ${C + 330},${GROUND} ${C - 330},${GROUND}`}
            fill="url(#pfp-beam)"
          />
          <ellipse cx={C} cy={GROUND} rx={340} ry={42} fill="url(#pfp-pool)" />
          <ellipse
            cx={C}
            cy={GROUND}
            rx={230}
            ry={22}
            fill="none"
            stroke="#fff"
            strokeOpacity={0.4}
            strokeWidth={3}
            strokeDasharray="10 12"
          />

          {/* figure pressing a barbell */}
          <g filter="url(#glow)">
            <path d={body} fill="#fff" />
            <circle cx={C} cy={headY} r={hr} fill="#fff" />
            <line
              x1={C - bw * 0.36}
              y1={shoulderY}
              x2={C - gripX}
              y2={barY}
              stroke="#fff"
              strokeWidth={armW}
              strokeLinecap="round"
            />
            <line
              x1={C + bw * 0.36}
              y1={shoulderY}
              x2={C + gripX}
              y2={barY}
              stroke="#fff"
              strokeWidth={armW}
              strokeLinecap="round"
            />
            <line
              x1={C - 300}
              y1={barY}
              x2={C + 300}
              y2={barY}
              stroke="#fff"
              strokeWidth={16}
              strokeLinecap="round"
            />
            {[-1, 1].map((side) => (
              <g key={side}>
                <rect
                  x={C + side * 232 - 20}
                  y={barY - 85}
                  width={40}
                  height={170}
                  rx={14}
                  fill="#fff"
                />
                <rect
                  x={C + side * 278 - 13}
                  y={barY - 58}
                  width={26}
                  height={116}
                  rx={10}
                  fill="#fff"
                />
              </g>
            ))}
          </g>
        </g>

        {ring ? (
          <circle
            cx={C}
            cy={C}
            r={505}
            fill="none"
            stroke="#fff"
            strokeWidth={10}
            strokeOpacity={0.9}
            filter="url(#softglow)"
          />
        ) : null}
      </svg>
    </AbsoluteFill>
  );
};
