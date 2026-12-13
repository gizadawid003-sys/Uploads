import type React from "react";
import { Easing, interpolate, useCurrentFrame } from "remotion";
import {
  Caption,
  fontFamily,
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
import scale from "../timelines/scale.json";

/**
 * "The pain of discipline or the pain of regret." Voice + SFX only (no music).
 * One balance scale carries the whole video: small discipline weights vs regret
 * weights that slam in and crash the beam, then the choice swings it back.
 */
export type SScene = "hook" | "two" | "disc" | "regret" | "weigh" | "choose" | "outro";
export const SCALE = createTimeline<SScene>(scale as TimelineData);
const DATA = scale as TimelineData;

const FOCUS = { x0: 600, x1: 1320, y0: 355, y1: 925 };
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/* ------------------------------------------------------------------ */
/* Scale model                                                          */
/* ------------------------------------------------------------------ */
const P = { x: 960, y: 420 }; // pivot
const L = 250; // half beam
const STRING = 210;
const G = 860;

type Block = { label: string; w: number; h: number; size: number; heavy: boolean };
const DISC: Block[] = [
  { label: "5AM ALARM", w: 200, h: 40, size: 22, heavy: false },
  { label: "SORE LEGS", w: 200, h: 40, size: 22, heavy: false },
  { label: "SAYING NO", w: 200, h: 40, size: 22, heavy: false },
];
const REGRET: Block[] = [
  { label: "NEVER BUILT", w: 226, h: 56, size: 26, heavy: true },
  { label: "WASTED YEARS", w: 226, h: 70, size: 27, heavy: true },
  { label: "WHAT IF?", w: 226, h: 92, size: 40, heavy: true },
];
const LANDED = -1000;

/** Damped swing toward each new target (a beam settling after a weight lands). */
const swing = (frame: number, start: number, events: { at: number; to: number }[]) => {
  let v = start;
  for (const e of events) {
    if (frame < e.at) break;
    const t = frame - e.at;
    v = e.to + (v - e.to) * Math.exp(-t / 7) * Math.cos(t / 3.4);
  }
  return v;
};

/** Screen shake from slams: decaying jitter. */
const shake = (frame: number, hits: { at: number; amp: number }[]) => {
  let x = 0;
  let y = 0;
  for (const h of hits) {
    if (frame < h.at) continue;
    const t = frame - h.at;
    const a = h.amp * Math.exp(-t / 4);
    x += a * Math.sin(t * 2.7);
    y += a * Math.cos(t * 3.3);
  }
  return { x, y };
};

const BlockStack: React.FC<{
  frame: number;
  blocks: Block[];
  land: number[];
  px: number;
  rim: number;
  fade?: number;
}> = ({ frame, blocks, land, px, rim, fade = 0 }) => {
  let top = rim;
  return (
    <>
      {blocks.map((b, i) => {
        const at = land[i];
        const y = top - b.h;
        top = y;
        if (frame < at - 8) return null;
        const p = interpolate(frame, [at - 8, at], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });
        const fall = -420 * (1 - p);
        const squash = frame >= at ? 1 - 0.14 * Math.exp(-(frame - at) / 2.5) : 1;
        const rise = -120 * fade * (1 + i * 0.4);
        const op = Math.min(1, p * 3) * (1 - fade);
        return (
          <g
            key={b.label}
            opacity={op}
            transform={`translate(${px} ${y + b.h + fall + rise}) scale(${2 - squash} ${squash}) translate(${-px} ${-(y + b.h)})`}
          >
            <rect
              x={px - b.w / 2}
              y={y}
              width={b.w}
              height={b.h}
              rx={10}
              fill={b.heavy ? "#fff" : "rgba(0,0,0,0.7)"}
              stroke="#fff"
              strokeWidth={4}
              filter="url(#glow)"
            />
            <text
              x={px}
              y={y + b.h / 2}
              textAnchor="middle"
              dominantBaseline="central"
              fontFamily={fontFamily}
              fontWeight={800}
              fontSize={b.size}
              letterSpacing="0.06em"
              fill={b.heavy ? "#000" : "#fff"}
            >
              {b.label}
            </text>
          </g>
        );
      })}
    </>
  );
};

