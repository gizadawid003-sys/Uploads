import React from "react";
import { Block, Shadow } from "../components/Block";
import { FONT } from "../style/fonts";
import { P, shade } from "../style/palettes";

export const BoHouse: React.FC<{ x: number; base?: number; doorOpen?: number }> = ({ x, base = 862, doorOpen = 0 }) => {
  const w = 560;
  const h = 440;
  return (
    <g>
      <Shadow x={x + w / 2} y={base} rx={320} ry={20} />
      <Block x={x} y={base - h} w={w} h={h} r={10} fill="#FFD7B0" />
      <path d={`M ${x - 40} ${base - h + 6} L ${x + w / 2} ${base - h - 230} L ${x + w + 40} ${base - h + 6} Z`} fill={P.accent} stroke={shade(P.accent, -0.38)} strokeWidth={5} strokeLinejoin="round" />
      <path d={`M ${x - 40} ${base - h + 6} L ${x + w / 2} ${base - h - 230} L ${x + w / 2} ${base - h + 6} Z`} fill={shade(P.accent, 0.18)} />
      <Block x={x + w / 2 - 50} y={base - h - 140} w={100} h={80} r={40} fill={P.window} light={0.4} />
      <Block x={x + 50} y={base - h + 70} w={150} h={130} r={8} fill={P.window} light={0.45} />
      <rect x={x + 122} y={base - h + 70} width={6} height={130} fill="#fff" />
      {/* door */}
      <Block x={x + 320} y={base - 230} w={150} h={230} r={8} fill={shade("#FFD7B0", -0.45)} />
      <g transform={`translate(${x + 320},${base - 230}) scale(${1 - doorOpen * 0.85},1)`}>
        <Block x={0} y={0} w={150} h={230} r={8} fill={P.roofs[3]} />
        <circle cx={124} cy={124} r={9} fill={P.accent2} />
      </g>
      <Block x={x + 296} y={base - 14} w={198} h={24} r={6} fill="#E8CBA8" />
    </g>
  );
};

export const Fence: React.FC<{ x: number; w: number; base?: number }> = ({ x, w, base = 880 }) => {
  const n = Math.floor(w / 60);
  return (
    <g>
      <rect x={x} y={base - 70} width={w} height={14} rx={6} fill="#fff" stroke="#C9C9DD" strokeWidth={3} />
      <rect x={x} y={base - 34} width={w} height={14} rx={6} fill="#fff" stroke="#C9C9DD" strokeWidth={3} />
      {Array.from({ length: n }, (_, i) => (
        <path key={i} d={`M ${x + i * 60 + 8} ${base} L ${x + i * 60 + 8} ${base - 96} L ${x + i * 60 + 26} ${base - 116} L ${x + i * 60 + 44} ${base - 96} L ${x + i * 60 + 44} ${base} Z`} fill="#fff" stroke="#C9C9DD" strokeWidth={4} strokeLinejoin="round" />
      ))}
    </g>
  );
};

/** Bo's street signature prop: a fish-shaped mailbox. */
export const FishMailbox: React.FC<{ x: number; base?: number; s?: number; wiggle?: number }> = ({ x, base = 930, s = 1, wiggle = 0 }) => (
  <g transform={`translate(${x},${base}) scale(${s})`}>
    <Shadow x={0} y={0} rx={60} />
    <Block x={-12} y={-150} w={24} h={150} r={6} fill={P.wood} />
    <g transform={`rotate(${wiggle} 0 -190)`}>
      <path d="M 70 -190 L 130 -235 L 120 -190 L 130 -145 Z" fill="#3FB6C8" stroke={shade("#3FB6C8", -0.38)} strokeWidth={5} strokeLinejoin="round" />
      <ellipse cx={0} cy={-190} rx={95} ry={56} fill="#4CC9F0" stroke={shade("#4CC9F0", -0.38)} strokeWidth={5} />
      <ellipse cx={-10} cy={-210} rx={70} ry={22} fill="#8FE0F7" />
      <circle cx={-56} cy={-198} r={11} fill={P.ink} />
      <circle cx={-52} cy={-202} r={4} fill="#fff" />
      <path d="M -94 -178 Q -80 -170 -70 -178" stroke={P.ink} strokeWidth={5} fill="none" strokeLinecap="round" />
      <rect x={-8} y={-206} width={50} height={8} rx={4} fill={P.ink} opacity={0.6} />
      <path d="M 10 -150 L 40 -128 L 52 -150 Z" fill="#3FB6C8" stroke={shade("#3FB6C8", -0.38)} strokeWidth={4} />
    </g>
  </g>
);

