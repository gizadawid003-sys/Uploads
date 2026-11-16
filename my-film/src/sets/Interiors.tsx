import React from "react";
import { Block } from "../components/Block";
import { P, shade } from "../style/palettes";
import { Gear, Loaf } from "./Props";
import { MidHouses, Sky } from "./Town";

export const BakeryWall: React.FC<{ camX: number; frame: number }> = ({ camX, frame }) => {
  const o = -camX * 0.6;
  return (
    <g>
      <rect x={-400} y={-400} width={2720} height={1900} fill="#E9F8EF" />
      {Array.from({ length: 30 }, (_, i) => (
        <rect key={i} x={-400 + i * 100 + (o % 200)} y={-400} width={50} height={1900} fill="#D3F1DF" />
      ))}
      {/* window to the street */}
      <g transform={`translate(${o},0)`}>
        <clipPath id="bkwin">
          <rect x={1300} y={150} width={460} height={380} rx={20} />
        </clipPath>
        <g clipPath="url(#bkwin)">
          <Sky frame={frame} camX={camX} />
          <MidHouses camX={camX + 1200} base={560} />
        </g>
        <rect x={1300} y={150} width={460} height={380} rx={20} fill="none" stroke={P.wood} strokeWidth={18} />
        <rect x={1522} y={150} width={14} height={380} fill={P.wood} />
        {/* shelves */}
        {[220, 420].map((y) => (
          <g key={y}>
            <Block x={150} y={y + 60} w={900} h={26} r={6} fill={P.wood} />
            {[0, 1, 2, 3, 4, 5, 6].map((i) => (
              <Loaf key={i} x={220 + i * 125} y={y + 34} s={0.9} rot={i % 2 ? 3 : -3} />
            ))}
          </g>
        ))}
        <rect x={-400} y={600} width={2720} height={20} fill="#B9E6CA" />
      </g>
      {/* floor */}
      <rect x={-400} y={620} width={2720} height={900} fill="#FFE8D1" />
      {Array.from({ length: 30 }, (_, i) => (
        <rect key={i} x={-400 + i * 120 - (camX % 240)} y={620} width={60} height={900} fill="#FFDDBF" />
      ))}
    </g>
  );
};

export const BakeryCounter: React.FC<{ camX: number; x?: number }> = ({ camX, x = 260 }) => (
  <g transform={`translate(${-camX},0)`}>
    <Block x={x} y={760} w={1400} h={330} r={16} fill={P.houses[5]} />
    <Block x={x - 30} y={735} w={1460} h={44} r={14} fill="#FFF4E6" />
    {[0, 1, 2, 3].map((i) => (
      <Block key={i} x={x + 70 + i * 340} y={830} w={240} h={150} r={14} fill={P.window} light={0.45} opacity={0.85} />
    ))}
    <Block x={x + 1180} y={680} w={150} h={70} r={10} fill="#8FA8E8" />
    <rect x={x + 1200} y={690} width={110} height={24} rx={4} fill="#DDE6FF" />
  </g>
);

export const TowerInterior: React.FC<{ camX: number; frame: number; spin: number; desat?: number }> = ({ camX, frame, spin, desat = 0 }) => {
  const o = -camX * 0.5;
  return (
    <g>
      <rect x={-400} y={-400} width={2720} height={1900} fill="#D9C6F2" />
      {Array.from({ length: 16 }, (_, r) =>
        Array.from({ length: 22 }, (_, c) => (
          <rect key={`${r}-${c}`} x={-400 + c * 130 + (r % 2) * 65 + (o % 130)} y={-40 + r * 64} width={124} height={58} rx={8} fill={shade("#D9C6F2", (r + c) % 3 === 0 ? -0.06 : 0.05)} />
        )),
      )}
      {/* round window */}
      <g transform={`translate(${o * 0.6},0)`}>
        <clipPath id="twin">
          <circle cx={1450} cy={330} r={190} />
        </clipPath>
        <g clipPath="url(#twin)" style={{ filter: desat ? `grayscale(${desat})` : undefined }}>
          <Sky frame={frame} camX={camX} />
          <MidHouses camX={camX + 900} base={500} />
          <rect x={900} y={500} width={1200} height={400} fill={P.grass} />
        </g>
        <circle cx={1450} cy={330} r={190} fill="none" stroke={P.wood} strokeWidth={24} />
        <rect x={1440} y={140} width={20} height={380} fill={P.wood} />
        <rect x={1260} y={320} width={380} height={20} fill={P.wood} />
      </g>
      {/* back gears */}
      <g transform={`translate(${-camX * 0.7},0)`}>
        <Gear x={300} y={260} r={200} teeth={14} rot={spin * 0.6} color="#B8A6E0" />
        <Gear x={620} y={520} r={130} teeth={10} rot={-spin * 0.92 + 18} color="#C9A86A" />
        <Gear x={960} y={180} r={110} teeth={9} rot={spin * 1.1} color="#B8A6E0" />
      </g>
      <rect x={-400} y={880} width={2720} height={700} fill="#8D7AB8" />
      <rect x={-400} y={880} width={2720} height={16} fill="#7A67A6" />
      {Array.from({ length: 24 }, (_, i) => (
        <rect key={i} x={-400 + i * 140 - (camX % 140)} y={896} width={6} height={300} fill="#7A67A6" />
      ))}
    </g>
  );
};

export const Rooftop: React.FC<{ frame: number; camX: number }> = ({ frame, camX }) => (
  <g>
    <Sky frame={frame} camX={camX} />
    <rect x={-400} y={560} width={2720} height={800} fill={P.grass} />
    <MidHouses camX={camX} base={600} scale={0.45} density={1} />
    <rect x={-400} y={600} width={2720} height={70} fill={P.sidewalk} />
    <rect x={-400} y={600} width={2720} height={6} fill={P.sidewalkLine} />
    {/* town hall roof (near) */}
    <path d="M -300 1200 L 300 720 L 1620 720 L 2220 1200 Z" fill={P.roofs[0]} stroke={shade(P.roofs[0], -0.38)} strokeWidth={6} />
    {Array.from({ length: 12 }, (_, i) => (
      <path key={i} d={`M ${-200 + i * 220} 1200 L ${360 + i * 110} 720`} stroke={shade(P.roofs[0], -0.12)} strokeWidth={6} />
    ))}
    <rect x={300} y={706} width={1320} height={24} rx={10} fill={shade(P.roofs[0], -0.2)} />
    <Block x={1400} y={520} w={110} h={190} r={8} fill="#F4A79A" />
    <Block x={1385} y={505} w={140} h={30} r={8} fill="#D9877A" />
    <rect x={850} y={560} width={10} height={140} fill={P.ink} />
    <path d="M 860 560 L 960 585 L 860 610 Z" fill={P.accent2} stroke={P.ink} strokeWidth={4} />
  </g>
);
