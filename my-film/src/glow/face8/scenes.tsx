import type React from "react";
import { Audio } from "@remotion/media";
import { AbsoluteFill, staticFile, useCurrentFrame } from "remotion";
import { fontFamily } from "../primitives";
import { serif } from "../kit4";
import { Sfx, VideoShell } from "../shell";
import type { TimelineData } from "../timeline";
import { p01, wordAt } from "../kit3";
import { ease, Vignette } from "../kit5";
import { Backdrop7, Defs7, End7, Glyph, Label7, lerp7 } from "../kit7";
import { Burst, Cam8, Cap8, Money8, Notes, Phone8, Ring8, Shock } from "../kit8";
import tl from "../timelines/face8.json";

/** "The person beating you has your face": the you who started a year ago vs the you who waited. Tonight you choose. Loops. */
export const DATA = tl as unknown as TimelineData;
const VOICE = (tl as { file: string }).file;
const W = (li: number, p?: string, n = 0) => wordAt(DATA, li, p, n);

const T_BEAT = W(0, "beating");
const T_HAS = W(0, "has");
const T_FACE = W(0, "face");
const T_SAME = W(1);
const T_AGE = W(1, "age");
const T_PHONE = W(1, "phone");
const T_BANK = W(1, "broke");
const T_YEAR = W(2);
const T_TOM = W(2, "tomorrow");
const T_YOU = W(3);
const T_SLEEP = W(3, "sleep");
const T_THEY = W(4);
const T_UP = W(4, "up");
const T_NOB = W(5);
const T_CLAP = W(5, "clapped");
const T_BUY = W(5, "bought");
const T_NOTH = W(5, "nothing");
const T_WORK = W(6, "worked");
const T_AND = W(7);
const T_READY = W(7, "ready");
const T_HERE = W(8);
const T_SCARY = W(8, "scary");
const T_A = W(9);
const T_ONE = W(9, "one");
const T_TON = W(10);
const T_CHOOSE = W(10, "choose");
const T_SHOW = W(11);
const T_ANY = W(11, "anyway");
const END = DATA.totalFrames;

const CX = 540;
const CY = 1060;
const LX = 285;
const RX = 775;
const FLOOR = 1246;
const N = 36;
const gbp = (v: number) => `£${Math.round(v).toLocaleString("en-GB")}`;
const RICH = 48200;

/* their year: rolls along the flat part, then takes off */
const GO = T_NOB - 3;
const LIFT = T_WORK - 1;
const travel = (f: number) => {
  const t = Math.max(0, Math.min(f, LIFT) - GO);
  const s = Math.max(0, f - LIFT);
  return {
    dx: 26 * (t - 8 * (1 - Math.exp(-t / 8))) + 300 * (1 - Math.exp(-s / 12)),
    dy: -2700 * (1 - Math.exp(-((s / 13) ** 1.7))) - s * 6,
  };
};

/* which future lights up: quick flips that slow down, then a held breath */
const FLIPS = (() => {
  const out: number[] = [];
  let f = T_ONE - 4;
  let d = 4;
  while (f < T_CHOOSE + 2) {
    out.push(Math.round(f));
    f += d;
    d *= 1.13;
  }
  return out;
})();

const Who: React.FC<{ x: number; y: number; r: number; lit: number; a?: number; rot?: number; sx?: number; sweep?: number; children?: React.ReactNode }> = ({ x, y, r, lit, a = 1, rot = 0, sx = 1, sweep, children }) => (
  <g transform={`translate(${x} ${y}) scale(${sx} 1)`} opacity={a}>
    <g transform={`rotate(${rot})`}>
      <Ring8 x={0} y={0} r={r} n={N} spent={Math.round((1 - lit) * N)} sweep={sweep} />
    </g>
    {children}
  </g>
);