export const Lamppost: React.FC<{ x: number; base?: number; wobble?: number; s?: number }> = ({ x, base = 920, wobble = 0, s = 1 }) => (
  <g transform={`translate(${x},${base}) scale(${s}) rotate(${wobble} 0 0)`}>
    <Shadow x={0} y={0} rx={50} />
    <Block x={-30} y={-30} w={60} h={30} r={6} fill="#4A5D8A" />
    <Block x={-13} y={-420} w={26} h={400} r={8} fill="#4A5D8A" />
    <Block x={-40} y={-480} w={80} h={70} r={18} fill="#FFF2B3" light={0.4} />
    <Block x={-50} y={-500} w={100} h={26} r={10} fill="#4A5D8A" />
  </g>
);

export const Donut: React.FC<{ x: number; y: number; r: number; spin: number }> = ({ x, y, r, spin }) => {
  const sx = Math.max(0.12, Math.abs(Math.cos(spin)));
  const sprinkles = ["#4CC9F0", "#FFD23F", "#fff", "#7BD389", "#FF6F61"];
  return (
    <g transform={`translate(${x},${y}) scale(${sx},1)`}>
      <circle r={r} fill="#E8A86A" stroke={shade("#E8A86A", -0.38)} strokeWidth={6} />
      <circle r={r * 0.86} fill="#FF9EC4" />
      <circle r={r * 0.86} fill="none" stroke="#FFC4DD" strokeWidth={r * 0.12} strokeDasharray={`${r * 0.9} ${r * 0.5}`} />
      {Array.from({ length: 14 }, (_, i) => {
        const a = (i / 14) * Math.PI * 2;
        const rr = r * (0.55 + (i % 3) * 0.1);
        return <rect key={i} x={Math.cos(a) * rr - 10} y={Math.sin(a) * rr - 4} width={20} height={8} rx={4} fill={sprinkles[i % 5]} transform={`rotate(${i * 47} ${Math.cos(a) * rr} ${Math.sin(a) * rr})`} />;
      })}
      <circle r={r * 0.3} fill={P.skyBottom} stroke={shade("#E8A86A", -0.38)} strokeWidth={6} />
    </g>
  );
};

/** Bakery exterior with the giant spinning donut sign. */
export const Bakery: React.FC<{ x: number; frame: number; base?: number }> = ({ x, frame, base = 862 }) => {
  const w = 720;
  const h = 400;
  return (
    <g>
      <Shadow x={x + w / 2} y={base} rx={400} ry={20} />
      <Block x={x + w / 2 - 14} y={base - h - 120} w={28} h={130} r={6} fill="#8C6A5A" />
      <Donut x={x + w / 2} y={base - h - 200} r={140} spin={frame * 0.05} />
      <Block x={x} y={base - h} w={w} h={h} r={10} fill={P.houses[5]} />
      {Array.from({ length: 9 }, (_, i) => (
        <path key={i} d={`M ${x - 20 + i * 84} ${base - h + 40} h 84 v 50 q -42 30 -84 0 Z`} fill={i % 2 ? "#fff" : P.accent} stroke={shade(P.accent, -0.38)} strokeWidth={3} />
      ))}
      <Block x={x + 60} y={base - h + 130} w={380} h={190} r={10} fill={P.window} light={0.45} />
      {[0, 1, 2].map((i) => (
        <Loaf key={i} x={x + 120 + i * 110} y={base - h + 280} s={0.8} />
      ))}
      <Block x={x + 500} y={base - 240} w={150} h={240} r={10} fill={P.wood} />
      <circle cx={x + 625} cy={base - 120} r={9} fill={P.accent2} />
      <text x={x + 250} y={base - h + 115} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={44} fill={P.ink}>
        BAKERY
      </text>
    </g>
  );
};

