import type React from "react";
import { Easing, interpolate, useCurrentFrame } from "remotion";
import { Figure, Ground, GROUND, Headline, Pill, prog, SceneFrame, Stage } from "../primitives";
import { Sfx, Voice } from "../shell";
import type { TimelineData } from "../timeline";
import { beatsOf, big, clamp, Dark, Flash, makeOutro, shake } from "../kit";
import tl from "../timelines/nobody.json";

/** "Nobody is coming to save you." Voice + SFX only. */
export const DATA = tl as TimelineData;
const B = (s: string) => beatsOf(DATA, s);

const FX = 800; // the figure
const BENCH = 770; // seat height
const DX0 = 1110; // door
const DX1 = 1240;
const DTOP = 560;
const NB = { x0: 680, x1: 1280, y0: 390, y1: 900 };

/** The door: closed panel hinged on the right; `open` 0..1 floods light out. */
const Door: React.FC<{ open: number; lock?: number; lockDrop?: number }> = ({ open, lock = 0, lockDrop = 0 }) => {
  const w = DX1 - DX0;
  const pw = w * (1 - 0.82 * open);
  return (
    <g>
      {/* light spilling onto the floor */}
      <polygon points={`${DX0},${GROUND} ${DX1},${GROUND} ${DX1 + 40},${GROUND + 70} ${DX0 - 330},${GROUND + 70}`} fill="#fff" opacity={0.22 * open} />
      {/* doorway glow */}
      <rect x={DX0} y={DTOP} width={w} height={GROUND - DTOP} fill="#fff" opacity={open} filter="url(#glow)" />
      {/* thin light line under the closed door */}
      <rect x={DX0 + 6} y={GROUND - 5} width={w - 12} height={5} fill="#fff" opacity={0.9 * (1 - open)} filter="url(#softglow)" />
      {/* frame */}
      <rect x={DX0 - 8} y={DTOP - 8} width={w + 16} height={GROUND - DTOP + 8} fill="none" stroke="#fff" strokeWidth={6} filter="url(#softglow)" />
      {/* panel */}
      <rect x={DX1 - pw} y={DTOP} width={pw} height={GROUND - DTOP} fill="#050505" stroke="#fff" strokeOpacity={0.8} strokeWidth={4} />
      <circle cx={DX1 - pw + 18} cy={700} r={7} fill="#fff" opacity={1 - open} />
      {/* padlock */}
      {lock > 0 ? (
        <g opacity={lock * (1 - lockDrop)} transform={`translate(0 ${lockDrop * 140}) rotate(${lockDrop * 40} ${DX0 + 20} 720)`}>
          <rect x={DX0 - 2} y={712} width={44} height={36} rx={6} fill="#fff" filter="url(#softglow)" />
          <path d={`M ${DX0 + 8} 712 L ${DX0 + 8} 698 A 12 12 0 0 1 ${DX0 + 32} 698 L ${DX0 + 32} 712`} fill="none" stroke="#fff" strokeWidth={6} />
        </g>
      ) : null}
    </g>
  );
};

/** Wall clock; `turns` = minute-hand revolutions. */
const Clock: React.FC<{ turns: number; x?: number; y?: number }> = ({ turns, x = 1175, y = 455 }) => {
  const r = 52;
  const m = turns * 360;
  const h = turns * 30;
  return (
    <g filter="url(#softglow)">
      <circle cx={x} cy={y} r={r} fill="rgba(0,0,0,0.6)" stroke="#fff" strokeWidth={5} />
      {[0, 90, 180, 270].map((a) => (
        <rect key={a} x={x - 2.5} y={y - r + 6} width={5} height={10} fill="#fff" transform={`rotate(${a} ${x} ${y})`} />
      ))}
      <rect x={x - 3.5} y={y - r + 14} width={7} height={r - 14} rx={3} fill="#fff" transform={`rotate(${m} ${x} ${y})`} />
      <rect x={x - 4.5} y={y - r + 26} width={9} height={r - 26} rx={4} fill="#fff" transform={`rotate(${h} ${x} ${y})`} />
      <circle cx={x} cy={y} r={7} fill="#fff" />
    </g>
  );
};

