import type React from "react";
import { Audio } from "@remotion/media";
import { AbsoluteFill, Easing, interpolate, staticFile, useCurrentFrame } from "remotion";
import { Sfx, VideoShell } from "../shell";
import type { TimelineData } from "../timeline";
import { Barbell, camAt, clamp, Defs3, Finish, mixPose, p01, Phone, POSE, poseAt, rig, Spot, VH, VW, wordAt, World, YELLOW, RED, type Mood, type Pose } from "../kit3";
import { Bed4, Bubble4, Captions4, DashFloor, Label4, Stake, Stick4, twos } from "../kit4";
import tl from "../timelines/same24v4.json";

/**
 * v4 remake of "Same 24 hours": split screen, one scrolls, one trains; day 1, day 30 (the quit point), day 365.
 * Restrained v4 look: thin-line figures on twos, sentence captions, chapter pills, a DAY counter, one big hit at "sixty-five".
 */
export const DATA = tl as unknown as TimelineData;
const VOICE = (tl as { file: string }).file;
const W = (li: number, p?: string, n = 0) => wordAt(DATA, li, p, n);

const FLOOR = 1500;
const LX = 290;
const RX = 790;
const S = 1.9;

const T_24 = W(0, "twenty");
const T_PHONE = W(2);
const T_PHONE2 = W(2, "phone");
const T_BAR = W(3);
const T_BAR2 = W(3, "bar");
const T_D1 = W(4);
const T_NOTH = W(4, "nothing");
const T_D30 = W(5);
const T_STILL = W(5, "still");
const T_QUIT0 = W(6);
const T_QUIT = W(6, "quit");
const T_DOESNT = W(7);
const T_D365 = W(8);
const T_HIT = W(8, "sixty");
const T_SAME = W(9);
const T_DIFF = W(10);
const T_WHICH = W(11);
const T_YOU = W(11, "you");
const T_SHOW = W(12);
const T_ANY = W(12, "anyway");
const END = DATA.totalFrames;

/** Camera key keeping the floor at screen y `fy`. */
const K = (f: number, x: number, z: number, d?: number, fy = 1490) => ({ f, x, y: FLOOR - (fy - VH / 2) / z, z, d });
/** Repetition 0..1..0 between rack and lockout. */
const rep = (f: number, from: number, period: number) => (f < from ? 0 : 0.5 - 0.5 * Math.cos(((f - from) / period) * Math.PI * 2));

