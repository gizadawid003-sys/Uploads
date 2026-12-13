import type React from "react";
import { Audio } from "@remotion/media";
import {
  Easing,
  interpolate,
  Sequence,
  staticFile,
  useCurrentFrame,
} from "remotion";
import {
  Caption,
  Figure,
  fontFamily,
  GLOW_TEXT,
  Ground,
  GROUND,
  Headline,
  Pill,
  prog,
  SceneFrame,
  Spotlight,
  Stage,
  W,
} from "./primitives";

const Sfx: React.FC<{ at: number; src: string; volume?: number }> = ({ at, src, volume = 0.6 }) => (
  <Sequence from={at} layout="none">
    <Audio src={staticFile(src)} volume={volume} />
  </Sequence>
);

/* ------------------------------------------------------------------ */
/* 1. HOOK: most people quit                                           */
/* ------------------------------------------------------------------ */
const S1_XS = [360, 510, 660, 810, 960, 1110, 1260, 1410, 1560];
const S1_SURVIVOR = 4;
const S1_ORDER = [0, 8, 2, 6, 1, 7, 3, 5];
const S1_FIRST = 62;
const S1_GAP = 11;

export const HookScene: React.FC = () => {
  const frame = useCurrentFrame();
  const removedAt = (i: number) => S1_FIRST + S1_ORDER.indexOf(i) * S1_GAP;
  const removed = S1_ORDER.filter((i) => frame >= removedAt(i) + 4).length;
  const light = prog(frame, 158, 22);
  return (
    <SceneFrame>
      <Stage>
        <Ground />
        <Spotlight x={960} intensity={light} />
        {S1_XS.map((x, i) => {
          if (i === S1_SURVIVOR) {
            return (
              <Figure
                key={i}
                x={x}
                color={light > 0.5 ? "#fff" : "#a8a8a8"}
                opacity={prog(frame, 20 + i * 2, 14)}
                glow={light > 0.5}
              />
            );
          }
          const r = prog(frame, removedAt(i), 12, Easing.in(Easing.quad));
          return (
            <g key={i} transform={`translate(0 ${r * 30})`}>
              <Figure
                x={x}
                color="#8c8c8c"
                glow={false}
                opacity={prog(frame, 20 + i * 2, 14) * (1 - r)}
              />
            </g>
          );
        })}
      </Stage>
      <Pill text="REAL TALK" x={W / 2} y={120} appear={prog(frame, 0, 12)} variant="solid" />
      <Headline text="MOST PEOPLE QUIT" start={8} y={250} highlight={["QUIT"]} size={104} />
      <Caption text="BEFORE WEEK 3" x={W / 2} y={340} opacity={prog(frame, 40, 14)} size={26} />
      <Caption text="STILL TRAINING" x={W / 2} y={880} opacity={prog(frame, 50, 12)} />
      <div
        style={{
          position: "absolute",
          left: W / 2,
          top: 945,
          translate: "-50% -50%",
          fontFamily,
          fontWeight: 800,
          fontSize: 76,
          color: "#fff",
          textShadow: GLOW_TEXT,
          opacity: prog(frame, 50, 12),
        }}
      >
        {9 - removed}
      </div>
      <Pill text="YOU?" x={960} y={590} appear={prog(frame, 172, 10)} />
      <Sfx at={2} src="whoosh.wav" volume={0.5} />
      {S1_ORDER.map((i) => (
        <Sfx key={i} at={removedAt(i)} src="drop.wav" volume={0.35} />
      ))}
      <Sfx at={158} src="whoosh.wav" volume={0.35} />
      <Sfx at={172} src="pop.wav" volume={0.5} />
    </SceneFrame>
  );
};

/* ------------------------------------------------------------------ */
/* 2. EXPECTATION VS REALITY graph                                     */
/* ------------------------------------------------------------------ */
const OX = 640;
const OY = 860;
const REALITY: [number, number][] = [
  [640, 860], [760, 800], [850, 806], [930, 798], [1010, 804], [1070, 720],
  [1150, 728], [1230, 722], [1290, 640], [1370, 650], [1420, 560], [1500, 572],
  [1560, 500], [1640, 470],
];
const segLens = REALITY.slice(1).map((p, i) =>
  Math.hypot(p[0] - REALITY[i][0], p[1] - REALITY[i][1]),
);
const TOTAL = segLens.reduce((a, b) => a + b, 0);
const pointAt = (t: number): [number, number] => {
  let d = t * TOTAL;
  for (let i = 0; i < segLens.length; i++) {
    if (d <= segLens[i]) {
      const k = d / segLens[i];
      return [
        REALITY[i][0] + (REALITY[i + 1][0] - REALITY[i][0]) * k,
        REALITY[i][1] + (REALITY[i + 1][1] - REALITY[i][1]) * k,
      ];
    }
    d -= segLens[i];
  }
  return REALITY[REALITY.length - 1];
};

