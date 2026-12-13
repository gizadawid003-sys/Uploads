import type React from "react";
import { Easing, interpolate, useCurrentFrame } from "remotion";
import {
  Caption,
  Figure,
  fontFamily,
  GLOW_TEXT,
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
import motivation from "../timelines/motivation.json";

/**
 * "Stop waiting to feel motivated." Voice only (no background sound), so scenes
 * are timed to the narration rather than a beat grid. Vertical-first layout.
 */
export type MScene = "hook" | "spike" | "discipline" | "gap" | "action" | "outro";
export const MOT = createTimeline<MScene>(motivation as TimelineData);
const DATA = motivation as TimelineData;

const COMPACT = { x0: 620, x1: 1300, y0: 330, y1: 900 };
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const big: React.CSSProperties = {
  position: "absolute",
  translate: "-50% -50%",
  fontFamily,
  fontWeight: 800,
  color: "#fff",
  textShadow: GLOW_TEXT,
  fontVariantNumeric: "tabular-nums",
  lineHeight: 1,
  whiteSpace: "nowrap",
};

/* ------------------------------------------------------------------ */
/* Chart helpers (stage coords)                                         */
/* ------------------------------------------------------------------ */
const X0 = 660;
const X1 = 1260;
const BASE = 840;
const TOP = 400;
type Pt = [number, number];
const yOf = (v: number) => BASE - v * (BASE - TOP);
const toPts = (vals: number[]): Pt[] =>
  vals.map((v, i) => [X0 + (i * (X1 - X0)) / (vals.length - 1), yOf(v)]);

/** Points of a polyline drawn up to `idx` (index space, fractional). */
const upTo = (pts: Pt[], idx: number): Pt[] => {
  if (idx <= 0) return [pts[0]];
  const n = Math.min(Math.floor(idx), pts.length - 1);
  const out = pts.slice(0, n + 1);
  if (n < pts.length - 1) {
    const f = idx - n;
    const [ax, ay] = pts[n];
    const [bx, by] = pts[n + 1];
    out.push([ax + (bx - ax) * f, ay + (by - ay) * f]);
  }
  return out;
};

const Trace: React.FC<{
  pts: Pt[];
  idx: number;
  opacity?: number;
  dashed?: boolean;
  width?: number;
  head?: boolean;
}> = ({ pts, idx, opacity = 1, dashed = false, width = 9, head = true }) => {
  if (idx <= 0) return null;
  const drawn = upTo(pts, idx);
  const [hx, hy] = drawn[drawn.length - 1];
  return (
    <g opacity={opacity}>
      <polyline
        points={drawn.map((p) => p.join(",")).join(" ")}
        fill="none"
        stroke="#fff"
        strokeWidth={width}
        strokeLinejoin="round"
        strokeLinecap="round"
        strokeDasharray={dashed ? "14 14" : undefined}
        filter={dashed ? undefined : "url(#glow)"}
      />
      {head && idx < pts.length - 1 ? (
        <g>
          <circle cx={hx} cy={hy} r={width * 3.2} fill="url(#pool)" />
          <circle cx={hx} cy={hy} r={width * 1.6} fill="#fff" filter="url(#softglow)" />
        </g>
      ) : null}
    </g>
  );
};

const Axes: React.FC<{ appear: number }> = ({ appear }) => (
  <g opacity={appear}>
    <line x1={X0 - 20} y1={BASE} x2={X1 + 30} y2={BASE} stroke="#fff" strokeOpacity={0.5} strokeWidth={3} />
    <line x1={X0 - 20} y1={BASE} x2={X0 - 20} y2={TOP - 30} stroke="#fff" strokeOpacity={0.5} strokeWidth={3} />
  </g>
);

/* ------------------------------------------------------------------ */
/* 1. HOOK: motivation never finishes loading                           */
/* ------------------------------------------------------------------ */
export const MHookScene: React.FC = () => {
  const frame = useCurrentFrame();
  const [l0, l1] = MOT.beats("hook");
  const gone = l1.s + 6;
  const rise = interpolate(frame, [4, 30], [0, 0.12], { ...clamp, easing: Easing.out(Easing.cubic) });
  const fill =
    frame < gone
      ? rise + (frame > 30 ? 0.008 * Math.sin(frame / 3) : 0)
      : interpolate(frame, [gone, gone + 8], [0.12, 0], { ...clamp, easing: Easing.in(Easing.quad) });
  const pct = Math.max(0, Math.round(fill * 100));
  const dots = ".".repeat(1 + (Math.floor(frame / 8) % 3));
  const ui = prog(frame, 0, 6);
  return (
    <SceneFrame
      focus={COMPACT}
      header={
        <Headline
          text="STOP WAITING TO FEEL MOTIVATED"
          start={l0.s}
          y={250}
          size={92}
          highlight={["WAITING"]}
          stagger={4}
        />
      }
    >
      <Stage>
        <Ground y={880} opacity={0.7} />
        <g opacity={ui}>
          <rect x={680} y={470} width={560} height={64} rx={32} fill="rgba(0,0,0,0.6)" stroke="#fff" strokeWidth={4} filter="url(#softglow)" />
          <rect x={690} y={480} width={Math.max(0, 540 * fill)} height={44} rx={22} fill="#fff" filter="url(#glow)" />
        </g>
        <Figure x={960} y={880} size={1.3} opacity={ui} />
      </Stage>
      <div style={{ ...big, left: 960, top: 405, fontSize: 96, opacity: ui }}>{pct}%</div>
      <Caption
        text={frame < gone ? `MOTIVATION LOADING${dots}` : "MOTIVATION LOADING"}
        x={960}
        y={580}
        opacity={ui * (frame < gone ? 0.85 : 1 - prog(frame, gone, 4))}
        size={24}
      />
      <Pill text="NOT COMING" x={960} y={598} appear={prog(frame, gone + 4, 6)} variant="solid" size={30} />
      <Voice data={DATA} scene="hook" />
      <Sfx at={gone} src="drop.wav" volume={0.45} />
      <Sfx at={gone + 4} src="pop.wav" volume={0.45} />
    </SceneFrame>
  );
};

/* ------------------------------------------------------------------ */
/* 2. SPIKE: Monday high, gone by Thursday                              */
/* ------------------------------------------------------------------ */
const WEEK_MOT = [0.12, 0.92, 0.5, 0.2, 0.05, 0.04, 0.04, 0.03];
const DAYS = ["M", "T", "W", "T", "F", "S", "S"];

export const MSpikeScene: React.FC = () => {
  const frame = useCurrentFrame();
  const [l0, l1] = MOT.beats("spike");
  const pts = toPts(WEEK_MOT);
  const peakAt = l0.s + l0.d * 0.75;
  const idx =
    frame < l1.s
      ? interpolate(frame, [l0.s + 4, peakAt], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) })
      : interpolate(frame, [l1.s, l1.s + l1.d * 0.85], [1, 7], clamp);
  const thuAt = l1.s + l1.d * 0.85 * (3 / 6);
  const axes = prog(frame, 0, 8);
  return (
    <SceneFrame
      focus={COMPACT}
      header={
        <>
          <Headline text="MOTIVATION SPIKES" start={l0.s} y={250} size={104} highlight={["SPIKES"]} out={l1.s - 4} stagger={5} />
          <Headline text="THEN IT'S GONE" start={l1.s} y={250} size={112} highlight={["GONE"]} stagger={5} />
        </>
      }
    >
      <Stage>
        <Axes appear={axes} />
        <Trace pts={pts} idx={idx} />
      </Stage>
      {DAYS.map((d, i) => (
        <Caption key={i} text={d} x={pts[i + 1][0]} y={BASE + 38} opacity={axes * (i === 0 || i === 3 ? 1 : 0.6)} size={26} />
      ))}
      <Pill text="MONDAY" x={pts[1][0] + 40} y={pts[1][1] - 60} appear={prog(frame, peakAt, 6)} variant="solid" size={26} />
      <Pill text="GONE" x={pts[4][0]} y={pts[4][1] - 90} appear={prog(frame, thuAt, 6)} size={26} />
      <Voice data={DATA} scene="spike" />
      <Sfx at={peakAt} src="pop.wav" volume={0.5} />
      <Sfx at={l1.s + 2} src="drop.wav" volume={0.35} />
      <Sfx at={thuAt} src="tick.wav" volume={0.4} />
    </SceneFrame>
  );
};