export const Loaf: React.FC<{ x: number; y: number; s?: number; rot?: number }> = ({ x, y, s = 1, rot = 0 }) => (
  <g transform={`translate(${x},${y}) scale(${s}) rotate(${rot})`}>
    <Block x={-48} y={-30} w={96} h={56} r={26} fill="#E2A15B" />
    {[-22, 0, 22].map((d) => (
      <path key={d} d={`M ${d - 8} -18 L ${d + 8} -4`} stroke="#B8763A" strokeWidth={5} strokeLinecap="round" />
    ))}
  </g>
);

export const BreadStack: React.FC<{ n: number; wobble: number }> = ({ n, wobble }) => (
  <g>
    {Array.from({ length: n }, (_, i) => (
      <g key={i} transform={`rotate(${wobble * (i / n) * 6} 0 0)`}>
        <Loaf x={Math.sin(i * 1.7) * 12 + wobble * i * 2} y={-i * 46} s={1} rot={(i % 2 ? 4 : -4) + wobble * i} />
      </g>
    ))}
  </g>
);

export const BrickWall: React.FC<{ x: number; base?: number; w?: number; h?: number }> = ({ x, base = 950, w = 220, h = 260 }) => (
  <g>
    <Shadow x={x + w / 2} y={base} rx={w * 0.6} />
    <Block x={x} y={base - h} w={w} h={h} r={8} fill="#F4A79A" />
    {Array.from({ length: Math.floor(h / 40) }, (_, r) => (
      <g key={r}>
        <rect x={x + 4} y={base - h + r * 40 + 38} width={w - 8} height={4} fill="#D9877A" />
        {Array.from({ length: 4 }, (_, c) => (
          <rect key={c} x={x + ((c * w) / 4 + (r % 2) * (w / 8))} y={base - h + r * 40} width={4} height={40} fill="#D9877A" />
        ))}
      </g>
    ))}
  </g>
);

export const Bike: React.FC<{ spin: number }> = ({ spin }) => (
  <g>
    {[-58, 58].map((wx) => (
      <g key={wx} transform={`translate(${wx},-34)`}>
        <circle r={34} fill="none" stroke={P.ink} strokeWidth={9} />
        <line x1={-30 * Math.cos(spin)} y1={-30 * Math.sin(spin)} x2={30 * Math.cos(spin)} y2={30 * Math.sin(spin)} stroke={P.ink} strokeWidth={4} />
        <line x1={-30 * Math.sin(spin)} y1={30 * Math.cos(spin)} x2={30 * Math.sin(spin)} y2={-30 * Math.cos(spin)} stroke={P.ink} strokeWidth={4} />
      </g>
    ))}
    <path d="M -58 -34 L -10 -34 L 30 -84 L -26 -84 Z M 58 -34 L 30 -84 L 36 -104" fill="none" stroke={P.accent} strokeWidth={10} strokeLinejoin="round" strokeLinecap="round" />
    <rect x={20} y={-112} width={36} height={10} rx={5} fill={P.ink} />
    <rect x={-40} y={-92} width={36} height={12} rx={6} fill={P.ink} />
  </g>
);