export const GraphScene: React.FC = () => {
  const frame = useCurrentFrame();
  const exp = prog(frame, 32, 40, Easing.inOut(Easing.cubic));
  const real = prog(frame, 120, 72, Easing.inOut(Easing.sin));
  const [hx, hy] = pointAt(real);
  const expEnd = [OX + (1640 - OX) * exp, OY + (440 - OY) * exp];
  return (
    <SceneFrame>
      <Stage>
        <Ground y={OY} />
        <g opacity={prog(frame, 10, 16)}>
          <line x1={OX} y1={OY} x2={1680} y2={OY} stroke="#fff" strokeOpacity={0.5} strokeWidth={3} />
          <line x1={OX} y1={OY} x2={OX} y2={400} stroke="#fff" strokeOpacity={0.5} strokeWidth={3} />
        </g>
        <line
          x1={OX}
          y1={OY}
          x2={expEnd[0]}
          y2={expEnd[1]}
          stroke="#fff"
          strokeWidth={4}
          strokeDasharray="14 12"
          opacity={interpolate(real, [0, 0.3], [0.9, 0.3], { extrapolateRight: "clamp" })}
        />
        <polyline
          points={REALITY.map((p) => p.join(",")).join(" ")}
          fill="none"
          stroke="#fff"
          strokeWidth={6}
          strokeLinejoin="round"
          strokeLinecap="round"
          pathLength={1}
          strokeDasharray="1 1"
          strokeDashoffset={1 - real}
          filter="url(#glow)"
        />
        {real > 0.001 && real < 0.999 ? (
          <circle cx={hx} cy={hy} r={11} fill="#fff" filter="url(#glow)" />
        ) : null}
        <line
          x1={890}
          y1={790}
          x2={890}
          y2={690}
          stroke="#fff"
          strokeOpacity={0.6 * prog(frame, 186, 12)}
          strokeWidth={2}
          strokeDasharray="5 7"
        />
        <Figure x={470} y={OY} opacity={prog(frame, 6, 14)} />
      </Stage>
      <Pill text="EXPECTATION VS REALITY" x={W / 2} y={120} appear={prog(frame, 0, 12)} variant="solid" />
      <Headline text="YOU EXPECT A STRAIGHT LINE" start={6} y={250} size={84} out={100} highlight={["STRAIGHT"]} />
      <Headline text="BUT PROGRESS LOOKS LIKE THIS" start={110} y={250} size={84} highlight={["THIS"]} />
      <Caption text="STRENGTH" x={OX} y={380} opacity={prog(frame, 14, 14)} size={18} />
      <Caption text="WEEKS" x={1680} y={900} opacity={prog(frame, 14, 14)} size={18} align="right" />
      <Pill text="EXPECTATION" x={1640} y={410} appear={prog(frame, 72, 10)} size={18} />
      <Pill text="PLATEAU" x={890} y={760} appear={prog(frame, 156, 10)} size={16} />
      <Pill text="MOST QUIT HERE" x={890} y={660} appear={prog(frame, 192, 10)} variant="solid" size={20} />
      <Sfx at={2} src="whoosh.wav" volume={0.5} />
      <Sfx at={72} src="pop.wav" volume={0.45} />
      <Sfx at={108} src="whoosh.wav" volume={0.35} />
      <Sfx at={156} src="pop.wav" volume={0.45} />
      <Sfx at={192} src="pop.wav" volume={0.55} />
    </SceneFrame>
  );
};

/* ------------------------------------------------------------------ */
/* 3. THE MATHS: +2.5kg a month                                        */
/* ------------------------------------------------------------------ */
const COUNT_START = 40;
const COUNT_DUR = 130;
const monthAt = (f: number) =>
  Math.floor(
    interpolate(f, [COUNT_START, COUNT_START + COUNT_DUR], [0, 32], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.inOut(Easing.quad),
    }),
  );