const Main: React.FC = () => {
  const frame = useCurrentFrame();
  const hit = (t: number, k = 5) => (frame >= t ? Math.exp(-(frame - t) / k) : 0);

  /* ---------- phases ---------- */
  const fork = frame >= T_A - 4;
  const toHook = ease(frame, T_ANY + 5, 14); // the last second settles into frame 0
  const even = ease(frame, T_SAME - 7, 12) * (1 - toHook);
  const tr = travel(frame);
  const home = ease(frame, T_AND - 3, 14);
  const ox = fork ? 0 : lerp7(tr.dx, 0, home);
  const oy = fork ? 0 : lerp7(tr.dy, 0, home);
  const whip = home > 0 && home < 1 ? Math.sin(home * Math.PI) * 9 : 0;

  /* ---------- the two rings ---------- */
  const shove = 34 * hit(T_BEAT, 7);
  const forkY = fork ? lerp7(960, CY, toHook) : CY;
  const lx = lerp7(255, LX, even) - shove;
  const lr = lerp7(165, 180, even);
  const rx = lerp7(735, RX, even);
  const rr = lerp7(225, 180, even) * (1 + 0.14 * hit(T_BEAT, 6) + 0.16 * hit(T_FACE) + 0.18 * hit(T_UP) + 0.22 * hit(T_ANY));
  const roll = (tr.dx / 180) * (180 / Math.PI);

  /* the mask comes off: the "?" ring spins like a coin and lands on you */
  const spin = ease(frame, T_HAS - 3, T_FACE - T_HAS + 3) * Math.PI * 3;
  const flipBack = ease(frame, END - 9, 8) * Math.PI;
  const rsx = frame < T_SAME ? Math.cos(spin) : frame > END - 10 ? Math.cos(flipBack) : 1;
  const mask = frame < T_SAME ? Math.floor((spin + Math.PI / 2) / Math.PI) % 2 === 0 && spin < 8.5 : flipBack > Math.PI / 2;

  /* roulette between the two futures */
  const flips = FLIPS.filter((f) => frame >= f).length;
  const held = frame >= T_CHOOSE + 2 && frame < T_SHOW;
  const chosen = p01(frame, T_SHOW + 6, 8);
  const hot = (side: 0 | 1) => {
    if (frame < FLIPS[0]) return 0.55;
    if (frame >= T_SHOW) return side === 1 ? lerp7(0.55, 1, chosen) : lerp7(0.55, 0.4, chosen);
    if (held) return 0.5 + 0.18 * Math.sin(frame / 1.6);
    return flips % 2 === side ? 1 : 0.22;
  };

  /* ---------- left you ---------- */
  const asleep = p01(frame, T_YOU + 6, T_SLEEP - T_YOU);
  const unwind = ease(frame, T_YEAR, 26);
  const waiting = frame >= T_AND - 6 && frame < T_A - 4;
  const lLit = frame < T_SAME - 4 ? 0.14 : frame < T_YEAR ? lerp7(0.14, 1, even) : fork ? lerp7(0.14, 0.14, toHook) : waiting ? 0.12 : Math.max(0, (1 - unwind) + (frame > T_TOM ? 0 : 0) + p01(frame, T_YEAR + 28, 14) * (1 - asleep));
  const rLit = frame < T_YEAR ? 1 : fork ? 1 : frame < GO ? (1 - unwind) + p01(frame, T_YEAR + 28, 14) * (frame > T_THEY - 4 ? 1 : 0.999) : 0.25 + 0.75 * p01(frame, GO, LIFT - GO, (t) => t);
  const lA = fork ? hot(0) : waiting ? 0.9 : frame < T_SAME - 4 ? 0.62 : lerp7(1, 0.4, asleep);
  const days = Math.round(lerp7(1, 365, p01(frame, T_AND + 8, T_READY - T_AND - 6, (t) => t)));

  /* what is inside both rings while they are identical */
  const show = (a: number, b: number) => p01(frame, a, 5) * (1 - p01(frame, b, 4));
  const age = show(T_AGE - 3, T_PHONE - 6);
  const phone = show(T_PHONE - 4, T_BANK - 5);
  const bank = show(T_BANK - 3, T_YEAR - 2);
  const face = 1 - Math.max(age, phone, bank);
  const inner = (id: string) => (
    <>
      <g opacity={face}><Glyph x={0} y={-4} r={92} /></g>
      <g opacity={age} transform={`scale(${1 + 0.5 * hit(T_AGE - 3, 4)})`}>
        <text y={34} textAnchor="middle" fill="#fff" fontFamily={fontFamily} fontWeight={800} fontSize={118}>18</text>
      </g>
      <Phone8 id={id} x={0} y={0} w={112} t={frame * 1.7} a={phone} rot={Math.sin(frame / 4) * 6} scale={1 + 0.5 * hit(T_PHONE - 4, 4)} />
      <Money8 x={0} y={0} size={76} text="£12" a={bank} scale={1 + 0.6 * hit(T_BANK - 3, 4)} rot={Math.sin(frame / 4) * 3} />
    </>
  );
  const eq = Math.max(hit(T_AGE - 3, 6), hit(T_PHONE - 4, 6), hit(T_BANK - 3, 6));

  /* ---------- tags under the rings ---------- */
  const worth = frame < T_SAME - 8 ? RICH + frame * 137 : fork ? (frame < T_SHOW ? RICH : RICH - Math.max(0, END - frame) * 137) : lerp7(RICH + 60 * 137, 12, ease(frame, T_SAME - 8, 14));
  const hookTags = fork ? p01(frame, T_A + 5, 6) : 1 - p01(frame, T_AGE - 6, 5);
  const tagY = forkY + (fork ? lerp7(238, 292, toHook) : 292);

  /* ---------- tonight's you, on the fork ---------- */
  const tok = ease(frame, T_SHOW - 1, T_ANY - T_SHOW + 1);
  const arrive = ease(frame, T_A - 4, 16);
  const NODE = { x: CX, y: 1440 };
  const q = (t: number, side: -1 | 1) => {
    const ex = side < 0 ? LX : RX;
    const u = 1 - t;
    return { x: u * u * NODE.x + 2 * u * t * CX + t * t * ex, y: u * u * NODE.y + 2 * u * t * 1240 + t * t * 960 };
  };
  const tp = q(tok, 1);
  const forkA = fork ? p01(frame, T_A + 4, 8) * (1 - p01(frame, T_ANY + 2, 6)) : 0;

  /* their trail */
  let trail = "";
  if (frame >= GO && !fork) for (let f = GO; f <= Math.min(frame, T_HERE); f += f < LIFT ? 6 : 1) {
    const p = travel(f);
    trail += `${trail ? "L" : "M"} ${(RX + p.dx).toFixed(1)} ${(FLOOR + p.dy).toFixed(1)} `;
  }
  const wins = p01(frame, LIFT, 16, (t) => t);
  const noteO = Math.max(p01(frame, LIFT + 2, 6) * (1 - p01(frame, T_AND - 6, 8)), p01(frame, T_ANY, 6) * (1 - p01(frame, END - 14, 10)));

  return (
    <VideoShell data={DATA} bed="" withMusic={false}>
      <AbsoluteFill>
        <Backdrop7 cy={1060} />
        <Notes t={frame * 1.7 - (frame < T_AND ? Math.max(0, frame - LIFT) * -1.2 : 0)} opacity={noteO} />
        <div style={{ position: "absolute", inset: 0, filter: whip > 0.5 ? `blur(${whip}px)` : undefined }}>
          <Cam8
            keys={[
              { f: 0, x: CX - 10, y: CY + 45, z: 1.1 },
              { f: T_BEAT + 2, x: CX - 10, y: CY + 30, z: 0.94, d: 14 },
              { f: T_HAS, x: 560, y: CY + 30, z: 1.04, d: 24 },
              { f: T_FACE + 1, x: 735, y: CY + 20, z: 1.42, d: 15 },
              { f: T_SAME + 5, x: CX - 8, y: CY, z: 0.98, d: 12 },
              { f: T_BANK, x: CX - 8, y: CY, z: 1.08, d: 50 },
              { f: T_YEAR + 6, x: CX - 8, y: CY - 10, z: 0.94, d: 14 },
              { f: T_TOM + 4, x: CX - 8, y: CY - 40, z: 1.08, d: 30 },
              { f: T_YOU + 10, x: LX + 20, y: CY - 10, z: 1.42, d: 14 },
              { f: T_SLEEP + 8, x: LX + 20, y: CY, z: 1.56, d: 18 },
              { f: T_THEY + 8, x: RX, y: CY, z: 1.3, d: 12 },
              { f: T_UP + 3, x: RX, y: CY, z: 1.12, d: 7 },
              { f: GO + 20, x: RX + 90, y: CY + 30, z: 1.0, d: 20 },
              { f: LIFT - 2, x: RX + 40, y: CY + 30, z: 1.16, d: 34 },
              { f: LIFT + 9, x: RX, y: CY + 30, z: 0.86, d: 10 },
              { f: T_AND + 11, x: LX, y: CY + 30, z: 1.22, d: 14 },
              { f: T_READY, x: LX, y: CY + 30, z: 1.4, d: 30 },
              { f: T_SCARY + 4, x: LX, y: CY - 10, z: 1.9, d: 22 },
              { f: T_A + 12, x: CX - 8, y: 1130, z: 0.96, d: 16 },
              { f: T_TON, x: CX - 8, y: 1130, z: 1.03, d: 40 },
              { f: T_CHOOSE + 4, x: CX - 8, y: 1150, z: 1.1, d: 22 },
              { f: T_ANY, x: 640, y: 1060, z: 1.08, d: 14 },
              { f: END - 1, x: CX - 10, y: CY + 45, z: 1.1, d: 24 },
            ]}
            hits={[[T_BEAT, 0.7], [T_FACE, 1.2], [T_AGE - 3, 0.35], [T_PHONE - 4, 0.35], [T_BANK - 3, 0.6], [T_UP, 1], [T_NOTH, 0.6], [T_WORK, 1.3], [T_READY, 0.5], [T_SCARY, 0.5], [T_ANY, 1.3]]}
          >
            <Defs7 />
            <g transform={`translate(${-ox} ${-oy})`}>
              {/* the long flat part: days going by, nothing happening */}
              {frame >= T_UP - 2 && !fork ? (
                <g opacity={p01(frame, T_UP - 2, 8)}>
                  <rect x={RX - 60} y={FLOOR - 1.5} width={4600} height={3} fill="#fff" fillOpacity={0.4} />
                  {Array.from({ length: 34 }, (_, i) => (
                    <g key={i}>
                      <rect x={RX + i * 130 - 1.5} y={FLOOR} width={3} height={i % 2 ? 18 : 34} fill="#fff" fillOpacity={0.6} />
                      {i % 2 ? null : <Label7 x={RX + i * 130} y={FLOOR + 66} text={`DAY ${i * 10 + 1}`} size={24} />}
                    </g>
                  ))}
                  {Array.from({ length: 13 }, (_, i) => (
                    <g key={`h${i}`} opacity={p01(frame, LIFT - 2, 4)}>
                      <rect x={RX + 1800} y={FLOOR - 230 - i * 230} width={2300} height={3} fill="#fff" fillOpacity={0.22} />
                      <Label7 x={RX + 2470} y={FLOOR - 246 - i * 230} text={`£${(i + 1) * 4}K`} size={30} />
                    </g>
                  ))}
                  {trail ? <path d={trail} fill="none" stroke="#fff" strokeWidth={11} strokeLinecap="round" strokeLinejoin="round" filter={frame < LIFT ? undefined : "url(#g7)"} /> : null}
                </g>
              ) : null}
              {([[T_CLAP, "0 LIKES"], [T_BUY, "0 SALES"], [T_NOTH, "£0"]] as [number, string][]).map(([t, s]) =>
                frame >= t - 3 && frame < T_AND + 2 ? <Money8 key={s} x={RX + travel(t).dx + 330} y={808} size={s === "£0" ? 96 : 62} text={s} ghost scale={1 + 0.5 * hit(t - 3, 4)} rot={Math.sin(frame / 3) * 3} /> : null,
              )}

              {/* you, the one who waited */}
              <Who x={lx} y={forkY} r={lr * (waiting ? 1.12 : 1) * (1 + 0.1 * hit(T_HERE) + 0.12 * hit(T_SCARY + 12))} lit={lLit} a={lA} rot={waiting && frame < T_HERE ? frame * 11 : 0} sweep={frame / 9}>
                {inner("fp1")}
              </Who>
              {frame > T_SLEEP - 14 && frame < T_THEY + 10
                ? [0, 1, 2, 3].map((i) => {
                    const t = (frame - T_SLEEP + 14 - i * 8) / 26;
                    return t <= 0 || t >= 1 ? null : (
                      <text key={i} x={LX + 95 + t * 90 + Math.sin(t * 9 + i) * 14} y={CY - 90 - t * 170} fill="#fff" fillOpacity={1 - t} fontFamily={serif} fontStyle="italic" fontSize={50 + t * 50}>z</text>
                    );
                  })
                : null}
              {waiting ? (
                <g>
                  <Money8 x={LX} y={CY + 285} size={58} text={`DAY ${days}`} scale={1 + 0.3 * hit(T_READY)} a={p01(frame, T_AND, 6) * (1 - p01(frame, T_HERE + 4, 6))} />
                  {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
                    const t = frame - T_AND - 6 - i * 5;
                    return t < 0 ? null : (
                      <Money8 key={i} x={LX + (i % 2 ? 268 : -268)} y={CY + 190 - t * 17} size={34} text="-1 day" ghost rot={Math.sin(i * 5) * 13} a={Math.min(1, t / 3) * (1 - p01(t, 15, 9))} />
                    );
                  })}
                </g>
              ) : null}

              {/* you, the one who started */}
              <g transform={fork ? undefined : `translate(${tr.dx} ${tr.dy})`}>
                <Who x={rx} y={forkY} r={rr} lit={rLit} a={fork ? hot(1) : 1} rot={frame >= GO && !fork ? roll : 0} sx={rsx} sweep={frame / 7}>
                  {mask ? (
                    <text y={72} textAnchor="middle" fill="#fff" fontFamily={fontFamily} fontWeight={800} fontSize={205} filter="url(#g7)" transform={`scale(${rsx < 0 ? -1 : 1} 1)`}>?</text>
                  ) : (
                    <g transform={`scale(${rsx < 0 ? -1 : 1} 1)`}>{inner("fp2")}</g>
                  )}
                </Who>
                {frame >= T_UP && !fork ? <Money8 x={RX} y={CY + 300} size={62} text={frame < LIFT ? `DAY ${Math.max(1, Math.round(1 + (tr.dx / 130) * 10))}` : gbp(RICH * wins)} scale={1 + 0.3 * hit(T_UP) + 0.35 * hit(T_WORK)} /> : null}
              </g>

              {/* identical */}
              <g opacity={Math.min(1, eq * 1.6)} transform={`translate(${(LX + RX) / 2} ${CY}) scale(${1 + 0.5 * eq})`} fill="#fff">
                <rect x={-26} y={-20} width={52} height={12} rx={4} />
                <rect x={-26} y={8} width={52} height={12} rx={4} />
              </g>
              {[LX, RX].map((x, i) => (
                <Money8 key={x} x={x} y={CY - 262 - 5 * Math.sin(frame / 5 + i)} size={54} text="tomorrow." ghost a={p01(frame, T_TOM - 3 + i * 3, 5) * (1 - p01(frame, i ? T_THEY - 6 : T_THEY + 8, 5))} scale={1 + 0.4 * hit(T_TOM - 3 + i * 3, 4)} />
              ))}
              <Label7 x={(LX + RX) / 2} y={CY + 285} text="365 DAYS AGO" size={36} a={p01(frame, T_YEAR + 6, 8) * (1 - p01(frame, T_YOU - 4, 6))} />

              {/* score */}
              <g opacity={hookTags}>
                <Money8 x={lx} y={tagY} size={56} text="£12" ghost a={fork ? hot(0) : 1} />
                <Money8 x={rx} y={tagY} size={60} text={gbp(worth)} a={fork ? hot(1) : 1} scale={1 + 0.2 * hit(T_BEAT) + 0.25 * hit(T_ANY)} />
              </g>
              <Label7 x={lx} y={CY + 372} text="YOU" size={34} a={frame < T_SAME ? 1 - p01(frame, T_SAME - 6, 5) : toHook} />
              <Label7 x={rx} y={CY + 372} text="ALSO YOU" size={34} a={p01(frame, T_FACE, 5) * (1 - p01(frame, T_SAME - 6, 5))} />

              {/* the fork */}
              {forkA > 0.001 ? (
                <g opacity={forkA}>
                  {([-1, 1] as const).map((s) => (
                    <path key={s} d={`M ${NODE.x} ${NODE.y - 60} Q ${CX} 1240 ${s < 0 ? LX + 130 : RX - 130} 1100`} fill="none" stroke="#fff" strokeWidth={7} strokeLinecap="round" strokeDasharray="20 18" strokeDashoffset={-frame * 5} opacity={hot(s < 0 ? 0 : 1)} filter="url(#g7)" />
                  ))}
                  <Label7 x={NODE.x} y={NODE.y + 134} text="YOU, TONIGHT" size={30} a={1 - tok} />
                </g>
              ) : null}
              {fork && frame < T_ANY + 1 ? (
                <g transform={`translate(${lerp7(lerp7(LX, NODE.x, arrive), tp.x, tok > 0 ? 1 : 0)} ${lerp7(lerp7(CY, NODE.y, arrive), tp.y, tok > 0 ? 1 : 0)})`}>
                  <circle r={74} fill="#000" stroke="#fff" strokeWidth={5} filter="url(#g7)" />
                  <Glyph x={0} y={0} r={62} />
                  <circle r={74 + 40 * ((frame % 14) / 14)} fill="none" stroke="#fff" strokeWidth={3} strokeOpacity={0.7 * (1 - (frame % 14) / 14)} />
                </g>
              ) : null}

              <Shock x={LX} y={CY} at={T_HERE} from={200} r={520} />
              <Shock x={LX} y={CY} at={T_SCARY + 12} from={200} r={620} />
              {([[T_AGE - 3, "SAME AGE"], [T_PHONE - 4, "SAME PHONE"], [T_BANK - 3, "SAME £12"]] as [number, string][]).map(([t, s], i) => (
                <Money8 key={s} x={(LX + RX) / 2 + (i - 1) * 318} y={CY + 290} size={38} text={s} ghost a={show(t, T_YEAR - 2)} scale={1 + 0.4 * hit(t, 4)} />
              ))}
              <Shock x={LX} y={CY} at={T_BEAT} from={120} r={420} count={1} />
              <Shock x={735} y={CY} at={T_FACE} from={190} r={900} count={3} />
              <Burst x={735} y={CY} at={T_FACE} n={60} speed={30} size={16} />
              <Shock x={RX} y={CY} at={T_UP} from={180} r={760} />
              <Burst x={RX} y={CY + 150} at={T_UP} n={40} speed={22} size={14} />
              <Burst x={RX + travel(LIFT).dx} y={FLOOR} at={LIFT} n={90} speed={38} size={20} />
              <Shock x={RX + travel(LIFT).dx} y={FLOOR} at={LIFT} r={900} count={3} />
              <Shock x={RX} y={960} at={T_ANY} from={180} r={1000} count={3} />
              <Burst x={RX} y={960} at={T_ANY} n={80} speed={34} size={18} />
            </g>
          </Cam8>
        </div>
        <AbsoluteFill style={{ background: "linear-gradient(#000 0%, rgba(0,0,0,0.82) 26%, transparent 36%)", opacity: 0.75 }} />
        <Vignette />
        <AbsoluteFill style={{ backgroundColor: "#fff", opacity: 0.25 * hit(T_FACE, 2.2) }} />
        <Cap8 data={DATA} hook={1.22} />
        <End7 at={T_ANY + 3} text="FOLLOW IF YOU'RE STARTING TONIGHT" y={1572} />
      </AbsoluteFill>

      <Audio src={staticFile(VOICE)} volume={0.85} />
      <Sfx at={0} src="whoosh.wav" volume={0.16} />
      <Sfx at={T_BEAT} src="thud.wav" volume={0.28} />
      <Sfx at={T_BEAT + 12} src="coin.wav" volume={0.09} />
      {[0, 1, 2, 3, 4].map((i) => <Sfx key={`s${i}`} at={T_HAS - 2 + i * 3} src="flick.wav" volume={0.14} />)}
      <Sfx at={T_FACE} src="slam.wav" volume={0.22} />
      <Sfx at={T_FACE + 1} src="shatter.wav" volume={0.14} />
      <Sfx at={T_SAME - 9} src="swish.wav" volume={0.14} />
      <Sfx at={T_AGE - 3} src="pop.wav" volume={0.18} />
      <Sfx at={T_PHONE - 4} src="pop.wav" volume={0.18} />
      <Sfx at={T_BANK - 3} src="thud.wav" volume={0.24} />
      <Sfx at={T_YEAR - 2} src="rewind.wav" volume={0.18} />
      <Sfx at={T_TOM - 3} src="pop.wav" volume={0.17} />
      <Sfx at={T_TOM} src="pop.wav" volume={0.14} />
      <Sfx at={T_YOU - 3} src="swish.wav" volume={0.12} />
      <Sfx at={T_SLEEP} src="drop.wav" volume={0.16} />
      <Sfx at={T_THEY - 3} src="whoosh.wav" volume={0.14} />
      <Sfx at={T_UP} src="slam.wav" volume={0.2} />
      {Array.from({ length: 16 }, (_, i) => <Sfx key={`d${i}`} at={GO + 8 + i * 6} src="tick.wav" volume={0.11} />)}
      <Sfx at={T_CLAP - 3} src="click.wav" volume={0.2} />
      <Sfx at={T_BUY - 3} src="click.wav" volume={0.2} />
      <Sfx at={T_NOTH - 2} src="thud.wav" volume={0.24} />
      <Sfx at={T_WORK - 28} src="riser.wav" volume={0.13} />
      <Sfx at={T_WORK} src="slam.wav" volume={0.22} />
      <Sfx at={T_WORK + 2} src="coin.wav" volume={0.14} />
      <Sfx at={T_WORK + 6} src="whoosh.wav" volume={0.13} />
      <Sfx at={T_AND - 4} src="rewind.wav" volume={0.15} />
      {Array.from({ length: 8 }, (_, i) => <Sfx key={`w${i}`} at={T_AND + 7 + i * 5} src="flick.wav" volume={0.11} />)}
      <Sfx at={T_READY} src="drop.wav" volume={0.16} />
      <Sfx at={T_HERE - 2} src="heartbeat.wav" volume={0.26} />
      <Sfx at={T_SCARY + 12} src="heartbeat.wav" volume={0.26} />
      <Sfx at={T_A - 5} src="whoosh.wav" volume={0.15} />
      {FLIPS.map((f) => <Sfx key={`f${f}`} at={f} src="tick.wav" volume={0.15} />)}
      <Sfx at={T_CHOOSE + 2} src="sub.wav" volume={0.2} />
      <Sfx at={T_SHOW - 4} src="swish.wav" volume={0.16} />
      <Sfx at={T_ANY} src="slam.wav" volume={0.22} />
      <Sfx at={T_ANY + 1} src="coin.wav" volume={0.13} />
    </VideoShell>
  );
};

export const Face8Video: React.FC = () => <Main />;
export const FACE8_DURATION = DATA.totalFrames;
