import type React from "react";
import { Easing, interpolate, useCurrentFrame } from "remotion";
import {
  Caption,
  Figure,
  Ground,
  GROUND,
  Headline,
  Lifter,
  Pill,
  prog,
  SceneFrame,
  Spotlight,
  Stage,
  W,
} from "../primitives";
import { HANDLE, Sfx, Voice } from "../shell";
import { createTimeline, type TimelineData } from "../timeline";
import paths from "../timelines/paths.json";

/** "Hard now, easy later." Two paths from one fork. Vertical-first, cut on the sound's beats. */
export type PScene = "hook" | "fork" | "easy" | "hard" | "end" | "outro";
export const PATHS = createTimeline<PScene>(paths as TimelineData);
const DATA = paths as TimelineData;

const COMPACT = { x0: 620, x1: 1300, y0: 330, y1: 900 };
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/* ------------------------------------------------------------------ */
/* Path geometry (stage coords)                                         */
/* ------------------------------------------------------------------ */
type Pt = [number, number];
const F: Pt = [700, 620]; // the fork
const STEPS = 5;
const HARD: Pt[] = [F];
for (let i = 0; i < STEPS; i++) {
  const [x, y] = HARD[HARD.length - 1];
  HARD.push([x + 110, y], [x + 110, y - 46]);
}
const bez = (t: number): Pt => {
  const P = [F, [930, 620], [1060, 700], [1250, 830]] as Pt[];
  const u = 1 - t;
  const c = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
  return [
    c.reduce((s, k, i) => s + k * P[i][0], 0),
    c.reduce((s, k, i) => s + k * P[i][1], 0),
  ];
};
const EASY: Pt[] = new Array(41).fill(0).map((_, i) => bez(i / 40));