const Pan: React.FC<{ ex: number; ey: number; glow: number; label: string; labelOpacity: number }> = ({
  ex,
  ey,
  glow,
  label,
  labelOpacity,
}) => {
  const rim = ey + STRING;
  return (
    <g>
      <line x1={ex} y1={ey} x2={ex - 112} y2={rim} stroke="#fff" strokeOpacity={0.7} strokeWidth={3} />
      <line x1={ex} y1={ey} x2={ex + 112} y2={rim} stroke="#fff" strokeOpacity={0.7} strokeWidth={3} />
      <path
        d={`M ${ex - 124} ${rim} L ${ex + 124} ${rim} Q ${ex + 70} ${rim + 44} ${ex} ${rim + 44} Q ${ex - 70} ${rim + 44} ${ex - 124} ${rim} Z`}
        fill="#fff"
        fillOpacity={0.06 + 0.3 * glow}
        stroke="#fff"
        strokeWidth={6}
        filter="url(#glow)"
      />
      <text
        x={ex}
        y={rim + 84}
        textAnchor="middle"
        fontFamily={fontFamily}
        fontWeight={800}
        fontSize={30}
        letterSpacing="0.16em"
        fill="#fff"
        opacity={labelOpacity}
        filter="url(#softglow)"
      >
        {label}
      </text>
    </g>
  );
};

type ScaleProps = {
  angle: number; // degrees, + = regret (right) side down
  discLand?: number[];
  regretLand?: number[];
  labels?: number;
  glowL?: number;
  glowR?: number;
  fadeRegret?: number;
  drop?: number; // 0..1 entrance from above
  shakeXY?: { x: number; y: number };
};

const Scale: React.FC<ScaleProps & { frame: number }> = ({
  frame,
  angle,
  discLand = [Infinity, Infinity, Infinity],
  regretLand = [Infinity, Infinity, Infinity],
  labels = 1,
  glowL = 0,
  glowR = 0,
  fadeRegret = 0,
  drop = 1,
  shakeXY = { x: 0, y: 0 },
}) => {
  const r = (angle * Math.PI) / 180;
  const lx = P.x - L * Math.cos(r);
  const ly = P.y - L * Math.sin(r);
  const rx = P.x + L * Math.cos(r);
  const ry = P.y + L * Math.sin(r);
  const k = 0.55 + 0.45 * drop;
  return (
    <g opacity={Math.min(1, drop * 2)} transform={`translate(${shakeXY.x} ${shakeXY.y}) translate(${P.x} ${G}) scale(${k}) translate(${-P.x} ${-G})`}>
      {/* stand */}
      <rect x={P.x - 6} y={P.y} width={12} height={G - 26 - P.y} rx={6} fill="#fff" filter="url(#glow)" />
      <path d={`M ${P.x - 90} ${G} L ${P.x + 90} ${G} L ${P.x + 34} ${G - 30} L ${P.x - 34} ${G - 30} Z`} fill="#fff" filter="url(#glow)" />
      {/* beam */}
      <rect x={P.x - L - 7} y={P.y - 7} width={2 * L + 14} height={14} rx={7} fill="#fff" filter="url(#glow)" transform={`rotate(${angle} ${P.x} ${P.y})`} />
      {/* pans + weights */}
      <Pan ex={lx} ey={ly} glow={glowL} label="DISCIPLINE" labelOpacity={labels} />
      <Pan ex={rx} ey={ry} glow={glowR} label="REGRET" labelOpacity={labels} />
      <BlockStack frame={frame} blocks={DISC} land={discLand} px={lx} rim={ly + STRING} />
      <BlockStack frame={frame} blocks={REGRET} land={regretLand} px={rx} rim={ry + STRING} fade={fadeRegret} />
      <circle cx={P.x} cy={P.y} r={20} fill="#000" stroke="#fff" strokeWidth={7} filter="url(#glow)" />
      <circle cx={lx} cy={ly} r={8} fill="#fff" />
      <circle cx={rx} cy={ry} r={8} fill="#fff" />
    </g>
  );
};

