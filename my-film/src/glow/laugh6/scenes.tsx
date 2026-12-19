import type React from "react";
import { Audio } from "@remotion/media";
import { AbsoluteFill, staticFile, useCurrentFrame } from "remotion";
import { Sfx, VideoShell } from "../shell";
import type { TimelineData } from "../timeline";
import { camAt, mixPose, p01, wordAt, World, type Pose } from "../kit3";
import { Backdrop5, Cap5, Defs5, ease, Fig, FloorLine, P5, Pill, VH5, VW5, Vignette, walk5 } from "../kit5";
import { Bubble6, Chair6, Counter6, DeskLaptop, FigFlip, FLOOR6, Follow6, HookTitle, laughPose, money, Notif, S6 } from "../kit6";
import tl from "../timelines/laugh6.json";

/** "They'll ask how you did it": laughed at for the dream, one year later the same people text "how did you do it?". */
export const DATA = tl as unknown as TimelineData;
const VOICE = (tl as { file: string }).file;
const W = (li: number, p?: string) => wordAt(DATA, li, p);

const T_JOKE = W(0, "joke");
const T_FRI = W(1);
const T_THEY1 = W(1, "they");
const T_PARTY = W(1, "party");
const T_SAVE = W(2, "save");
const T_BORING = W(2, "boring");
const T_FAIL = W(3, "fail");
const T_LAUGH = W(3, "laugh");
const T_BUT = W(4);
const T_YEAR = W(5);
const T_SAME = W(5, "same");
const T_HOW = W(6);
const T_LET = W(7);
const T_BUILD = W(7, "building");
const T_SHOW = W(8);
const T_ANY = W(8, "anyway");
const END = DATA.totalFrames;

const F = FLOOR6;
const DESK_X = 470; // hero x when at the desk
const TYPE: Pose = { ...P5.sit, n: 22, ls: -58, le: -30, rs: -50, re: -36 };
const PROUD: Pose = { ...P5.stand, t: -2, n: -6 };

