import type React from "react";
import { Easing, interpolate, useCurrentFrame } from "remotion";
import { Caption, Figure, Ground, GROUND, Headline, Lifter, Pill, prog, SceneFrame, Stage } from "../primitives";
import { Sfx, Voice } from "../shell";
import type { TimelineData } from "../timeline";
import { beatsOf, big, clamp, COMPACT, Flash, makeOutro, scaleAt, shake } from "../kit";
import tl from "../timelines/consistency.json";

/** "Consistency beats intensity." Voice + SFX only. 7 days for 3 weeks (21) vs 3 days x 52 weeks (156). */
export const DATA = tl as TimelineData;
const B = (s: string) => beatsOf(DATA, s);

const LX = 800; // all in
const RX = 1120; // steady

const Divider: React.FC<{ opacity?: number }> = ({ opacity = 1 }) => (
  <rect x={958} y={470} width={4} height={GROUND - 470} fill="#fff" opacity={0.22 * opacity} />
);

const Counter: React.FC<{ x: number; n: number; label?: string; opacity?: number; pop?: number }> = ({ x, n, label = "SESSIONS", opacity = 1, pop = 1 }) => (
  <div style={{ position: "absolute", inset: 0, opacity }}>
    <Caption text={label} x={x} y={415} opacity={0.8} size={18} />
    <div style={{ ...big, left: x, top: 480, fontSize: 84, scale: pop }}>{n}</div>
  </div>
);

const Energy: React.FC<{ x: number; v: number; opacity?: number }> = ({ x, v, opacity = 1 }) => (
  <div style={{ position: "absolute", left: x - 100, top: 545, width: 200, opacity }}>
    <div style={{ fontFamily: "Montserrat", fontWeight: 700, fontSize: 16, letterSpacing: "0.18em", color: "rgba(255,255,255,0.8)", marginBottom: 6 }}>ENERGY</div>
    <div style={{ height: 16, borderRadius: 8, border: "2px solid rgba(255,255,255,0.6)", overflow: "hidden" }}>
      <div style={{ height: "100%", width: `${Math.max(0, v) * 100}%`, background: "#fff", boxShadow: "0 0 12px rgba(255,255,255,0.9)" }} />
    </div>
  </div>
);

/* 1. HOOK ------------------------------------------------------------- */
const Hook: React.FC = () => {
  const frame = useCurrentFrame();
  const [l0, l1] = B("hook");
  const inL = interpolate(frame, [1, 7], [0, 1], { ...clamp, easing: Easing.out(Easing.back(2)) });
  const inR = interpolate(frame, [5, 11], [0, 1], { ...clamp, easing: Easing.out(Easing.back(2)) });
  const ask = prog(frame, l1.s + l1.d * 0.5, 6);
  return (
    <SceneFrame
      focus={COMPACT}
      header={
        <>
          <Headline text="SAME DAY. SAME GYM." start={l0.s} y={250} size={116} highlight={["SAME"]} out={l1.s - 4} stagger={5} />
          <Headline text="ONLY ONE MAKES IT" start={l1.s} y={250} size={120} highlight={["ONE"]} stagger={5} />
        </>
      }
    >
      <Stage>
        <Ground opacity={0.5} />
        <Divider opacity={prog(frame, 12, 8)} />
        <g transform={scaleAt(LX, GROUND, inL)}>
          <Figure x={LX} size={1.15} />
        </g>
        <g transform={scaleAt(RX, GROUND, inR)}>
          <Figure x={RX} size={1.15} />
        </g>
      </Stage>
      <div style={{ ...big, left: 960, top: 430, fontSize: 66, opacity: prog(frame, 8, 6) * (1 - ask) }}>DAY 1</div>
      <Pill text="WHO MAKES IT?" x={960} y={440} appear={ask} variant="solid" size={30} />
      <Pill text="PERSON 1" x={LX} y={880} appear={prog(frame, 14, 6)} size={20} />
      <Pill text="PERSON 2" x={RX} y={880} appear={prog(frame, 18, 6)} size={20} />
      <Voice data={DATA} scene="hook" />
      <Sfx at={1} src="slam.wav" volume={0.35} />
      <Sfx at={5} src="pop.wav" volume={0.4} />
      <Sfx at={l1.s + l1.d * 0.5} src="impact.wav" volume={0.35} />
    </SceneFrame>
  );
};

