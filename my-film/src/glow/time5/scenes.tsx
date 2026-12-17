import type React from "react";
import { Audio } from "@remotion/media";
import { AbsoluteFill, staticFile, useCurrentFrame } from "remotion";
import { fontFamily } from "../primitives";
import { Sfx, VideoShell } from "../shell";
import type { TimelineData } from "../timeline";
import { camAt, mixPose, p01, wordAt, World, type Pose } from "../kit3";
import { Backdrop5, Bar5, Cap5, Clock, Dash, Defs5, Fig, FLOOR5, FloorLine, P5, Pill, ramp, rig5, Vignette, VH5, VW5 } from "../kit5";
import tl from "../timelines/time5.json";

/** Idea 61, "The time will pass anyway": one clock, two people, twelve months; only one of them trained. */
export const DATA = tl as unknown as TimelineData;
const VOICE = (tl as { file: string }).file;
const W = (li: number, p?: string) => wordAt(DATA, li, p);

const T_EITHER = W(0, "either");
const T_SAME = W(1);
const T_TWO = W(1, "two");
const T_ONE = W(2);
const T_CALMS = W(2, "calms");
const T_OTHER = W(3);
const T_TODAY = W(3, "today");
const T_BADLY = W(3, "badly");
const T_TWELVE = W(4);
const T_THEM = W(4, "them");
const T_STILL = W(5);
const T_WAITING = W(5, "waiting");
const T_OTHER2 = W(6);
const T_ANYMORE = W(6, "anymore");
const T_TIME = W(7);
const T_YOU = W(8);
const T_BUILDS = W(8, "builds");
const T_SHOW = W(9);
const T_ANY = W(9, "anyway");
const END = DATA.totalFrames;

const S = 1.05;
const LX = 300;
const RX = 780;
const CX = 540;
const CY = 840;
const CR = 135;