const TICK_FRAMES = (() => {
  const out: number[] = [];
  for (let f = COUNT_START; f <= COUNT_START + COUNT_DUR; f++) {
    if (monthAt(f) !== monthAt(f - 1)) out.push(f);
  }
  return out;
})();

export const MathsScene: React.FC = () => {
  const frame = useCurrentFrame();
  const month = monthAt(frame);
  const bench = 60 + month * 2.5;
  const done = prog(frame, COUNT_START + COUNT_DUR, 12);
  const board = prog(frame, 10, 18);
  const fill = (bench - 60) / 80;
  const num: React.CSSProperties = {
    fontFamily,
    fontWeight: 800,
    fontSize: 128,
    color: "#fff",
    textShadow: GLOW_TEXT,
    fontVariantNumeric: "tabular-nums",
    lineHeight: 1,
  };
  return (
    <SceneFrame>
      <Stage>
        <Ground />
        <g opacity={board}>
          <rect x={520} y={360} width={880} height={290} rx={18} fill="rgba(0,0,0,0.6)" stroke="#fff" strokeWidth={4} filter="url(#softglow)" />
          <line x1={800} y1={385} x2={800} y2={625} stroke="#fff" strokeOpacity={0.35} strokeWidth={2} />
          <line x1={620} y1={650} x2={620} y2={GROUND} stroke="#fff" strokeWidth={4} />
          <line x1={1300} y1={650} x2={1300} y2={GROUND} stroke="#fff" strokeWidth={4} />
          <rect x={520} y={700} width={880} height={16} rx={8} fill="none" stroke="#fff" strokeOpacity={0.5} strokeWidth={2} />
          <rect x={522} y={702} width={876 * fill} height={12} rx={6} fill="#fff" filter="url(#glow)" />
        </g>
        <Figure x={350} pointing={prog(frame, 30, 14)} opacity={prog(frame, 4, 14)} />
      </Stage>
      <Pill text="THE MATHS" x={W / 2} y={120} appear={prog(frame, 0, 12)} variant="solid" />
      <Headline text="+2.5KG A MONTH" start={6} y={240} size={100} highlight={["+2.5KG"]} />
      <Caption text="MONTH" x={660} y={400} opacity={board} size={20} />
      <Caption text="BENCH" x={1100} y={400} opacity={board} size={20} />
      <div style={{ position: "absolute", left: 660, top: 525, translate: "-50% -50%", opacity: board, ...num }}>
        {month}
      </div>
      <div style={{ position: "absolute", left: 1100, top: 525, translate: "-50% -50%", opacity: board, ...num }}>
        {bench % 1 === 0 ? bench : bench.toFixed(1)}
        <span style={{ fontSize: 44, marginLeft: 8 }}>KG</span>
      </div>
      <Caption text="GOAL: 140KG" x={1400} y={750} opacity={board} size={18} align="right" />
      <Pill text="GOAL HIT" x={1570} y={708} appear={done} variant="solid" size={20} />
      <Headline text="BORING. SLOW. IT WORKS." start={182} y={940} size={56} stagger={6} />
      <Sfx at={2} src="whoosh.wav" volume={0.5} />
      {TICK_FRAMES.map((f) => (
        <Sfx key={f} at={f} src="tick.wav" volume={0.5} />
      ))}
      <Sfx at={COUNT_START + COUNT_DUR} src="pop.wav" volume={0.6} />
    </SceneFrame>
  );
};

/* ------------------------------------------------------------------ */
/* 4. PRIORITY LIST                                                    */
/* ------------------------------------------------------------------ */
const ROWS: { label: string; value: number }[] = [
  { label: "CONSISTENCY", value: 0.95 },
  { label: "SLEEP", value: 0.86 },
  { label: "PROTEIN", value: 0.8 },
  { label: "YOUR PROGRAM", value: 0.72 },
  { label: "MOTIVATION", value: 0.12 },
];
const BAR_X = 1180;
const BAR_W = 460;

