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
import part2 from "../timelines/part2.json";

/**
 * Part 2: how to break a plateau. Laid out vertical-first: every scene's graphic
 * sits in a compact ~700px-wide region so it fills a phone screen.
 */
export type P2Scene = "hook" | "track" | "reps" | "fuel" | "deload" | "outro";
export const P2 = createTimeline<P2Scene>(part2 as TimelineData);
const DATA = part2 as TimelineData;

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

const COMPACT = { x0: 620, x1: 1300, y0: 330, y1: 900 };

/* ------------------------------------------------------------------ */
/* 1. HOOK: your bench is stuck                                         */
/* ------------------------------------------------------------------ */
export const P2HookScene: React.FC = () => {
  const frame = useCurrentFrame();
  const [l0, l1] = P2.beats("hook");
  const week = Math.min(
    4,
    1 +
      Math.floor(
        interpolate(frame, [l0.s, l0.e - 6], [0, 4], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        }),
      ),
  );
  const stuckAt = l0.e - 8;
  // grinding rep that never locks out
  const press = 0.3 + 0.22 * Math.sin(frame / 5);
  const board = prog(frame, 0, 6);
  return (
    <SceneFrame
      focus={{ x0: 600, x1: 1320, y0: 330, y1: 920 }}
      header={
        <>
          <Pill
            text="PART 2"
            x={W / 2}
            y={120}
            appear={prog(frame, 0, 6)}
            variant="solid"
          />
          <Headline
            text="YOUR BENCH IS STUCK"
            start={l0.s}
            y={250}
            size={108}
            highlight={["STUCK"]}
            stagger={5}
          />
          <Caption
            text="4 FIXES ↓"
            x={W / 2}
            y={345}
            opacity={prog(frame, l1.s, 6)}
            size={28}
            color="#fff"
          />
        </>
      }
    >
      <Stage>
        <Ground y={900} />
        <g opacity={board}>
          <rect
            x={640}
            y={350}
            width={640}
            height={210}
            rx={18}
            fill="rgba(0,0,0,0.6)"
            stroke="#fff"
            strokeWidth={4}
            filter="url(#softglow)"
          />
          <line
            x1={900}
            y1={372}
            x2={900}
            y2={538}
            stroke="#fff"
            strokeOpacity={0.35}
            strokeWidth={2}
          />
        </g>
        <Spotlight
          x={960}
          y={900}
          intensity={prog(frame, l1.s, 10) * 0.9}
          width={200}
        />
        <Lifter
          x={960}
          y={900}
          size={1.3}
          press={press}
          opacity={prog(frame, 0, 6)}
        />
      </Stage>
      <Caption text="WEEK" x={770} y={385} opacity={board} size={20} />
      <Caption text="BENCH" x={1090} y={385} opacity={board} size={20} />
      <div
        style={{ ...big, left: 770, top: 475, fontSize: 104, opacity: board }}
      >
        {week}
      </div>
      <div
        style={{ ...big, left: 1090, top: 475, fontSize: 104, opacity: board }}
      >
        80<span style={{ fontSize: 38, marginLeft: 6 }}>KG</span>
      </div>
      <Pill
        text="NO PROGRESS"
        x={960}
        y={600}
        appear={prog(frame, stuckAt, 6)}
        variant="solid"
        size={24}
      />
      <Voice data={DATA} scene="hook" />
      {[1, 2, 3].map((w) => (
        <Sfx
          key={w}
          at={l0.s + ((l0.e - 6 - l0.s) / 4) * w}
          src="tick.wav"
          volume={0.35}
        />
      ))}
      <Sfx at={stuckAt} src="drop.wav" volume={0.4} />
      <Sfx at={l1.s} src="pop.wav" volume={0.45} />
    </SceneFrame>
  );
};

/* ------------------------------------------------------------------ */
/* 2. FIX 1: write it down                                              */
/* ------------------------------------------------------------------ */
const SETS = ["80 × 8", "80 × 8", "80 × 7", "80 × 6"];

