import type React from "react";
import { Easing, interpolate, useCurrentFrame } from "remotion";
import {
  Caption,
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
import priv from "../timelines/private.json";

/**
 * "What you do in private shows in public." Voice + SFX only.
 * Dark, lonely training that stacks up, then the lights slam on (the peak), then the answer.
 */
export type VScene = "hook" | "grind" | "stack" | "reveal" | "answer" | "outro";
export const PRIV = createTimeline<VScene>(priv as TimelineData);
const DATA = priv as TimelineData;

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

/** Full-frame darkness with a faint pool of light around the lifter (rendered under the headline). */
const Dark: React.FC<{ amount: number }> = ({ amount }) => (
  <div
    style={{
      position: "absolute",
      inset: 0,
      pointerEvents: "none",
      background: `radial-gradient(circle at 50% 70%, rgba(0,0,0,${amount * 0.45}) 0px, rgba(0,0,0,${amount * 0.8}) 260px, rgba(0,0,0,${amount}) 620px)`,
    }}
  />
);

const shake = (frame: number, at: number, amp: number) => {
  if (frame < at) return { x: 0, y: 0 };
  const t = frame - at;
  const a = amp * Math.exp(-t / 4);
  return { x: a * Math.sin(t * 2.7), y: a * Math.cos(t * 3.3) };
};

/* Calendar of days trained (10 x 6, each square = 3 days) */
const COLS = 10;
const ROWS = 6;
const CELL = 46;
const GAP = 12;
const GX = 960 - (COLS * (CELL + GAP) - GAP) / 2;
const GY = 470;

const DayGrid: React.FC<{ filled: number; bright: number; wave?: number }> = ({ filled, bright, wave = -1 }) => (
  <g>
    {new Array(COLS * ROWS).fill(0).map((_, i) => {
      const c = i % COLS;
      const r = Math.floor(i / COLS);
      const on = i < filled;
      // reveal wave: lights travel diagonally across the grid
      const lit = wave < 0 ? 0 : Math.max(0, Math.min(1, wave * 1.6 - (c + r) / (COLS + ROWS)));
      const fillOp = on ? 0.35 + 0.65 * Math.max(bright, lit) : 0;
      return (
        <rect
          key={i}
          x={GX + c * (CELL + GAP)}
          y={GY + r * (CELL + GAP)}
          width={CELL}
          height={CELL}
          rx={8}
          fill="#fff"
          fillOpacity={fillOp}
          stroke="#fff"
          strokeOpacity={on ? 0.5 + 0.5 * lit : 0.18}
          strokeWidth={3}
          filter={lit > 0.5 ? "url(#softglow)" : undefined}
        />
      );
    })}
  </g>
);

/* ------------------------------------------------------------------ */
/* 1. HOOK: 6am, nobody sees you                                        */
/* ------------------------------------------------------------------ */
export const VHookScene: React.FC = () => {
  const frame = useCurrentFrame();
  const [l0, l1] = PRIV.beats("hook");
  const flip = 10;
  const press = 0.5 - 0.5 * Math.cos(frame / 9);
  const clockPulse = frame >= flip ? 1 + 0.15 * Math.exp(-(frame - flip) / 4) : 1;
  return (
    <SceneFrame
      focus={COMPACT}
      header={
        <>
          <Dark amount={0.82} />
          <Headline text="NOBODY SEES YOU" start={l0.s} y={250} size={112} highlight={["NOBODY"]} out={l1.s - 4} stagger={5} />
          <Headline text="THAT'S THE POINT" start={l1.s} y={250} size={112} highlight={["POINT"]} stagger={5} />
        </>
      }
    >
      <Stage>
        <Ground opacity={0.5} />
        <Lifter x={960} size={1.0} press={press} />
      </Stage>
      <div style={{ ...big, left: 960, top: 440, fontSize: 130, scale: clockPulse }}>
        {frame < flip ? "5:59" : "6:00"}
        <span style={{ fontSize: 44, marginLeft: 12 }}>AM</span>
      </div>
      <Pill text="NOBODY WATCHING" x={960} y={545} appear={prog(frame, l1.s + 4, 6)} size={24} />
      <Voice data={DATA} scene="hook" />
      <Sfx at={0} src="heartbeat.wav" volume={0.5} />
      <Sfx at={flip} src="tick.wav" volume={0.7} />
      <Sfx at={flip} src="pop.wav" volume={0.35} />
      <Sfx at={l1.s + 4} src="pop.wav" volume={0.4} />
    </SceneFrame>
  );
};

/* ------------------------------------------------------------------ */
/* 2. THE GRIND: empty gym, cold mornings, reps nobody counts           */
/* ------------------------------------------------------------------ */
export const VGrindScene: React.FC = () => {
  const frame = useCurrentFrame();
  const [l0, l1] = PRIV.beats("grind");
  const press = 0.5 - 0.5 * Math.cos(frame / 5.5);
  const rep = Math.round(interpolate(frame, [0, l1.e], [1, 50], { ...clamp, easing: Easing.in(Easing.quad) }));
  const tags = [
    { text: "EMPTY GYM", x: 770, y: 522, at: l0.s + l0.d * 0.2 },
    { text: "COLD MORNINGS", x: 1145, y: 522, at: l0.s + l0.d * 0.65 },
    { text: "0 LIKES", x: 960, y: 592, at: l1.s + l1.d * 0.5 },
  ];
  return (
    <SceneFrame
      focus={COMPACT}
      header={
        <>
          <Dark amount={0.78} />
          <Headline text="EMPTY GYM. COLD MORNINGS." start={l0.s} y={250} size={92} out={l1.s - 4} stagger={4} />
          <Headline text="REPS NOBODY COUNTS" start={l1.s} y={250} size={104} highlight={["NOBODY"]} stagger={5} />
        </>
      }
    >
      <Stage>
        <Ground opacity={0.5} />
        <Lifter x={960} size={1.0} press={press} />
      </Stage>
      <Caption text="REP" x={960} y={350} opacity={0.8} size={26} />
      <div style={{ ...big, left: 960, top: 435, fontSize: 120 }}>{rep}</div>
      {tags.map((t) => (
        <Pill key={t.text} text={t.text} x={t.x} y={t.y} appear={prog(frame, t.at, 6)} size={22} />
      ))}
      <Voice data={DATA} scene="grind" />
      {tags.map((t) => (
        <Sfx key={t.text} at={t.at} src="pop.wav" volume={0.4} />
      ))}
      {[10, 30, 50, 70, 86, 98, 108].map((f) => (
        <Sfx key={f} at={f} src="tick.wav" volume={0.35} />
      ))}
    </SceneFrame>
  );
};

/* ------------------------------------------------------------------ */
/* 3. IT STACKS UP: days fill in, faster and faster                    */
/* ------------------------------------------------------------------ */
export const VStackScene: React.FC = () => {
  const frame = useCurrentFrame();
  const [l0, l1] = PRIV.beats("stack");
  const filledF = (f: number) => interpolate(f, [2, l1.e], [0, COLS * ROWS], { ...clamp, easing: Easing.in(Easing.cubic) });
  const filled = Math.round(filledF(frame));
  const tickFrames: number[] = [];
  for (let f = 2, last = 0; f <= l1.e; f++) {
    const n = Math.floor(filledF(f) / 5);
    if (n > last) {
      tickFrames.push(f);
      last = n;
    }
  }
  return (
    <SceneFrame
      focus={COMPACT}
      header={
        <>
          <Dark amount={0.7} />
          <Headline text="DAY AFTER DAY, IN THE DARK" start={l0.s} y={250} size={92} highlight={["DARK"]} out={l1.s - 4} stagger={4} />
          <Headline text="IT ALL STACKS UP" start={l1.s} y={250} size={112} highlight={["STACKS"]} stagger={5} />
        </>
      }
    >
      <Stage>
        <DayGrid filled={filled} bright={0} />
      </Stage>
      <Caption text={`DAY ${Math.max(1, filled * 3)}`} x={960} y={420} opacity={1} size={40} color="#fff" />
      <Pill text="NOBODY SAW" x={960} y={862} appear={prog(frame, l1.e - 2, 6)} size={24} />
      <Voice data={DATA} scene="stack" />
      {tickFrames.map((f) => (
        <Sfx key={f} at={f} src="tick.wav" volume={0.35} />
      ))}
      <Sfx at={l1.s} src="heartbeat.wav" volume={0.55} />
    </SceneFrame>
  );
};

/* ------------------------------------------------------------------ */
/* 4. PEAK: the lights come on                                          */
/* ------------------------------------------------------------------ */
export const VRevealScene: React.FC = () => {
  const frame = useCurrentFrame();
  const [l0, l1] = PRIV.beats("reveal");
  const on = l0.e - 4;
  const lit = frame >= on;
  const press = lit
    ? interpolate(frame, [on, on + 8], [0.1, 1], { ...clamp, easing: Easing.out(Easing.back(1.8)) })
    : 0.1;
  const sh = shake(frame, on, 22);
  const flash = lit ? 0.85 * Math.exp(-(frame - on) / 3) : 0;
  const pulse = lit ? 1 + 0.12 * Math.exp(-(frame - on) / 6) : 1;
  const asks = [
    { text: "WHAT'S YOUR SECRET?", x: 960, y: 395, at: l1.s + 2 },
    { text: "HOW?!", x: 760, y: 500, at: l1.s + l1.d * 0.35 },
    { text: "WHAT PLAN?", x: 1160, y: 500, at: l1.s + l1.d * 0.6 },
  ];
  return (
    <SceneFrame
      focus={COMPACT}
      header={
        <>
          <Dark amount={lit ? 0 : 0.9} />
          <Headline text="THEN THE LIGHTS COME ON" start={l0.s} y={250} size={96} highlight={["LIGHTS"]} out={l1.s - 4} stagger={4} />
          <Headline text="EVERYONE ASKS FOR YOUR SECRET" start={l1.s} y={250} size={88} highlight={["SECRET"]} stagger={4} />
          <div style={{ position: "absolute", inset: 0, background: "#fff", opacity: flash, pointerEvents: "none" }} />
        </>
      }
    >
      <div style={{ position: "absolute", inset: 0, translate: `${sh.x}px ${sh.y}px` }}>
        <Stage>
          <Ground opacity={lit ? 0.8 : 0.4} />
          <Spotlight x={960} intensity={lit ? 1 : 0} width={250} />
          <g transform={`translate(960 ${GROUND}) scale(${pulse}) translate(-960 ${-GROUND})`}>
            <Lifter x={960} size={1.35} press={press} opacity={lit ? 1 : 0.55} />
          </g>
        </Stage>
        {asks.map((a) => (
          <Pill key={a.text} text={a.text} x={a.x} y={a.y} appear={prog(frame, a.at, 6)} variant={a.x === 960 ? "solid" : "outline"} size={24} />
        ))}
      </div>
      <Voice data={DATA} scene="reveal" />
      <Sfx at={on - 42} src="riser.wav" volume={0.45} />
      <Sfx at={on} src="slam.wav" volume={0.55} />
      <Sfx at={on} src="impact.wav" volume={0.3} />
      {asks.map((a) => (
        <Sfx key={a.text} at={a.at} src="pop.wav" volume={0.45} />
      ))}
    </SceneFrame>
  );
};

/* ------------------------------------------------------------------ */
/* 5. THE ANSWER: the private days light up                             */
/* ------------------------------------------------------------------ */
export const VAnswerScene: React.FC = () => {
  const frame = useCurrentFrame();
  const [l0, l1] = PRIV.beats("answer");
  const wave = interpolate(frame, [l0.s + 4, l0.e + 6], [0, 1], clamp);
  const shimmer = frame > l0.e + 6 ? 0.85 + 0.15 * Math.sin(frame / 5) : 1;
  return (
    <SceneFrame
      focus={COMPACT}
      header={
        <>
          <Headline text="THERE IS NO SECRET" start={l0.s} y={250} size={104} highlight={["NO"]} out={l1.s - 4} stagger={5} />
          <Headline
            text="WHAT YOU DO IN PRIVATE SHOWS IN PUBLIC"
            start={l1.s}
            y={250}
            size={86}
            highlight={["PRIVATE", "PUBLIC"]}
            stagger={3}
          />
        </>
      }
    >
      <Stage>
        <g opacity={shimmer}>
          <DayGrid filled={COLS * ROWS} bright={0} wave={wave} />
        </g>
      </Stage>
      <div style={{ ...big, left: 960, top: 420, fontSize: 64, opacity: prog(frame, l0.s + 6, 6) }}>
        180 DAYS
      </div>
      <Pill text="THAT NOBODY SAW" x={960} y={862} appear={prog(frame, l0.e, 6)} variant="solid" size={24} />
      <Voice data={DATA} scene="answer" />
      <Sfx at={l0.s + 4} src="whoosh.wav" volume={0.4} />
      <Sfx at={l0.e} src="pop.wav" volume={0.45} />
      <Sfx at={l1.s} src="impact.wav" volume={0.3} />
    </SceneFrame>
  );
};

/* ------------------------------------------------------------------ */
/* 6. OUTRO                                                             */
/* ------------------------------------------------------------------ */
export const VOutroScene: React.FC = () => {
  const frame = useCurrentFrame();
  const [l0, l1] = PRIV.beats("outro");
  const dur = PRIV.durations.outro;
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
          <Headline text="SO TRAIN IN THE DARK." start={l0.s} y={250} size={104} highlight={["DARK."]} out={l1.s - 4} stagger={5} />
          <Headline text="SHOW UP ANYWAY." start={l1.s} y={250} size={140} highlight={["ANYWAY."]} stagger={6} />
        </div>
      }
    >
      <div style={{ position: "absolute", inset: 0, opacity: endFade }}>
        <Stage>
          <Ground opacity={0.6} />
          <Spotlight x={960} intensity={frame < l1.s ? 0.35 : 1} width={230} />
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
