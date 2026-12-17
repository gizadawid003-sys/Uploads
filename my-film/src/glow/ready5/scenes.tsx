import type React from "react";
import { Audio } from "@remotion/media";
import { AbsoluteFill, staticFile, useCurrentFrame } from "remotion";
import { Sfx, VideoShell } from "../shell";
import type { TimelineData } from "../timeline";
import { camAt, mixPose, p01, wordAt, World, type Pose } from "../kit3";
import { Backdrop5, Bar5, Cap5, Dash, Defs5, Fig, FLOOR5, FloorLine, Meter, P5, Pill, ramp, rig5, Vignette, VH5, VW5, walk5 } from "../kit5";
import tl from "../timelines/ready5.json";

/** Idea 44, "You'll never feel ready": a READY meter that never fills while you wait, and fills once you start. */
export const DATA = tl as unknown as TimelineData;
const VOICE = (tl as { file: string }).file;
const W = (li: number, p?: string) => wordAt(DATA, li, p);

const T_PLAN = W(1, "plan");
const T_SHOES = W(2, "shoes");
const T_MONDAY = W(3, "monday");
const T_BUT = W(4);
const T_NEVER = W(4, "never");
const T_COMES = W(4, "comes");
const T_NOBODY = W(5);
const T_FIRST = W(5, "first");
const T_NERVOUS = W(6, "nervous");
const T_READY2 = W(7);
const T_WAIT = W(7, "wait");
const T_ITS = W(8);
const T_AFTER = W(8, "after");
const T_SO = W(9);
const T_BEFORE = W(9, "before");
const T_SHOW = W(10);
const T_ANY = W(10, "anyway");
const END = DATA.totalFrames;

const S = 1.2;
const HX = 540;
const CROWD = [150, 330, 750, 930];