export const P2TrackScene: React.FC = () => {
  const frame = useCurrentFrame();
  const [l0, l1] = P2.beats("track");
  const rowAt = (i: number) => l0.s + 10 + i * ((l0.d - 10) / 4);
  const guessAt = l1.s + l1.d * 0.5;
  const card = prog(frame, 0, 8);
  return (
    <SceneFrame
      focus={COMPACT}
      header={
        <>
          <Pill
            text="FIX 1"
            x={W / 2}
            y={120}
            appear={prog(frame, 0, 6)}
            variant="solid"
          />
          <Headline
            text="WRITE IT DOWN"
            start={l0.s + 8}
            y={250}
            size={112}
            highlight={["DOWN"]}
            stagger={5}
          />
        </>
      }
    >
      <Stage>
        <g opacity={card}>
          <rect
            x={660}
            y={340}
            width={600}
            height={470}
            rx={22}
            fill="rgba(0,0,0,0.6)"
            stroke="#fff"
            strokeWidth={4}
            filter="url(#softglow)"
          />
          <line
            x1={700}
            y1={430}
            x2={1220}
            y2={430}
            stroke="#fff"
            strokeOpacity={0.5}
            strokeWidth={2}
          />
          {SETS.map((_, i) => (
            <line
              key={i}
              x1={700}
              y1={520 + i * 80}
              x2={1220}
              y2={520 + i * 80}
              stroke="#fff"
              strokeOpacity={0.15}
              strokeWidth={2}
            />
          ))}
        </g>
        {SETS.map((_, i) => {
          const p = prog(frame, rowAt(i) + 4, 6);
          const cx = 1180;
          const cy = 480 + i * 80;
          return (
            <polyline
              key={i}
              points={`${cx - 14},${cy + 1} ${cx - 4},${cy + 11} ${cx + 15},${cy - 11}`}
              fill="none"
              stroke="#fff"
              strokeWidth={5}
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity={p}
              filter="url(#softglow)"
            />
          );
        })}
      </Stage>
      <Caption
        text="BENCH · WEEK 6"
        x={700}
        y={392}
        opacity={card}
        size={22}
        align="left"
        color="#fff"
      />
      {SETS.map((txt, i) => {
        const p = prog(frame, rowAt(i), 6);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: 700,
              top: 480 + i * 80,
              translate: `${(1 - p) * -30}px -50%`,
              opacity: p,
              fontFamily,
              fontWeight: 700,
              fontSize: 40,
              color: "#fff",
              letterSpacing: "0.04em",
              whiteSpace: "nowrap",
            }}
          >
            <span
              style={{
                opacity: 0.55,
                fontSize: 26,
                letterSpacing: "0.2em",
                marginRight: 28,
              }}
            >
              SET {i + 1}
            </span>
            {txt}
            <span style={{ fontSize: 24, opacity: 0.6, marginLeft: 6 }}>
              KG
            </span>
          </div>
        );
      })}
      <Pill
        text="NO LOG = GUESSING"
        x={960}
        y={870}
        appear={prog(frame, guessAt, 6)}
        variant="solid"
        size={26}
      />
      <Voice data={DATA} scene="track" />
      {SETS.map((_, i) => (
        <Sfx key={i} at={rowAt(i)} src="tick.wav" volume={0.4} />
      ))}
      <Sfx at={guessAt} src="pop.wav" volume={0.5} />
    </SceneFrame>
  );
};