/* ------------------------------------------------------------------ */
/* 3. DISCIPLINE: no spike, just climbing                               */
/* ------------------------------------------------------------------ */
const WEEK_DIS = [0.12, 0.19, 0.26, 0.33, 0.4, 0.47, 0.54, 0.62];

export const MDisciplineScene: React.FC = () => {
  const frame = useCurrentFrame();
  const [l0, l1] = MOT.beats("discipline");
  const mot = toPts(WEEK_MOT);
  const dis = toPts(WEEK_DIS);
  const idx = interpolate(frame, [l0.s + 2, l1.e], [0, 7], clamp);
  return (
    <SceneFrame
      focus={COMPACT}
      header={
        <>
          <Headline text="DISCIPLINE DOESN'T SPIKE" start={l0.s} y={250} size={96} highlight={["DISCIPLINE"]} out={l1.s - 4} stagger={5} />
          <Headline text="IT KEEPS CLIMBING" start={l1.s} y={250} size={108} highlight={["CLIMBING"]} stagger={5} />
        </>
      }
    >
      <Stage>
        <Axes appear={1} />
        <Trace pts={mot} idx={7} opacity={0.28} dashed width={6} head={false} />
        <Trace pts={dis} idx={idx} width={10} />
      </Stage>
      {DAYS.map((d, i) => (
        <Caption key={i} text={d} x={mot[i + 1][0]} y={BASE + 38} opacity={0.6} size={26} />
      ))}
      <Caption text="MOTIVATION" x={mot[1][0] + 30} y={mot[1][1] - 40} opacity={0.45} size={22} />
      <Pill
        text="DISCIPLINE"
        x={dis[7][0] - 60}
        y={dis[7][1] - 70}
        appear={prog(frame, l1.e - 4, 6)}
        variant="solid"
        size={26}
      />
      <Voice data={DATA} scene="discipline" />
      {[2, 4, 6].map((i) => (
        <Sfx key={i} at={l0.s + 2 + ((l1.e - l0.s - 2) * i) / 7} src="tick.wav" volume={0.3} />
      ))}
      <Sfx at={l1.e - 4} src="pop.wav" volume={0.5} />
    </SceneFrame>
  );
};