const ALL_DISC = [LANDED, LANDED, LANDED];
const ALL_REGRET = [LANDED, LANDED, LANDED];
const idle = (frame: number, amp = 1.2) => amp * Math.sin(frame / 9);

/* ------------------------------------------------------------------ */
/* 1. HOOK: either way, you suffer                                      */
/* ------------------------------------------------------------------ */
export const SHookScene: React.FC = () => {
  const frame = useCurrentFrame();
  const [l0, l1] = SCALE.beats("hook");
  const drop = interpolate(frame, [0, 8], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });
  const sh = shake(frame, [{ at: 8, amp: 14 }]);
  const angle = swing(frame, 9, [{ at: 8, to: 0 }]) + (frame > 30 ? idle(frame) : 0);
  const qAt = l1.s + l1.d * 0.6;
  return (
    <SceneFrame
      focus={FOCUS}
      header={
        <>
          <Headline text="EITHER WAY, YOU SUFFER" start={l0.s} y={250} size={100} highlight={["SUFFER"]} out={l1.s - 4} stagger={4} />
          <Headline text="WHICH PAIN?" start={l1.s + l1.d * 0.35} y={250} size={150} highlight={["PAIN?"]} stagger={6} />
        </>
      }
    >
      <Stage>
        <Scale frame={frame} angle={angle} drop={drop} shakeXY={sh} labels={0} />
      </Stage>
      <Pill text="PAIN #1" x={710} y={575} appear={prog(frame, qAt, 6)} size={26} />
      <Pill text="PAIN #2" x={1210} y={575} appear={prog(frame, qAt + 5, 6)} size={26} />
      <Voice data={DATA} scene="hook" />
      <Sfx at={8} src="slam.wav" volume={0.5} />
      <Sfx at={l1.s} src="heartbeat.wav" volume={0.55} />
      <Sfx at={qAt} src="pop.wav" volume={0.45} />
      <Sfx at={qAt + 5} src="pop.wav" volume={0.45} />
    </SceneFrame>
  );
};

/* ------------------------------------------------------------------ */
/* 2. TWO PAINS: discipline or regret                                   */
/* ------------------------------------------------------------------ */
export const STwoScene: React.FC = () => {
  const frame = useCurrentFrame();
  const [l0, l1] = SCALE.beats("two");
  const discAt = l1.s + l1.d * 0.2;
  const regretAt = l1.s + l1.d * 0.78;
  const glowL = prog(frame, discAt, 5) * (1 - prog(frame, regretAt, 8) * 0.7);
  const glowR = prog(frame, regretAt, 5);
  return (
    <SceneFrame
      focus={FOCUS}
      header={
        <>
          <Headline text="THERE ARE ONLY TWO" start={l0.s} y={250} size={104} highlight={["TWO"]} out={l1.s - 4} stagger={4} />
          <Caption text="— JIM ROHN" x={W / 2} y={340} opacity={prog(frame, l0.s + 8, 6) * (1 - prog(frame, l1.s - 4, 4))} size={30} color="#fff" />
          <Headline text="DISCIPLINE" start={discAt - 3} y={200} size={112} out={regretAt - 6} stagger={3} />
          <Headline text="OR REGRET" start={regretAt - 6} y={250} size={130} highlight={["REGRET"]} stagger={4} />
        </>
      }
    >
      <Stage>
        <Scale
          frame={frame}
          angle={idle(frame)}
          labels={1}
          glowL={glowL}
          glowR={glowR}
        />
      </Stage>
      <Voice data={DATA} scene="two" />
      <Sfx at={discAt} src="pop.wav" volume={0.5} />
      <Sfx at={regretAt} src="heartbeat.wav" volume={0.55} />
    </SceneFrame>
  );
};

