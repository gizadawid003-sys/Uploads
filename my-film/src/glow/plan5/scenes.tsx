import type React from "react";
import { Audio } from "@remotion/media";
import { AbsoluteFill, staticFile, useCurrentFrame } from "remotion";
import { Sfx, VideoShell } from "../shell";
import type { TimelineData } from "../timeline";
import { camAt, mixPose, p01, wordAt, World, type Pose } from "../kit3";
import { Backdrop5, Cap5, Defs5, Fig, FLOOR5, FloorLine, Meter, P5, Pill, ramp, rig5, Vignette, VH5, VW5, walk5 } from "../kit5";
import tl from "../timelines/plan5.json";

/** "They planned your life at five": a conveyor path (grades, uni, job, 67) and the one who steps off it and builds his own stairs. */
export const DATA = tl as unknown as TimelineData;
const VOICE = (tl as { file: string }).file;
const W = (li: number, p?: string) => wordAt(DATA, li, p);

const T_PLAN = W(0, "plan");
const T_FIVE = W(0, "five");
const T_GRADES = W(1, "grades");
const T_UNI = W(2, "uni");
const T_JOB = W(3, "job");
const T_67 = W(4, "sixty");
const T_SIXTY = W(5);
const T_ELSE = W(5, "else");
const T_NOT = W(6);
const T_WANT = W(6, "want");
const T_BURN = W(7, "burn");
const T_JUST = W(8);
const T_PERMISSION = W(8, "permission");
const T_BUILD = W(9);
const T_OWN = W(9, "own");
const T_TODAY = W(9, "today");
const T_SHOW = W(10);
const T_ANY = W(10, "anyway");
const END = DATA.totalFrames;

const HX = 430;
const S = 1.05;
const SPEED = 9; // px per frame the plan slides past
const MILES: [number, string][] = [
  [T_FIVE, "AGE 5"],
  [T_GRADES, "GRADES"],
  [T_UNI + 4, "UNI"],
  [T_JOB + 12, "JOB"],
  [T_67, "67"],
];
// his own staircase
const STEPS = 5;
const STEP_W = 92;
const STEP_H = 58;
const ST_X = 560;