const Main: React.FC<{ music?: boolean }> = ({ music = false }) => {
  const frame = useCurrentFrame();

  /* ---------- camera: still, with one slow push per section ---------- */
  const cam = camAt(frame, [
    { f: 0, x: 540, y: 960, z: 1 },
    { f: T_BUT - 1, x: 540, y: 990, z: 1.05, d: T_BUT - 1 },
    { f: T_BUT, x: 540, y: 960, z: 1.0, d: 0 },
    { f: T_NOBODY - 1, x: 540, y: 990, z: 1.06, d: T_NOBODY - T_BUT },
    { f: T_NOBODY, x: 540, y: 960, z: 1.0, d: 0 },
    { f: T_READY2, x: 540, y: 960, z: 1.0, d: 0 },
    { f: T_SO - 1, x: 540, y: 990, z: 1.06, d: T_SO - T_READY2 },
    { f: T_SO, x: 540, y: 960, z: 1.0, d: 0 },
    { f: END, x: 600, y: 990, z: 1.06, d: END - T_SO },
  ]);

  /* ---------- the READY meter ---------- */
  let ready = ramp(frame, [
    [0, 0.08],
    [T_PLAN, 0.08],
    [T_PLAN + 10, 0.31],
    [T_SHOES, 0.31],
    [T_SHOES + 10, 0.56],
    [T_MONDAY, 0.56],
    [T_MONDAY + 10, 0.87],
    [T_NEVER - 6, 0.87],
    [T_NEVER + 4, 0.99],
    [T_COMES + 2, 0.99],
    [T_COMES + 20, 0],
  ]);
  // stuck at 99%: it flickers but never reaches 100
  if (frame >= T_NEVER + 4 && frame < T_COMES + 2) ready = 0.99 - (frame % 9 < 2 ? 0.01 : 0);
  // after you start: each rep fills it
  const reps = [T_AFTER - 4, T_AFTER + 12, T_AFTER + 28];
  const fill = ramp(frame, [
    [T_READY2, 0],
    [reps[0], 0],
    [reps[0] + 8, 0.34],
    [reps[1] + 8, 0.67],
    [reps[2] + 8, 1],
  ]);

  /* ---------- hero ---------- */
  const fold = P5.wait;
  let heroPose: Pose = fold;
  let heroX = HX;
  if (frame >= T_PLAN - 4 && frame < T_BUT) heroPose = mixPose(fold, P5.think, p01(frame, T_PLAN - 4, 8));
  if (frame >= T_BUT && frame < T_NOBODY) heroPose = mixPose(P5.think, P5.slump, p01(frame, T_COMES, 12));
  // crowd section: hero is one of the beginners walking in
  const walkT = ramp(frame, [
    [T_NERVOUS - 6, 0],
    [T_READY2 - 6, 1],
  ]);
  if (frame >= T_NOBODY && frame < T_READY2) {
    heroX = HX + 620 * walkT;
    heroPose = walkT > 0 && walkT < 1 ? walk5(P5.stand, (frame - T_NERVOUS) / 3.4, 1) : P5.stand;
  }
  // "ready isn't something you wait for": waiting again, nothing moves
  if (frame >= T_READY2 && frame < T_ITS) heroPose = fold;
  // "it's what you become after you start": reps
  let lifting = false;
  if (frame >= T_ITS) {
    lifting = true;
    const pick = p01(frame, T_ITS + 4, 10);
    let r = 0;
    for (const rf of reps) r = Math.max(r, Math.sin(Math.max(0, Math.min(1, (frame - rf) / 16)) * Math.PI));
    if (frame >= T_SO) r = ramp(frame, [[T_SO, 0.2], [T_BEFORE, 1]]);
    if (frame >= T_SHOW) r = ramp(frame, [[T_SHOW, 1], [T_SHOW + 8, 0.1], [T_ANY - 2, 0.1], [T_ANY + 6, 1]]);
    heroPose = mixPose(fold, mixPose(P5.rack, P5.press, r), pick);
  }
  if (frame >= T_SO) heroX = HX + 150 * ramp(frame, [[T_SO, 0], [T_SO + 12, 1]]);
  const hr = rig5(heroX, FLOOR5, S, heroPose);

  /* ---------- crowd of beginners (dim) ---------- */
  const crowdOn = frame >= T_NOBODY && frame < T_READY2;
  const crowd = CROWD.map((cx, i) => {
    const t = ramp(frame, [
      [T_NERVOUS - 6 + i * 3, 0],
      [T_READY2 - 6 + i * 3, 1],
    ]);
    const x = cx + 620 * t;
    const pose = t > 0 && t < 1 ? walk5(P5.slump, (frame - T_NERVOUS + i * 5) / 3.4, 1) : P5.slump;
    return <Fig key={i} x={x} s={S * 0.92} pose={pose} opacity={0.38 * p01(frame, T_NOBODY + i * 4, 8)} pool={0.4} />;
  });

  // ghost of the waiting self at the end
  const ghost = p01(frame, T_SO + 4, 10) * (1 - p01(frame, T_SHOW + 6, 10));
  const glow = 1 + 0.8 * p01(frame, T_AFTER, 6) + 0.6 * p01(frame, T_SHOW, 6);

  return (
    <VideoShell data={DATA} bed="" withMusic={false}>
      <AbsoluteFill>
        <Backdrop5 cy={1150} />
        <World cam={cam}>
          <svg viewBox={`0 0 ${VW5} ${VH5}`} width={VW5} height={VH5} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
            <Defs5 />
            <FloorLine />
            {crowdOn ? crowd : null}
            {ghost > 0 ? <Fig x={300} s={S} pose={P5.wait} opacity={0.3 * ghost} pool={0.3} /> : null}
            {/* "perfect plan / right shoes / right monday" connectors */}
            <Dash a={{ x: 300, y: 1070 }} b={{ x: hr.head.x - 30, y: hr.head.y + 10 }} at={T_PLAN - 2} until={T_BUT} />
            <Dash a={{ x: 790, y: 1170 }} b={{ x: hr.rhand.x + 10, y: hr.rhand.y }} at={T_SHOES - 2} until={T_BUT} />
            <Dash a={{ x: 300, y: 1265 }} b={{ x: hr.hip.x - 20, y: hr.hip.y + 20 }} at={T_MONDAY - 2} until={T_BUT} />
            {lifting ? <Bar5 x={(hr.lhand.x + hr.rhand.x) / 2} y={(hr.lhand.y + hr.rhand.y) / 2} half={150} plates={1} /> : null}
            <Fig x={heroX} s={S} pose={heroPose} pool={glow} />
          </svg>

          {/* the wait */}
          <Meter x={HX} y={770} label="READY" pct={ready} at={-10} until={T_NOBODY - 2} />
          <Pill text="YOU" x={HX} y={1440} at={-10} until={T_PLAN - 2} />
          <Pill text="THE PERFECT PLAN" x={270} y={1040} at={T_PLAN - 2} until={T_BUT} />
          <Pill text="THE RIGHT SHOES" x={810} y={1140} at={T_SHOES - 2} until={T_BUT} />
          <Pill text="THE RIGHT MONDAY" x={270} y={1240} at={T_MONDAY - 2} until={T_BUT} />
          <Pill text="NEVER 100%" x={HX} y={1440} at={T_NEVER + 2} until={T_NOBODY - 2} />
          {/* everyone starts nervous */}
          {CROWD.concat([HX]).map((cx, i) => (
            <Pill key={i} text="NERVOUS" x={cx} y={1440} at={T_FIRST + i * 3} until={T_NERVOUS + 10} size={20} dim={cx !== HX} />
          ))}
          <Pill text="DAY 1" x={HX} y={1440} at={T_NERVOUS + 12} until={T_READY2 - 6} size={22} />
          {/* ready comes after */}
          <Meter x={HX} y={770} label={frame >= T_ITS ? "READY" : "READY (WAITING)"} pct={frame >= T_ITS ? fill : 0} at={T_READY2} until={T_SO + 2} hot={fill >= 1} />
          <Pill text="WAITING" x={HX} y={1440} at={T_WAIT - 4} until={T_ITS + 2} />
          <Pill text="REP 1" x={HX} y={1440} at={reps[0] + 4} until={reps[1] + 4} size={22} />
          <Pill text="REP 2" x={HX} y={1440} at={reps[1] + 4} until={reps[2] + 4} size={22} />
          <Pill text="REP 3" x={HX} y={1440} at={reps[2] + 4} until={T_SO} size={22} />
          {/* start before you're ready */}
          <Meter x={300} y={770} w={300} label="WAITING" pct={0.08} at={T_SO + 4} until={T_SHOW + 6} />
          <Meter x={HX + 150} y={770} w={300} label="STARTED" pct={1} at={T_BEFORE - 2} hot />
        </World>
        <Cap5 data={DATA} y={470} />
        <Vignette />
      </AbsoluteFill>

      <Audio src={staticFile(VOICE)} volume={0.85} />
      {music ? <Audio src={staticFile("bed/ready5.wav")} volume={1} /> : null}
      <Sfx at={0} src="sub.wav" volume={0.2} />
      {[T_PLAN - 2, T_SHOES - 2, T_MONDAY - 2].map((f) => (
        <Sfx key={`c${f}`} at={f} src="click.wav" volume={0.24} />
      ))}
      <Sfx at={T_BUT - 30} src="riser.wav" volume={0.14} />
      {[T_NEVER, T_NEVER + 26].map((f) => (
        <Sfx key={`h${f}`} at={f} src="heartbeat.wav" volume={0.38} />
      ))}
      <Sfx at={T_COMES + 2} src="drop.wav" volume={0.22} />
      <Sfx at={T_NOBODY - 4} src="whoosh.wav" volume={0.16} />
      {[0, 1, 2, 3, 4].map((i) => (
        <Sfx key={`n${i}`} at={T_FIRST + i * 3} src="click.wav" volume={0.14} />
      ))}
      <Sfx at={T_READY2 - 4} src="whoosh.wav" volume={0.16} />
      {/* fill the two pauses (> 0.35 s) with lead-ins */}
      <Sfx at={T_FIRST + 24} src="whoosh.wav" volume={0.18} />
      <Sfx at={T_ITS - 2} src="swish.wav" volume={0.2} />
      {reps.map((f) => (
        <Sfx key={`r${f}`} at={f + 6} src="click.wav" volume={0.26} />
      ))}
      <Sfx at={reps[2] + 8} src="sub.wav" volume={0.36} />
      <Sfx at={T_SO} src="swish.wav" volume={0.14} />
      <Sfx at={T_ANY + 6} src="sub.wav" volume={0.3} />
    </VideoShell>
  );
};

export const Ready5Video: React.FC = () => <Main />;
export const Ready5MusicVideo: React.FC = () => <Main music />;
export const READY5_DURATION = DATA.totalFrames;