/** Park signature prop: fountain with water frozen mid-splash. */
export const Fountain: React.FC<{ x: number; base?: number }> = ({ x, base = 930 }) => (
  <g transform={`translate(${x},${base})`}>
    <Shadow x={0} y={0} rx={260} ry={22} />
    {/* frozen water blocks */}
    {[
      [-150, -260, 40],
      [-110, -330, 46],
      [-60, -380, 50],
      [0, -400, 56],
      [60, -380, 50],
      [110, -330, 46],
      [150, -260, 40],
      [0, -320, 40],
      [-30, -240, 30],
      [30, -240, 30],
    ].map(([dx, dy, r], i) => (
      <Block key={i} x={dx - r / 2} y={dy - r / 2} w={r} h={r} r={r * 0.35} fill="#7FD3FF" light={0.5} dark={0.1} opacity={0.92} />
    ))}
    <Block x={-26} y={-260} w={52} h={140} r={10} fill="#7FD3FF" light={0.5} opacity={0.9} />
    <Block x={-240} y={-130} w={480} h={130} r={30} fill="#E6E2F5" />
    <Block x={-210} y={-136} w={420} h={30} r={14} fill="#7FD3FF" light={0.5} />
    <Block x={-60} y={-200} w={120} h={80} r={12} fill="#D3CDEB" />
  </g>
);

export const SwingSet: React.FC<{ x: number; base?: number; angle?: number; children?: React.ReactNode }> = ({ x, base = 930, angle = 0, children }) => (
  <g transform={`translate(${x},${base})`}>
    <Shadow x={0} y={0} rx={220} />
    <path d="M -220 0 L -160 -460 L -100 0" stroke={P.roofs[3]} strokeWidth={22} fill="none" strokeLinejoin="round" strokeLinecap="round" />
    <path d="M 220 0 L 160 -460 L 100 0" stroke={P.roofs[3]} strokeWidth={22} fill="none" strokeLinejoin="round" strokeLinecap="round" />
    <rect x={-180} y={-474} width={360} height={26} rx={12} fill={P.roofs[2]} stroke={shade(P.roofs[2], -0.38)} strokeWidth={4} />
    <g transform={`rotate(${angle} 0 -460)`}>
      <line x1={-50} y1={-460} x2={-50} y2={-130} stroke={P.ink} strokeWidth={5} />
      <line x1={50} y1={-460} x2={50} y2={-130} stroke={P.ink} strokeWidth={5} />
      <Block x={-70} y={-136} w={140} h={22} r={8} fill={P.accent2} />
      <g transform="translate(0,-126)">{children}</g>
    </g>
  </g>
);

/** Town edge signature prop: the sign that says WELCOME on both sides. */
export const WelcomeSign: React.FC<{ x: number; base?: number; s?: number }> = ({ x, base = 930, s = 1 }) => (
  <g transform={`translate(${x},${base}) scale(${s})`}>
    <Shadow x={0} y={0} rx={180} />
    <Block x={-150} y={-300} w={26} h={300} r={6} fill={P.wood} />
    <Block x={124} y={-300} w={26} h={300} r={6} fill={P.wood} />
    <Block x={-200} y={-360} w={400} h={170} r={18} fill="#FFF3D1" />
    <text x={0} y={-305} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={40} fill={P.ink}>
      WELCOME TO
    </text>
    <text x={0} y={-238} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={58} fill={P.accent}>
      MAPLEWICK
    </text>
  </g>
);