const Seated: React.FC<{ y?: number; opacity?: number; x?: number }> = ({ y = BENCH, opacity = 1, x = FX }) => (
  <>
    <rect x={FX - 70} y={BENCH} width={140} height={GROUND - BENCH} rx={6} fill="none" stroke="#fff" strokeOpacity={0.5} strokeWidth={4} />
    <Figure x={x} y={y} size={0.95} opacity={opacity} />
  </>
);

/* 1. HOOK ------------------------------------------------------------- */
const Hook: React.FC = () => {
  const frame = useCurrentFrame();
  const [l0, l1] = B("hook");
  const sh = shake(frame, 1, 10);
  return (
    <SceneFrame
      focus={NB}
      header={
        <>
          <Dark amount={0.5} at="45% 68%" />
          <Headline text="NOBODY IS COMING TO SAVE YOU" start={l0.s} y={250} size={100} highlight={["NOBODY"]} out={l1.s - 4} stagger={4} />
          <Headline text="NOT TODAY. NOT EVER." start={l1.s} y={250} size={112} highlight={["EVER."]} stagger={5} />
          <Flash frame={frame} at={1} peak={0.5} />
        </>
      }
    >
      <div style={{ position: "absolute", inset: 0, translate: `${sh.x}px ${sh.y}px` }}>
        <Stage>
          <Ground opacity={0.5} />
          <Door open={0} />
          <Clock turns={frame / 180} />
          <Seated />
        </Stage>
      </div>
      <Pill text="NOT TODAY" x={FX} y={880} appear={prog(frame, l1.s + 2, 6)} size={22} />
      <Pill text="NOT EVER" x={DX0 + 65} y={880} appear={prog(frame, l1.s + l1.d * 0.55, 6)} variant="solid" size={22} />
      <Voice data={DATA} scene="hook" />
      <Sfx at={1} src="slam.wav" volume={0.4} />
      <Sfx at={8} src="heartbeat.wav" volume={0.5} />
      <Sfx at={l1.s + 2} src="pop.wav" volume={0.4} />
      <Sfx at={l1.s + l1.d * 0.55} src="impact.wav" volume={0.3} />
    </SceneFrame>
  );
};

/* 2. WAITING ---------------------------------------------------------- */
const Wait: React.FC = () => {
  const frame = useCurrentFrame();
  const [l0, l1] = B("wait");
  const items = [
    { text: "THE RIGHT PLAN", at: l0.s + l0.d * 0.15 },
    { text: "THE RIGHT MOOD", at: l0.s + l0.d * 0.62 },
    { text: "SOMEONE TO PUSH YOU", at: l1.s + 2 },
    { text: "MONDAY", at: l1.s + l1.d * 0.62 },
  ];
  return (
    <SceneFrame
      focus={NB}
      header={
        <>
          <Dark amount={0.4} at="45% 68%" />
          <Headline text="WAITING FOR THE RIGHT PLAN. THE RIGHT MOOD." start={l0.s} y={250} size={84} highlight={["WAITING"]} out={l1.s - 4} stagger={3} />
          <Headline text="SOMEONE TO PUSH YOU. MONDAY." start={l1.s} y={250} size={92} highlight={["MONDAY."]} stagger={4} />
        </>
      }
    >
      <Stage>
        <Ground opacity={0.5} />
        <Door open={0} />
        <Clock turns={0.1 + frame / 120} />
        <Seated />
      </Stage>
      {items.map((it, i) => (
        <Pill key={it.text} text={it.text} x={880} y={415 + i * 55} appear={prog(frame, it.at, 6)} size={21} variant={i === 3 ? "solid" : "outline"} />
      ))}
      <Voice data={DATA} scene="wait" />
      {items.map((it) => (
        <Sfx key={it.text} at={it.at} src="pop.wav" volume={0.42} />
      ))}
    </SceneFrame>
  );
};