/* ------------------------------------------------------------------ */
/* 3. FIX 2: add a rep, then add weight (double progression)            */
/* ------------------------------------------------------------------ */
export const P2RepsScene: React.FC = () => {
  const frame = useCurrentFrame();
  const [l0, l1] = P2.beats("reps");
  const incStart = l0.s + l0.d * 0.6;
  const incEnd = l1.s + l1.d * 0.35;
  const incAt = [0, 1, 2, 3].map(
    (i) => incStart + ((incEnd - incStart) / 3) * i,
  );
  const flipAt = l1.s + l1.d * 0.68;
  const flipped = frame >= flipAt;
  const reps = flipped ? 8 : 8 + incAt.filter((f) => frame >= f).length;
  const weight = flipped ? "82.5" : "80";
  const flash = flipped ? Math.exp(-(frame - flipAt) / 4) : 0;
  return (
    <SceneFrame
      focus={COMPACT}
      header={
        <>
          <Pill
            text="FIX 2"
            x={W / 2}
            y={120}
            appear={prog(frame, 0, 6)}
            variant="solid"
          />
          <Headline
            text="ADD A REP"
            start={l0.s + 20}
            y={250}
            size={120}
            highlight={["REP"]}
            out={l1.s - 4}
            stagger={5}
          />
          <Headline
            text="THEN ADD WEIGHT"
            start={l1.s}
            y={250}
            size={112}
            highlight={["WEIGHT"]}
            stagger={5}
          />
        </>
      }
    >
      <Stage>
        {new Array(12).fill(0).map((_, i) => {
          const on = i < reps;
          const x = 630 + i * 60 + 30;
          return (
            <circle
              key={i}
              cx={x}
              cy={780}
              r={19}
              fill={on ? "#fff" : "none"}
              stroke="#fff"
              strokeOpacity={on ? 1 : 0.3}
              strokeWidth={3}
              filter={on ? "url(#softglow)" : undefined}
              opacity={prog(frame, i, 6)}
            />
          );
        })}
      </Stage>
      <div
        style={{
          ...big,
          left: 960,
          top: 450,
          fontSize: 170,
          scale: 1 + 0.12 * flash,
        }}
      >
        {weight}
        <span style={{ fontSize: 60, marginLeft: 10 }}>KG</span>
      </div>
      <div style={{ ...big, left: 960, top: 630, fontSize: 120 }}>× {reps}</div>
      <Caption
        text="REPS"
        x={630}
        y={730}
        opacity={prog(frame, 0, 6)}
        size={20}
        align="left"
      />
      <Caption
        text="12 = GO HEAVIER"
        x={1350}
        y={730}
        opacity={prog(frame, l1.s, 6)}
        size={20}
        align="right"
        color="#fff"
      />
      <Pill
        text="+2.5KG"
        x={1270}
        y={360}
        appear={prog(frame, flipAt, 6)}
        variant="solid"
        size={26}
      />
      <Voice data={DATA} scene="reps" />
      {incAt.map((f) => (
        <Sfx key={f} at={f} src="tick.wav" volume={0.45} />
      ))}
      <Sfx at={flipAt} src="pop.wav" volume={0.6} />
    </SceneFrame>
  );
};

