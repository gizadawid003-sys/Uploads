import React from "react";
import { random } from "remotion";
import { Block, Shadow } from "../components/Block";
import { P, shade } from "../style/palettes";

/** Render tiled items for a parallax layer. */
const tiles = (camX: number, factor: number, spacing: number, render: (i: number, x: number) => React.ReactNode) => {
  const off = camX * factor;
  const first = Math.floor((off - 400) / spacing);
  const last = Math.ceil((off + 2400) / spacing);
  const out: React.ReactNode[] = [];
  for (let i = first; i <= last; i++) out.push(<g key={i}>{render(i, i * spacing - off)}</g>);
  return out;
};

export const Sky: React.FC<{ frame: number; camX: number; camY?: number; dusk?: number }> = ({ frame, camX, camY = 0, dusk = 0 }) => (
  <g>
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={dusk ? "#C9A7F0" : P.skyTop} />
        <stop offset="1" stopColor={dusk ? "#FFD3B5" : P.skyBottom} />
      </linearGradient>
    </defs>
    <rect x={-400} y={-1400} width={2720} height={2900} fill="url(#sky)" />
    <circle cx={1580 - camX * 0.02} cy={170 - camY * 0.05} r={90} fill={P.sun} />
    <circle cx={1580 - camX * 0.02} cy={170 - camY * 0.05} r={125} fill={P.sun} opacity={0.3} />
    {tiles(camX - frame * 0.6, 0.08, 560, (i, x) => {
      const y = 70 + random(`c${i}`) * 220 - camY * 0.1;
      const s = 0.7 + random(`cs${i}`) * 0.6;
      return (
        <g transform={`translate(${x},${y}) scale(${s})`}>
          <Block x={0} y={20} w={260} h={70} r={35} fill={P.cloud} light={0} dark={0.06} outline={false} />
          <Block x={50} y={-15} w={110} h={80} r={40} fill={P.cloud} light={0} dark={0} outline={false} />
          <Block x={120} y={0} w={100} h={70} r={35} fill={P.cloud} light={0} dark={0} outline={false} />
        </g>
      );
    })}
  </g>
);

export const Hills: React.FC<{ camX: number; camY?: number; baseY?: number }> = ({ camX, camY = 0, baseY = 640 }) => (
  <g transform={`translate(0,${-camY * 0.2})`}>
    {tiles(camX, 0.15, 700, (i, x) => (
      <ellipse cx={x + 350} cy={baseY + 40} rx={520 + random(`h${i}`) * 140} ry={180 + random(`hh${i}`) * 80} fill={P.hillFar} />
    ))}
    {tiles(camX, 0.25, 560, (i, x) => (
      <ellipse cx={x + 280} cy={baseY + 60} rx={380} ry={120 + random(`hn${i}`) * 60} fill={P.hillNear} />
    ))}
  </g>
);

export const House: React.FC<{ x: number; base: number; w: number; h: number; color: string; roof: string; seed: number }> = ({ x, base, w, h, color, roof, seed }) => (
  <g>
    <Block x={x} y={base - h} w={w} h={h} r={8} fill={color} />
    <path d={`M ${x - 18} ${base - h + 4} L ${x + w / 2} ${base - h - w * 0.42} L ${x + w + 18} ${base - h + 4} Z`} fill={roof} stroke={shade(roof, -0.38)} strokeWidth={4} strokeLinejoin="round" />
    <path d={`M ${x - 18} ${base - h + 4} L ${x + w / 2} ${base - h - w * 0.42} L ${x + w / 2} ${base - h + 4} Z`} fill={shade(roof, 0.15)} />
    <Block x={x + w * 0.14} y={base - h * 0.72} w={w * 0.28} h={w * 0.26} r={6} fill={P.window} light={0.4} />
    <Block x={x + w * 0.58} y={base - h * 0.72} w={w * 0.28} h={w * 0.26} r={6} fill={P.window} light={0.4} />
    <Block x={x + w * (random(`d${seed}`) > 0.5 ? 0.38 : 0.16)} y={base - h * 0.38} w={w * 0.24} h={h * 0.38} r={6} fill={shade(color, -0.3)} />
  </g>
);

export const MidHouses: React.FC<{ camX: number; camY?: number; base?: number; density?: number; scale?: number }> = ({ camX, camY = 0, base = 640, density = 1, scale = 1 }) => (
  <g transform={`translate(0,${-camY * 0.5})`}>
    {tiles(camX, 0.5, 280, (i, x) => {
      if (random(`hd${i}`) > density) {
        return random(`tr${i}`) > 0.4 ? <Tree x={x + 120} base={base} s={0.7 * scale} /> : null;
      }
      const w = (170 + random(`hw${i}`) * 50) * scale;
      const h = (150 + random(`hh${i}`) * 70) * scale;
      const c = P.houses[Math.floor(random(`hc${i}`) * P.houses.length)];
      const r = P.roofs[Math.floor(random(`hr${i}`) * P.roofs.length)];
      return <House x={x + 30} base={base} w={w} h={h} color={c} roof={r} seed={i} />;
    })}
  </g>
);