/* ------------------------------------------------------------------ */
/* 4. GAP: three months later                                           */
/* ------------------------------------------------------------------ */
const MONTHS_MOT = [0.1, 0.55, 0.08, 0.5, 0.06, 0.45, 0.06, 0.42, 0.05, 0.4, 0.05, 0.36, 0.05];
const MONTHS_DIS = MONTHS_MOT.map((_, i) => 0.1 + (0.82 * i) / (MONTHS_MOT.length - 1));

export const MGapScene: React.FC = () => {
  const frame = useCurrentFrame();
  const [l0, l1] = MOT.beats("gap");
  const mot = toPts(MONTHS_MOT);
  const dis = toPts(MONTHS_DIS);
  const last = MONTHS_MOT.length - 1;
  const idx = interpolate(frame, [l0.s, l0.e + 4], [0, last], { ...clamp, easing: Easing.inOut(Easing.quad) });
  const shade = prog(frame, l1.s, 10);
  const bracket = prog(frame, l1.s + 4, 8);
  const area = [...dis, ...[...mot].reverse()].map((p) => p.join(",")).join(" ");
  const bx = X1 + 26;
  const yTop = dis[last][1];
  const yBot = mot[last][1];
  return (
    <SceneFrame
      focus={COMPACT}
      header={
        <>
          <Headline text="3 MONTHS LATER" start={l0.s} y={250} size={112} out={l1.s - 4} stagger={5} />
          <Headline text="LOOK AT THE GAP" start={l1.s} y={250} size={112} highlight={["GAP"]} stagger={5} />
        </>
      }
    >
      <Stage>
        <Axes appear={1} />
        <polygon points={area} fill="#fff" opacity={0.13 * shade} />
        <Trace pts={mot} idx={idx} opacity={0.55} width={6} />
        <Trace pts={dis} idx={idx} width={10} />
        <g opacity={bracket} filter="url(#softglow)">
          <line x1={bx} y1={yTop} x2={bx} y2={yBot} stroke="#fff" strokeWidth={5} />
          <line x1={bx - 14} y1={yTop} x2={bx + 14} y2={yTop} stroke="#fff" strokeWidth={5} />
          <line x1={bx - 14} y1={yBot} x2={bx + 14} y2={yBot} stroke="#fff" strokeWidth={5} />
        </g>
      </Stage>
      {[1, 2, 3].map((m) => (
        <Caption key={m} text={`MONTH ${m}`} x={X0 + ((X1 - X0) * (m - 0.5)) / 3} y={BASE + 38} opacity={0.6} size={22} />
      ))}
      <Caption text="DISCIPLINE" x={X1 - 120} y={yTop - 40} opacity={prog(frame, l0.e, 6)} size={22} color="#fff" />
      <Caption text="MOTIVATION" x={X0 + 150} y={yOf(0.55) - 36} opacity={prog(frame, l0.s + 10, 6) * 0.6} size={22} />
      <Pill text="THE GAP" x={1150} y={yOf(0.52)} appear={prog(frame, l1.s + 8, 6)} variant="solid" size={28} />
      <Voice data={DATA} scene="gap" />
      <Sfx at={l1.s + 4} src="impact.wav" volume={0.45} />
    </SceneFrame>
  );
};