const Main: React.FC<{ music?: boolean }> = ({ music = false }) => {
  const frame = useCurrentFrame();

  /* ---------- camera ---------- */
  const cam = camAt(frame, [
    { f: 0, x: 540, y: 960, z: 1 },
    { f: T_SAME - 1, x: 540, y: 980, z: 1.05, d: T_SAME - 1 },
    { f: T_SAME, x: 540, y: 960, z: 1, d: 0 },
    { f: T_TWELVE - 1, x: 540, y: 975, z: 1.03, d: T_TWELVE - T_SAME },
    { f: T_TWELVE, x: 540, y: 960, z: 1, d: 0 },
    { f: T_STILL, x: 450, y: 935, z: 1.1, d: 0 },
    { f: T_OTHER2, x: 630, y: 935, z: 1.1, d: 0 },
    { f: T_TIME, x: 540, y: 960, z: 1, d: 0 },
    { f: T_SHOW, x: 640, y: 940, z: 1.08, d: 0 },
    { f: END, x: 660, y: 940, z: 1.12, d: END - T_SHOW },
  ]);

  /* ---------- the clock: slow, then twelve months in a blur ---------- */
  const fast = ramp(frame, [
    [T_TWELVE, 0],
    [T_THEM + 4, 12],
  ]);
  const months = Math.min(12, Math.floor(fast + 0.001));
  const angle = frame * 1.2 + fast * 360;
  const monthLabel = frame < T_TWELVE ? "MONTH 0" : `MONTH ${Math.max(1, months)}`;

  /* ---------- two people (they start as one) ---------- */
  const split = ramp(frame, [
    [T_TWO - 4, 0],
    [T_TWO + 10, 1],
  ]);
  const lx = CX + (LX - CX) * split;
  const rx = CX + (RX - CX) * split;
  // left: sits down to wait for life to calm down; looks up at the clock later
  const sitT = p01(frame, T_ONE + 6, 12);
  let leftPose: Pose = mixPose(P5.stand, P5.sit, sitT);
  if (frame >= T_STILL) leftPose = { ...leftPose, n: leftPose.n - 30 * p01(frame, T_STILL + 4, 8) };
  const leftDim = 1 - 0.55 * p01(frame, T_TIME + 6, 12);
  // right: starts today, badly (wobbly), gets stronger over the year
  const growth = p01(frame, T_TWELVE, T_THEM + 4 - T_TWELVE);
  const startT = p01(frame, T_TODAY - 4, 8);
  let r = 0;
  const period = frame < T_TWELVE ? 26 : 16;
  if (frame >= T_TODAY) r = 0.5 - 0.5 * Math.cos(((frame - T_TODAY) / period) * Math.PI * 2);
  if (frame >= T_OTHER2) r = ramp(frame, [[T_OTHER2, 0.2], [T_ANYMORE, 1]]);
  if (frame >= T_TIME) r = 0.5 - 0.5 * Math.cos(((frame - T_TIME) / 22) * Math.PI * 2);
  if (frame >= T_SHOW) r = ramp(frame, [[T_SHOW, r], [T_SHOW + 8, 0.1], [T_ANY - 2, 0.1], [T_ANY + 6, 1]]);
  const wobble = frame >= T_TODAY && frame < T_TWELVE ? Math.sin(frame / 3.2) * 9 * (1 - growth) : 0;
  let rightPose: Pose = mixPose(P5.stand, mixPose(P5.rack, P5.press, r), startT);
  rightPose = { ...rightPose, t: rightPose.t + wobble * 0.5, ls: rightPose.ls + wobble, rs: rightPose.rs + wobble };
  const rr = rig5(rx, FLOOR5, S * (1 + 0.04 * growth), rightPose);
  const barTilt = wobble * 1.4;
  const plates = 1 + Math.round(2 * growth);
  const rightGlow = 1 + 1.2 * p01(frame, T_ANYMORE, 6) + 0.6 * p01(frame, T_SHOW, 6);

  return (
    <VideoShell data={DATA} bed="" withMusic={false}>
      <AbsoluteFill>
        <Backdrop5 cy={1000} />
        <World cam={cam}>
          <svg viewBox={`0 0 ${VW5} ${VH5}`} width={VW5} height={VH5} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
            <Defs5 />
            <Clock cx={CX} cy={CY} r={CR} angle={angle} opacity={0.9} />
            <FloorLine />
            <Dash a={{ x: CX - CR * 0.7, y: CY + CR * 0.7 }} b={{ x: lx, y: FLOOR5 - 330 }} at={T_TWO + 6} until={T_TIME} opacity={0.3} />
            <Dash a={{ x: CX + CR * 0.7, y: CY + CR * 0.7 }} b={{ x: rx, y: FLOOR5 - 360 }} at={T_TWO + 8} until={T_TIME} opacity={0.3} />
            {/* simple bench he sits on */}
            <g opacity={p01(frame, T_ONE, 8) * leftDim} stroke="#fff" strokeOpacity={0.55} strokeWidth={4} strokeLinecap="round" fill="none" filter="url(#soft5)">
              <path d={`M ${lx - 85} ${FLOOR5 - 82} L ${lx + 35} ${FLOOR5 - 82} M ${lx - 70} ${FLOOR5 - 82} L ${lx - 70} ${FLOOR5} M ${lx + 20} ${FLOOR5 - 82} L ${lx + 20} ${FLOOR5}`} />
            </g>
            <Fig x={lx} s={S} pose={leftPose} opacity={leftDim} pool={0.8} />
            {split > 0.02 ? (
              <>
                {frame >= T_TODAY - 4 ? (
                  <g transform={`rotate(${barTilt} ${(rr.lhand.x + rr.rhand.x) / 2} ${(rr.lhand.y + rr.rhand.y) / 2})`}>
                    <Bar5 x={(rr.lhand.x + rr.rhand.x) / 2} y={(rr.lhand.y + rr.rhand.y) / 2} half={135} plates={plates} />
                  </g>
                ) : null}
                <Fig x={rx} s={S * (1 + 0.04 * growth)} pose={rightPose} pool={rightGlow} width={1 + 0.25 * growth} />
              </>
            ) : null}
          </svg>
          {/* month counter in the middle of the clock */}
          <div
            style={{
              position: "absolute",
              left: CX,
              top: CY,
              translate: "-50% -50%",
              marginTop: 52,
              fontFamily,
              fontWeight: 800,
              fontSize: 26,
              letterSpacing: "0.14em",
              color: frame >= T_TWELVE && frame < T_THEM + 10 ? "#fff" : "rgba(255,255,255,0.6)",
              whiteSpace: "nowrap",
            }}
          >
            {monthLabel}
          </div>

          <Pill text="YOU" x={CX} y={1440} at={-10} until={T_TWO - 4} />
          <Pill text="A" x={LX} y={1440} at={T_TWO + 6} until={T_ONE + 4} />
          <Pill text="B" x={RX} y={1440} at={T_TWO + 8} until={T_OTHER - 2} />
          <Pill text="WHEN LIFE CALMS DOWN" x={LX + 20} y={1010} at={T_CALMS - 4} until={T_TWELVE} size={22} />
          <Pill text="DAY 1" x={RX} y={1440} at={T_TODAY} until={T_TWELVE} />
          <Pill text="BADLY" x={RX + 160} y={1150} at={T_BADLY} until={T_TWELVE} size={22} dim />
          <Pill text="STILL WAITING" x={LX} y={1440} at={T_WAITING - 4} until={T_TIME} />
          <Pill text="DIDN'T WAIT" x={RX} y={1440} at={T_ANYMORE - 6} until={T_YOU} />
          <Pill text="WAITED" x={LX} y={1440} at={T_YOU} until={T_SHOW} dim />
          <Pill text="BUILT" x={RX} y={1440} at={T_BUILDS - 2} until={T_SHOW + 4} solid />
        </World>
        <Cap5 data={DATA} y={470} />
        <Vignette />
      </AbsoluteFill>

      <Audio src={staticFile(VOICE)} volume={0.85} />
      {music ? <Audio src={staticFile("bed/time5.wav")} volume={1} /> : null}
      <Sfx at={0} src="sub.wav" volume={0.2} />
      <Sfx at={T_EITHER} src="click.wav" volume={0.18} />
      <Sfx at={T_TWO} src="swish.wav" volume={0.16} />
      <Sfx at={T_CALMS - 4} src="click.wav" volume={0.22} />
      <Sfx at={T_TODAY} src="click.wav" volume={0.22} />
      <Sfx at={T_BADLY} src="pop.wav" volume={0.16} />
      <Sfx at={T_TWELVE - 30} src="riser.wav" volume={0.16} />
      {new Array(12).fill(0).map((_, i) => {
        // a tick for every month as the clock races
        const f = T_TWELVE + Math.round(((T_THEM + 4 - T_TWELVE) * (i + 0.5)) / 12);
        return <Sfx key={`t${i}`} at={f} src="tick.wav" volume={0.2} />;
      })}
      <Sfx at={T_THEM + 4} src="sub.wav" volume={0.3} />
      <Sfx at={T_STILL} src="whoosh.wav" volume={0.14} />
      <Sfx at={T_WAITING - 4} src="click.wav" volume={0.2} />
      <Sfx at={T_OTHER2} src="whoosh.wav" volume={0.14} />
      <Sfx at={T_ANYMORE} src="sub.wav" volume={0.4} />
      <Sfx at={T_ANYMORE} src="impact.wav" volume={0.1} />
      <Sfx at={T_TIME} src="swish.wav" volume={0.14} />
      <Sfx at={T_BUILDS - 2} src="click.wav" volume={0.24} />
      <Sfx at={T_ANY + 6} src="sub.wav" volume={0.3} />
    </VideoShell>
  );
};

export const Time5Video: React.FC = () => <Main />;
export const Time5MusicVideo: React.FC = () => <Main music />;
export const TIME5_DURATION = DATA.totalFrames;