export const PriorityScene: React.FC = () => {
  const frame = useCurrentFrame();
  const strike = prog(frame, 150, 14);
  return (
    <SceneFrame>
      <Stage>
        <Ground />
        <Figure x={480} pointing={prog(frame, 36, 14)} opacity={prog(frame, 4, 14)} />
        {ROWS.map((r, i) => {
          const y = 430 + i * 80;
          const isMot = i === ROWS.length - 1;
          const p = prog(frame, 40 + i * 14, 30);
          const flicker = isMot ? 0.45 + 0.4 * Math.abs(Math.sin(frame * 0.9) * Math.sin(frame * 0.37)) : 1;
          return (
            <g key={r.label} opacity={prog(frame, 30 + i * 8, 12)}>
              <rect x={BAR_X} y={y - 9} width={BAR_W} height={18} rx={9} fill="none" stroke="#fff" strokeOpacity={0.4} strokeWidth={2} />
              <rect
                x={BAR_X + 2}
                y={y - 7}
                width={(BAR_W - 4) * r.value * p}
                height={14}
                rx={7}
                fill="#fff"
                opacity={flicker}
                filter={isMot ? undefined : "url(#glow)"}
              />
            </g>
          );
        })}
        <line
          x1={850}
          y1={750}
          x2={850 + 250 * strike}
          y2={750}
          stroke="#fff"
          strokeWidth={5}
          strokeLinecap="round"
          filter="url(#glow)"
        />
      </Stage>
      <Pill text="PRIORITY LIST" x={W / 2} y={120} appear={prog(frame, 0, 12)} variant="solid" />
      <Headline text="WHAT ACTUALLY BUILDS STRENGTH" start={6} y={240} size={74} highlight={["STRENGTH"]} />
      <Caption text="WHAT MATTERS" x={1180} y={360} opacity={prog(frame, 26, 12)} size={18} align="left" />
      {ROWS.map((r, i) => (
        <Caption
          key={r.label}
          text={r.label}
          x={1130}
          y={430 + i * 80}
          size={24}
          align="right"
          color={i === ROWS.length - 1 ? "rgba(255,255,255,0.45)" : "#fff"}
          opacity={prog(frame, 30 + i * 8, 12)}
        />
      ))}
      <Pill text="UNRELIABLE" x={1500} y={808} appear={prog(frame, 164, 10)} size={18} />
      <Sfx at={2} src="whoosh.wav" volume={0.5} />
      {ROWS.map((r, i) => (
        <Sfx key={r.label} at={40 + i * 14} src="tick.wav" volume={0.45} />
      ))}
      <Sfx at={150} src="whoosh.wav" volume={0.3} />
      <Sfx at={164} src="pop.wav" volume={0.5} />
    </SceneFrame>
  );
};

/* ------------------------------------------------------------------ */
/* 5. CALENDAR: you need most days                                     */
/* ------------------------------------------------------------------ */
const COLS = 12;
const ROWS_N = 4;
const CELL = 60;
const GAP = 14;
const GX = 560;
const GY = 430;
const MISSED = new Set([5, 14, 23, 31, 42]);
const CELL_START = 30;
const CELL_STEP = 2.4;