const lengths = (pts: Pt[]) => {
  const acc = [0];
  for (let i = 1; i < pts.length; i++) {
    acc.push(acc[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  }
  return acc;
};
const HARD_L = lengths(HARD);
const EASY_L = lengths(EASY);

/** Polyline cut at fraction t of its length; last point = the tip. */
const cut = (pts: Pt[], acc: number[], t: number): Pt[] => {
  const target = Math.max(0, Math.min(1, t)) * acc[acc.length - 1];
  const out: Pt[] = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    if (acc[i] <= target) {
      out.push(pts[i]);
      continue;
    }
    const f = (target - acc[i - 1]) / (acc[i] - acc[i - 1]);
    out.push([
      pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f,
      pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f,
    ]);
    break;
  }
  return out;
};
const at = (pts: Pt[], acc: number[], t: number): Pt => {
  const c = cut(pts, acc, t);
  return c[c.length - 1];
};
const hardAt = (t: number) => at(HARD, HARD_L, t);
const easyAt = (t: number) => at(EASY, EASY_L, t);

const Line: React.FC<{ pts: Pt[]; opacity: number; dashed?: boolean }> = ({ pts, opacity, dashed }) =>
  pts.length < 2 ? null : (
    <polyline
      points={pts.map((p) => p.join(",")).join(" ")}
      fill="none"
      stroke="#fff"
      strokeWidth={9}
      strokeLinejoin="round"
      strokeLinecap="round"
      strokeDasharray={dashed ? "14 14" : undefined}
      opacity={opacity}
      filter={dashed ? undefined : "url(#glow)"}
    />
  );

/** The fork: lead-in line plus the hard (staircase, up) and easy (slope, down) paths. */
const Fork: React.FC<{
  hard?: number; // 0..1 drawn
  easy?: number;
  hardOpacity?: number;
  easyOpacity?: number;
}> = ({ hard = 1, easy = 1, hardOpacity = 1, easyOpacity = 1 }) => (
  <>
    <line x1={630} y1={F[1]} x2={F[0]} y2={F[1]} stroke="#fff" strokeWidth={9} strokeLinecap="round" opacity={0.6} />
    <circle cx={F[0]} cy={F[1]} r={11} fill="#fff" filter="url(#glow)" />
    <Line pts={cut(HARD, HARD_L, hard)} opacity={hardOpacity} />
    <Line pts={cut(EASY, EASY_L, easy)} opacity={easyOpacity} />
  </>
);

/** Figure standing on a path point. */
const Walker: React.FC<{ p: Pt; size?: number; opacity?: number }> = ({ p, size = 0.55, opacity = 1 }) => (
  <Figure x={p[0]} y={p[1] - 5} size={size} opacity={opacity} />
);

/* ------------------------------------------------------------------ */
/* 1. HOOK                                                              */
/* ------------------------------------------------------------------ */
export const PHookScene: React.FC = () => {
  const frame = useCurrentFrame();
  const [l0, l1] = PATHS.beats("hook");
  const hard = interpolate(frame, [l0.s, l0.e], [0, 1], { ...clamp, easing: Easing.inOut(Easing.quad) });
  const easy = interpolate(frame, [l1.s, l1.e], [0, 1], { ...clamp, easing: Easing.inOut(Easing.quad) });
  return (
    <SceneFrame
      focus={COMPACT}
      header={
        <>
          <Headline text="HARD NOW, EASY LATER." start={l0.s} y={250} size={100} highlight={["HARD"]} out={l1.s - 4} stagger={4} />
          <Headline text="EASY NOW, HARD LATER." start={l1.s} y={250} size={100} highlight={["EASY"]} stagger={4} />
        </>
      }
    >
      <Stage>
        <Fork hard={hard} easy={easy} />
      </Stage>
      <Pill text="HARD" x={750} y={570} appear={prog(frame, l0.s + 2, 6)} size={24} />
      <Pill text="EASY" x={1170} y={330} appear={prog(frame, l0.e - 4, 6)} variant="solid" size={24} />
      <Pill text="EASY" x={780} y={675} appear={prog(frame, l1.s + 2, 6)} size={24} />
      <Pill text="HARD" x={1070} y={800} appear={prog(frame, l1.e - 4, 6)} variant="solid" size={24} />
      <Voice data={DATA} scene="hook" />
      <Sfx at={l0.e - 4} src="pop.wav" volume={0.45} />
      <Sfx at={l1.e - 4} src="drop.wav" volume={0.45} />
    </SceneFrame>
  );
};

/* ------------------------------------------------------------------ */
/* 2. PICK A PATH / most people pick easy                              */
/* ------------------------------------------------------------------ */
export const PForkScene: React.FC = () => {
  const frame = useCurrentFrame();
  const [l0, l1] = PATHS.beats("fork");
  const blink = (k: number) => (frame < l1.s ? 0.55 + 0.45 * Math.max(0, Math.sin((frame - l0.s) / 5 + k * Math.PI)) : 0.4);
  const crowd = [0, 1, 2, 3, 4];
  return (
    <SceneFrame
      focus={COMPACT}
      header={
        <>
          <Headline text="PICK A PATH" start={l0.s} y={250} size={116} highlight={["PATH"]} out={l1.s - 4} stagger={5} />
          <Headline text="MOST PICK EASY" start={l1.s} y={250} size={112} highlight={["EASY"]} stagger={5} />
        </>
      }
    >
      <Stage>
        <Fork />
        {frame < l1.s ? <Walker p={F} size={0.6} /> : null}
        {frame >= l1.s
          ? crowd.map((i) => {
              const t = interpolate(frame, [l1.s + i * 5, l1.e + 6 + i * 5], [-0.12, 0.75 - i * 0.12], clamp);
              const p: Pt = t < 0 ? [F[0] + t * 500, F[1]] : easyAt(t);
              return <Walker key={i} p={p} size={0.45} opacity={0.85} />;
            })
          : null}
      </Stage>
      <div style={{ position: "absolute", inset: 0, opacity: blink(0) }}>
        <Pill text="HARD ↑" x={880} y={495} appear={prog(frame, 2, 6)} size={24} />
      </div>
      <div style={{ position: "absolute", inset: 0, opacity: blink(1) }}>
        <Pill text="EASY ↓" x={880} y={700} appear={prog(frame, 4, 6)} size={24} />
      </div>
      <Pill text="EMPTY" x={1150} y={330} appear={prog(frame, l1.s + l1.d * 0.6, 6)} size={22} />
      <Voice data={DATA} scene="fork" />
      {crowd.map((i) => (
        <Sfx key={i} at={l1.s + i * 5} src="tick.wav" volume={0.3} />
      ))}
    </SceneFrame>
  );
};

/* ------------------------------------------------------------------ */
/* 3. EASY: feels good, then gets harder                               */
/* ------------------------------------------------------------------ */
const YEARS = [0.2, 0.4, 0.6, 0.8, 1];

export const PEasyScene: React.FC = () => {
  const frame = useCurrentFrame();
  const [l0, l1] = PATHS.beats("easy");
  const t =
    frame < l1.s
      ? interpolate(frame, [l0.s, l0.e], [0, 0.16], clamp)
      : interpolate(frame, [l1.s, l1.e], [0.16, 1], { ...clamp, easing: Easing.in(Easing.quad) });
  const yearAt = (y: number) => interpolate(y, [0.16, 1], [l1.s, l1.e], clamp);
  return (
    <SceneFrame
      focus={COMPACT}
      header={
        <>
          <Headline text="EASY FEELS GOOD" start={l0.s} y={250} size={112} highlight={["GOOD"]} out={l1.s - 4} stagger={5} />
          <Headline text="THEN IT GETS HARDER" start={l1.s} y={250} size={104} highlight={["HARDER"]} stagger={5} />
        </>
      }
    >
      <Stage>
        <Fork hardOpacity={0.18} />
        <Walker p={easyAt(t)} />
      </Stage>
      <Pill text="FEELS GOOD" x={840} y={530} appear={prog(frame, l0.s + 8, 6) * (1 - prog(frame, l1.s, 4))} size={24} />
      {YEARS.slice(0, 4).map((y, i) => {
        const [x, py] = easyAt(y);
        return <Caption key={y} text={`Y${i + 1}`} x={x + 30} y={py - 45} opacity={prog(frame, yearAt(y), 4)} size={22} />;
      })}
      <Pill text="HARDER EVERY YEAR" x={1010} y={820} appear={prog(frame, l1.e - 2, 6)} variant="solid" size={22} />
      <Voice data={DATA} scene="easy" />
      {YEARS.map((y) => (
        <Sfx key={y} at={yearAt(y)} src="tick.wav" volume={0.3} />
      ))}
      <Sfx at={l1.e - 2} src="drop.wav" volume={0.45} />
    </SceneFrame>
  );
};

/* ------------------------------------------------------------------ */
/* 4. HARD: hurts at first, then gets easier                            */
/* ------------------------------------------------------------------ */
export const PHardScene: React.FC = () => {
  const frame = useCurrentFrame();
  const [l0, l1] = PATHS.beats("hard");
  const t =
    frame < l1.s
      ? interpolate(frame, [l0.s, l0.e], [0, 0.2], clamp)
      : interpolate(frame, [l1.s, l1.e], [0.2, 1], { ...clamp, easing: Easing.out(Easing.quad) });
  const stepTop = (i: number) => HARD[2 * i + 2];
  const stepT = (i: number) => HARD_L[2 * i + 2] / HARD_L[HARD_L.length - 1];
  const stepAt = (i: number) => interpolate(stepT(i), [0.2, 1], [l1.s, l1.e], clamp);
  const [tx, ty] = hardAt(1);
  return (
    <SceneFrame
      focus={COMPACT}
      header={
        <>
          <Headline text="HARD HURTS AT FIRST" start={l0.s} y={250} size={104} highlight={["HURTS"]} out={l1.s - 4} stagger={5} />
          <Headline text="THEN IT GETS EASIER" start={l1.s} y={250} size={104} highlight={["EASIER"]} stagger={5} />
        </>
      }
    >
      <Stage>
        <Fork easyOpacity={0.18} />
        <Walker p={hardAt(t)} />
      </Stage>
      <Pill text="HURTS" x={720} y={545} appear={prog(frame, l0.s + 10, 6) * (1 - prog(frame, l1.s, 4))} size={24} />
      {[0, 1, 2, 3, 4].map((i) => {
        const [x, y] = stepTop(i);
        return <Caption key={i} text={`Y${i + 1}`} x={x + 50} y={y + 34} opacity={prog(frame, i === 0 ? l1.s : stepAt(i), 4)} size={22} />;
      })}
      <Pill text="EASIER EVERY YEAR" x={tx - 120} y={ty - 70} appear={prog(frame, l1.e - 2, 6)} variant="solid" size={22} />
      <Voice data={DATA} scene="hard" />
      {[1, 2, 3, 4].map((i) => (
        <Sfx key={i} at={stepAt(i)} src="tick.wav" volume={0.3} />
      ))}
      <Sfx at={l1.e - 2} src="pop.wav" volume={0.5} />
    </SceneFrame>
  );
};

/* ------------------------------------------------------------------ */
/* 5. SAME FIVE YEARS, TWO DIFFERENT PEOPLE                             */
/* ------------------------------------------------------------------ */
export const PEndScene: React.FC = () => {
  const frame = useCurrentFrame();
  const [l0, l1] = PATHS.beats("end");
  const [tx, ty] = hardAt(1);
  const [ex, ey] = easyAt(1);
  const press = frame < l1.s ? 0.2 : interpolate(frame, [l1.s, l1.s + 8], [0.2, 1], { ...clamp, easing: Easing.out(Easing.back(1.6)) });
  return (
    <SceneFrame
      focus={COMPACT}
      header={
        <>
          <Headline text="SAME 5 YEARS" start={l0.s} y={250} size={116} out={l1.s - 4} stagger={5} />
          <Headline text="TWO DIFFERENT PEOPLE" start={l1.s} y={250} size={100} highlight={["DIFFERENT"]} stagger={5} />
        </>
      }
    >
      <Stage>
        <Fork />
        <Lifter x={tx - 10} y={ty - 4} size={0.55} press={press} />
        <g transform={`translate(${ex - 10} ${ey}) scale(1.15 0.8) translate(${-(ex - 10)} ${-ey})`}>
          <Figure x={ex - 10} y={ey - 4} size={0.55} opacity={0.45} glow={false} />
        </g>
      </Stage>
      <Pill text="STRONG" x={tx - 160} y={ty + 40} appear={prog(frame, l1.s + 6, 6)} variant="solid" size={24} />
      <Pill text="STUCK" x={1080} y={800} appear={prog(frame, l1.s + 12, 6)} size={24} />
      <Voice data={DATA} scene="end" />
      <Sfx at={l1.s} src="impact.wav" volume={0.45} />
    </SceneFrame>
  );
};

/* ------------------------------------------------------------------ */
/* 6. OUTRO                                                             */
/* ------------------------------------------------------------------ */
export const POutroScene: React.FC = () => {
  const frame = useCurrentFrame();
  const [l0, l1] = PATHS.beats("outro");
  const dur = PATHS.durations.outro;
  const followAt = l1.e + 2;
  const press =
    frame < l1.s
      ? 0.05 + 0.05 * Math.sin(frame / 6)
      : interpolate(frame, [l1.s, l1.s + 8], [0.05, 1], { ...clamp, easing: Easing.out(Easing.back(1.6)) });
  const pulse = frame >= l1.s ? 1 + 0.1 * Math.exp(-(frame - l1.s) / 8) : 1;
  const endFade = 1 - prog(frame, dur - 12, 10, Easing.in(Easing.quad));
  return (
    <SceneFrame
      focus={{ x0: 560, x1: 1360, y0: 470, y1: 1080 }}
      header={
        <div style={{ position: "absolute", inset: 0, opacity: endFade }}>
          <Headline text="PICK THE HARD PATH." start={l0.s} y={250} size={112} highlight={["HARD"]} out={l1.s - 4} stagger={5} />
          <Headline text="SHOW UP ANYWAY." start={l1.s} y={250} size={140} highlight={["ANYWAY."]} stagger={6} />
        </div>
      }
    >
      <div style={{ position: "absolute", inset: 0, opacity: endFade }}>
        <Stage>
          <Ground opacity={0.6} />
          <Spotlight x={960} intensity={prog(frame, 0, 8)} width={230} />
          <g transform={`translate(960 ${GROUND}) scale(${pulse}) translate(-960 ${-GROUND})`}>
            <Lifter x={960} size={1.25} press={press} />
          </g>
        </Stage>
        <Pill text="FOLLOW FOR MORE" x={W / 2} y={920} appear={prog(frame, followAt, 6)} variant="solid" size={26} />
        <Caption text={HANDLE} x={W / 2} y={990} opacity={prog(frame, followAt + 4, 6)} size={20} />
      </div>
      <Voice data={DATA} scene="outro" />
      <Sfx at={l1.s} src="impact.wav" volume={0.5} />
      <Sfx at={followAt} src="pop.wav" volume={0.45} />
    </SceneFrame>
  );
};
