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
import cage from "../timelines/cage.json";

/** "Your comfort zone is a cage." Vertical-first, cut on the default sound's beats. */
export type CScene = "hook" | "skip" | "months" | "outside" | "grow" | "outro";
export const CAGE = createTimeline<CScene>(cage as TimelineData);
const DATA = cage as TimelineData;

const COMPACT = { x0: 620, x1: 1300, y0: 330, y1: 900 };
const G = 860; // floor of the cage
const CX = 960;
const FIG_SIZE = 1.3;
const FIG_H = 192; // full height of the figure at FIG_SIZE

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

/** Value that jumps between levels at given frames (each jump eased over `d` frames). */
const stepped = (frame: number, at: number[], values: number[], d = 7) => {
  let v = values[0];
  at.forEach((f, i) => {
    v = interpolate(frame, [f, f + d], [v, values[i + 1]], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.out(Easing.back(1.3)),
    });
  });
  return v;
};

/** Glowing cage (square, sitting on the floor) with the figure inside, squashed when it no longer fits. */
const CageBox: React.FC<{ side: number; bars?: number; appear?: number }> = ({
  side,
  bars = 1,
  appear = 1,
}) => {
  const x = CX - side / 2;
  const y = G - side;
  const n = Math.max(2, Math.round(side / 60));
  const room = side - 26;
  const sy = Math.min(1, room / FIG_H);
  const sx = 1 + (1 - sy) * 0.35;
  return (
    <g opacity={appear}>
      <Ground y={G} opacity={0.6} />
      <g transform={`translate(${CX} ${G}) scale(${sx} ${sy}) translate(${-CX} ${-G})`}>
        <Figure x={CX} y={G} size={FIG_SIZE} />
      </g>
      {new Array(n - 1).fill(0).map((_, i) => {
        const bx = x + ((i + 1) * side) / n;
        return (
          <line
            key={i}
            x1={bx}
            y1={y}
            x2={bx}
            y2={G}
            stroke="#fff"
            strokeOpacity={0.55 * bars}
            strokeWidth={5}
          />
        );
      })}
      <rect
        x={x}
        y={y}
        width={side}
        height={side}
        rx={10}
        fill="none"
        stroke="#fff"
        strokeWidth={7}
        strokeDasharray={bars < 0.5 ? "18 14" : undefined}
        filter="url(#glow)"
      />
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* 1. HOOK                                                              */
/* ------------------------------------------------------------------ */
export const CHookScene: React.FC = () => {
  const frame = useCurrentFrame();
  const [l0, l1] = CAGE.beats("hook");
  const shrinkAt = l1.s + l1.d * 0.55;
  const side = stepped(frame, [shrinkAt], [480, 420]);
  return (
    <SceneFrame
      focus={COMPACT}
      header={
        <>
          <Headline text="YOUR COMFORT ZONE IS A CAGE" start={l0.s} y={250} size={92} highlight={["CAGE"]} out={l1.s - 4} stagger={4} />
          <Headline text="IT'S GETTING SMALLER" start={l1.s} y={250} size={104} highlight={["SMALLER"]} stagger={5} />
        </>
      }
    >
      <Stage>
        <CageBox side={side} appear={prog(frame, 0, 6)} />
      </Stage>
      <Pill text="COMFORT ZONE" x={CX} y={G - side - 40} appear={prog(frame, 8, 6)} size={24} variant="solid" />
      <Voice data={DATA} scene="hook" />
      <Sfx at={shrinkAt} src="impact.wav" volume={0.45} />
    </SceneFrame>
  );
};

/* ------------------------------------------------------------------ */
/* 2. SKIP ONE HARD THING                                               */
/* ------------------------------------------------------------------ */
export const CSkipScene: React.FC = () => {
  const frame = useCurrentFrame();
  const [l0, l1] = CAGE.beats("skip");
  const skipAt = l0.s + l0.d * 0.45;
  const closeAt = l1.s + l1.d * 0.5;
  const side = stepped(frame, [closeAt], [420, 340]);
  const skipped = prog(frame, skipAt, 6) * (1 - prog(frame, closeAt - 2, 4));
  return (
    <SceneFrame
      focus={COMPACT}
      header={
        <>
          <Headline text="SKIP ONE HARD THING" start={l0.s} y={250} size={104} highlight={["SKIP"]} out={l1.s - 4} stagger={5} />
          <Headline text="THE WALLS CLOSE IN" start={l1.s} y={250} size={108} highlight={["CLOSE"]} stagger={5} />
        </>
      }
    >
      <Stage>
        <CageBox side={side} />
        {/* walls closing arrows */}
        <g opacity={prog(frame, l1.s, 4) * (1 - prog(frame, closeAt + 6, 6))} filter="url(#softglow)">
          {[-1, 1].map((d) => {
            const ax = CX + d * (side / 2 + 60);
            return (
              <polyline
                key={d}
                points={`${ax + d * 30},${G - side / 2 - 30} ${ax},${G - side / 2} ${ax + d * 30},${G - side / 2 + 30}`}
                fill="none"
                stroke="#fff"
                strokeWidth={8}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            );
          })}
        </g>
      </Stage>
      <Pill text="SKIPPED: LEG DAY" x={CX} y={G - side - 40} appear={skipped} size={24} variant="solid" />
      <Voice data={DATA} scene="skip" />
      <Sfx at={skipAt} src="pop.wav" volume={0.45} />
      <Sfx at={closeAt} src="impact.wav" volume={0.55} />
    </SceneFrame>
  );
};

/* ------------------------------------------------------------------ */
/* 3. MONTH AFTER MONTH                                                 */
/* ------------------------------------------------------------------ */
export const CMonthsScene: React.FC = () => {
  const frame = useCurrentFrame();
  const [l0, l1] = CAGE.beats("months");
  const monthAt = [1, 2, 3, 4, 5].map((i) => l0.s + (l0.d * i) / 5);
  const squashAt = l1.s + l1.d * 0.55;
  const side = stepped(
    frame,
    [...monthAt, squashAt],
    [340, 315, 290, 270, 250, 232, 175],
  );
  const month = 1 + monthAt.filter((f) => frame >= f).length;
  return (
    <SceneFrame
      focus={COMPACT}
      header={
        <>
          <Headline text="IT GETS TIGHTER" start={l0.s} y={250} size={112} highlight={["TIGHTER"]} out={l1.s - 4} stagger={5} />
          <Headline text="EVEN EASY FEELS HARD" start={l1.s} y={250} size={100} highlight={["HARD"]} stagger={5} />
        </>
      }
    >
      <Stage>
        <CageBox side={side} />
      </Stage>
      <Caption text="MONTH" x={CX} y={355} opacity={prog(frame, 0, 6)} size={24} />
      <div style={{ ...big, left: CX, top: 430, fontSize: 104, opacity: prog(frame, 0, 6) }}>{month}</div>
      <Voice data={DATA} scene="months" />
      {monthAt.map((f) => (
        <Sfx key={f} at={f} src="tick.wav" volume={0.4} />
      ))}
      <Sfx at={squashAt} src="drop.wav" volume={0.5} />
    </SceneFrame>
  );
};

/* ------------------------------------------------------------------ */
/* 4. EVERYTHING YOU WANT IS OUTSIDE                                    */
/* ------------------------------------------------------------------ */
const WANTS: { text: string; x: number; y: number }[] = [
  { text: "STRENGTH", x: 770, y: 420 },
  { text: "CONFIDENCE", x: 1140, y: 500 },
  { text: "RESULTS", x: 800, y: 590 },
];

export const COutsideScene: React.FC = () => {
  const frame = useCurrentFrame();
  const [l0, l1] = CAGE.beats("outside");
  const wantAt = [0, 1, 2].map((i) => l1.s + (l1.d * i) / 3);
  return (
    <SceneFrame
      focus={COMPACT}
      header={
        <Headline text="EVERYTHING YOU WANT IS OUTSIDE" start={l0.s} y={250} size={88} highlight={["OUTSIDE"]} stagger={4} />
      }
    >
      <Stage>
        <CageBox side={175} />
      </Stage>
      {WANTS.map((w, i) => {
        const solid = frame >= wantAt[i];
        return (
          <div key={w.text} style={{ position: "absolute", inset: 0, opacity: solid ? 1 : 0.4 }}>
            <Pill
              text={w.text}
              x={w.x}
              y={w.y}
              appear={solid ? prog(frame, wantAt[i], 6) : prog(frame, l0.s + l0.d * 0.55 + i * 3, 6)}
              variant={solid ? "solid" : "outline"}
              size={28}
            />
          </div>
        );
      })}
      <Voice data={DATA} scene="outside" />
      {wantAt.map((f) => (
        <Sfx key={f} at={f} src="pop.wav" volume={0.5} />
      ))}
    </SceneFrame>
  );
};

/* ------------------------------------------------------------------ */
/* 5. ONE HARD THING A DAY: the walls move out                          */
/* ------------------------------------------------------------------ */
export const CGrowScene: React.FC = () => {
  const frame = useCurrentFrame();
  const [l0, l1] = CAGE.beats("grow");
  const dayAt = [0, 1, 2, 3].map((i) => l0.s + l0.d * 0.5 + ((l1.e - l0.s - l0.d * 0.5) * i) / 4);
  const side = stepped(frame, dayAt, [175, 240, 310, 390, 470]);
  const day = dayAt.filter((f) => frame >= f).length;
  const bars = interpolate(side, [175, 470], [1, 0.1]);
  return (
    <SceneFrame
      focus={COMPACT}
      header={
        <>
          <Headline text="ONE HARD THING A DAY" start={l0.s} y={250} size={100} highlight={["HARD"]} out={l1.s - 4} stagger={5} />
          <Headline text="THE WALLS MOVE OUT" start={l1.s} y={250} size={108} highlight={["OUT"]} stagger={5} />
        </>
      }
    >
      <Stage>
        <CageBox side={side} bars={bars} />
      </Stage>
      <Caption text={day > 0 ? `DAY ${day}` : ""} x={CX} y={345} opacity={prog(frame, dayAt[0], 4)} size={36} color="#fff" />
      <Voice data={DATA} scene="grow" />
      {dayAt.map((f) => (
        <Sfx key={f} at={f} src="pop.wav" volume={0.45} />
      ))}
    </SceneFrame>
  );
};

/* ------------------------------------------------------------------ */
/* 6. OUTRO                                                             */
/* ------------------------------------------------------------------ */
export const COutroScene: React.FC = () => {
  const frame = useCurrentFrame();
  const [l0, l1] = CAGE.beats("outro");
  const dur = CAGE.durations.outro;
  const followAt = l1.e + 2;
  const press =
    frame < l1.s
      ? 0.05 + 0.05 * Math.sin(frame / 6)
      : interpolate(frame, [l1.s, l1.s + 8], [0.05, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: Easing.out(Easing.back(1.6)),
        });
  const pulse = frame >= l1.s ? 1 + 0.1 * Math.exp(-(frame - l1.s) / 8) : 1;
  const endFade = 1 - prog(frame, dur - 12, 10, Easing.in(Easing.quad));
  return (
    <SceneFrame
      focus={{ x0: 560, x1: 1360, y0: 470, y1: 1080 }}
      header={
        <div style={{ position: "absolute", inset: 0, opacity: endFade }}>
          <Headline text="YOUR ZONE GROWS WHEN YOU LEAVE IT." start={l0.s} y={260} size={84} out={l1.s - 4} maxWidth={1300} stagger={4} />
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