export const CalendarScene: React.FC = () => {
  const frame = useCurrentFrame();
  const total = COLS * ROWS_N;
  let filled = 0;
  let hit = 0;
  for (let i = 0; i < total; i++) {
    if (frame >= CELL_START + i * CELL_STEP + 3) {
      filled++;
      if (!MISSED.has(i)) hit++;
    }
  }
  const pct = filled === 0 ? 0 : Math.round((hit / filled) * 100);
  return (
    <SceneFrame>
      <Stage>
        <Ground />
        <Figure x={380} opacity={prog(frame, 4, 14)} />
        {new Array(total).fill(0).map((_, i) => {
          const c = Math.floor(i / ROWS_N);
          const r = i % ROWS_N;
          const x = GX + c * (CELL + GAP);
          const y = GY + r * (CELL + GAP);
          const p = prog(frame, CELL_START + i * CELL_STEP, 10);
          const miss = MISSED.has(i);
          const cx = x + CELL / 2;
          const cy = y + CELL / 2;
          return (
            <g key={i}>
              <rect x={x} y={y} width={CELL} height={CELL} rx={10} fill="none" stroke="#fff" strokeOpacity={0.22 * prog(frame, 8, 16)} strokeWidth={2} />
              <g opacity={p} transform={`translate(${cx} ${cy}) scale(${0.6 + 0.4 * p}) translate(${-cx} ${-cy})`}>
                {miss ? (
                  <g stroke="#fff" strokeOpacity={0.4} strokeWidth={4} strokeLinecap="round">
                    <line x1={cx - 12} y1={cy - 12} x2={cx + 12} y2={cy + 12} />
                    <line x1={cx + 12} y1={cy - 12} x2={cx - 12} y2={cy + 12} />
                  </g>
                ) : (
                  <>
                    <rect x={x} y={y} width={CELL} height={CELL} rx={10} fill="#fff" fillOpacity={0.12} stroke="#fff" strokeWidth={2.5} />
                    <polyline
                      points={`${cx - 14},${cy + 1} ${cx - 4},${cy + 11} ${cx + 15},${cy - 11}`}
                      fill="none"
                      stroke="#fff"
                      strokeWidth={5}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      filter="url(#softglow)"
                    />
                  </>
                )}
              </g>
            </g>
          );
        })}
      </Stage>
      <Pill text="EVERY WEEK" x={W / 2} y={120} appear={prog(frame, 0, 12)} variant="solid" />
      <Headline text="YOU DON'T NEED PERFECT" start={6} y={250} size={88} out={100} highlight={["PERFECT"]} />
      <Headline text="YOU NEED MOST DAYS" start={110} y={250} size={88} highlight={["MOST"]} />
      <Caption text="12 WEEKS × 4 SESSIONS" x={GX} y={395} opacity={prog(frame, 14, 12)} size={18} align="left" />
      <Caption text="SHOWED UP" x={1700} y={520} opacity={prog(frame, 24, 12)} size={20} />
      <div
        style={{
          position: "absolute",
          left: 1700,
          top: 600,
          translate: "-50% -50%",
          fontFamily,
          fontWeight: 800,
          fontSize: 92,
          color: "#fff",
          textShadow: GLOW_TEXT,
          fontVariantNumeric: "tabular-nums",
          opacity: prog(frame, 24, 12),
        }}
      >
        {pct}%
      </div>
      <Pill text="STILL PROGRESSING" x={1700} y={690} appear={prog(frame, 160, 10)} size={16} />
      <Sfx at={2} src="whoosh.wav" volume={0.5} />
      {new Array(total).fill(0).map((_, i) =>
        i % 2 === 0 ? <Sfx key={i} at={Math.round(CELL_START + i * CELL_STEP)} src="tick.wav" volume={0.3} /> : null,
      )}
      <Sfx at={108} src="whoosh.wav" volume={0.35} />
      <Sfx at={160} src="pop.wav" volume={0.5} />
    </SceneFrame>
  );
};

/* ------------------------------------------------------------------ */
/* 6. OUTRO: show up anyway                                            */
/* ------------------------------------------------------------------ */
export const OutroScene: React.FC = () => {
  const frame = useCurrentFrame();
  const light = prog(frame, 0, 24);
  const pulse = frame >= 112 ? 1 + 0.12 * Math.exp(-(frame - 112) / 8) : 1;
  const endFade = 1 - prog(frame, 205, 20, Easing.in(Easing.quad));
  return (
    <SceneFrame>
      <div style={{ position: "absolute", inset: 0, opacity: endFade }}>
        <Stage>
          <Ground opacity={0.6} />
          <Spotlight x={960} intensity={light} width={210} />
          <g transform={`translate(960 ${GROUND}) scale(${pulse}) translate(-960 ${-GROUND})`}>
            <Figure x={960} size={1.15} />
          </g>
        </Stage>
        <Headline text="THE BAR DOESN'T CARE HOW YOU FEEL." start={12} y={260} size={80} out={100} maxWidth={1300} />
        <Headline text="SHOW UP ANYWAY." start={112} y={250} size={130} highlight={["ANYWAY."]} stagger={6} />
        <Pill text="FOLLOW FOR PART 2" x={W / 2} y={920} appear={prog(frame, 160, 12)} variant="solid" size={26} />
        <Caption text="@YOURHANDLE" x={W / 2} y={990} opacity={prog(frame, 170, 12)} size={20} />
      </div>
      <Sfx at={4} src="whoosh.wav" volume={0.4} />
      <Sfx at={112} src="impact.wav" volume={0.8} />
      <Sfx at={160} src="pop.wav" volume={0.5} />
    </SceneFrame>
  );
};
