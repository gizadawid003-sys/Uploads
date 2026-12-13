import type React from "react";
import { Easing, interpolate, useCurrentFrame } from "remotion";
import { Caption, Figure, Ground, GROUND, Headline, Lifter, Pill, prog, SceneFrame, Spotlight, Stage } from "../primitives";
import { Sfx, Voice } from "../shell";
import type { TimelineData } from "../timeline";
import { beatsOf, big, clamp, COMPACT, Dark, Flash, makeOutro, scaleAt, shake } from "../kit";
import tl from "../timelines/compound.json";

/** "1% better every day is 37 times better in a year." Voice + SFX only. */
export const DATA = tl as TimelineData;
const B = (s: string) => beatsOf(DATA, s);

/* ---------------- chart ---------------- */
const CX0 = 690;
const CX1 = 1230;
const CTOP = 470;
const CBOT = 820;
const better = (d: number) => 1.01 ** d;
const worse = (d: number) => 0.99 ** d;

type ChartProps = { days: number; vmin: number; vmax: number; worseDays?: number; worseOn?: number };
const yOf = (v: number, vmin: number, vmax: number) =>
  Math.max(CTOP - 30, Math.min(CBOT + 10, CBOT - ((v - vmin) / (vmax - vmin)) * (CBOT - CTOP)));

const path = (f: (d: number) => number, days: number, span: number, vmin: number, vmax: number) => {
  const pts: string[] = [];
  const n = 90;
  for (let i = 0; i <= n; i++) {
    const d = (days * i) / n;
    pts.push(`${(CX0 + (d / span) * (CX1 - CX0)).toFixed(1)},${yOf(f(d), vmin, vmax).toFixed(1)}`);
  }
  return pts.join(" ");
};

const Chart: React.FC<ChartProps & { span: number }> = ({ days, span, vmin, vmax, worseDays = 0, worseOn = 0 }) => {
  const baseY = yOf(1, vmin, vmax);
  return (
    <g>
      {/* axes: rects (a 0-height line would vanish under the glow filter) */}
      <rect x={CX0 - 2} y={CTOP - 30} width={4} height={CBOT - CTOP + 32} fill="#fff" opacity={0.35} />
      <rect x={CX0} y={CBOT} width={CX1 - CX0} height={4} fill="#fff" opacity={0.35} />
      <line x1={CX0} x2={CX1} y1={baseY} y2={baseY} stroke="#fff" strokeOpacity={0.25} strokeWidth={2} strokeDasharray="8 10" />
      <g filter="url(#glow)">
        <rect x={CX0} y={CTOP - 30} width={CX1 - CX0} height={CBOT - CTOP + 30} fill="none" />
        <polyline points={path(better, days, span, vmin, vmax)} fill="none" stroke="#fff" strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" />
        <circle cx={CX0 + (days / span) * (CX1 - CX0)} cy={yOf(better(days), vmin, vmax)} r={13} fill="#fff" />
      </g>
      {worseDays > 0 ? (
        <g opacity={worseOn}>
          <polyline
            points={path(worse, worseDays, span, vmin, vmax)}
            fill="none"
            stroke="#fff"
            strokeOpacity={0.75}
            strokeWidth={7}
            strokeDasharray="14 12"
            strokeLinecap="round"
          />
          <circle cx={CX0 + (worseDays / span) * (CX1 - CX0)} cy={yOf(worse(worseDays), vmin, vmax)} r={10} fill="#fff" opacity={0.8} />
        </g>
      ) : null}
    </g>
  );
};

/** One chip at a time: each pops in at `at`, the previous one fades. */
const Chips: React.FC<{ items: { text: string; at: number }[]; y: number; solid?: boolean }> = ({ items, y, solid }) => {
  const frame = useCurrentFrame();
  return (
    <>
      {items.map((c, i) => {
        const next = items[i + 1]?.at ?? 1e9;
        const a = prog(frame, c.at, 6) * (1 - prog(frame, next - 2, 4));
        return <Pill key={c.text} text={c.text} x={960} y={y} appear={a} size={26} variant={solid ? "solid" : "outline"} />;
      })}
    </>
  );
};