/* ------------------------------------------------------------------ */
/* 3. DISCIPLINE: small, light weights                                  */
/* ------------------------------------------------------------------ */
export const SDiscScene: React.FC = () => {
  const frame = useCurrentFrame();
  const [l0, l1] = SCALE.beats("disc");
  const land = [l0.s + l0.d * 0.72, l1.s + l1.d * 0.22, l1.s + l1.d * 0.78];
  const angle = swing(frame, 0, land.map((at, i) => ({ at, to: -2.5 * (i + 1) }))) + idle(frame, 0.4);
  const sh = shake(frame, land.map((at) => ({ at, amp: 3 })));
  return (
    <SceneFrame
      focus={FOCUS}
      header={
        <>
          <Headline text="THE EARLY ALARM" start={l0.s} y={250} size={112} highlight={["EARLY"]} out={l1.s - 4} stagger={4} />
          <Headline text="SORE LEGS. SAYING NO." start={l1.s} y={250} size={100} stagger={4} />
        </>
      }
    >
      <Stage>
        <Scale frame={frame} angle={angle} discLand={land} glowL={0.35} shakeXY={sh} />
      </Stage>
      <Pill text="LIGHT" x={712} y={490} appear={prog(frame, land[2] + 6, 6)} size={24} />
      <Voice data={DATA} scene="disc" />
      {land.map((at) => (
        <Sfx key={at} at={at} src="tick.wav" volume={0.6} />
      ))}
      {land.map((at) => (
        <Sfx key={`p${at}`} at={at} src="pop.wav" volume={0.3} />
      ))}
    </SceneFrame>
  );
};

/* ------------------------------------------------------------------ */
/* 4. REGRET: heavy weights slam in, the beam crashes                   */
/* ------------------------------------------------------------------ */
export const SRegretScene: React.FC = () => {
  const frame = useCurrentFrame();
  const [l0, l1, l2] = SCALE.beats("regret");
  const land = [l0.e - 4, l1.e + 6, l2.s + l2.d * 0.4];
  const targets = [7, 14, 20];
  const angle = swing(frame, -7.5, land.map((at, i) => ({ at, to: targets[i] })));
  const sh = shake(frame, land.map((at, i) => ({ at, amp: 8 + i * 7 })));
  const dark = 0.25 * prog(frame, land[2], 4) * (0.6 + 0.4 * Math.sin(frame / 6));
  return (
    <SceneFrame
      focus={FOCUS}
      header={
        <>
          <Headline text="THE BODY YOU NEVER BUILT" start={l0.s} y={250} size={96} highlight={["NEVER"]} out={l1.s - 4} stagger={4} />
          <Headline text="THE YEARS YOU WASTED" start={l1.s} y={250} size={100} highlight={["WASTED"]} out={l2.s - 4} stagger={4} />
          <Headline text="THE WHAT IF" start={l2.s} y={250} size={140} highlight={["IF"]} stagger={5} />
        </>
      }
    >
      <Stage>
        <Scale frame={frame} angle={angle} discLand={ALL_DISC} regretLand={land} glowR={prog(frame, land[0], 6) * 0.5} shakeXY={sh} />
      </Stage>
      <div style={{ position: "absolute", inset: -200, background: "#000", opacity: dark, pointerEvents: "none" }} />
      <Voice data={DATA} scene="regret" />
      <Sfx at={2} src="heartbeat.wav" volume={0.55} />
      {land.map((at, i) => (
        <Sfx key={at} at={at} src="slam.wav" volume={0.28 + i * 0.07} />
      ))}
      <Sfx at={land[1] + 22} src="heartbeat.wav" volume={0.55} />
    </SceneFrame>
  );
};