const Main: React.FC<{ music?: boolean }> = ({ music = false }) => {
  const frame = useCurrentFrame();

  const cam = camAt(frame, [
    { f: 0, x: 540, y: 960, z: 1 },
    { f: T_SIXTY - 1, x: 540, y: 980, z: 1.05, d: T_SIXTY - 1 },
    { f: T_SIXTY, x: 540, y: 960, z: 1, d: 0 },
    { f: T_JUST, x: 540, y: 960, z: 1, d: 0 },
    { f: T_TODAY, x: 680, y: 880, z: 1.02, d: T_TODAY - T_JUST },
    { f: END, x: 700, y: 860, z: 1.06, d: END - T_TODAY },
  ]);

  /* the plan slides by until 67, then freezes */
  const conveyor = frame < T_SIXTY;
  const slideAt = Math.min(frame, T_67 + 4);
  const mileX = (f: number) => HX + (f - slideAt) * SPEED;
  const old = p01(frame, T_67 - 6, 12) * (1 - p01(frame, T_NOT - 4, 6));

  /* hero */
  let heroX = HX;
  let heroY = FLOOR5;
  let heroPose: Pose = frame < T_67 + 4 ? walk5(P5.stand, frame / 3.4, 1) : P5.stand;
  heroPose = mixPose(heroPose, { ...P5.slump, t: 10, n: 26 }, old);
  if (frame >= T_NOT) heroPose = mixPose(P5.slump, { ...P5.stand, n: -16 }, p01(frame, T_WANT - 10, 10));
  // step off the plan and climb his own stairs
  const climb = ramp(frame, [
    [T_PERMISSION, 0],
    [T_SHOW + 4, 1],
  ]);
  if (frame >= T_PERMISSION) {
    const dist = climb * (ST_X - HX + STEPS * STEP_W - 92);
    heroX = HX + dist;
    const k = Math.max(0, Math.min(STEPS, Math.floor((heroX - ST_X + 46) / STEP_W) + 1));
    heroY = FLOOR5 - STEP_H * (heroX < ST_X - 46 ? 0 : k);
    heroPose = climb < 1 ? walk5(P5.stand, (frame - T_PERMISSION) / 3.2, 1) : P5.stand;
  }
  if (frame >= T_SHOW + 4) heroPose = mixPose(P5.stand, { ...P5.press, ls: -150, rs: 150 }, p01(frame, T_ANY - 2, 8));
  rig5(heroX, heroY, S, heroPose);
  const stairsDraw = p01(frame, T_JUST + 4, 22);
  const planDim = p01(frame, T_BURN, 10) * 0.6;

  return (
    <VideoShell data={DATA} bed="" withMusic={false}>
      <AbsoluteFill>
        <Backdrop5 cy={1100} />
        <World cam={cam}>
          <svg viewBox={`0 0 ${VW5} ${VH5}`} width={VW5} height={VH5} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
            <Defs5 />
            <FloorLine />
            {/* the plan: arrows on a conveyor */}
            <g opacity={1 - planDim}>
              {new Array(14).fill(0).map((_, i) => {
                const x = (((i * 90 - (conveyor ? Math.min(frame, T_67 + 4) * SPEED : (T_67 + 4) * SPEED)) % 1260) + 1260) % 1260 - 90;
                return <path key={i} d={`M ${x} ${FLOOR5 + 18} l 14 8 l -14 8`} stroke="#fff" strokeOpacity={0.3} strokeWidth={3} fill="none" />;
              })}
              {MILES.map(([f, ]) => (
                <line key={f} x1={mileX(f)} y1={FLOOR5 - 14} x2={mileX(f)} y2={FLOOR5 + 14} stroke="#fff" strokeOpacity={0.7} strokeWidth={4} />
              ))}
            </g>
            {/* his own stairs */}
            {stairsDraw > 0 ? (
              <path
                d={new Array(STEPS)
                  .fill(0)
                  .map((_, i) => `${i === 0 ? `M ${ST_X - 46} ${FLOOR5}` : ""} L ${ST_X - 46 + i * STEP_W} ${FLOOR5 - (i + 1) * STEP_H} L ${ST_X - 46 + (i + 1) * STEP_W} ${FLOOR5 - (i + 1) * STEP_H}`)
                  .join(" ")}
                stroke="#fff"
                strokeWidth={5}
                fill="none"
                strokeLinejoin="round"
                filter="url(#glow5)"
                pathLength={1}
                strokeDasharray={1}
                strokeDashoffset={1 - stairsDraw}
              />
            ) : null}
            {old > 0.02 ? (
              <line x1={heroX + 52} y1={FLOOR5 - 150} x2={heroX + 68} y2={FLOOR5} stroke="#fff" strokeWidth={5} strokeLinecap="round" opacity={old} filter="url(#glow5)" />
            ) : null}
            <Fig x={heroX} y={heroY} s={S} pose={heroPose} pool={frame >= T_PERMISSION ? 1.4 : 1} />
          </svg>

          {MILES.map(([f, t]) => {
            const x = mileX(f);
            if (x < -120 || x > 1200 || frame >= T_NOT) return null;
            return <Pill key={t} text={t} x={x} y={1445} at={-10} size={22} dim={x < HX - 20} solid={t === "67" && frame >= T_67} />;
          })}
          <Meter x={540} y={790} w={520} label="PLANNED BY SOMEONE ELSE" pct={ramp(frame, [[T_SIXTY, 0], [T_ELSE + 4, 0.92]])} showPct={false} at={T_SIXTY} until={T_NOT} />
          <Pill text="WHAT DO YOU WANT?" x={HX} y={980} at={T_WANT - 16} until={T_PERMISSION} />
          <Pill text="THE PLAN: STILL THERE" x={260} y={1445} at={T_BURN} until={T_PERMISSION - 8} size={20} dim />
          <Pill text="NO PERMISSION NEEDED" x={HX + 60} y={1445} at={T_PERMISSION - 4} until={T_BUILD + 10} size={20} />
          <Pill text="SKILLS" x={ST_X + 1 * STEP_W} y={FLOOR5 - 2 * STEP_H + 50} at={T_OWN - 6} until={T_SHOW + 10} size={20} />
          <Pill text="BODY" x={ST_X + 2.6 * STEP_W} y={FLOOR5 - 3 * STEP_H + 50} at={T_OWN} until={T_SHOW + 10} size={20} />
          <Pill text="BUSINESS" x={ST_X + 4.2 * STEP_W} y={FLOOR5 - 5 * STEP_H + 50} at={T_OWN + 6} until={T_SHOW + 10} size={20} />
          <Pill text="DAY 1" x={heroX} y={heroY - 450} at={T_TODAY} solid />
        </World>
        <Cap5 data={DATA} y={470} />
        <Vignette />
      </AbsoluteFill>

      <Audio src={staticFile(VOICE)} volume={0.85} />
      {music ? <Audio src={staticFile("bed/plan5.wav")} volume={1} /> : null}
      <Sfx at={0} src="sub.wav" volume={0.2} />
      <Sfx at={T_PLAN} src="click.wav" volume={0.2} />
      {MILES.slice(1).map(([f]) => (
        <Sfx key={`m${f}`} at={f} src="click.wav" volume={0.22} />
      ))}
      <Sfx at={T_67} src="drop.wav" volume={0.18} />
      <Sfx at={T_SIXTY - 4} src="whoosh.wav" volume={0.14} />
      <Sfx at={T_ELSE} src="heartbeat.wav" volume={0.32} />
      <Sfx at={T_ELSE + 12} src="whoosh.wav" volume={0.18} />
      <Sfx at={T_WANT - 16} src="pop.wav" volume={0.16} />
      <Sfx at={T_JUST - 26} src="riser.wav" volume={0.14} />
      <Sfx at={T_PERMISSION} src="sub.wav" volume={0.38} />
      {[T_OWN - 6, T_OWN, T_OWN + 6].map((f) => (
        <Sfx key={`s${f}`} at={f} src="pop.wav" volume={0.15} />
      ))}
      <Sfx at={T_TODAY} src="click.wav" volume={0.24} />
      <Sfx at={T_ANY + 4} src="sub.wav" volume={0.3} />
    </VideoShell>
  );
};

export const Plan5Video: React.FC = () => <Main />;
export const Plan5MusicVideo: React.FC = () => <Main music />;
export const PLAN5_DURATION = DATA.totalFrames;