/* 3. TIME PASSES ------------------------------------------------------ */
const Time: React.FC = () => {
  const frame = useCurrentFrame();
  const [l0, l1, l2] = B("time");
  const turns = interpolate(frame, [0, l2.s], [0, 14], { ...clamp, easing: Easing.in(Easing.quad) });
  const label =
    frame < l0.s + l0.d * 0.55
      ? `${Math.max(1, Math.round(interpolate(frame, [0, l0.s + l0.d * 0.55], [1, 29], clamp)))} DAYS`
      : frame < l1.s + l1.d * 0.55
        ? `${Math.max(1, Math.round(interpolate(frame, [l0.s + l0.d * 0.55, l1.s + l1.d * 0.55], [1, 11], clamp)))} MONTHS`
        : `${Math.max(1, Math.round(interpolate(frame, [l1.s + l1.d * 0.55, l2.s], [1, 3], clamp)))} YEARS`;
  const dim = interpolate(frame, [0, l2.s], [1, 0.5], clamp);
  const unitChange = [l0.s + l0.d * 0.55, l1.s + l1.d * 0.55];
  return (
    <SceneFrame
      focus={NB}
      header={
        <>
          <Dark amount={0.45} at="45% 68%" />
          <Headline text="DAYS TURN INTO MONTHS" start={l0.s} y={250} size={100} highlight={["MONTHS"]} out={l1.s - 4} stagger={4} />
          <Headline text="MONTHS TURN INTO YEARS" start={l1.s} y={250} size={100} highlight={["YEARS"]} out={l2.s - 4} stagger={4} />
          <Headline text="AND YOU'RE STILL SITTING THERE" start={l2.s} y={250} size={92} highlight={["STILL"]} stagger={4} />
        </>
      }
    >
      <Stage>
        <Ground opacity={0.5} />
        <Door open={0} />
        <Clock turns={turns} />
        <Seated opacity={dim} />
      </Stage>
      <div style={{ ...big, left: 880, top: 470, fontSize: 70 }}>{label}</div>
      <Pill text="STILL SITTING" x={FX} y={880} appear={prog(frame, l2.s + l2.d * 0.5, 6)} variant="solid" size={22} />
      <Voice data={DATA} scene="time" />
      {[0, 8, 16, 24, 32, 40, 46, 52, 58, 64, 70, 76, 82, 88].map((f) => (
        <Sfx key={f} at={f} src="tick.wav" volume={0.3} />
      ))}
      {unitChange.map((f) => (
        <Sfx key={f} at={f} src="pop.wav" volume={0.45} />
      ))}
      <Sfx at={l2.s} src="heartbeat.wav" volume={0.55} />
    </SceneFrame>
  );
};

