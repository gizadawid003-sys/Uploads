import type React from "react";
import { Audio } from "@remotion/media";
import { AbsoluteFill, staticFile, useCurrentFrame } from "remotion";
import { fontFamily } from "../primitives";
import { Sfx, VideoShell } from "../shell";
import type { TimelineData } from "../timeline";
import { p01, wordAt } from "../kit3";
import { ease, Vignette } from "../kit5";
import { Backdrop7, Defs7, End7, Glyph, Label7, lerp7 } from "../kit7";
import { Burst, Cam8, Cap8, Core8, Money8, Notes, Phone8, Ring8, segPath, Shock } from "../kit8";
import tl from "../timelines/trade8.json";

/** "Would you take a hundred billion?": you'd refuse it to keep your time, then you give the time away for free. Loops. */
export const DATA = tl as unknown as TimelineData;
const VOICE = (tl as { file: string }).file;
const W = (li: number, p?: string, n = 0) => wordAt(DATA, li, p, n);

const T_BILLION = W(0, "billion");
const T_NOW = W(0, "right");
const T_CATCH = W(1);
const T_95 = W(2, "ninety");
const T_JUST = W(3);
const T_NO = W(3, "no");
const T_SO = W(4);
const T_DOWN = W(4, "down");
const T_TIME = W(4, "time");
const T_WHY = W(5);
const T_FIVE = W(5, "five");
const T_FOR = W(6);
const T_NOTHING = W(6, "nothing");
const T_YEAR = W(7);
const T_76 = W(7, "seventy");
const T_GONE = W(7, "gone");
const T_DYING = W(8);
const T_PAY = W(8, "pay");
const T_EVERY = W(8, "everything");
const T_HOURS = W(8, "hours");
const T_PAST = W(8, "past");
const T_NOT = W(9);
const T_BROKE = W(9, "broke");
const T_EARLY = W(9, "early");
const T_SPEND = W(10);
const T_TODAY = W(10, "today");
const T_HUN = W(10, "hundred");
const T_BIL2 = W(10, "billion");
const T_ANY = W(11, "anyway");
const END = DATA.totalFrames;

const CX = 540;
const CY = 1060;
const R = 300;
const BX = 1960; // the billionaire's half of the world
const YOU = 18;
const LIFE = 95;
const FULL = "£100,000,000,000";
const roll = (u: number) => `£${Math.round(10 ** (3 + 8 * u)).toLocaleString("en-GB")}`;
const between = (f: number, a: number, b: number, i = 6, o = 6) => p01(f, a, i) * (1 - p01(f, b - o, o));

/* the year: 365 day cells, the first 76 are the scrolled ones */
const COLS = 20;
const CELL = 40;
const cellPos = (i: number) => ({ x: CX - (COLS * CELL) / 2 + (i % COLS) * CELL + CELL / 2, y: 660 + Math.floor(i / COLS) * CELL + CELL / 2 });