export const Main: React.FC<{ music?: boolean }> = ({ music = false }) => {
  const frame = useCurrentFrame();
  const f2 = twos(frame);

  /* ---------- camera ---------- */
  const cam = camAt(frame, [
    K(0, 540, 1.0),
    K(T_PHONE - 1, 540, 1.06, T_PHONE - 1),
    K(T_PHONE, LX + 40, 1.3, 0),
    K(T_BAR, RX - 40, 1.3, 0),
    K(T_D1, 540, 1.0, 0),
    K(T_D30 - 1, 540, 1.04, 40),
    K(T_D30, 540, 1.0, 0),
    K(T_QUIT0, 540, 1.0, 0),
    K(T_QUIT + 6, RX - 50, 1.36, T_QUIT + 6 - T_QUIT0),
    K(T_DOESNT, RX - 50, 1.24, 0),
    K(T_D365, 540, 1.0, 0),
    K(T_SAME, 540, 1.02, 20),
    K(T_DIFF, LX + 60, 1.32, 0),
    K(T_WHICH, 540, 1.0, 0),
    K(T_SHOW, RX - 20, 1.22, 0),
    K(END, RX - 20, 1.3, END - T_SHOW),
  ]);
  const kick = frame >= T_HIT ? 0.08 * Math.exp(-(frame - T_HIT) / 5) : 0;
  const camZ = { ...cam, z: cam.z * (1 + kick) };

  /* ---------- left: the scroller ---------- */
  const leftBase: Pose = poseAt(f2, [
    [0, POSE.stand],
    [T_PHONE, POSE.phone, 6],
    [T_PHONE2 + 2, POSE.sitPhone, 8],
  ]);
  const decay = p01(f2, T_D365, T_HIT - T_D365, Easing.in(Easing.quad));
  const turn = p01(f2, T_DIFF + 2, 6);
  const leftP: Pose = {
    ...leftBase,
    n: leftBase.n + 10 * decay - 26 * turn,
    t: leftBase.t + 6 * decay,
    re: leftBase.re + (f2 > T_PHONE2 ? 6 * Math.sin(f2 / 5) : 0),
  };
  const leftMood: Mood = frame >= T_DIFF + 2 ? "shock" : frame >= T_PHONE2 ? "tired" : "neutral";
  const lr = rig(LX, FLOOR, S, leftP);

  /* ---------- right: the trainer ---------- */
  const bulk = p01(f2, T_D365 + 2, T_HIT - T_D365, Easing.in(Easing.quad));
  const rs = S * (1 + 0.07 * bulk);
  const quitDip = p01(f2, T_QUIT0 + 8, 18) * (1 - p01(f2, T_DOESNT, 8));
  let r = 0;
  if (frame >= T_BAR2 + 6 && frame < T_QUIT0 + 8) r = rep(f2, T_D1 + 2, 28) * 0.95;
  if (frame >= T_D365 && frame < T_HIT) r = rep(f2, T_D365, 8);
  if (frame >= T_HIT) r = 1;
  if (frame >= T_SAME + 4 && frame < T_SHOW) r = rep(f2, T_SAME + 4, 24);
  if (frame >= T_SHOW) r = interpolate(f2, [T_SHOW, T_SHOW + 6, T_ANY - 2, T_ANY + 6], [1, 0.08, 0.08, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const lifting = mixPose(POSE.rack, POSE.press, r);
  const grab = p01(f2, T_BAR, 8) * (1 - p01(f2, T_BAR2, 6));
  const GRAB: Pose = { ...POSE.squat, ls: -18, le: 0, rs: 18, re: 0 };
  let rightPose: Pose = mixPose(POSE.stand, GRAB, grab);
  if (frame >= T_BAR2) rightPose = mixPose(GRAB, lifting, p01(f2, T_BAR2, 6));
  rightPose = mixPose(rightPose, { ...POSE.slump, n: 22, ls: -4, rs: 4 }, quitDip);
  const rightMood: Mood =
    frame >= T_DOESNT ? (frame >= T_HIT && frame < T_SAME ? "determined" : "focus") : frame >= T_STILL + 6 ? "sad" : frame >= T_BAR2 ? "focus" : "neutral";
  const rr = rig(RX, FLOOR, rs, rightPose, bulk);
  const barOnFloor = frame < T_BAR2 || quitDip > 0.5;
  const barX = barOnFloor ? RX : (rr.lh.x + rr.rhand.x) / 2;
  const barY = barOnFloor ? FLOOR - 40 : (rr.lh.y + rr.rhand.y) / 2;
  const plates = frame < T_D365 ? 1 : 1 + Math.round(3 * bulk);
  const hot = frame >= T_HIT;
  const spotR = p01(frame, T_HIT, 6) * (1 - p01(frame, T_WHICH, 8)) + p01(frame, T_SHOW, 6);
  const dimL = p01(frame, T_HIT, 4) * (1 - p01(frame, T_DIFF - 4, 8)) + p01(frame, T_SHOW, 6);

  return (
    <VideoShell data={DATA} bed="" withMusic={false}>
      <AbsoluteFill>
        <AbsoluteFill style={{ background: "radial-gradient(ellipse 70% 40% at 50% 66%, #151515 0%, #000 70%)" }} />
        <World cam={camZ}>
          <svg viewBox={`0 0 ${VW} ${VH}`} width={VW} height={VH} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
            <Defs3 />
            <Spot x={RX} floor={FLOOR} w={200} on={spotR} color="yellow" />
            {/* the line between the two lives */}
            <line x1={540} y1={960} x2={540} y2={FLOOR} stroke="#fff" strokeOpacity={0.28 * (1 - p01(frame, T_SHOW, 6))} strokeWidth={2.5} strokeDasharray="10 12" />
            <DashFloor y={FLOOR} />
            <g opacity={1 - 0.65 * Math.min(1, dimL)}>
              <Stick4 x={LX} y={FLOOR} s={S} pose={leftP} mood={leftMood} look={turn * 0.9} belly={0.8 * decay} seed={11} />
              {frame >= T_PHONE ? <Phone x={lr.rhand.x - 4} y={lr.rhand.y - 8} s={S * 0.9} face={frame >= T_PHONE2 && turn < 0.5 ? lr.head : undefined} /> : null}
            </g>
            <Stick4 x={RX} y={FLOOR} s={rs} pose={rightPose} mood={rightMood} bulk={bulk} seed={37} />
            {frame >= T_BAR ? (
              <Barbell x={barX} y={barY} s={S * 0.8} plates={plates} half={150} color={hot && frame < T_SAME ? YELLOW : frame >= T_SHOW ? YELLOW : "#fff"} bend={hot && frame < T_SAME ? 1 : 0} />
            ) : (
              <Barbell x={RX} y={FLOOR - 40} s={S * 0.8} plates={1} half={150} />
            )}
          </svg>

          <Label4 text="AGE 16" x={LX} y={FLOOR + 50} at={-10} until={T_24 - 2} size={30} />
          <Label4 text="AGE 16" x={RX} y={FLOOR + 50} at={-10} until={T_24 - 2} size={30} />
          <Label4 text="24 HRS" x={LX} y={FLOOR + 50} at={T_24} until={T_PHONE - 2} size={30} />
          <Label4 text="24 HRS" x={RX} y={FLOOR + 50} at={T_24 + 2} until={T_PHONE - 2} size={30} />
          <Bubble4 text="just 5 mins" x={LX + 70} y={1150} at={T_PHONE2 + 4} until={T_BAR} size={34} tail="left" />
          <Label4 text="NO CHANGE" x={LX} y={FLOOR + 50} at={T_NOTH + 2} until={T_QUIT0} size={28} color="#9a9a9a" />
          <Label4 text="NO CHANGE" x={RX} y={FLOOR + 50} at={T_NOTH + 6} until={T_QUIT0} size={28} color="#9a9a9a" />
          <Bubble4 text="is this even working?" x={RX - 250} y={1080} at={T_STILL + 6} until={T_DOESNT} size={34} think tail="right" />
          <Label4 text="QUIT?" x={RX - 50} y={FLOOR + 50} at={T_QUIT - 2} until={T_DOESNT + 2} size={34} color={RED} />
          <Label4 text="NOT TODAY" x={RX - 50} y={FLOOR + 50} at={T_DOESNT + 4} until={T_D365} size={34} color={YELLOW} />
          {/* day 365 */}
          <Label4 text="140 KG BENCH" x={RX} y={FLOOR + 50} at={T_HIT + 2} until={T_DIFF - 2} size={30} color={YELLOW} />
          <Label4 text="1,460 HRS SCROLLED" x={LX} y={FLOOR + 50} at={T_HIT + 10} until={T_WHICH} size={26} color={RED} />
          <Bubble4 text="wait... that's him?" x={LX + 80} y={1150} at={T_DIFF + 6} until={T_WHICH} size={34} tail="left" />
          <Label4 text="SCROLL" x={LX} y={FLOOR + 50} at={T_WHICH + 6} until={T_SHOW} size={34} color={RED} />
          <Label4 text="TRAIN" x={RX} y={FLOOR + 50} at={T_YOU - 2} until={T_SHOW} size={34} color={YELLOW} />
        </World>
        <Stake
          keys={[
            { f: 0, label: "SAME AGE", value: 16 },
            { f: T_24, label: "HOURS IN A DAY", value: 24 },
            { f: T_D1, label: "DAY", value: 1 },
            { f: T_D30, label: "DAY", value: 30 },
            { f: T_D365 + 6, label: "DAY", value: 365, color: YELLOW },
          ]}
        />
        <Captions4 data={DATA} y={480} />
        <AbsoluteFill style={{ background: "#fff", opacity: frame >= T_HIT ? 0.5 * Math.exp(-(frame - T_HIT) / 4) : 0, pointerEvents: "none" }} />
        <Finish />
      </AbsoluteFill>

      <Audio src={staticFile(VOICE)} volume={0.85} />
      {music ? <Bed4 src="bed/same24v4.wav" /> : null}
      <Sfx at={0} src="sub.wav" volume={0.25} />
      <Sfx at={T_24} src="click.wav" volume={0.22} />
      <Sfx at={T_PHONE - 2} src="swish.wav" volume={0.18} />
      <Sfx at={T_PHONE2 + 4} src="pop.wav" volume={0.2} />
      <Sfx at={T_BAR - 2} src="swish.wav" volume={0.18} />
      <Sfx at={T_BAR2 + 6} src="click.wav" volume={0.28} />
      <Sfx at={T_D1} src="click.wav" volume={0.28} />
      <Sfx at={T_D30} src="click.wav" volume={0.28} />
      {[2, 5, 8, 11].map((d) => (
        <Sfx key={`f${d}`} at={T_D30 + d} src="flick.wav" volume={0.2} />
      ))}
      <Sfx at={T_STILL + 6} src="pop.wav" volume={0.2} />
      {[T_QUIT0 + 4, T_QUIT0 + 30, T_QUIT0 + 56, T_QUIT0 + 80].map((f) => (
        <Sfx key={`h${f}`} at={f} src="heartbeat.wav" volume={0.42} />
      ))}
      <Sfx at={T_DOESNT} src="sub.wav" volume={0.3} />
      <Sfx at={T_DOESNT + 4} src="click.wav" volume={0.25} />
      <Sfx at={T_HIT - 36} src="riser.wav" volume={0.2} />
      {new Array(9).fill(0).map((_, i) => (
        <Sfx key={`g${i}`} at={T_D365 + 6 + i * 2} src="flick.wav" volume={0.16} />
      ))}
      <Sfx at={T_HIT} src="sub.wav" volume={0.42} />
      <Sfx at={T_HIT} src="impact.wav" volume={0.14} />
      <Sfx at={T_HIT + 10} src="click.wav" volume={0.22} />
      <Sfx at={T_DIFF - 2} src="swish.wav" volume={0.18} />
      <Sfx at={T_DIFF + 6} src="pop.wav" volume={0.2} />
      <Sfx at={T_WHICH - 4} src="whoosh.wav" volume={0.18} />
      <Sfx at={T_WHICH + 6} src="click.wav" volume={0.25} />
      <Sfx at={T_YOU - 2} src="click.wav" volume={0.25} />
      <Sfx at={T_SHOW - 4} src="swish.wav" volume={0.18} />
      <Sfx at={T_ANY + 6} src="sub.wav" volume={0.34} />
    </VideoShell>
  );
};

export const Same24v4Video: React.FC = () => <Main />;
export const Same24v4MusicVideo: React.FC = () => <Main music />;
export const SAME24V4_DURATION = DATA.totalFrames;