/* 1. HOOK ------------------------------------------------------------- */
const Hook: React.FC = () => {
  const frame = useCurrentFrame();
  const [l0, l1] = B("hook");
  const slam = interpolate(frame, [1, 7], [2.4, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const sh = shake(frame, 7, 10);
  const shrink = interpolate(frame, [l1.s, l1.s + 10], [1, 0.62], { ...clamp, easing: Easing.out(Easing.cubic) });
  return (
    <SceneFrame
      focus={COMPACT}
      header={
        <>
          <Headline text="1% BETTER EVERY DAY" start={l0.s} y={250} size={112} highlight={["BETTER"]} out={l1.s - 4} stagger={4} />
          <Headline text="SOUNDS LIKE NOTHING?" start={l1.s} y={250} size={112} highlight={["NOTHING?"]} stagger={5} />
        </>
      }
    >
      <div style={{ position: "absolute", inset: 0, translate: `${sh.x}px ${sh.y}px` }}>
        <div style={{ ...big, left: 960, top: 540, fontSize: 260, scale: slam * shrink, opacity: Math.min(1, frame / 3) }}>1%</div>
        <Caption text="PER DAY" x={960} y={690} opacity={prog(frame, 10, 6) * (1 - prog(frame, l1.s, 6))} size={30} color="#fff" />
      </div>
      <Pill text="WHAT DOES IT BECOME?" x={960} y={690} appear={prog(frame, l1.s + l1.d * 0.6, 6)} variant="solid" size={28} />
      <Voice data={DATA} scene="hook" />
      <Sfx at={1} src="slam.wav" volume={0.45} />
      <Sfx at={l1.s + l1.d * 0.6} src="pop.wav" volume={0.45} />
      <Sfx at={l1.s} src="whoosh.wav" volume={0.3} />
    </SceneFrame>
  );
};

/* 2. DAILY: tiny wins, line creeps up ---------------------------------- */
const Daily: React.FC = () => {
  const frame = useCurrentFrame();
  const [l0, l1] = B("daily");
  const dur = DATA.sceneDurations.daily;
  const days = interpolate(frame, [4, dur], [0, 30], clamp);
  const chips = [
    { text: "+1 REP", at: l0.s + 2 },
    { text: "+1 GLASS OF WATER", at: l0.s + l0.d * 0.5 },
    { text: "BED 10 MIN EARLIER", at: l1.s + 2 },
  ];
  return (
    <SceneFrame
      focus={COMPACT}
      header={
        <>
          <Headline text="ONE EXTRA REP. ONE MORE GLASS." start={l0.s} y={250} size={88} highlight={["REP."]} out={l1.s - 4} stagger={3} />
          <Headline text="10 MINUTES EARLIER TO BED" start={l1.s} y={250} size={96} highlight={["EARLIER"]} stagger={4} />
        </>
      }
    >
      <Stage>
        <Chart days={days} span={30} vmin={0.9} vmax={1.45} />
      </Stage>
      <Chips items={chips} y={380} />
      <Caption text={`DAY ${Math.max(1, Math.round(days))}`} x={CX0 + 10} y={865} align="left" opacity={1} size={26} color="#fff" />
      <Caption text="+1%" x={CX1} y={865} align="right" opacity={prog(frame, 20, 6)} size={26} />
      <Voice data={DATA} scene="daily" />
      {chips.map((c) => (
        <Sfx key={c.text} at={c.at} src="pop.wav" volume={0.45} />
      ))}
    </SceneFrame>
  );
};

/* 3. WORSE: flip it --------------------------------------------------- */
const Worse: React.FC = () => {
  const frame = useCurrentFrame();
  const [l0, l1] = B("worse");
  const dur = DATA.sceneDurations.worse;
  const wd = interpolate(frame, [l0.s + 6, dur - 6], [0, 30], clamp);
  const chips = [
    { text: "-1%", at: l0.s + l0.d * 0.55 },
    { text: "MISSED WORKOUT", at: l1.s + 2 },
    { text: "ONE MORE SCROLL", at: l1.s + l1.d * 0.55 },
  ];
  return (
    <SceneFrame
      focus={COMPACT}
      header={
        <>
          <Headline text="NOW FLIP IT: 1% WORSE" start={l0.s} y={250} size={104} highlight={["WORSE"]} out={l1.s - 4} stagger={4} />
          <Headline text="ONE MISSED WORKOUT. ONE MORE SCROLL." start={l1.s} y={250} size={84} highlight={["SCROLL."]} stagger={3} />
        </>
      }
    >
      <Stage>
        <Chart days={30} span={30} vmin={0.55} vmax={1.45} worseDays={Math.max(0.01, wd)} worseOn={prog(frame, l0.s + 4, 6)} />
      </Stage>
      <Chips items={chips} y={380} />
      <Caption text="BETTER" x={CX1 - 20} y={yOf(better(30), 0.55, 1.45) - 40} align="right" opacity={1} size={24} color="#fff" />
      <Caption text="WORSE" x={CX1 - 20} y={yOf(worse(30), 0.55, 1.45) + 42} align="right" opacity={prog(frame, dur - 20, 6)} size={24} />
      <Voice data={DATA} scene="worse" />
      {chips.map((c) => (
        <Sfx key={c.text} at={c.at} src="pop.wav" volume={0.45} />
      ))}
      <Sfx at={l0.s} src="drop.wav" volume={0.35} />
    </SceneFrame>
  );
};

/* 4. PEAK: give it a year --------------------------------------------- */
const Year: React.FC = () => {
  const frame = useCurrentFrame();
  const [l0, l1, l2] = B("year");
  const slamAt = l1.s;
  const days = interpolate(frame, [l0.s, slamAt], [30, 365], { ...clamp, easing: Easing.in(Easing.cubic) });
  const vmin = interpolate(days, [30, 150], [0.55, 0], clamp);
  const vmax = Math.max(1.45, better(days) * 1.05);
  const sh = shake(frame, slamAt, 24);
  const numPop = frame >= slamAt ? interpolate(frame, [slamAt, slamAt + 7], [1.8, 1], { ...clamp, easing: Easing.out(Easing.back(2)) }) : 0;
  const worseAt = l2.s + 4;
  return (
    <SceneFrame
      focus={COMPACT}
      header={
        <>
          <Dark amount={frame < slamAt ? 0.35 : 0} />
          <Headline text="NOW GIVE IT A YEAR" start={l0.s} y={250} size={112} highlight={["YEAR"]} out={slamAt - 3} stagger={4} />
          <Headline text="37× BETTER" start={slamAt} y={250} size={160} highlight={["37"]} out={l2.s - 4} stagger={3} />
          <Headline text="WORSE? ALMOST NOTHING LEFT" start={l2.s} y={250} size={92} highlight={["NOTHING"]} stagger={4} />
          <Flash frame={frame} at={slamAt} />
        </>
      }
    >
      <div style={{ position: "absolute", inset: 0, translate: `${sh.x}px ${sh.y}px` }}>
        <Stage>
          <Chart days={days} span={days} vmin={vmin} vmax={vmax} worseDays={days} worseOn={1} />
        </Stage>
        <Caption text={`DAY ${Math.round(days)}`} x={CX0 + 10} y={865} align="left" opacity={1} size={28} color="#fff" />
        <div style={{ ...big, left: 900, top: 560, fontSize: 104, scale: numPop, opacity: numPop > 0 ? 1 : 0 }}>×37.8</div>
        <Pill text="×0.03" x={CX1 - 100} y={CBOT - 50} appear={prog(frame, worseAt, 6)} size={28} />
      </div>
      <Voice data={DATA} scene="year" />
      <Sfx at={slamAt - 44} src="riser.wav" volume={0.4} />
      <Sfx at={slamAt} src="slam.wav" volume={0.55} />
      <Sfx at={slamAt} src="impact.wav" volume={0.3} />
      <Sfx at={worseAt} src="drop.wav" volume={0.45} />
    </SceneFrame>
  );
};

/* 5. ANSWER: day 1 vs day 365 ----------------------------------------- */
const Answer: React.FC = () => {
  const frame = useCurrentFrame();
  const [l0, l1] = B("answer");
  const grow = interpolate(frame, [l1.s, l1.s + 10], [1, 1.45], { ...clamp, easing: Easing.out(Easing.back(1.6)) });
  const shrink = interpolate(frame, [l1.s, l1.s + 10], [1, 0.62], { ...clamp, easing: Easing.out(Easing.cubic) });
  const after = frame >= l1.s;
  const press = after ? interpolate(frame, [l1.s + 4, l1.s + 12], [0, 1], clamp) : 0.15 + 0.1 * Math.sin(frame / 6);
  return (
    <SceneFrame
      focus={COMPACT}
      header={
        <>
          <Headline text="NOBODY SEES DAY 1" start={l0.s} y={250} size={112} highlight={["NOBODY"]} out={l1.s - 4} stagger={5} />
          <Headline text="EVERYONE SEES DAY 365" start={l1.s} y={250} size={108} highlight={["EVERYONE"]} stagger={5} />
        </>
      }
    >
      <Stage>
        <Ground opacity={0.6} />
        <Spotlight x={820} intensity={after ? 1 : 0.25} width={170} />
        <g transform={scaleAt(820, GROUND, grow)}>
          <Lifter x={820} size={0.9} press={press} />
        </g>
        <g transform={scaleAt(1110, GROUND, shrink)}>
          <Figure x={1110} size={1.1} opacity={after ? 0.45 : 1} />
        </g>
      </Stage>
      <div style={{ ...big, left: 960, top: 420, fontSize: 70, opacity: prog(frame, l0.s + 2, 6) }}>
        {after ? "DAY 365" : "DAY 1"}
      </div>
      <Pill text="+1% A DAY" x={820} y={880} appear={prog(frame, l0.s + 8, 6)} variant={after ? "solid" : "outline"} size={22} />
      <Pill text="-1% A DAY" x={1110} y={880} appear={prog(frame, l0.s + 14, 6)} size={22} />
      <Voice data={DATA} scene="answer" />
      <Sfx at={l0.s + 8} src="pop.wav" volume={0.4} />
      <Sfx at={l0.s + 14} src="pop.wav" volume={0.4} />
      <Sfx at={l1.s} src="impact.wav" volume={0.4} />
      <Sfx at={l1.s} src="whoosh.wav" volume={0.3} />
    </SceneFrame>
  );
};

export const SCENES = {
  hook: Hook,
  daily: Daily,
  worse: Worse,
  year: Year,
  answer: Answer,
  outro: makeOutro(DATA, "SO GET 1% BETTER TODAY.", ["BETTER"]),
};