const Year: React.FC = () => {
  const frame = useCurrentFrame();
  if (frame < T_YEAR - 6 || frame > T_DYING + 6) return null;
  const taken = Math.round(76 * p01(frame, T_76, 32, (t) => t));
  const o = 1 - p01(frame, T_DYING - 3, 8);
  let lit = "";
  const cell = (x: number, y: number, s: number) => `M ${(x - s).toFixed(1)} ${(y - s).toFixed(1)} h ${2 * s} v ${2 * s} h ${-2 * s} Z `;
  const gone: React.ReactNode[] = [];
  for (let i = 0; i < 365; i++) {
    const p = cellPos(i);
    const a = p01(frame, T_YEAR - 4 + (Math.floor(i / COLS) + (i % COLS)) * 0.45, 5);
    if (a <= 0) continue;
    if (i >= taken) {
      lit += cell(p.x, p.y, 15 * a);
      continue;
    }
    const t = Math.max(0, frame - T_GONE - (i % 7) * 0.8);
    const y = p.y + 1.5 * t * t;
    const hot = Math.exp(-Math.max(0, frame - (T_76 + (i / 76) * 32)) / 5);
    gone.push(
      <rect key={i} x={-15 - 5 * hot} y={-15 - 5 * hot} width={30 + 10 * hot} height={30 + 10 * hot} transform={`translate(${p.x + Math.sin(i * 7) * t * 3} ${y}) rotate(${t * Math.sin(i * 3) * 9})`} fill="#fff" fillOpacity={hot} stroke="#fff" strokeWidth={2.5} strokeOpacity={0.75} />,
    );
  }
  return (
    <g opacity={o}>
      <path d={lit} fill="#fff" fillOpacity={0.88} filter="url(#g7)" />
      {gone}
      <Money8 x={CX} y={1482} size={56} text={frame < T_GONE ? `${taken} DAYS` : "-76 DAYS"} a={p01(frame, T_76 - 2, 5)} scale={1 + 0.25 * Math.exp(-Math.max(0, frame - T_GONE) / 4) * (frame >= T_GONE ? 1 : 0)} />
    </g>
  );
};

/* money on one side, your time on the other */
const PIV = { x: CX, y: 1190 };
const ARM = 285;
const tilt = (f: number) => {
  const s = f - T_TIME;
  const before = lerp7(0, -13, p01(f, T_DOWN - 6, 12)) + Math.sin(f / 7) * 1.4;
  if (s < 0) return before;
  return 15 - 28 * Math.exp(-s / 3.2) * Math.cos(s / 2.4);
};

