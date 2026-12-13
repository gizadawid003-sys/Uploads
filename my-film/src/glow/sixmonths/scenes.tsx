import type React from "react";
import { Easing, interpolate, useCurrentFrame } from "remotion";
import { Figure, Ground, GROUND, Headline, Lifter, Pill, prog, SceneFrame, Spotlight, Stage } from "../primitives";
import { Sfx, Voice } from "../shell";
import type { TimelineData } from "../timeline";
import { beatsOf, big, clamp, COMPACT, Flash, makeOutro, scaleAt, shake } from "../kit";
import tl from "../timelines/sixmonths.json";

/** "You in 6 months if you start today vs if you don't." Voice + SFX only. */
export const DATA = tl as TimelineData;
const B = (s: string) => beatsOf(DATA, s);

const LX = 800; // starts today
const RX = 1120; // starts "Monday"

const Divider: React.FC<{ opacity?: number }> = ({ opacity = 1 }) => (
  <rect x={958} y={470} width={4} height={GROUND - 470} fill="#fff" opacity={0.22 * opacity} />
);

/** Labelled progress bar (stage coords). */
const Bar: React.FC<{ x: number; y: number; label: string; value: number; opacity?: number }> = ({ x, y, label, value, opacity = 1 }) => (
  <div style={{ position: "absolute", left: x - 110, top: y, width: 220, opacity }}>
    <div
      style={{
        fontFamily: "Montserrat",
        fontWeight: 700,
        fontSize: 17,
        letterSpacing: "0.18em",
        color: "rgba(255,255,255,0.8)",
        marginBottom: 6,
      }}
    >
      {label}
    </div>
    <div style={{ height: 16, borderRadius: 8, border: "2px solid rgba(255,255,255,0.6)", overflow: "hidden" }}>
      <div
        style={{
          height: "100%",
          width: `${Math.max(0, Math.min(1, value)) * 100}%`,
          background: "#fff",
          boxShadow: "0 0 12px rgba(255,255,255,0.9)",
        }}
      />
    </div>
  </div>
);

const Month: React.FC<{ n: string; pop?: number }> = ({ n, pop = 1 }) => (
  <div style={{ ...big, left: 960, top: 410, fontSize: 64, scale: pop }}>{n}</div>
);

/* 1. HOOK ------------------------------------------------------------- */
const Hook: React.FC = () => {
  const frame = useCurrentFrame();
  const [l0, l1] = B("hook");
  const inL = interpolate(frame, [1, 7], [0, 1], { ...clamp, easing: Easing.out(Easing.back(2)) });
  const inR = interpolate(frame, [5, 11], [0, 1], { ...clamp, easing: Easing.out(Easing.back(2)) });
  const vs = prog(frame, l1.s + 2, 6);
  return (
    <SceneFrame
      focus={COMPACT}
      header={
        <>
          <Headline text="THIS IS YOU IN 6 MONTHS" start={l0.s} y={250} size={104} highlight={["YOU"]} out={l1.s - 4} stagger={4} />
          <Headline text="TWO VERSIONS. PICK ONE." start={l1.s} y={250} size={108} highlight={["ONE."]} stagger={4} />
        </>
      }
    >
      <Stage>
        <Ground opacity={0.5} />
        <Divider opacity={vs} />
        <g transform={scaleAt(LX, GROUND, inL)}>
          <Figure x={LX} size={1.15} />
        </g>
        <g transform={scaleAt(RX, GROUND, inR)}>
          <Figure x={RX} size={1.15} />
        </g>
      </Stage>
      <div style={{ ...big, left: 960, top: 560, fontSize: 80, opacity: vs, scale: interpolate(vs, [0, 1], [1.6, 1]) }}>VS</div>
      <Pill text="START TODAY" x={LX} y={880} appear={prog(frame, l1.s + l1.d * 0.45, 6)} variant="solid" size={22} />
      <Pill text="START MONDAY" x={RX} y={880} appear={prog(frame, l1.s + l1.d * 0.7, 6)} size={22} />
      <Voice data={DATA} scene="hook" />
      <Sfx at={1} src="slam.wav" volume={0.35} />
      <Sfx at={5} src="pop.wav" volume={0.4} />
      <Sfx at={l1.s + 2} src="impact.wav" volume={0.3} />
      <Sfx at={l1.s + l1.d * 0.45} src="pop.wav" volume={0.4} />
      <Sfx at={l1.s + l1.d * 0.7} src="pop.wav" volume={0.4} />
    </SceneFrame>
  );
};