/* ------------------------------------------------------------------ */
/* 5. ACTION: motivation follows action                                  */
/* ------------------------------------------------------------------ */
const Box: React.FC<{ text: string; y: number; solid: boolean; opacity: number }> = ({ text, y, solid, opacity }) => (
  <div
    style={{
      position: "absolute",
      left: 960,
      top: y,
      translate: "-50% -50%",
      width: 540,
      height: 124,
      borderRadius: 30,
      border: "4px solid #fff",
      background: solid ? "#fff" : "rgba(0,0,0,0.6)",
      boxShadow: solid ? "0 0 28px rgba(255,255,255,0.6)" : "0 0 14px rgba(255,255,255,0.35)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      fontFamily,
      fontWeight: 800,
      fontSize: 54,
      letterSpacing: "0.08em",
      color: solid ? "#000" : "#fff",
      textShadow: solid ? "none" : GLOW_TEXT,
      opacity,
    }}
  >
    {text}
  </div>
);

export const MActionScene: React.FC = () => {
  const frame = useCurrentFrame();
  const [l0, l1] = MOT.beats("action");
  const wrongAt = l0.s + l0.d * 0.6;
  const swap = prog(frame, l1.s, 12, Easing.inOut(Easing.cubic));
  const dim = frame < l1.s ? 1 - 0.65 * prog(frame, wrongAt, 6) : 0.35 + 0.65 * swap;
  const yA = 450;
  const yB = 780;
  const motY = interpolate(swap, [0, 1], [yA, yB]);
  const actY = interpolate(swap, [0, 1], [yB, yA]);
  const arrow = frame < l1.s ? prog(frame, 6, 8) : prog(frame, l1.s + 12, 6);
  const wrong = frame < l1.s ? prog(frame, wrongAt, 6) : 1 - prog(frame, l1.s, 4);
  return (
    <SceneFrame
      focus={COMPACT}
      header={
        <>
          <Headline text="YOU DON'T NEED TO FEEL LIKE IT" start={l0.s} y={250} size={84} out={l1.s - 4} stagger={4} />
          <Headline text="START FIRST" start={l1.s} y={250} size={132} highlight={["START"]} stagger={6} />
        </>
      }
    >
      <Stage>
        <g opacity={arrow * dim} filter="url(#glow)">
          <line x1={960} y1={530} x2={960} y2={685} stroke="#fff" strokeWidth={8} strokeLinecap="round" />
          <polyline points="930,660 960,700 990,660" fill="none" stroke="#fff" strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />
        </g>
      </Stage>
      <Box text="MOTIVATION" y={motY} solid={false} opacity={prog(frame, 0, 6) * dim} />
      <Box text="ACTION" y={actY} solid={swap > 0.5} opacity={prog(frame, 4, 6) * dim} />
      <Pill text="WRONG ORDER" x={960} y={615} appear={wrong} variant="solid" size={30} />
      <Voice data={DATA} scene="action" />
      <Sfx at={wrongAt} src="drop.wav" volume={0.4} />
      <Sfx at={l1.s} src="whoosh.wav" volume={0.35} />
      <Sfx at={l1.s + 12} src="pop.wav" volume={0.5} />
    </SceneFrame>
  );
};

/* ------------------------------------------------------------------ */
/* 6. OUTRO: stop waiting, show up anyway                               */
/* ------------------------------------------------------------------ */
export const MOutroScene: React.FC = () => {
  const frame = useCurrentFrame();
  const [l0, l1] = MOT.beats("outro");
  const dur = MOT.durations.outro;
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
          <Headline text="SO STOP WAITING." start={l0.s} y={250} size={112} out={l1.s - 4} stagger={5} />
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
      <Sfx at={l1.s} src="impact.wav" volume={0.7} />
      <Sfx at={followAt} src="pop.wav" volume={0.45} />
    </SceneFrame>
  );
};