const Main: React.FC = () => {
  const frame = useCurrentFrame();

  /* ---------- age: burns to 95, rewinds on the refusal ---------- */
  const burn = ease(frame, T_95 - 10, 24);
  const back = ease(frame, T_JUST + 2, T_NO - T_JUST - 2);
  const age = lerp7(lerp7(YOU, LIFE, burn), YOU, back);

  /* ---------- the life ring's place ---------- */
  const th = (tilt(frame) * Math.PI) / 180;
  const onScale = ease(frame, T_SO - 1, 14) * (1 - ease(frame, T_WHY - 1, 9));
  const rr = lerp7(R, 150, onScale);
  const rx = lerp7(CX, PIV.x + ARM * Math.cos(th), onScale);
  const ry = lerp7(CY, PIV.y + ARM * Math.sin(th) - 164, onScale);
  const beam = between(frame, T_SO + 2, T_WHY + 5, 8, 6);
  const fling = Math.max(0, frame - T_TIME);

  /* ---------- which ring is on stage ---------- */
  const early = frame >= T_NOT - 6 && frame < T_TODAY - 2;
  const outro = p01(frame, T_ANY + 8, 5);
  const life = frame < T_WHY + 12 ? 1 - p01(frame, T_WHY + 5, 7) : early ? 1 : outro;
  const day1 = frame < T_DYING ? p01(frame, T_WHY + 5, 7) * (1 - p01(frame, T_YEAR + 3, 7)) : 0;
  const day2 = frame >= T_TODAY - 2 ? 1 - outro : 0;
  const shrink = ease(frame, T_YEAR - 5, 13);
  const c0 = cellPos(0);
  const dr = lerp7(R, 13, shrink);
  const dx = lerp7(CX, c0.x, shrink);
  const dy = lerp7(CY, c0.y, shrink);
  const flare = p01(frame, T_EARLY - 7, 16);
  const pulse = frame >= T_EARLY ? Math.exp(-(frame - T_EARLY) / 6) : 0;
  const lifeR = early ? R * (1 + 0.12 * pulse) : rr;

  /* ---------- five hours sucked into the phone ---------- */
  const eat = [0, 1, 2, 3, 4].map((i) => T_FIVE - 3 + i * 7);
  const eaten = eat.filter((t) => frame >= t).length;
  const gulp = eat.reduce((s, t) => s + (frame >= t + 7 ? Math.exp(-(frame - t - 7) / 3) : 0), 0);
  const phone1 = p01(frame, T_WHY + 10, 9) * (1 - p01(frame, T_YEAR - 4, 7));

  /* ---------- the price tag ---------- */
  const hookRoll = frame < 3 ? 1 : p01(frame, 3, T_BILLION - 3, (t) => t);
  const tagHit = (t: number) => (frame >= t ? Math.exp(-(frame - t) / 5) : 0);
  const endRoll = p01(frame, T_HUN - 6, T_BIL2 - T_HUN + 6, (t) => t);

  /* ---------- the rain of notes ---------- */
  const fall = Math.min(frame, T_CATCH) * 1.5 + 10 * (1 - Math.exp(-Math.max(0, frame - T_CATCH) / 7));
  const noteT = frame < T_HUN - 10 ? fall - Math.max(0, frame - T_JUST) ** 1.35 * 0.9 : (frame - T_HUN) * 1.5;
  const noteO = frame < T_HUN - 10 ? lerp7(1, 0.4, p01(frame, T_CATCH, 12)) * (1 - p01(frame, T_NO + 4, 12)) : p01(frame, T_HUN - 8, 10);

  const spark = [0, 1, 2, 3, 4, 5].map((i) => {
    const at = T_95 - 7 + i * 3;
    const a = ((lerp7(YOU, LIFE, ease(at, T_95 - 10, 24)) / LIFE) * 2 - 0.5) * Math.PI;
    return { at, x: CX + Math.cos(a) * R * 0.92, y: CY + Math.sin(a) * R * 0.92 };
  });
  const segA = ((YOU + 0.5) / LIFE) * Math.PI * 2 - Math.PI / 2;
  const seg = { x: CX + Math.cos(segA) * R * 0.91, y: CY + Math.sin(segA) * R * 0.91 };
  const flicker = 0.35 + 0.65 * Math.abs(Math.sin(frame / 3.1) * Math.sin(frame / 5.3));

  return (
    <VideoShell data={DATA} bed="" withMusic={false}>
      <AbsoluteFill>
        <Backdrop7 cy={1060} />
        <Notes t={noteT} opacity={noteO} />
        <Cam8
          keys={[
            { f: 0, x: CX, y: CY + 40, z: 1.12 },
            { f: 15, x: CX, y: CY + 20, z: 0.9, d: 15 },
            { f: T_NOW + 14, x: CX, y: CY + 10, z: 1.04, d: 34 },
            { f: T_CATCH + 22, x: CX, y: CY + 40, z: 1.2, d: 22 },
            { f: T_95 + 4, x: CX, y: CY, z: 1.02, d: 10 },
            { f: T_NO, x: CX, y: CY + 20, z: 1.14, d: 26 },
            { f: T_SO + 14, x: CX, y: CY + 20, z: 1.0, d: 16 },
            { f: T_TIME - 6, x: CX - 60, y: CY + 20, z: 1.12, d: 50 },
            { f: T_TIME + 5, x: CX + 40, y: CY + 20, z: 1.0, d: 6 },
            { f: T_WHY + 9, x: CX, y: CY, z: 1.22, d: 12 },
            { f: T_FIVE + 4, x: CX, y: CY + 40, z: 0.98, d: 16 },
            { f: T_FOR, x: CX, y: CY + 20, z: 1.16, d: 34 },
            { f: T_NOTHING + 3, x: CX, y: CY + 50, z: 0.98, d: 6 },
            { f: T_YEAR + 10, x: CX, y: CY, z: 1.0, d: 14 },
            { f: T_GONE, x: CX, y: CY - 10, z: 1.09, d: 40 },
            { f: T_DYING + 7, x: BX - 245, y: CY + 20, z: 1.12, d: 14 },
            { f: T_PAY - 4, x: BX - 245, y: CY + 20, z: 1.34, d: 20 },
            { f: T_EVERY - 1, x: BX, y: CY, z: 1.0, d: 14 },
            { f: T_HOURS + 8, x: BX + 190, y: CY, z: 1.3, d: 18 },
            { f: T_PAST + 6, x: BX + 235, y: CY, z: 1.52, d: 26 },
            { f: T_NOT + 5, x: CX, y: CY, z: 1.0, d: 13 },
            { f: T_EARLY - 8, x: CX, y: CY, z: 1.12, d: 20 },
            { f: T_EARLY + 6, x: CX, y: CY, z: 0.98, d: 10 },
            { f: T_TODAY - 3, x: seg.x, y: seg.y, z: 7, d: 17 },
            { f: T_TODAY - 2, x: CX, y: CY, z: 0.55, d: 0 },
            { f: T_TODAY + 8, x: CX, y: CY + 20, z: 1.08, d: 10 },
            { f: T_BIL2, x: CX, y: CY + 20, z: 0.9, d: 18 },
            { f: END - 1, x: CX, y: CY + 40, z: 1.12, d: 48 },
          ]}
          hits={[[T_BILLION, 0.7], [T_95 + 4, 0.8], [T_NO, 1.2], [T_TIME, 1.3], [T_NOTHING, 0.8], [T_GONE, 1], [T_EARLY, 1], [T_BIL2, 1.1]]}
        >
          <Defs7 />

          {/* the scale */}
          {beam > 0.001 ? (
            <g opacity={beam}>
              <path d={`M ${PIV.x} ${PIV.y} L ${PIV.x - 62} ${PIV.y + 215} L ${PIV.x + 62} ${PIV.y + 215} Z`} fill="#000" stroke="#fff" strokeWidth={5} strokeLinejoin="round" filter="url(#g7)" />
              <g transform={`translate(${PIV.x} ${PIV.y}) rotate(${tilt(frame)})`}>
                <rect x={-ARM - 90} y={-5} width={2 * ARM + 180} height={10} rx={5} fill="#fff" filter="url(#g7)" />
              </g>
              <circle cx={PIV.x} cy={PIV.y} r={15} fill="#fff" />
              <Money8 x={PIV.x - ARM * Math.cos(th) + fling * 2} y={PIV.y - ARM * Math.sin(th) - 78 - fling * 22 + fling * fling * 0.95} size={84} text="£100bn" rot={tilt(frame) * (fling ? 0.4 : 1) - fling * 7} a={p01(frame, T_SO + 6, 6) * (1 - p01(frame, T_TIME + 12, 7))} />
              <Label7 x={PIV.x - ARM} y={PIV.y + 200} text="MONEY" size={34} />
              <Label7 x={PIV.x + ARM} y={PIV.y + 200} text="YOUR TIME" size={34} />
            </g>
          ) : null}

          {/* your life, one segment per year */}
          {life > 0.001 ? (
            <g opacity={life}>
              <Ring8 x={rx} y={ry} r={lifeR} n={LIFE} spent={age} to={early ? YOU + (LIFE - YOU) * flare : LIFE} sweep={frame / 9} />
              <Core8 x={rx} y={ry} r={lifeR} age={age} alive={1 - 0.65 * burn * (1 - back)} />
            </g>
          ) : null}
          {spark.map((s) => (
            <Burst key={s.at} x={s.x} y={s.y} at={s.at} n={14} speed={13} size={11} life={26} />
          ))}
          {early ? (
            <g opacity={p01(frame, T_NOT + 4, 6) * (1 - p01(frame, T_SPEND + 2, 6))}>
              <path d={`M ${CX + Math.cos(segA) * R * 1.05} ${CY + Math.sin(segA) * R * 1.05} L ${CX + Math.cos(segA) * R * 1.24} ${CY + Math.sin(segA) * R * 1.24}`} stroke="#fff" strokeWidth={5} filter="url(#g7)" />
              <Label7 x={CX + Math.cos(segA) * R * 1.24} y={CY + Math.sin(segA) * R * 1.24 - 18} text="YOU" size={32} />
            </g>
          ) : null}

          {/* today, one segment per hour */}
          {day1 > 0.001 ? <Ring8 x={dx} y={dy} r={dr} n={24} spent={eaten} opacity={day1} sweep={frame / 9} /> : null}
          {day1 > 0.001 && shrink < 0.05
            ? eat.map((t, i) => {
                const u = Math.min(1, Math.max(0, (frame - t) / 9));
                return u <= 0 || u >= 1 ? null : (
                  <path key={t} d={segPath(0, 0, R, R * 0.17, i, 24)} fill="#fff" filter="url(#g7)" transform={`translate(${CX} ${CY}) rotate(${u * u * 150}) scale(${1 + 0.12 * Math.sin(u * 3) - u * u})`} />
                );
              })
            : null}
          <Phone8 id="ph1" x={CX} y={CY} w={178} t={(frame - T_WHY) * 1.5} a={phone1} rot={Math.sin(frame / 5) * 4} scale={(0.4 + 0.6 * phone1) * (1 + 0.09 * gulp)} />
          <Money8 x={CX} y={1452} size={66} text={frame < T_NOTHING - 1 ? `${eaten} ${eaten === 1 ? "HOUR" : "HOURS"}` : "£0 EARNED"} a={eaten ? 1 - p01(frame, T_YEAR - 3, 6) : 0} scale={1 + 0.14 * gulp + 0.4 * tagHit(T_NOTHING)} ghost={frame >= T_NOTHING - 1} />
          <Burst x={CX} y={CY + 130} at={T_NOTHING} n={46} speed={20} size={14} life={26} />

          <Year />
          <Burst x={CX} y={735} at={T_GONE} n={60} speed={16} size={13} life={30} spreadX={760} />

          {/* the billionaire with a year left, and you scrolling */}
          {frame > T_DYING - 8 && frame < T_NOT + 8 ? (
            <g>
              <Ring8 x={BX - 245} y={CY} r={205} n={LIFE} spent={LIFE} />
              <path d={segPath(BX - 245, CY, 205, 35, LIFE - 1, LIFE)} fill="#fff" opacity={flicker} filter="url(#g7)" />
              <Core8 x={BX - 245} y={CY} r={205} age={95} alive={flicker * 0.8} />
              <Label7 x={BX - 245} y={CY + 372} text="1 YEAR LEFT" size={30} />
              {[0, 1, 2, 3, 4, 5].map((i) => {
                const t = frame - (T_PAY + 4 + i * 5);
                const u = Math.min(1, Math.max(0, t / 11));
                const after = Math.max(0, t - 11);
                const born = frame - (T_DYING + 5 + i * 5);
                const o = (i / 6) * Math.PI * 2 + Math.min(frame, T_PAY + 4 + i * 5) / 13;
                const hx = BX - 245 + Math.cos(o) * 292;
                const hy = CY + Math.sin(o) * 292;
                const ty = CY - 150 + i * 62;
                return (
                  <Money8 key={i} x={lerp7(hx, BX + 110, u) - after * 9} y={lerp7(hy, ty, u) - Math.sin(u * Math.PI) * 60 + after * after * 1.3} size={40} text="£10bn" rot={u * 20 * (i % 2 ? 1 : -1) - after * 12} scale={born > 0 ? 1 + 0.5 * Math.exp(-born / 4) : 1} a={born < 0 ? 0 : 1 - p01(after, 12, 10)} />
                );
              })}
              {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
                const t = frame - T_HOURS + 6 - i * 5;
                if (t < 0) return null;
                return (
                  <g key={`h${i}`} opacity={Math.min(1, t / 3) * (1 - p01(t, 16, 9))} transform={`translate(${BX + 245 + (i % 2 ? 165 : -165)} ${CY + 210 - t * 21}) rotate(${Math.sin(i * 5) * 14})`}>
                    <rect x={-54} y={-30} width={108} height={60} rx={12} fill="#000" stroke="#fff" strokeWidth={4} filter="url(#g7)" />
                    <text y={13} textAnchor="middle" fill="#fff" fontFamily={fontFamily} fontWeight={800} fontSize={36}>-1h</text>
                  </g>
                );
              })}
              <Phone8 id="ph2" x={BX + 245} y={CY} w={215} t={(frame - T_DYING) * 1.9} rot={Math.sin(frame / 6) * 3} />
              <Label7 x={BX + 245} y={CY + 290} text="YOU" size={34} />
            </g>
          ) : null}

          {/* not broke */}
          <Money8 x={CX} y={1448} size={72} text="£0" ghost a={between(frame, T_NOT + 2, T_BROKE + 9, 5, 4)} rot={Math.sin(frame) * 2} />
          <Burst x={CX} y={1448} at={T_BROKE + 5} n={34} speed={18} size={13} life={26} spreadX={120} />

          {/* today, priced */}
          {day2 > 0.001 ? (
            <g opacity={day2}>
              <Ring8 x={CX} y={CY} r={R * (1 + 0.1 * tagHit(T_BIL2))} n={24} spent={0} to={Math.round(24 * p01(frame, T_TODAY - 2, 24, (t) => t))} sweep={frame / 9} />
              <Glyph x={CX} y={CY - R * 0.16} r={R * 0.48} />
              <text x={CX} y={CY + R * 0.46} textAnchor="middle" fill="#fff" fontFamily={fontFamily} fontWeight={800} fontSize={R * 0.25}>TODAY</text>
            </g>
          ) : null}

          {/* the offer */}
          <Money8 x={CX} y={1440} size={76} text={frame < 3 || hookRoll >= 1 ? FULL : roll(hookRoll)} a={frame < T_NO ? 1 - 0.45 * between(frame, T_CATCH, T_95 + 8) : 0} scale={1 + 0.22 * tagHit(T_BILLION) + 0.1 * tagHit(T_NOW) + (frame > T_JUST ? 0.006 * (frame - T_JUST) : 0)} rot={frame > T_JUST ? Math.sin(frame * 2.1) * 0.06 * (frame - T_JUST) : 0} />
          <Burst x={CX} y={1440} at={T_NO} n={90} speed={34} size={26} life={38} spreadX={760} />
          <Money8 x={CX} y={1440} size={76} text={endRoll >= 1 ? FULL : roll(endRoll)} a={p01(frame, T_HUN - 6, 4)} scale={1 + 0.3 * tagHit(T_BIL2)} />

          <Shock x={CX} y={CY} at={T_BILLION} from={R} r={900} />
          <Shock x={CX} y={CY} at={T_95 + 4} from={R} r={640} count={1} />
          <Shock x={CX} y={1440} at={T_NO} r={900} />
          <Shock x={PIV.x + ARM} y={PIV.y} at={T_TIME} from={120} r={760} />
          <Shock x={CX} y={CY} at={T_EARLY} from={R} r={1000} count={3} />
          <Shock x={CX} y={CY} at={T_BIL2} from={R} r={1000} count={3} />
        </Cam8>
        <AbsoluteFill style={{ background: "linear-gradient(#000 0%, rgba(0,0,0,0.82) 26%, transparent 36%)", opacity: 0.75 }} />
        <Vignette />
        <AbsoluteFill style={{ backgroundColor: "#fff", opacity: frame >= T_NO ? 0.55 * Math.exp(-(frame - T_NO) / 2.2) : 0 }} />
        <Cap8 data={DATA} />
        <End7 at={T_ANY + 2} text="FOLLOW IF TODAY COUNTS" y={1572} />
      </AbsoluteFill>

      <Audio src={staticFile(VOICE)} volume={0.85} />
      <Sfx at={0} src="whoosh.wav" volume={0.16} />
      {Array.from({ length: 7 }, (_, i) => <Sfx key={`r${i}`} at={4 + i * 3} src="tick.wav" volume={0.1 + i * 0.012} />)}
      <Sfx at={T_BILLION} src="thud.wav" volume={0.3} />
      <Sfx at={T_BILLION + 1} src="coin.wav" volume={0.13} />
      <Sfx at={T_NOW} src="coin.wav" volume={0.09} />
      <Sfx at={T_CATCH - 2} src="drop.wav" volume={0.16} />
      <Sfx at={T_CATCH + 10} src="heartbeat.wav" volume={0.22} />
      {Array.from({ length: 8 }, (_, i) => <Sfx key={`b${i}`} at={T_95 - 8 + i * 3} src="flick.wav" volume={0.13} />)}
      <Sfx at={T_95 + 4} src="sub.wav" volume={0.24} />
      <Sfx at={T_NO - 17} src="rewind.wav" volume={0.2} />
      <Sfx at={T_NO} src="shatter.wav" volume={0.32} />
      <Sfx at={T_SO - 1} src="swish.wav" volume={0.13} />
      <Sfx at={T_DOWN - 4} src="thud.wav" volume={0.2} />
      <Sfx at={T_TIME - 26} src="riser.wav" volume={0.1} />
      <Sfx at={T_TIME} src="slam.wav" volume={0.22} />
      <Sfx at={T_TIME + 3} src="whoosh.wav" volume={0.12} />
      <Sfx at={T_WHY + 1} src="swish.wav" volume={0.13} />
      {eat.map((t) => <Sfx key={`e${t}`} at={t + 2} src="suck.wav" volume={0.2} />)}
      <Sfx at={T_NOTHING} src="shatter.wav" volume={0.14} />
      <Sfx at={T_NOTHING} src="thud.wav" volume={0.22} />
      <Sfx at={T_YEAR - 5} src="swish.wav" volume={0.13} />
      {Array.from({ length: 10 }, (_, i) => <Sfx key={`d${i}`} at={T_76 + i * 3} src="tick.wav" volume={0.12} />)}
      <Sfx at={T_GONE} src="sub.wav" volume={0.26} />
      <Sfx at={T_GONE} src="shatter.wav" volume={0.16} />
      <Sfx at={T_DYING - 4} src="whoosh.wav" volume={0.15} />
      <Sfx at={T_DYING + 10} src="heartbeat.wav" volume={0.22} />
      {[0, 1, 2, 3, 4, 5].map((i) => <Sfx key={`o${i}`} at={T_DYING + 5 + i * 5} src="click.wav" volume={0.14} />)}
      {[0, 1, 2, 3, 4, 5].map((i) => <Sfx key={`m${i}`} at={T_PAY + 15 + i * 5} src="thud.wav" volume={0.12} />)}
      {[0, 1, 2, 3, 4, 5, 6].map((i) => <Sfx key={`s${i}`} at={T_HOURS - 6 + i * 5} src="flick.wav" volume={0.12} />)}
      <Sfx at={T_NOT - 7} src="whoosh.wav" volume={0.14} />
      <Sfx at={T_BROKE + 5} src="shatter.wav" volume={0.14} />
      <Sfx at={T_EARLY - 26} src="riser.wav" volume={0.1} />
      <Sfx at={T_EARLY} src="slam.wav" volume={0.2} />
      <Sfx at={T_EARLY + 1} src="coin.wav" volume={0.1} />
      <Sfx at={T_TODAY - 18} src="rewind.wav" volume={0.13} />
      <Sfx at={T_TODAY} src="thud.wav" volume={0.26} />
      {Array.from({ length: 5 }, (_, i) => <Sfx key={`q${i}`} at={T_HUN - 6 + i * 3} src="tick.wav" volume={0.12} />)}
      <Sfx at={T_BIL2} src="thud.wav" volume={0.3} />
      <Sfx at={T_BIL2} src="coin.wav" volume={0.14} />
      <Sfx at={T_ANY + 1} src="sub.wav" volume={0.24} />
    </VideoShell>
  );
};

export const Trade8Video: React.FC = () => <Main />;
export const TRADE8_DURATION = DATA.totalFrames;