/* ------------------------------------------------------------------ */
/* 4. FIX 3: eat enough protein, sleep                                  */
/* ------------------------------------------------------------------ */
export const P2FuelScene: React.FC = () => {
  const frame = useCurrentFrame();
  const [l0, l1] = P2.beats("fuel");
  const protein = prog(frame, l0.s + l0.d * 0.4, 18);
  const sleep = prog(frame, l1.s + 4, 22);
  const charge = 0.4 * protein + 0.6 * sleep; // battery fills with recovery
  const recoveryAt = l1.s + l1.d * 0.6;
  const segs = 5;
  const lit = Math.round(charge * segs * 10) / 10;
  return (
    <SceneFrame
      focus={COMPACT}
      header={
        <>
          <Pill
            text="FIX 3"
            x={W / 2}
            y={120}
            appear={prog(frame, 0, 6)}
            variant="solid"
          />
          <Headline
            text="EAT ENOUGH PROTEIN"
            start={l0.s + 10}
            y={250}
            size={100}
            highlight={["PROTEIN"]}
            out={l1.s - 4}
            stagger={4}
          />
          <Headline
            text="SLEEP IS TRAINING"
            start={l1.s}
            y={250}
            size={104}
            highlight={["SLEEP"]}
            stagger={4}
          />
        </>
      }
    >
      <Stage>
        <g opacity={prog(frame, 0, 6)}>
          <rect
            x={680}
            y={350}
            width={530}
            height={220}
            rx={26}
            fill="none"
            stroke="#fff"
            strokeWidth={6}
            filter="url(#softglow)"
          />
          <rect x={1214} y={420} width={28} height={80} rx={8} fill="#fff" />
          {new Array(segs).fill(0).map((_, i) => {
            const on = Math.min(1, Math.max(0, lit - i));
            return (
              <rect
                key={i}
                x={702 + i * 100}
                y={372}
                width={86}
                height={176}
                rx={12}
                fill="#fff"
                opacity={on}
                filter="url(#glow)"
              />
            );
          })}
        </g>
        {[
          { y: 700, p: protein },
          { y: 810, p: sleep },
        ].map((r, i) => (
          <g key={i} opacity={prog(frame, 2 + i * 2, 6)}>
            <rect
              x={680}
              y={r.y - 10}
              width={560}
              height={20}
              rx={10}
              fill="none"
              stroke="#fff"
              strokeOpacity={0.4}
              strokeWidth={2}
            />
            <rect
              x={682}
              y={r.y - 8}
              width={556 * r.p}
              height={16}
              rx={8}
              fill="#fff"
              filter="url(#glow)"
            />
          </g>
        ))}
      </Stage>
      <div
        style={{
          ...big,
          left: 945,
          top: 460,
          fontSize: 64,
          color: "#000",
          textShadow: "none",
          opacity: charge > 0.5 ? 1 : 0,
        }}
      >
        {Math.round(charge * 100)}%
      </div>
      <Caption
        text="PROTEIN · 1.6G/KG"
        x={680}
        y={662}
        opacity={prog(frame, 2, 6)}
        size={22}
        align="left"
        color="#fff"
      />
      <Caption
        text="SLEEP · 7–9 HRS"
        x={680}
        y={772}
        opacity={prog(frame, 4, 6)}
        size={22}
        align="left"
        color="#fff"
      />
      <Pill
        text="BUILT IN RECOVERY"
        x={960}
        y={880}
        appear={prog(frame, recoveryAt, 6)}
        variant="solid"
        size={24}
      />
      <Voice data={DATA} scene="fuel" />
      <Sfx at={l0.s + l0.d * 0.4} src="tick.wav" volume={0.4} />
      <Sfx at={l1.s + 4} src="tick.wav" volume={0.4} />
      <Sfx at={recoveryAt} src="pop.wav" volume={0.5} />
    </SceneFrame>
  );
};

/* ------------------------------------------------------------------ */
/* 5. FIX 4: deload, then come back stronger                            */
/* ------------------------------------------------------------------ */
const WEEKS = [0.55, 0.65, 0.75, 0.35, 0.92];
const BASE = 820;
const MAXH = 400;