/* ------------------------------------------------------------------ */
/* 5. PEAK: ounces vs tons                                              */
/* ------------------------------------------------------------------ */
export const SWeighScene: React.FC = () => {
  const frame = useCurrentFrame();
  const [l0, l1] = SCALE.beats("weigh");
  const ouncesAt = l0.s + l0.d * 0.65;
  const tonsAt = l1.s + l1.d * 0.72;
  const angle = swing(frame, 20, [{ at: tonsAt, to: 23 }]) + (frame < tonsAt ? idle(frame, 0.5) : 0);
  const sh = shake(frame, [{ at: tonsAt, amp: 26 }]);
  const tons = prog(frame, tonsAt, 5, Easing.out(Easing.back(2)));
  const flash = frame >= tonsAt ? 0.5 * Math.exp(-(frame - tonsAt) / 3) : 0;
  return (
    <SceneFrame
      focus={FOCUS}
      header={
        <>
          <Headline text="DISCIPLINE WEIGHS OUNCES" start={l0.s} y={240} size={86} highlight={["OUNCES"]} out={l1.s - 4} stagger={4} />
          <Headline text="REGRET WEIGHS TONS" start={l1.s} y={250} size={110} highlight={["TONS"]} stagger={5} />
        </>
      }
    >
      <Stage>
        <Scale frame={frame} angle={angle} discLand={ALL_DISC} regretLand={ALL_REGRET} glowL={0.3} glowR={0.5 + 0.5 * tons} shakeXY={sh} />
      </Stage>
      <Pill text="OUNCES" x={745} y={690} appear={prog(frame, ouncesAt, 6)} size={24} />
      <div style={{ position: "absolute", inset: 0, translate: `${sh.x}px ${sh.y}px` }}>
        <Pill text="TONS" x={1185} y={420} appear={tons} variant="solid" size={56} />
      </div>
      <div style={{ position: "absolute", inset: -200, background: "#fff", opacity: flash, pointerEvents: "none" }} />
      <Voice data={DATA} scene="weigh" />
      <Sfx at={ouncesAt} src="tick.wav" volume={0.6} />
      <Sfx at={tonsAt - 42} src="riser.wav" volume={0.35} />
      <Sfx at={tonsAt} src="slam.wav" volume={0.5} />
      <Sfx at={tonsAt} src="impact.wav" volume={0.25} />
    </SceneFrame>
  );
};

/* ------------------------------------------------------------------ */
/* 6. THE CHOICE: regret lifts away, the beam swings to discipline     */
/* ------------------------------------------------------------------ */
export const SChooseScene: React.FC = () => {
  const frame = useCurrentFrame();
  const [l0, l1] = SCALE.beats("choose");
  const chooseAt = l1.s + l1.d * 0.55;
  const fade = prog(frame, chooseAt - 4, 14, Easing.in(Easing.quad));
  const angle = swing(frame, 23, [{ at: chooseAt + 2, to: -10 }]) + (frame < chooseAt ? idle(frame, 0.6) : 0);
  return (
    <SceneFrame
      focus={FOCUS}
      header={
        <>
          <Headline text="YOU CAN'T SKIP THE PAIN" start={l0.s} y={250} size={100} highlight={["SKIP"]} out={l1.s - 4} stagger={4} />
          <Headline text="YOU GET TO CHOOSE IT" start={l1.s} y={250} size={104} highlight={["CHOOSE"]} stagger={4} />
        </>
      }
    >
      <Stage>
        <Scale
          frame={frame}
          angle={angle}
          discLand={ALL_DISC}
          regretLand={ALL_REGRET}
          glowL={0.3 + 0.7 * prog(frame, chooseAt + 2, 8)}
          glowR={0.5 * (1 - fade)}
          fadeRegret={fade}
        />
      </Stage>
      <Pill text="YOUR CHOICE" x={730} y={500} appear={prog(frame, chooseAt + 8, 6)} variant="solid" size={26} />
      <Voice data={DATA} scene="choose" />
      <Sfx at={l0.s} src="heartbeat.wav" volume={0.55} />
      <Sfx at={chooseAt - 4} src="whoosh.wav" volume={0.5} />
      <Sfx at={chooseAt + 8} src="pop.wav" volume={0.5} />
    </SceneFrame>
  );
};

/* ------------------------------------------------------------------ */
/* 7. OUTRO: choose discipline, show up anyway                          */
/* ------------------------------------------------------------------ */
export const SOutroScene: React.FC = () => {
  const frame = useCurrentFrame();
  const [l0, l1] = SCALE.beats("outro");
  const dur = SCALE.durations.outro;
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
          <Headline text="CHOOSE DISCIPLINE." start={l0.s} y={250} size={112} highlight={["DISCIPLINE."]} out={l1.s - 4} stagger={5} />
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
      <Sfx at={l1.s} src="impact.wav" volume={0.6} />
      <Sfx at={followAt} src="pop.wav" volume={0.45} />
    </SceneFrame>
  );
};