export const Tree: React.FC<{ x: number; base: number; s?: number }> = ({ x, base, s = 1 }) => (
  <g transform={`translate(${x},${base}) scale(${s})`}>
    <Shadow x={0} y={0} rx={70} />
    <Block x={-18} y={-150} w={36} h={150} r={8} fill={P.wood} />
    <Block x={-95} y={-320} w={190} h={140} r={50} fill="#5FC27E" />
    <Block x={-70} y={-380} w={140} h={110} r={46} fill="#74D391" />
  </g>
);

export type Ground = "street" | "park" | "cobble" | "field";

/** Ground bands (near layer, scrolls at 1x). */
export const GroundBands: React.FC<{ camX: number; camY?: number; kind?: Ground; top?: number }> = ({ camX, camY = 0, kind = "street", top = 640 }) => {
  const y = (v: number) => v - camY;
  if (kind === "park" || kind === "field") {
    return (
      <g>
        <rect x={-400} y={y(top)} width={2720} height={1400} fill={kind === "field" ? "#B9E68F" : P.grass} />
        {tiles(camX, 1, 240, (i, x) => (
          <rect x={x} y={y(top + 40 + (i % 3) * 90)} width={120} height={14} rx={7} fill={P.grassLight} />
        ))}
        {kind === "field" ? (
          <>
            {[0, 1, 2, 3].map((k) => (
              <rect key={k} x={-400} y={y(top + 20 + k * 50)} width={2720} height={18} fill={k % 2 ? "#CDEB9C" : "#A6DB7F"} />
            ))}
            <rect x={-400} y={y(900)} width={2720} height={130} fill="#F2D6A8" />
            <rect x={-400} y={y(900)} width={2720} height={14} fill="#E3BE86" />
          </>
        ) : (
          <rect x={-400} y={y(905)} width={2720} height={110} fill="#F7E8C9" />
        )}
      </g>
    );
  }
  if (kind === "cobble") {
    return (
      <g>
        <rect x={-400} y={y(top)} width={2720} height={1400} fill="#F3D9C4" />
        {tiles(camX, 1, 90, (i, x) => (
          <g>
            {[0, 1, 2, 3, 4].map((r) => (
              <rect key={r} x={x + (r % 2) * 45} y={y(top + 30 + r * 80)} width={80} height={60} rx={14} fill={r % 2 ? "#EBC9AE" : "#F8E3D2"} stroke="#D9B497" strokeWidth={3} />
            ))}
          </g>
        ))}
      </g>
    );
  }
  return (
    <g>
      <rect x={-400} y={y(top)} width={2720} height={1400} fill={P.grass} />
      {tiles(camX, 1, 300, (i, x) => (
        <rect x={x} y={y(top + 70 + (i % 2) * 60)} width={110} height={12} rx={6} fill={P.grassLight} />
      ))}
      <rect x={-400} y={y(860)} width={2720} height={160} fill={P.sidewalk} />
      <rect x={-400} y={y(860)} width={2720} height={10} fill={P.sidewalkLine} />
      {tiles(camX, 1, 170, (_i, x) => (
        <rect x={x} y={y(860)} width={6} height={150} fill={P.sidewalkLine} />
      ))}
      <rect x={-400} y={y(1010)} width={2720} height={20} fill="#E9D3BD" />
      <rect x={-400} y={y(1030)} width={2720} height={500} fill={P.road} />
      {tiles(camX, 1, 260, (_i, x) => (
        <rect x={x} y={y(1060)} width={130} height={10} rx={5} fill={P.roadLine} />
      ))}
    </g>
  );
};

/** Full town backdrop: sky, hills, mid-houses and ground. */
export const TownBG: React.FC<{ frame: number; camX: number; camY?: number; ground?: Ground; density?: number; dusk?: number }> = ({
  frame,
  camX,
  camY = 0,
  ground = "street",
  density = 0.85,
  dusk = 0,
}) => (
  <g>
    <Sky frame={frame} camX={camX} camY={camY} dusk={dusk} />
    <Hills camX={camX} camY={camY} />
    <MidHouses camX={camX} camY={camY} density={density} />
    <GroundBands camX={camX} camY={camY} kind={ground} />
  </g>
);