export const P2DeloadScene: React.FC = () => {
  const frame = useCurrentFrame();
  const [l0, l1] = P2.beats("deload");
  const barAt = [2, 6, 10, l0.s + l0.d * 0.6, l1.s + l1.d * 0.4];
  return (
    <SceneFrame
      focus={COMPACT}
      header={
        <>
          <Pill
            text="FIX 4"
            x={W / 2}
            y={120}
            appear={prog(frame, 0, 6)}
            variant="solid"
          />
          <Headline
            text="TAKE A LIGHTER WEEK"
            start={l0.s + 10}
            y={250}
            size={100}
            highlight={["LIGHTER"]}
            out={l1.s - 4}
            stagger={4}
          />
          <Headline
            text="COME BACK STRONGER"
            start={l1.s}
            y={250}
            size={104}
            highlight={["STRONGER"]}
            stagger={4}
          />
        </>
      }
    >
      <Stage>
        <line
          x1={640}
          y1={BASE}
          x2={1280}
          y2={BASE}
          stroke="#fff"
          strokeOpacity={0.5}
          strokeWidth={3}
        />
        {WEEKS.map((h, i) => {
          const p = prog(frame, barAt[i], 10, Easing.out(Easing.back(1.4)));
          const x = 660 + i * 130;
          const hh = MAXH * h * p;
          const deload = i === 3;
          const pr = i === 4;
          return (
            <rect
              key={i}
              x={x}
              y={BASE - hh}
              width={80}
              height={hh}
              rx={10}
              fill={deload ? "none" : "#fff"}
              fillOpacity={pr ? 1 : 0.85}
              stroke="#fff"
              strokeWidth={deload ? 4 : 0}
              strokeDasharray={deload ? "10 8" : undefined}
              filter={pr ? "url(#glow)" : undefined}
            />
          );
        })}
      </Stage>
      {WEEKS.map((_, i) => (
        <Caption
          key={i}
          text={`W${i + 1}`}
          x={700 + i * 130}
          y={860}
          opacity={prog(frame, barAt[i], 6)}
          size={22}
        />
      ))}
      <Pill
        text="DELOAD"
        x={1090}
        y={BASE - MAXH * 0.35 - 50}
        appear={prog(frame, barAt[3] + 6, 6)}
        size={20}
      />
      <Pill
        text="NEW PR"
        x={1220}
        y={BASE - MAXH * 0.92 - 50}
        appear={prog(frame, barAt[4] + 8, 6)}
        variant="solid"
        size={24}
      />
      <Voice data={DATA} scene="deload" />
      {barAt.map((f, i) => (
        <Sfx
          key={i}
          at={f}
          src={i === 4 ? "pop.wav" : "tick.wav"}
          volume={i === 4 ? 0.6 : 0.35}
        />
      ))}
      <Sfx at={barAt[3]} src="drop.wav" volume={0.35} />
    </SceneFrame>
  );
};

/* ------------------------------------------------------------------ */
/* 6. OUTRO: the lift finally goes up                                   */
/* ------------------------------------------------------------------ */
export const P2OutroScene: React.FC = () => {
  const frame = useCurrentFrame();
  const [l0, l1] = P2.beats("outro");
  const dur = P2.durations.outro;
  const followAt = l1.e + 2;
  // grinding until "Show up anyway" — then it locks out
  const press =
    frame < l1.s
      ? 0.3 + 0.15 * Math.sin(frame / 5)
      : interpolate(frame, [l1.s, l1.s + 8], [0.3, 1], {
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
          <Headline
            text="PLATEAUS END WHEN YOU DON'T QUIT."
            start={l0.s}
            y={260}
            size={84}
            out={l1.s - 4}
            maxWidth={1300}
            stagger={4}
          />
          <Headline
            text="SHOW UP ANYWAY."
            start={l1.s}
            y={250}
            size={140}
            highlight={["ANYWAY."]}
            stagger={6}
          />
        </div>
      }
    >
      <div style={{ position: "absolute", inset: 0, opacity: endFade }}>
        <Stage>
          <Ground opacity={0.6} />
          <Spotlight x={960} intensity={prog(frame, 0, 8)} width={230} />
          <g
            transform={`translate(960 ${GROUND}) scale(${pulse}) translate(-960 ${-GROUND})`}
          >
            <Lifter x={960} size={1.25} press={press} />
          </g>
        </Stage>
        <Pill
          text="FOLLOW FOR MORE"
          x={W / 2}
          y={920}
          appear={prog(frame, followAt, 6)}
          variant="solid"
          size={26}
        />
        <Caption
          text={HANDLE}
          x={W / 2}
          y={990}
          opacity={prog(frame, followAt + 4, 6)}
          size={20}
        />
      </div>
      <Voice data={DATA} scene="outro" />
      <Sfx at={l1.s} src="impact.wav" volume={0.7} />
      <Sfx at={followAt} src="pop.wav" volume={0.45} />
    </SceneFrame>
  );
};