/* 2. ALL IN ------------------------------------------------------------ */
const AllIn: React.FC = () => {
  const frame = useCurrentFrame();
  const [l0, l1] = B("a");
  const dur = DATA.sceneDurations.a;
  const n = Math.round(interpolate(frame, [4, dur], [0, 14], clamp));
  const energy = interpolate(frame, [10, dur], [1, 0.3], clamp);
  const items = [
    { text: "7 DAYS A WEEK", at: l0.s + l0.d * 0.6, y: 470 },
    { text: "2 HOUR SESSIONS", at: l1.s + 2, y: 540 },
    { text: "NO REST", at: l1.s + l1.d * 0.6, y: 610 },
  ];
  const ticks: number[] = [];
  for (let k = 1; k <= 14; k++) ticks.push(4 + (k / 14) * (dur - 4));
  return (
    <SceneFrame
      focus={COMPACT}
      header={
        <>
          <Headline text="ONE GOES ALL IN" start={l0.s} y={250} size={120} highlight={["ALL"]} out={l1.s - 4} stagger={5} />
          <Headline text="2 HOUR SESSIONS. NO REST." start={l1.s} y={250} size={100} highlight={["NO"]} stagger={4} />
        </>
      }
    >
      <Stage>
        <Ground opacity={0.5} />
        <Divider />
        <Lifter x={LX} size={1.0} press={0.5 - 0.5 * Math.cos(frame / 3)} />
        <Figure x={RX} size={1.15} opacity={0.3} />
      </Stage>
      <Counter x={LX} n={n} />
      <Energy x={LX} v={energy} />
      {items.map((it) => (
        <Pill key={it.text} text={it.text} x={RX} y={it.y} appear={prog(frame, it.at, 6)} size={20} variant={it.text === "NO REST" ? "solid" : "outline"} />
      ))}
      <Pill text="ALL IN" x={LX} y={880} appear={1} variant="solid" size={20} />
      <Voice data={DATA} scene="a" />
      {ticks.map((f) => (
        <Sfx key={f} at={f} src="tick.wav" volume={0.3} />
      ))}
      {items.map((it) => (
        <Sfx key={it.text} at={it.at} src="pop.wav" volume={0.42} />
      ))}
    </SceneFrame>
  );
};

/* 3. CRASH ------------------------------------------------------------- */
const Crash: React.FC = () => {
  const frame = useCurrentFrame();
  const [l0, l1] = B("crash");
  const burnAt = l0.s + l0.d * 0.6;
  const quitAt = l1.s + 4;
  const n = Math.round(interpolate(frame, [0, burnAt], [14, 21], clamp));
  const energy = interpolate(frame, [0, burnAt], [0.3, 0], clamp);
  const fall = interpolate(frame, [quitAt, quitAt + 10], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });
  const sh = shake(frame, quitAt + 10, 12);
  const pressing = frame < burnAt;
  return (
    <SceneFrame
      focus={COMPACT}
      header={
        <>
          <Headline text="WEEK 3. BURNT OUT." start={l0.s} y={250} size={116} highlight={["BURNT"]} out={l1.s - 4} stagger={5} />
          <Headline text="AND QUITS." start={l1.s} y={250} size={150} highlight={["QUITS."]} stagger={5} />
        </>
      }
    >
      <div style={{ position: "absolute", inset: 0, translate: `${sh.x}px ${sh.y}px` }}>
        <Stage>
          <Ground opacity={0.5} />
          <Divider />
          <g transform={`rotate(${-fall * 85} ${LX - 34} ${GROUND})`} opacity={1 - 0.5 * fall}>
            {pressing ? (
              <Lifter x={LX} size={1.0} press={0.5 - 0.5 * Math.cos(frame / 2.5)} />
            ) : (
              <Figure x={LX} size={1.0} />
            )}
          </g>
          <Figure x={RX} size={1.15} opacity={0.3} />
        </Stage>
        <Counter x={LX} n={n} pop={frame >= burnAt ? 1 + 0.25 * Math.exp(-(frame - burnAt) / 4) : 1} />
        <Energy x={LX} v={energy} />
        <Pill text="BURNT OUT" x={RX} y={500} appear={prog(frame, burnAt, 6)} size={22} />
        <Pill text="QUIT" x={LX} y={880} appear={prog(frame, quitAt + 10, 6)} variant="solid" size={24} />
      </div>
      <Voice data={DATA} scene="crash" />
      {[4, 10, 16, 21, 26].map((f) => (
        <Sfx key={f} at={f} src="tick.wav" volume={0.3} />
      ))}
      <Sfx at={burnAt} src="impact.wav" volume={0.35} />
      <Sfx at={quitAt + 10} src="drop.wav" volume={0.5} />
    </SceneFrame>
  );
};

