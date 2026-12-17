import type React from "react";
import { Audio } from "@remotion/media";
import { AbsoluteFill, staticFile, useCurrentFrame } from "remotion";
import { fontFamily } from "../primitives";
import { Sfx, VideoShell } from "../shell";
import type { TimelineData } from "../timeline";
import { camAt, mixPose, p01, wordAt, World, type Pose } from "../kit3";
import { Backdrop5, Bar5, Cap5, Defs5, Fig, FLOOR5, FloorLine, P5, Pill, ramp, rig5, Vignette, VH5, VW5, walk5 } from "../kit5";
import tl from "../timelines/school5.json";

/** "School won't make you rich": a classroom of identical desks; the one who stands up and teaches himself the rest. */
export const DATA = tl as unknown as TimelineData;
const VOICE = (tl as { file: string }).file;
const W = (li: number, p?: string) => wordAt(DATA, li, p);

const T_MONEY = W(0, "money");
const T_SOLVE = W(1);
const T_X = W(1, "x");
const T_NAME = W(2);
const T_TUDOR = W(2, "tudor");
const T_ASK = W(3);
const T_PENSION = W(3, "pension");
const T_SILENCE = W(4);
const T_SCHOOL = W(5);
const T_EMPLOYEE = W(5, "employee");
const T_SIT = W(6);
const T_FOLLOW = W(6, "follow");
const T_WAIT = W(6, "wait");
const T_BELL = W(6, "bell");
const T_NOBODY = W(7);
const T_RICH = W(7, "rich");
const T_GRADES = W(8, "grades");
const T_TEACH = W(8, "teach");
const T_MONEY2 = W(9);
const T_SKILLS = W(9, "skills");
const T_BODY = W(9, "body");
const T_SHOW = W(10);
const T_ANY = W(10, "anyway");
const END = DATA.totalFrames;

const HX = 560;
const S = 1.05;
const DESK_TOP = FLOOR5 - 128;
const CLASS = [210, 900];

const Desk: React.FC<{ x: number; opacity?: number }> = ({ x, opacity = 1 }) => (
  <g opacity={opacity} stroke="#fff" strokeOpacity={0.6} strokeWidth={4} strokeLinecap="round" fill="none" filter="url(#soft5)">
    {/* desk in front (left), chair under him */}
    <path d={`M ${x - 215} ${DESK_TOP} L ${x - 75} ${DESK_TOP} M ${x - 200} ${DESK_TOP} L ${x - 200} ${FLOOR5} M ${x - 90} ${DESK_TOP} L ${x - 90} ${FLOOR5}`} />
    <path d={`M ${x - 80} ${FLOOR5 - 82} L ${x + 35} ${FLOOR5 - 82} L ${x + 35} ${FLOOR5 - 175} M ${x - 70} ${FLOOR5 - 82} L ${x - 70} ${FLOOR5} M ${x + 25} ${FLOOR5 - 82} L ${x + 25} ${FLOOR5}`} />
  </g>
);

/** Whiteboard (HTML so the writing is crisp). */
const Board: React.FC<{ lines: string[]; dim: number }> = ({ lines, dim }) => (
  <div
    style={{
      position: "absolute",
      left: 540,
      top: 830,
      translate: "-50% -50%",
      width: 600,
      height: 230,
      border: "3px solid rgba(255,255,255,0.75)",
      borderRadius: 10,
      boxShadow: "0 0 24px rgba(255,255,255,0.15)",
      opacity: 1 - 0.7 * dim,
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      gap: 10,
      fontFamily,
      color: "#fff",
    }}
  >
    {lines.map((l, i) => (
      <div key={i} style={{ fontWeight: 700, fontSize: lines.length > 2 ? 32 : 44, letterSpacing: "0.06em", whiteSpace: "nowrap" }}>
        {l}
      </div>
    ))}
  </div>
);