/* 2. MONTH 1: same, one is sore -------------------------------------- */
const M1: React.FC = () => {
  const frame = useCurrentFrame();
  const [l0, l1] = B("m1");
  const soreAt = l1.s + l1.d * 0.6;
  const wobble = frame >= soreAt ? 5 * Math.exp(-(frame - soreAt) / 8) * Math.sin((frame - soreAt) * 1.4) : 0;
  return (
    <SceneFrame
      focus={COMPACT}
      header={
        <>
          <Headline text="MONTH 1: YOU LOOK THE SAME" start={l0.s} y={250} size={96} highlight={["SAME"]} out={l1.s - 4} stagger={4} />
          <Headline text="ONE OF YOU IS JUST SORE" start={l1.s} y={250} size={104} highlight={["SORE"]} stagger={4} />
        </>
      }
    >
      <Stage>
        <Ground opacity={0.5} />
        <Divider />
        <g transform={`rotate(${wobble} ${LX} ${GROUND})`}>
          <Lifter x={LX} size={0.95} press={0.5 - 0.5 * Math.cos(frame / 7)} />
        </g>
        <Figure x={RX} size={1.15} />
      </Stage>
      <Month n="MONTH 1" pop={1 + 0.2 * Math.exp(-frame / 5)} />
      <Bar x={LX} y={480} label="STRENGTH" value={interpolate(frame, [0, 100], [0.05, 0.15], clamp)} opacity={prog(frame, l0.s + 30, 6)} />
      <Bar x={RX} y={480} label="STRENGTH" value={0.05} opacity={prog(frame, l0.s + 34, 6)} />
      <Pill text="SORE" x={LX} y={880} appear={prog(frame, soreAt, 6)} variant="solid" size={22} />
      <Pill text="WAITING" x={RX} y={880} appear={prog(frame, soreAt + 6, 6)} size={22} />
      <Voice data={DATA} scene="m1" />
      <Sfx at={0} src="tick.wav" volume={0.6} />
      <Sfx at={soreAt} src="pop.wav" volume={0.45} />
      <Sfx at={soreAt + 6} src="pop.wav" volume={0.35} />
    </SceneFrame>
  );
};

/* 3. MONTH 3: gap opens ----------------------------------------------- */
const M3: React.FC = () => {
  const frame = useCurrentFrame();
  const [l0, l1] = B("m3");
  const dur = DATA.sceneDurations.m3;
  const strongAt = l0.s + l0.d * 0.45;
  const sleepAt = l0.s + l0.d * 0.8;
  const str = interpolate(frame, [strongAt, strongAt + 15], [0.15, 0.5], clamp);
  const slp = interpolate(frame, [sleepAt, sleepAt + 15], [0.3, 0.7], clamp);
  const dim = interpolate(frame, [l1.s, l1.s + 20], [1, 0.55], clamp);
  return (
    <SceneFrame
      focus={COMPACT}
      header={
        <>
          <Headline text="MONTH 3: STRONGER. SLEEPING BETTER." start={l0.s} y={250} size={88} highlight={["STRONGER."]} out={l1.s - 4} stagger={3} />
          <Headline text="THE OTHER IS STILL WAITING FOR MONDAY" start={l1.s} y={250} size={84} highlight={["MONDAY"]} stagger={3} />
        </>
      }
    >
      <Stage>
        <Ground opacity={0.5} />
        <Divider />
        <Lifter x={LX} size={1.08} press={0.5 - 0.5 * Math.cos(frame / 5.5)} />
        <Figure x={RX} size={1.15} opacity={dim} />
      </Stage>
      <Month n="MONTH 3" pop={1 + 0.2 * Math.exp(-frame / 5)} />
      <Bar x={LX} y={470} label="STRENGTH" value={str} />
      <Bar x={LX} y={530} label="SLEEP" value={slp} opacity={prog(frame, sleepAt - 4, 6)} />
      <Bar x={RX} y={470} label="STRENGTH" value={0.05} opacity={dim} />
      <Bar x={RX} y={530} label="SLEEP" value={0.3} opacity={prog(frame, sleepAt - 4, 6) * dim} />
      <Pill text="STILL WAITING" x={RX} y={880} appear={prog(frame, l1.s + l1.d * 0.5, 6)} size={22} />
      <Pill text="3 DAYS A WEEK" x={LX} y={880} appear={prog(frame, strongAt, 6)} variant="solid" size={22} />
      <Voice data={DATA} scene="m3" />
      <Sfx at={0} src="tick.wav" volume={0.6} />
      <Sfx at={strongAt} src="pop.wav" volume={0.45} />
      <Sfx at={sleepAt} src="pop.wav" volume={0.45} />
      <Sfx at={l1.s + l1.d * 0.5} src="drop.wav" volume={0.35} />
      <Sfx at={dur - 46} src="riser.wav" volume={0.22} />
    </SceneFrame>
  );
};