const Main: React.FC<{ music?: boolean }> = ({ music = false }) => {
  const frame = useCurrentFrame();
  const hook = frame < T_FRI;
  const atDesk = (frame >= T_FRI && frame < T_YEAR) || frame >= T_LET;
  const twist = frame >= T_YEAR && frame < T_LET;

  const cam = camAt(frame, [
    { f: 0, x: 540, y: 960, z: 1 },
    { f: T_FRI - 1, x: 540, y: 975, z: 1.04, d: T_FRI - 1 },
    { f: T_FRI, x: 540, y: 960, z: 1, d: 0 },
    { f: T_BUT, x: 540, y: 960, z: 1, d: 0 },
    { f: T_YEAR - 1, x: 500, y: 1080, z: 1.14, d: T_YEAR - 1 - T_BUT },
    { f: T_YEAR, x: 540, y: 960, z: 1.07, d: 0 },
    { f: T_YEAR + 16, x: 540, y: 960, z: 1, d: 16 },
    { f: T_LET, x: 540, y: 960, z: 1, d: 0 },
    { f: END, x: 520, y: 990, z: 1.06, d: END - T_LET },
  ]);

  /* ---------- hero ---------- */
  const typing = (p: Pose): Pose => ({ ...p, le: p.le + 7 * Math.sin(frame * 1.3), re: p.re + 7 * Math.sin(frame * 1.3 + 1.7) });
  let heroX = 540;
  let heroPose: Pose = mixPose(P5.stand, P5.wait, p01(frame, T_JOKE - 4, 10));
  if (atDesk) {
    heroX = DESK_X;
    heroPose = typing(TYPE);
    if (frame >= T_FAIL && frame < T_YEAR) heroPose = mixPose(TYPE, P5.slump, p01(frame, T_FAIL, 10));
    if (frame >= T_ANY - 4) heroPose = mixPose(typing(TYPE), PROUD, p01(frame, T_ANY - 4, 10));
  }
  if (frame >= T_FAIL && frame < T_YEAR) heroX = DESK_X + 150 * ease(frame, T_FAIL, 12);
  if (frame >= T_ANY - 4) heroX = DESK_X + 150 * ease(frame, T_ANY - 4, 12);
  const sliding = (frame >= T_FAIL + 1 && frame < T_FAIL + 12) || (frame >= T_ANY - 3 && frame < T_ANY + 8);
  if (sliding) heroPose = walk5(frame < T_YEAR ? P5.slump : PROUD, frame / 3, 0.8);
  if (twist) heroPose = mixPose(P5.slump, PROUD, p01(frame, T_YEAR, 8));
  const deskOn = atDesk ? 1 - 0.6 * p01(frame, T_BUT, 10) * (frame < T_YEAR ? 1 : 0) : 0;
  const chairOn = atDesk && !(frame >= T_FAIL && frame < T_YEAR) ? 1 : atDesk ? 1 - 0.6 * p01(frame, T_BUT, 10) : 0;
  const heroPool = 1 + 0.8 * p01(frame, T_YEAR, 6) * (twist ? 1 : 0) + 0.5 * p01(frame, T_ANY, 6);

  /* ---------- the crowd ---------- */
  type C = { x: number; flip: boolean; pose: Pose; op: number; s: number };
  const crowd: C[] = [];
  if (hook) {
    const k = 1 + 0.7 * p01(frame, T_JOKE - 4, 6);
    crowd.push({ x: 175, flip: false, pose: laughPose(P5.point, frame, k), op: 0.55, s: 1.22 });
    crowd.push({ x: 905, flip: true, pose: laughPose(P5.point, frame + 4, k), op: 0.55, s: 1.22 });
  } else if (frame >= T_THEY1 && frame < T_BUT + 8) {
    const a = p01(frame, T_THEY1, 8) * (1 - p01(frame, T_BUT, 8));
    const party = frame < T_SAVE;
    [790, 950].forEach((x, i) => {
      let pose: Pose;
      if (party) {
        const u = 0.5 + 0.5 * Math.sin(frame * 0.5 + i * 2);
        pose = { ...P5.stand, ls: -150 + 30 * u, le: -10, rs: 150 - 30 * u, re: 10, hy: 6 * u };
      } else {
        const k = frame >= T_LAUGH ? 1.8 : frame >= T_BORING ? 1.2 : 0.4;
        pose = laughPose(P5.point, frame + i * 5, k);
      }
      crowd.push({ x, flip: !party, pose, op: 0.5 * a, s: 1.12 });
    });
  } else if (twist) {
    const inA = ease(frame, T_SAME - 6, 22);
    const walking = inA > 0 && inA < 1;
    const pose = walking ? walk5(P5.stand, frame / 3.2, 1) : frame >= T_HOW ? P5.think : P5.wait;
    crowd.push({ x: -150 + 330 * inA, flip: false, pose, op: 0.5 * Math.min(1, inA * 3), s: 1.12 });
    crowd.push({ x: 1230 - 330 * inA, flip: true, pose, op: 0.5 * Math.min(1, inA * 3), s: 1.12 });
  }

  /* ---------- counters ---------- */
  const laughing = frame < T_LAUGH ? 2 : 2 + Math.round(3 * p01(frame, T_LAUGH, 10));
  const asking = Math.min(3, Math.floor((frame - T_HOW + 2) / 8) + 1);
  const saved = 340 * ease(frame, T_SAVE + 4, 20);
  const grow = ease(frame, T_YEAR + 2, 34);

  return (
    <VideoShell data={DATA} bed="" withMusic={false}>
      <AbsoluteFill>
        <Backdrop5 cy={1150} />
        {/* the room warms up after the twist */}
        <AbsoluteFill style={{ background: "radial-gradient(ellipse 60% 40% at 50% 62%, rgba(255,255,255,0.10), transparent 70%)", opacity: twist ? 1 - 0.5 * p01(frame, T_YEAR + 10, 20) : 0 }} />
        <World cam={cam}>
          <svg viewBox={`0 0 ${VW5} ${VH5}`} width={VW5} height={VH5} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
            <Defs5 />
            <FloorLine y={F} />
            {crowd.map((c, i) => (
              <FigFlip key={i} flip={c.flip} x={c.x} y={F} s={c.s} pose={c.pose} opacity={c.op} pool={0.4} />
            ))}
            {deskOn > 0 ? <DeskLaptop x={DESK_X - 150} floor={F} s={1.4} glow={frame >= T_FAIL && frame < T_YEAR ? 0.2 : 1} opacity={deskOn} /> : null}
            {chairOn > 0 ? <Chair6 x={DESK_X + 8} floor={F} s={1.4} opacity={chairOn} /> : null}
            <Fig x={heroX} y={F} s={S6} pose={heroPose} pool={heroPool} />
          </svg>

          {/* hook */}
          <Bubble6 x={540} y={905} at={4} until={T_JOKE + 2} text="£10k a month." />
          <Pill text="HAHA" x={175} y={905} at={T_JOKE - 6} until={T_FRI - 2} size={26} />
          <Pill text="HAHA" x={905} y={905} at={T_JOKE + 1} until={T_FRI - 2} size={26} />
          <Pill text="YOU" x={540} y={1510} at={-10} until={T_FRI - 2} />
          {/* friday / saving / failing */}
          <Pill text="STAYING IN" x={DESK_X - 40} y={1510} at={T_FRI + 4} until={T_SAVE} />
          <Pill text="THEM: PARTY" x={870} y={1510} at={T_PARTY - 4} until={T_SAVE} dim />
          <Pill text="SAVING" x={DESK_X - 40} y={1510} at={T_SAVE} until={T_FAIL} />
          <Pill text={'"BORING"'} x={870} y={930} at={T_BORING} until={T_FAIL} size={26} />
          <Pill text="ATTEMPT #1: FAILED" x={DESK_X} y={1510} at={T_FAIL + 2} until={T_YEAR - 2} />
          <Pill text="HAHA" x={790} y={930} at={T_LAUGH} until={T_BUT} size={26} />
          <Pill text="HAHA" x={950} y={860} at={T_LAUGH + 4} until={T_BUT} size={26} />
          <Pill text="HAHA" x={870} y={1010} at={T_LAUGH + 8} until={T_BUT} size={26} />
          {/* twist */}
          <Pill text="1 YEAR LATER" x={540} y={1510} at={T_YEAR + 2} until={T_LET} solid />
          <Pill text="IN SILENCE" x={DESK_X - 40} y={1510} at={T_BUILD} until={T_SHOW} />
        </World>

        {/* centre counters */}
        <Counter6 label="FRIDAY NIGHT" value="11:48 PM" x={540} y={640} size={96} align="center" opacity={frame >= T_FRI + 2 && frame < T_SAVE ? p01(frame, T_FRI + 2, 6) : 0} />
        <Counter6 label="SAVED" value={money(saved)} x={540} y={640} size={110} align="center" opacity={frame >= T_SAVE && frame < T_YEAR ? 1 - 0.75 * p01(frame, T_BUT, 8) : 0} />
        <Counter6 label="DAY" value={String(Math.round(1 + 364 * grow))} x={320} y={660} size={110} align="center" pulse={frame >= T_YEAR + 36 ? Math.exp(-(frame - T_YEAR - 36) / 5) : 0} opacity={twist && frame < T_HOW - 2 ? 1 : 0} />
        <Counter6 label="SAVED" value={money(340 + 9260 * grow)} x={740} y={660} size={110} align="center" opacity={twist && frame < T_HOW - 2 ? p01(frame, T_YEAR + 4, 6) : 0} />
        <Notif y={600} at={T_HOW} until={T_LET} from="JAKE" text="how did you do it??" />
        <Notif y={725} at={T_HOW + 8} until={T_LET} from="MIA" text="can you teach me" />
        <Notif y={850} at={T_HOW + 16} until={T_LET} from="UNKNOWN" text="you've changed bro" />

        {/* top-left stake */}
        <Counter6 label={frame < T_HOW ? "PEOPLE LAUGHING" : "PEOPLE ASKING HOW"} value={String(frame < T_HOW ? laughing : asking)} x={70} y={270} size={60} opacity={frame < T_BUT ? 1 : frame >= T_HOW ? 1 : 0.25} />

        <HookTitle text="Right now, they think your dream is a joke." em="joke" until={T_FRI} y={560} />
        {hook ? null : <Cap5 data={DATA} y={430} size={72} />}
        <Follow6 at={T_ANY + 2} text="FOLLOW IF THEY LAUGHED AT YOU" y={600} />
        <Vignette />
      </AbsoluteFill>

      <Audio src={staticFile(VOICE)} volume={0.85} />
      {music ? <Audio src={staticFile("bed/laugh6.wav")} volume={1} /> : null}
      <Sfx at={0} src="sub.wav" volume={0.2} />
      <Sfx at={T_JOKE - 6} src="pop.wav" volume={0.16} />
      <Sfx at={T_JOKE + 1} src="pop.wav" volume={0.16} />
      <Sfx at={T_FRI} src="sub.wav" volume={0.2} />
      <Sfx at={T_THEY1} src="whoosh.wav" volume={0.14} />
      <Sfx at={T_PARTY} src="click.wav" volume={0.2} />
      {[0, 4, 8, 12, 16, 20].map((d) => (
        <Sfx key={`s${d}`} at={T_SAVE + 4 + d} src="tick.wav" volume={0.16} />
      ))}
      <Sfx at={T_BORING} src="pop.wav" volume={0.16} />
      <Sfx at={T_FAIL} src="drop.wav" volume={0.22} />
      {[0, 4, 8].map((d) => (
        <Sfx key={`h${d}`} at={T_LAUGH + d} src="pop.wav" volume={0.16} />
      ))}
      <Sfx at={T_BUT + 6} src="heartbeat.wav" volume={0.2} />
      <Sfx at={T_YEAR - 30} src="riser.wav" volume={0.14} />
      <Sfx at={T_YEAR} src="sub.wav" volume={0.38} />
      {[0, 3, 6, 9, 12, 15, 18, 21, 24, 27, 30].map((d) => (
        <Sfx key={`d${d}`} at={T_YEAR + 4 + d} src="tick.wav" volume={0.13} />
      ))}
      <Sfx at={T_SAME - 6} src="whoosh.wav" volume={0.14} />
      {[0, 8, 16].map((d) => (
        <Sfx key={`n${d}`} at={T_HOW + d} src="click.wav" volume={0.24} />
      ))}
      <Sfx at={T_LET} src="swish.wav" volume={0.14} />
      <Sfx at={T_BUILD} src="click.wav" volume={0.18} />
      <Sfx at={T_ANY + 4} src="sub.wav" volume={0.3} />
    </VideoShell>
  );
};

export const Laugh6Video: React.FC = () => <Main />;
export const Laugh6MusicVideo: React.FC = () => <Main music />;
export const LAUGH6_DURATION = DATA.totalFrames;
