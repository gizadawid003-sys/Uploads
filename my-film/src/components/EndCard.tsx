import React from "react";
import { AbsoluteFill, random } from "remotion";
import { lin, pop } from "../lib/anim";
import { FONT } from "../style/fonts";
import { P } from "../style/palettes";
import { Block } from "./Block";

/** Last 8 seconds (240f): title types on, wavy underline, teaser, fade out. */
export const EndCard: React.FC<{ frame: number; lines: string[]; teaser: string; accent?: string }> = ({ frame: f, lines, teaser, accent = P.accent }) => {
  const total = lines.join("").length;
  const shown = Math.floor(lin(f, [12, 105], [0, total]));
  let used = 0;
  const wave = Array.from({ length: 61 }, (_, i) => {
    const x = 360 + i * 20;
    const y = 690 + Math.sin(i * 0.55 + f * 0.25) * 14;
    return `${i ? "L" : "M"} ${x} ${y}`;
  }).join(" ");
  const draw = lin(f, [100, 130], [1400, 0]);
  const teaserS = pop(f, 140, 9, 200);
  const fade = lin(f, [205, 236], [0, 1]);
  return (
    <AbsoluteFill style={{ background: `linear-gradient(180deg, ${P.skyTop}, #C7B6F2)` }}>
      <svg width={1920} height={1080} style={{ position: "absolute" }}>
        {Array.from({ length: 14 }, (_, i) => {
          const x = random(`ex${i}`) * 1920;
          const y = ((random(`ey${i}`) * 1300 - f * (1 + random(`es${i}`) * 2)) % 1300) + 1200 - 1300;
          const s = 40 + random(`ez${i}`) * 50;
          return (
            <g key={i} transform={`rotate(${f * (random(`er${i}`) - 0.5) * 2} ${x + s / 2} ${y + s / 2})`}>
              <Block x={x} y={y} w={s} h={s} r={10} fill={P.houses[i % P.houses.length]} opacity={0.7} />
            </g>
          );
        })}
        <path d={wave} stroke={accent} strokeWidth={22} fill="none" strokeLinecap="round" strokeDasharray={1400} strokeDashoffset={draw} />
        <path d={wave} stroke={P.ink} strokeWidth={6} fill="none" strokeLinecap="round" strokeDasharray={1400} strokeDashoffset={draw} opacity={0.0} />
      </svg>
      <div style={{ position: "absolute", top: 250, width: 1920, textAlign: "center" }}>
        {lines.map((line, li) => {
          const start = used;
          used += line.length;
          return (
            <div key={li} style={{ fontFamily: FONT, fontWeight: 700, fontSize: 150, lineHeight: 1.05, color: "#fff", letterSpacing: 4, whiteSpace: "pre" }}>
              {line.split("").map((ch, ci) => {
                const idx = start + ci;
                const vis = idx < shown;
                const age = shown - idx;
                const sc = vis ? (age < 3 ? 1.35 - age * 0.12 : 1) : 0;
                return (
                  <span
                    key={ci}
                    style={{
                      display: "inline-block",
                      transform: `scale(${sc})`,
                      WebkitTextStroke: `16px ${P.ink}`,
                      paintOrder: "stroke fill",
                      textShadow: `0 10px 0 ${P.ink}`,
                      minWidth: ch === " " ? 40 : undefined,
                    }}
                  >
                    {ch}
                  </span>
                );
              })}
            </div>
          );
        })}
      </div>
      <div
        style={{
          position: "absolute",
          top: 790,
          width: 1920,
          textAlign: "center",
          transform: `scale(${teaserS})`,
          fontFamily: FONT,
          fontWeight: 700,
          fontSize: 66,
          color: P.accent2,
          WebkitTextStroke: `12px ${P.ink}`,
          paintOrder: "stroke fill",
        }}
      >
        {teaser}
      </div>
      <AbsoluteFill style={{ backgroundColor: P.darkest, opacity: fade }} />
    </AbsoluteFill>
  );
};