/** Town square signature prop: the clock tower. Angles in degrees (0 = 12 o'clock). */
export const ClockTower: React.FC<{ x: number; base?: number; hour?: number; minute?: number; s?: number }> = ({ x, base = 870, hour = 300, minute = 270, s = 1 }) => {
  const w = 340;
  const h = 1050;
  const cy = base - h + 230;
  return (
    <g transform={`translate(${x},${base}) scale(${s}) translate(${-x},${-base})`}>
      <Shadow x={x} y={base} rx={240} ry={22} />
      <Block x={x - w / 2} y={base - h} w={w} h={h} r={10} fill="#FFE3B8" />
      {[0.45, 0.62, 0.79].map((k) => (
        <Block key={k} x={x - 40} y={base - h + h * k} w={80} h={110} r={40} fill={P.window} light={0.45} />
      ))}
      <path d={`M ${x - w / 2 - 40} ${base - h + 10} L ${x} ${base - h - 300} L ${x + w / 2 + 40} ${base - h + 10} Z`} fill={P.roofs[2]} stroke={shade(P.roofs[2], -0.38)} strokeWidth={6} strokeLinejoin="round" />
      <path d={`M ${x - w / 2 - 40} ${base - h + 10} L ${x} ${base - h - 300} L ${x} ${base - h + 10} Z`} fill={shade(P.roofs[2], 0.18)} />
      <circle cx={x} cy={cy} r={140} fill="#fff" stroke={P.ink} strokeWidth={14} />
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2;
        return <rect key={i} x={x + Math.sin(a) * 112 - 6} y={cy - Math.cos(a) * 112 - 12} width={12} height={24} rx={6} fill={P.ink} transform={`rotate(${i * 30} ${x + Math.sin(a) * 112} ${cy - Math.cos(a) * 112})`} />;
      })}
      <g transform={`rotate(${hour} ${x} ${cy})`}>
        <rect x={x - 9} y={cy - 70} width={18} height={80} rx={9} fill={P.ink} />
      </g>
      <g transform={`rotate(${minute} ${x} ${cy})`}>
        <rect x={x - 6} y={cy - 110} width={12} height={120} rx={6} fill={P.accent} stroke={P.ink} strokeWidth={3} />
      </g>
      <circle cx={x} cy={cy} r={16} fill={P.accent2} stroke={P.ink} strokeWidth={4} />
      <Block x={x - 70} y={base - 220} w={140} h={220} r={60} fill={shade("#FFE3B8", -0.4)} />
    </g>
  );
};

export const Gear: React.FC<{ x: number; y: number; r: number; teeth?: number; rot: number; color: string }> = ({ x, y, r, teeth = 10, rot, color }) => (
  <g transform={`translate(${x},${y}) rotate(${rot})`}>
    {Array.from({ length: teeth }, (_, i) => (
      <rect key={i} x={-r * 0.16} y={-r - r * 0.22} width={r * 0.32} height={r * 0.4} rx={6} fill={color} stroke={shade(color, -0.38)} strokeWidth={4} transform={`rotate(${(i / teeth) * 360})`} />
    ))}
    <circle r={r} fill={color} stroke={shade(color, -0.38)} strokeWidth={5} />
    <circle r={r * 0.78} fill={shade(color, 0.15)} />
    <circle r={r * 0.25} fill={shade(color, -0.3)} />
    {[0, 1, 2, 3].map((i) => (
      <rect key={i} x={-r * 0.06} y={-r * 0.72} width={r * 0.12} height={r * 0.5} rx={4} fill={shade(color, -0.2)} transform={`rotate(${i * 90 + 45})`} />
    ))}
  </g>
);

export const Lever: React.FC<{ x: number; base: number; angle: number; s?: number }> = ({ x, base, angle, s = 1 }) => (
  <g transform={`translate(${x},${base}) scale(${s})`}>
    <Shadow x={0} y={0} rx={110} />
    <g transform={`rotate(${angle} 0 -90)`}>
      <Block x={-14} y={-330} w={28} h={250} r={10} fill="#9AA3C7" />
      <circle cx={0} cy={-340} r={40} fill={P.accent} stroke={shade(P.accent, -0.38)} strokeWidth={5} />
      <circle cx={-12} cy={-352} r={12} fill="#fff" opacity={0.6} />
    </g>
    <Block x={-90} y={-110} w={180} h={110} r={16} fill="#5D6A94" />
    <Block x={-40} y={-120} w={80} h={40} r={14} fill="#46517A" />
  </g>
);

export const Remote: React.FC<{ glow: number }> = ({ glow }) => (
  <g transform="rotate(-10)">
    <Block x={-26} y={-60} w={52} h={90} r={14} fill="#4B2C8A" />
    <circle cx={0} cy={-32} r={14} fill="#FF4FD8" opacity={0.6 + glow * 0.4} />
    <circle cx={0} cy={-32} r={34 * glow} fill="#FF4FD8" opacity={0.35 * glow} filter="url(#glow)" />
    <rect x={-14} y={-6} width={28} height={8} rx={4} fill="#B9A3F0" />
    <rect x={-14} y={8} width={28} height={8} rx={4} fill="#B9A3F0" />
  </g>
);

export const Sunglasses: React.FC = () => null;