/* 4. PEAK: the door was never locked ---------------------------------- */
const DoorScene: React.FC = () => {
  const frame = useCurrentFrame();
  const [l0, l1] = B("door");
  const slamAt = Math.round(l1.s + l1.d * 0.55);
  const open = interpolate(frame, [slamAt, slamAt + 8], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const lockIn = prog(frame, l0.s + 6, 6);
  const lockDrop = interpolate(frame, [slamAt - 2, slamAt + 8], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });
  const sh = shake(frame, slamAt, 22);
  const heads = Math.round(interpolate(frame, [0, slamAt], [0, 1], clamp));
  return (
    <SceneFrame
      focus={NB}
      header={
        <>
          <Dark amount={interpolate(open, [0, 1], [0.45, 0.1])} at="60% 68%" />
          <Headline text="THEN IT HITS YOU" start={l0.s} y={250} size={112} highlight={["HITS"]} out={l1.s - 4} stagger={4} />
          <Headline text="THE DOOR WAS NEVER LOCKED" start={l1.s} y={250} size={100} highlight={["NEVER"]} stagger={4} />
          <Flash frame={frame} at={slamAt} />
        </>
      }
    >
      <div style={{ position: "absolute", inset: 0, translate: `${sh.x}px ${sh.y}px` }}>
        <Stage>
          <Ground opacity={0.6} />
          <Door open={open} lock={lockIn} lockDrop={lockDrop} />
          <Clock turns={heads * 0.02 + 14} />
          <Seated y={interpolate(frame, [slamAt + 4, slamAt + 14], [BENCH, BENCH - 14], clamp)} />
        </Stage>
        <Pill text="LOCKED?" x={DX0 + 20} y={660} appear={lockIn * (1 - prog(frame, slamAt - 4, 4))} size={20} />
        <Pill text="NEVER LOCKED" x={DX0 + 40} y={880} appear={prog(frame, slamAt + 4, 6)} variant="solid" size={22} />
      </div>
      <Voice data={DATA} scene="door" />
      <Sfx at={slamAt - 44} src="riser.wav" volume={0.4} />
      <Sfx at={l0.s + 6} src="tick.wav" volume={0.5} />
      <Sfx at={slamAt} src="slam.wav" volume={0.55} />
      <Sfx at={slamAt} src="impact.wav" volume={0.3} />
      <Sfx at={slamAt + 6} src="drop.wav" volume={0.35} />
    </SceneFrame>
  );
};

/* 5. ANSWER: it's all on you ------------------------------------------ */
const Answer: React.FC = () => {
  const frame = useCurrentFrame();
  const [l0, l1] = B("answer");
  const standY = interpolate(frame, [l0.s + l0.d * 0.5, l0.s + l0.d * 0.5 + 10], [BENCH - 14, GROUND], { ...clamp, easing: Easing.out(Easing.back(1.6)) });
  const standAt = l0.s + l0.d * 0.5;
  const walk =
    frame < l1.s
      ? interpolate(frame, [standAt, standAt + 10], [FX, FX + 90], { ...clamp, easing: Easing.out(Easing.cubic) })
      : interpolate(frame, [l1.s, DATA.sceneDurations.answer], [FX + 90, 1030], { ...clamp, easing: Easing.inOut(Easing.quad) });
  const bob = frame >= l1.s ? Math.abs(Math.sin(frame / 3.5)) * 8 : 0;
  return (
    <SceneFrame
      focus={NB}
      header={
        <>
          <Dark amount={0.15} at="70% 70%" />
          <Headline text="NOBODY'S COMING. GOOD NEWS." start={l0.s} y={250} size={100} highlight={["GOOD"]} out={l1.s - 4} stagger={4} />
          <Headline text="IT'S ALL ON YOU" start={l1.s} y={250} size={128} highlight={["YOU"]} stagger={5} />
        </>
      }
    >
      <Stage>
        <Ground opacity={0.6} />
        <Door open={1} />
        <rect x={FX - 70} y={BENCH} width={140} height={GROUND - BENCH} rx={6} fill="none" stroke="#fff" strokeOpacity={0.5} strokeWidth={4} />
        <Figure x={walk} y={standY - bob} size={0.95} />
      </Stage>
      <Pill text="GOOD NEWS" x={880} y={470} appear={prog(frame, l0.s + l0.d * 0.62, 6)} variant="solid" size={24} />
      <Pill text="IT'S ALL YOU" x={880} y={530} appear={prog(frame, l1.s + l1.d * 0.6, 6)} size={24} />
      <Voice data={DATA} scene="answer" />
      <Sfx at={l0.s + l0.d * 0.5} src="whoosh.wav" volume={0.35} />
      <Sfx at={l0.s + l0.d * 0.62} src="pop.wav" volume={0.45} />
      <Sfx at={l1.s + l1.d * 0.6} src="impact.wav" volume={0.35} />
    </SceneFrame>
  );
};

export const SCENES = {
  hook: Hook,
  wait: Wait,
  time: Time,
  door: DoorScene,
  answer: Answer,
  outro: makeOutro(DATA, "SO GET UP AND WALK THROUGH IT.", ["WALK"], 96),
};