/* 4. PEAK: month 6 ----------------------------------------------------- */
const M6: React.FC = () => {
  const frame = useCurrentFrame();
  const [l0, l1] = B("m6");
  const slamAt = 4;
  const sh = shake(frame, slamAt, 24);
  const press = interpolate(frame, [slamAt, slamAt + 8], [0.1, 1], { ...clamp, easing: Easing.out(Easing.back(1.8)) });
  const grow = interpolate(frame, [slamAt, slamAt + 8], [1.08, 1.32], { ...clamp, easing: Easing.out(Easing.back(1.6)) });
  const pop = interpolate(frame, [slamAt, slamAt + 7], [1.9, 1], { ...clamp, easing: Easing.out(Easing.back(2)) });
  const diffAt = l1.s + l1.d * 0.55;
  return (
    <SceneFrame
      focus={COMPACT}
      header={
        <>
          <Headline text="MONTH 6." start={l0.s} y={250} size={150} highlight={["6."]} out={l1.s - 4} stagger={3} />
          <Headline text="SAME PERSON. DIFFERENT LIFE." start={l1.s} y={250} size={100} highlight={["DIFFERENT"]} stagger={4} />
          <Flash frame={frame} at={slamAt} />
        </>
      }
    >
      <div style={{ position: "absolute", inset: 0, translate: `${sh.x}px ${sh.y}px` }}>
        <Stage>
          <Ground opacity={0.7} />
          <Divider />
          <Spotlight x={LX} intensity={1} width={150} />
          <g transform={scaleAt(LX, GROUND, grow / 1.08)}>
            <Lifter x={LX} size={1.08} press={press} />
          </g>
          <g transform={scaleAt(RX, GROUND, interpolate(frame, [slamAt, slamAt + 10], [1, 0.82], clamp))}>
            <Figure x={RX} size={1.15} opacity={0.4} />
          </g>
        </Stage>
        <Month n="MONTH 6" pop={pop} />
        <Bar x={LX} y={452} label="STRENGTH" value={interpolate(frame, [slamAt, slamAt + 12], [0.5, 0.95], clamp)} />
        <Bar x={RX} y={452} label="STRENGTH" value={0.05} opacity={0.5} />
        <Pill text="CONFIDENT" x={LX} y={880} appear={prog(frame, diffAt, 6)} variant="solid" size={22} />
        <Pill text="STILL WAITING" x={RX} y={880} appear={1} size={22} />
      </div>
      <Voice data={DATA} scene="m6" />
      <Sfx at={slamAt} src="slam.wav" volume={0.3} />
      <Sfx at={slamAt} src="impact.wav" volume={0.12} />
      <Sfx at={diffAt} src="pop.wav" volume={0.45} />
    </SceneFrame>
  );
};

/* 5. ANSWER: today vs Monday ------------------------------------------ */
const Card: React.FC<{ x: number; title: string; tick: number; dim: number; s: number }> = ({ x, title, tick, dim, s }) => {
  const y = 520;
  const w = 230;
  const h = 250;
  return (
    <g opacity={dim} transform={scaleAt(x, y + h / 2, s)}>
      <g filter="url(#softglow)">
        <rect x={x - w / 2} y={y} width={w} height={h} rx={22} fill="rgba(0,0,0,0.6)" stroke="#fff" strokeWidth={5} />
        <rect x={x - w / 2} y={y} width={w} height={62} rx={22} fill="#fff" />
        <rect x={x - w / 2} y={y + 40} width={w} height={22} fill="#fff" />
      </g>
      <text x={x} y={y + 44} textAnchor="middle" fontFamily="Montserrat" fontWeight={800} fontSize={30} fill="#000" letterSpacing="2">
        {title}
      </text>
      {tick > 0 ? (
        <polyline
          points={`${x - 55},${y + 160} ${x - 15},${y + 200} ${x + 60},${y + 110}`}
          fill="none"
          stroke="#fff"
          strokeWidth={16}
          strokeLinecap="round"
          strokeLinejoin="round"
          pathLength={1}
          strokeDasharray="1 1"
          strokeDashoffset={1 - tick}
          filter="url(#glow)"
        />
      ) : null}
    </g>
  );
};

const Answer: React.FC = () => {
  const frame = useCurrentFrame();
  const [l0, l1] = B("answer");
  const tick = prog(frame, l1.s + l1.d * 0.5, 8);
  const after = frame >= l1.s;
  return (
    <SceneFrame
      focus={COMPACT}
      header={
        <>
          <Headline text="THE ONLY DIFFERENCE?" start={l0.s} y={250} size={112} highlight={["ONLY"]} out={l1.s - 4} stagger={5} />
          <Headline text="ONE OF YOU STARTED TODAY" start={l1.s} y={250} size={104} highlight={["TODAY"]} stagger={4} />
        </>
      }
    >
      <Stage>
        <Card x={LX} title="TODAY" tick={tick} dim={1} s={after ? 1 + 0.1 * prog(frame, l1.s, 8) : 1} />
        <Card x={RX} title="MONDAY" tick={0} dim={after ? 0.4 : 1} s={1} />
      </Stage>
      <div style={{ ...big, left: RX, top: 680, fontSize: 70, opacity: (after ? 0.4 : 1) * prog(frame, l0.s + 10, 6) }}>...</div>
      <Pill text="NOT MONDAY" x={RX} y={880} appear={prog(frame, l1.e - 4, 6)} size={22} />
      <Voice data={DATA} scene="answer" />
      <Sfx at={l0.s + 4} src="whoosh.wav" volume={0.35} />
      <Sfx at={l1.s + l1.d * 0.5} src="impact.wav" volume={0.4} />
      <Sfx at={l1.e - 4} src="pop.wav" volume={0.4} />
    </SceneFrame>
  );
};

export const SCENES = {
  hook: Hook,
  m1: M1,
  m3: M3,
  m6: M6,
  answer: Answer,
  outro: makeOutro(DATA, "SO START TODAY. NOT MONDAY.", ["TODAY."]),
};