const Main: React.FC<{ music?: boolean }> = ({ music = false }) => {
  const frame = useCurrentFrame();

  const cam = camAt(frame, [
    { f: 0, x: 540, y: 960, z: 1 },
    { f: T_SCHOOL - 1, x: 540, y: 980, z: 1.05, d: T_SCHOOL - 1 },
    { f: T_SCHOOL, x: 540, y: 960, z: 1, d: 0 },
    { f: T_NOBODY, x: 540, y: 960, z: 1, d: 0 },
    { f: T_RICH + 10, x: 600, y: 985, z: 1.07, d: T_RICH + 10 - T_NOBODY },
    { f: T_GRADES - 10, x: 700, y: 990, z: 1.12, d: 0 },
    { f: END, x: 700, y: 1000, z: 1.16, d: END - T_GRADES },
  ]);

  /* board writing */
  let board: string[] = ["11 YEARS"];
  if (frame >= T_MONEY - 2) board = ["MONEY", "?"];
  if (frame >= T_SOLVE) board = ["SOLVE FOR x"];
  if (frame >= T_X) board = ["x = 4"];
  if (frame >= T_NAME) board = ["THE TUDORS"];
  if (frame >= T_TUDOR) board = ["THE TUDORS", "1485 – 1603"];
  if (frame >= T_ASK) board = ["PENSIONS"];
  if (frame >= T_PENSION) board = ["PENSIONS", "?"];
  if (frame >= T_SILENCE) board = [""];
  if (frame >= T_SCHOOL) board = ["GOOD EMPLOYEE"];
  if (frame >= T_SIT) board = ["1. SIT STILL"];
  if (frame >= T_FOLLOW) board = ["1. SIT STILL", "2. FOLLOW THE RULES"];
  if (frame >= T_WAIT) board = ["1. SIT STILL", "2. FOLLOW THE RULES", "3. WAIT FOR THE BELL"];
  const boardDim = p01(frame, T_RICH, 10);
  const boardOn = frame < T_GRADES - 10;

  /* hero: sits at the desk, then stands up and walks out of the row */
  const stand = p01(frame, T_RICH - 6, 12);
  const out = ramp(frame, [
    [T_RICH + 6, 0],
    [T_GRADES - 12, 1],
  ]);
  const heroX = HX + 200 * out;
  let heroPose: Pose = mixPose(P5.sit, P5.stand, stand);
  if (frame >= T_SILENCE && frame < T_SCHOOL) heroPose = { ...heroPose, n: heroPose.n - 14 * p01(frame, T_SILENCE, 6) };
  if (out > 0 && out < 1) heroPose = walk5(P5.stand, (frame - T_RICH) / 3.4, 1);
  // teach yourself: a book in his hands
  const reading = frame >= T_TEACH && frame < T_BODY - 4;
  if (reading) heroPose = mixPose(P5.stand, { ...P5.stand, n: 20, ls: -30, le: -95, rs: 30, re: 95 }, p01(frame, T_TEACH, 8));
  // your body: the bar
  const lifting = frame >= T_BODY - 4;
  if (lifting) {
    let r = 0.5 - 0.5 * Math.cos(((frame - T_BODY) / 20) * Math.PI * 2);
    if (frame >= T_SHOW) r = ramp(frame, [[T_SHOW, r], [T_SHOW + 8, 0.1], [T_ANY - 2, 0.1], [T_ANY + 6, 1]]);
    heroPose = mixPose(P5.stand, mixPose(P5.rack, P5.press, r), p01(frame, T_BODY - 4, 8));
  }
  const hr = rig5(heroX, FLOOR5, S, heroPose);
  const deskOn = 1 - p01(frame, T_GRADES - 14, 10);

  /* the rest of the class */
  const classOn = p01(frame, T_SCHOOL + 2, 10) * (1 - p01(frame, T_GRADES - 14, 10));

  return (
    <VideoShell data={DATA} bed="" withMusic={false}>
      <AbsoluteFill>
        <Backdrop5 cy={1100} />
        <World cam={cam}>
          <svg viewBox={`0 0 ${VW5} ${VH5}`} width={VW5} height={VH5} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
            <Defs5 />
            <FloorLine />
            {CLASS.map((cx, i) => (
              <g key={i} opacity={classOn * 0.42}>
                <Desk x={cx} />
                <Fig x={cx} s={S} pose={P5.sit} pool={0.4} />
              </g>
            ))}
            <Desk x={HX} opacity={deskOn} />
            {reading ? (
              <rect x={(hr.lhand.x + hr.rhand.x) / 2 - 34} y={(hr.lhand.y + hr.rhand.y) / 2 - 24} width={68} height={48} rx={4} fill="#000" stroke="#fff" strokeWidth={4} filter="url(#glow5)" />
            ) : null}
            {lifting ? <Bar5 x={(hr.lhand.x + hr.rhand.x) / 2} y={(hr.lhand.y + hr.rhand.y) / 2} half={140} plates={1} /> : null}
            <Fig x={heroX} s={S} pose={heroPose} pool={1 + 0.7 * p01(frame, T_RICH, 8) + 0.6 * p01(frame, T_SHOW, 6)} />
            {/* the bell ringing */}
            {frame >= T_BELL - 2 && frame < T_NOBODY + 6 ? (
              <g transform={`rotate(${Math.sin(frame * 1.6) * 14 * (1 - p01(frame, T_BELL + 8, 12))} 905 668)`} filter="url(#glow5)" stroke="#fff" strokeWidth={4} fill="#000">
                <path d="M 880 712 Q 880 672 905 668 Q 930 672 930 712 Z" />
                <circle cx={905} cy={718} r={5} fill="#fff" />
              </g>
            ) : null}
          </svg>
          {boardOn ? <Board lines={board} dim={boardDim} /> : null}

          <Pill text="YOU" x={HX - 20} y={1440} at={-10} until={T_SCHOOL} />
          <Pill text="EMPLOYEE" x={CLASS[0]} y={1440} at={T_EMPLOYEE} until={T_RICH} size={20} dim />
          <Pill text="EMPLOYEE" x={HX - 20} y={1440} at={T_EMPLOYEE + 3} until={T_RICH - 6} size={20} />
          <Pill text="EMPLOYEE" x={CLASS[1]} y={1440} at={T_EMPLOYEE + 6} until={T_RICH} size={20} dim />
          <Pill text="STOPPED WAITING" x={heroX} y={1440} at={T_RICH + 4} until={T_GRADES - 4} />
          <Pill text="GRADES ✓" x={heroX - 190} y={1110} at={T_GRADES} until={T_SHOW} />
          <Pill text="THE REST: ON YOU" x={heroX} y={1440} at={T_TEACH + 4} until={T_MONEY2} />
          <Pill text="MONEY" x={heroX + 190} y={1010} at={T_MONEY2} until={T_SHOW} />
          <Pill text="SKILLS" x={heroX + 190} y={1110} at={T_SKILLS} until={T_SHOW} />
          <Pill text="YOUR BODY" x={heroX} y={1440} at={T_BODY} solid />
        </World>
        {/* thumbnail: years in school vs money lessons */}
        <div style={{ position: "absolute", left: 70, top: 300, fontFamily, opacity: 1 - p01(frame, T_SCHOOL, 8) }}>
          <div style={{ fontWeight: 700, fontSize: 22, letterSpacing: "0.16em", color: "rgba(255,255,255,0.6)" }}>{frame < T_MONEY - 2 ? "YEARS IN SCHOOL" : "MONEY LESSONS"}</div>
          <div style={{ fontWeight: 800, fontSize: 60, color: "#fff", textShadow: "0 0 18px rgba(255,255,255,0.35)" }}>{frame < T_MONEY - 2 ? "11" : "0"}</div>
        </div>
        <Cap5 data={DATA} y={470} />
        <Vignette />
      </AbsoluteFill>

      <Audio src={staticFile(VOICE)} volume={0.85} />
      {music ? <Audio src={staticFile("bed/school5.wav")} volume={1} /> : null}
      <Sfx at={0} src="sub.wav" volume={0.2} />
      {[T_MONEY - 2, T_X, T_TUDOR, T_PENSION].map((f) => (
        <Sfx key={`c${f}`} at={f} src="click.wav" volume={0.22} />
      ))}
      <Sfx at={T_SILENCE + 8} src="heartbeat.wav" volume={0.2} />
      <Sfx at={T_SILENCE + 18} src="whoosh.wav" volume={0.14} />
      {[T_SIT, T_FOLLOW, T_WAIT].map((f) => (
        <Sfx key={`r${f}`} at={f} src="click.wav" volume={0.2} />
      ))}
      {[0, 3, 6, 9, 12, 15].map((d) => (
        <Sfx key={`b${d}`} at={T_BELL + d} src="tick.wav" volume={0.22} />
      ))}
      <Sfx at={T_RICH - 30} src="riser.wav" volume={0.14} />
      <Sfx at={T_RICH} src="sub.wav" volume={0.38} />
      <Sfx at={T_GRADES} src="click.wav" volume={0.22} />
      <Sfx at={T_TEACH} src="swish.wav" volume={0.14} />
      {[T_MONEY2, T_SKILLS, T_BODY].map((f) => (
        <Sfx key={`p${f}`} at={f} src="pop.wav" volume={0.16} />
      ))}
      <Sfx at={T_ANY + 6} src="sub.wav" volume={0.3} />
    </VideoShell>
  );
};

export const School5Video: React.FC = () => <Main />;
export const School5MusicVideo: React.FC = () => <Main music />;
export const SCHOOL5_DURATION = DATA.totalFrames;