/* 4. STEADY ------------------------------------------------------------ */
const Steady: React.FC = () => {
  const frame = useCurrentFrame();
  const [l0, l1] = B("b");
  const dur = DATA.sceneDurations.b;
  const week = Math.max(1, Math.round(interpolate(frame, [4, dur], [1, 12], clamp)));
  const items = [
    { text: "3 DAYS A WEEK", at: l0.s + l0.d * 0.62, y: 470 },
    { text: "NOTHING CRAZY", at: l1.s + 2, y: 540 },
    { text: "EVERY WEEK", at: l1.s + l1.d * 0.55, y: 610 },
  ];
  const weekTicks: number[] = [];
  for (let k = 2; k <= 12; k++) weekTicks.push(4 + ((k - 1) / 11) * (dur - 4));
  return (
    <SceneFrame
      focus={COMPACT}
      header={
        <>
          <Headline text="THE OTHER GOES STEADY" start={l0.s} y={250} size={110} highlight={["STEADY"]} out={l1.s - 4} stagger={5} />
          <Headline text="NOTHING CRAZY. EVERY WEEK." start={l1.s} y={250} size={100} highlight={["EVERY"]} stagger={4} />
        </>
      }
    >
      <Stage>
        <Ground opacity={0.5} />
        <Divider />
        <g transform={`rotate(-85 ${LX - 34} ${GROUND})`} opacity={0.35}>
          <Figure x={LX} size={1.0} />
        </g>
        <Lifter x={RX} size={1.0} press={0.5 - 0.5 * Math.cos(frame / 8)} />
      </Stage>
      <Counter x={RX} n={week * 3} />
      <Caption text={`WEEK ${week}`} x={RX} y={560} opacity={1} size={24} color="#fff" />
      {items.map((it) => (
        <Pill key={it.text} text={it.text} x={LX} y={it.y} appear={prog(frame, it.at, 6)} size={20} variant={it.text === "EVERY WEEK" ? "solid" : "outline"} />
      ))}
      <Pill text="STEADY" x={RX} y={880} appear={1} variant="solid" size={20} />
      <Pill text="QUIT" x={LX} y={880} appear={1} size={20} />
      <Voice data={DATA} scene="b" />
      {weekTicks.map((f) => (
        <Sfx key={f} at={f} src="tick.wav" volume={0.32} />
      ))}
      {items.map((it) => (
        <Sfx key={it.text} at={it.at} src="pop.wav" volume={0.42} />
      ))}
    </SceneFrame>
  );
};

/* 5. PEAK: a year later, 21 vs 156 ------------------------------------- */
const COLW = 150;
const MAXH = 330;
const Year: React.FC = () => {
  const frame = useCurrentFrame();
  const [l0, l1, l2] = B("year");
  const week = Math.round(interpolate(frame, [0, l1.s], [12, 52], { ...clamp, easing: Easing.in(Easing.quad) }));
  const leftAt = l1.s + l1.d * 0.35;
  const slamAt = Math.round(l2.s + l2.d * 0.2);
  const lh = interpolate(frame, [leftAt, leftAt + 10], [0, (21 / 156) * MAXH], { ...clamp, easing: Easing.out(Easing.cubic) });
  const rh = interpolate(frame, [slamAt - 4, slamAt + 2], [0, MAXH], { ...clamp, easing: Easing.in(Easing.quad) });
  const rn = Math.round((rh / MAXH) * 156);
  const sh = shake(frame, slamAt, 24);
  const pop = frame >= slamAt ? 1 + 0.3 * Math.exp(-(frame - slamAt) / 4) : 1;
  return (
    <SceneFrame
      focus={COMPACT}
      header={
        <>
          <Headline text="ONE YEAR LATER" start={l0.s} y={250} size={120} highlight={["YEAR"]} out={l1.s - 4} stagger={4} />
          <Headline text="ALL IN: 21 SESSIONS" start={l1.s} y={250} size={110} highlight={["21"]} out={l2.s - 4} stagger={4} />
          <Headline text="STEADY: 156" start={l2.s} y={250} size={150} highlight={["156"]} stagger={5} />
          <Flash frame={frame} at={slamAt} />
        </>
      }
    >
      <div style={{ position: "absolute", inset: 0, translate: `${sh.x}px ${sh.y}px` }}>
        <Stage>
          <Ground opacity={0.6} />
          <rect x={LX - COLW / 2} y={GROUND - lh} width={COLW} height={Math.max(1, lh)} rx={10} fill="#fff" opacity={0.55} />
          <g filter="url(#glow)">
            <rect x={RX - COLW / 2} y={GROUND - rh} width={COLW} height={Math.max(1, rh)} rx={10} fill="#fff" />
          </g>
        </Stage>
        <div style={{ ...big, left: 960, top: 420, fontSize: 56, opacity: 1 - prog(frame, leftAt - 4, 6) }}>WEEK {week}</div>
        <div style={{ ...big, left: LX, top: GROUND - lh - 50, fontSize: 70, opacity: prog(frame, leftAt, 6) }}>21</div>
        <div style={{ ...big, left: RX, top: GROUND - rh - 50, fontSize: 90, opacity: frame >= slamAt - 4 ? 1 : 0, scale: pop }}>{rn}</div>
        <Pill text="ALL IN" x={LX} y={880} appear={1} size={20} />
        <Pill text="STEADY" x={RX} y={880} appear={1} variant="solid" size={20} />
      </div>
      <Voice data={DATA} scene="year" />
      {[0, 6, 11, 15, 19, 22, 25, 28, 30, 32].map((f) => (
        <Sfx key={f} at={f} src="tick.wav" volume={0.3} />
      ))}
      <Sfx at={leftAt} src="pop.wav" volume={0.45} />
      <Sfx at={slamAt - 44} src="riser.wav" volume={0.4} />
      <Sfx at={slamAt} src="slam.wav" volume={0.55} />
      <Sfx at={slamAt} src="impact.wav" volume={0.3} />
    </SceneFrame>
  );
};

export const SCENES = {
  hook: Hook,
  a: AllIn,
  crash: Crash,
  b: Steady,
  year: Year,
  outro: makeOutro(DATA, "CONSISTENCY BEATS INTENSITY.", ["CONSISTENCY"], 92),
};
