import type React from "react";
import { Easing, interpolate, useCurrentFrame } from "remotion";
import { fontFamily } from "../primitives";
import { Sfx, Voice, VideoShell } from "../shell";
import type { TimelineData } from "../timeline";
import {
  Backdrop3,
  Barbell,
  BgWord,
  Bubble3,
  camAt,
  Captions3,
  chunkStarts,
  clamp,
  Finish,
  Flash3,
  Floor,
  Invert3,
  p01,
  Phone,
  pop,
  POSE,
  poseAt,
  punch,
  RED,
  Reflect,
  rig,
  shake,
  Spot,
  Stick,
  Svg,
  Tag,
  World,
  wordAt,
  YELLOW,
  type Pose,
  mixPose,
} from "../kit3";
import tl from "../timelines/same24.json";

/** "Same 24 hours": split screen, one scrolls, one trains; day 1, day 30 (the quit point), day 365. */
export const DATA = tl as TimelineData;
const W = (li: number, p?: string, n = 0) => wordAt(DATA, li, p, n);

const FLOOR = 1390;
const LX = 285;
const RX = 795;
const S = 1.9;

const T_24 = W(0, "twenty");
const T_YEAR = W(1, "year");
const T_PHONE = W(2, "grabs");
const T_PHONE2 = W(2, "phone");
const T_BAR = W(3, "grabs");
const T_BAR2 = W(3, "bar");
const T_D1 = W(4);
const T_NOTH = W(4, "nothing");
const T_D30 = W(5);
const T_STILL = W(5, "still");
const T_QUIT0 = W(6);
const T_QUIT = W(6, "quit");
const T_DOESNT = W(7, "doesn");
const T_D365 = W(8);
const T_SLAM = W(8, "sixty");
const T_SAME = W(9);
const T_DIFF = W(10);
const T_PERSON = W(10, "person");
const T_WHICH = W(11);
const T_YOU = W(11, "you");
const T_SHOW = W(12);
const T_ANY = W(12, "anyway");

/** Repetition 0..1..0 between rack and lockout. */
const rep = (frame: number, from: number, period: number) => (frame < from ? 0 : 0.5 - 0.5 * Math.cos(((frame - from) / period) * Math.PI * 2));

const Counter: React.FC<{ frame: number }> = ({ frame }) => {
  const a = pop(frame, T_YEAR - 4, 8);
  if (a < 0.01) return null;
  let day = 0;
  if (frame >= T_D1) day = 1;
  if (frame >= T_D30) day = Math.round(interpolate(frame, [T_D30, T_D30 + 12], [1, 30], clamp));
  if (frame >= T_D365) day = Math.round(interpolate(frame, [T_D365, T_SLAM], [30, 365], { ...clamp, easing: Easing.in(Easing.quad) }));
  const hot = frame >= T_SLAM;
  // only in wide shots: close-ups would push it into the captions
  const hidden = (a: number, b: number) => p01(frame, a - 3, 3) * (1 - p01(frame, b, 4));
  const fade = (1 - p01(frame, T_SHOW - 2, 4)) * (1 - hidden(T_PHONE - 2, T_D1)) * (1 - hidden(T_QUIT0 + 10, T_D365)) * (1 - hidden(T_DIFF, T_WHICH));
  return (
    <div
      style={{
        position: "absolute",
        left: 540,
        top: 740,
        translate: "-50% -50%",
        scale: String((0.5 + 0.5 * a) * (1 + punch(frame, [T_D1, T_D30, T_SLAM], 0.25))),
        opacity: Math.min(1, a * 1.5) * fade,
        fontFamily,
        fontWeight: 800,
        fontSize: 46,
        letterSpacing: "0.08em",
        padding: "10px 34px",
        borderRadius: 999,
        color: hot ? "#000" : "#fff",
        background: hot ? YELLOW : "rgba(0,0,0,0.8)",
        border: `4px solid ${hot ? YELLOW : "#fff"}`,
        boxShadow: hot ? `0 0 40px ${YELLOW}` : "0 0 22px rgba(255,255,255,0.35)",
        fontVariantNumeric: "tabular-nums",
        whiteSpace: "nowrap",
      }}
    >
      DAY {day}
    </div>
  );
};

const Main: React.FC = () => {
  const frame = useCurrentFrame();

  /* ---------- camera ---------- */
  const cam0 = camAt(frame, [
    { f: 0, x: 540, y: 935, z: 1 },
    { f: T_YEAR + 10, x: 540, y: 960, z: 1.06, d: 40 },
    { f: T_PHONE, x: LX + 30, y: 1120, z: 1.35, d: 8 },
    { f: T_BAR, x: RX - 30, y: 1120, z: 1.35, d: 0 },
    { f: T_D1, x: 540, y: 935, z: 1, d: 0 },
    { f: T_D30, x: 540, y: 960, z: 1.05, d: 10 },
    { f: T_QUIT, x: RX - 60, y: 1120, z: 1.42, d: 44 },
    { f: T_D365 + 2, x: 540, y: 935, z: 0.98, d: 8 },
    { f: T_SAME, x: 540, y: 950, z: 1.02, d: 10 },
    { f: T_PERSON, x: LX + 60, y: 1120, z: 1.38, d: 10 },
    { f: T_WHICH, x: 540, y: 935, z: 1, d: 0 },
    { f: T_SHOW, x: RX, y: 1060, z: 1.3, d: 0 },
  ]);
  const z = cam0.z * (1 + 0.012 * Math.sin(frame / 40)) + punch(frame, [T_D1, T_D30, T_DOESNT, T_SLAM, T_WHICH, T_ANY], 0.05);
  const sh = shake(frame, [T_SLAM, T_ANY], 26);
  const sh2 = shake(frame, [T_DOESNT], 10);
  const cam = { ...cam0, z };

  /* ---------- left: the scroller ---------- */
  const leftPose: Pose = poseAt(frame, [
    [0, POSE.stand],
    [T_PHONE, POSE.phone, 6],
    [T_PHONE2 + 2, POSE.sitPhone, 8],
  ]);
  const decay = p01(frame, T_D365, T_SLAM - T_D365, Easing.in(Easing.quad));
  const leftP: Pose = { ...leftPose, n: leftPose.n + 10 * decay, t: leftPose.t + 6 * decay, re: leftPose.re + (frame > T_PHONE2 ? 6 * Math.sin(frame / 5) : 0) };
  const turn = p01(frame, T_DIFF - 4, 6);
  const leftMood = frame >= T_DIFF ? "shock" : frame >= T_PHONE2 ? "tired" : "neutral";
  const lr = rig(LX, FLOOR, S, leftP);

  /* ---------- right: the trainer ---------- */
  const bulk = p01(frame, T_D365 + 4, T_SLAM - T_D365 - 4, Easing.in(Easing.quad));
  const rs = S * (1 + 0.08 * bulk);
  const quitDip = p01(frame, T_QUIT0 + 6, 16) * (1 - p01(frame, T_DOESNT - 2, 6));
  const repsOn = frame >= T_BAR2 + 6;
  let r = 0;
  if (repsOn && frame < T_QUIT0 + 6) r = rep(frame, T_D1 + 4, 26) * 0.95;
  if (frame >= T_D365 && frame < T_SLAM) r = rep(frame, T_D365, 7);
  if (frame >= T_SLAM) r = 1;
  if (frame >= T_SAME + 4 && frame < T_SHOW) r = rep(frame, T_SAME + 4, 22);
  if (frame >= T_SHOW) r = interpolate(frame, [T_SHOW, T_SHOW + 6, T_ANY - 2, T_ANY + 4], [1, 0.1, 0.1, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const lifting = mixPose(POSE.rack, POSE.press, r);
  const grab = p01(frame, T_BAR, 7) * (1 - p01(frame, T_BAR2, 6));
  let rightPose: Pose = mixPose(POSE.stand, POSE.squat, grab);
  if (frame >= T_BAR2) rightPose = mixPose(POSE.squat, lifting, p01(frame, T_BAR2, 6));
  rightPose = mixPose(rightPose, { ...POSE.slump, n: 22, ls: -4, rs: 4 }, quitDip);
  const rightMood =
    frame >= T_DOESNT - 2 ? (frame >= T_SLAM && frame < T_SAME ? "determined" : "focus") : frame >= T_STILL + 8 ? "sad" : frame >= T_BAR2 ? "focus" : "neutral";
  const rr = rig(RX, FLOOR, rs, rightPose, bulk);
  const barOnFloor = frame < T_BAR2 || quitDip > 0.5;
  const barX = barOnFloor ? RX : (rr.lh.x + rr.rhand.x) / 2;
  const barY = barOnFloor ? FLOOR - 46 * S * 0.82 - 4 : (rr.lh.y + rr.rhand.y) / 2;
  const plates = frame < T_D365 ? 1 : 1 + Math.round(3 * bulk);
  const glowR = p01(frame, T_SLAM, 6) * (1 - p01(frame, T_WHICH, 8)) + p01(frame, T_SHOW, 4);

  const darkL = p01(frame, T_SLAM, 4) * (1 - p01(frame, T_DIFF - 6, 8));
  const figures = (
    <>
      <g opacity={1 - 0.6 * darkL}>
      <Stick x={LX} y={FLOOR} s={S} pose={leftP} mood={leftMood} look={turn} belly={0.75 * decay} seed={11} />
      {frame >= T_PHONE ? <Phone x={lr.rhand.x - 4} y={lr.rhand.y - 8} s={S * 0.95} face={frame >= T_PHONE2 ? lr.head : undefined} /> : null}
      </g>
      <Stick x={RX} y={FLOOR} s={rs} pose={rightPose} mood={rightMood} bulk={bulk} seed={37} />
      {frame >= T_PHONE ? <Barbell x={barX} y={barY} s={S * 0.82} plates={plates} half={150} bend={frame >= T_SLAM && frame < T_SAME ? 1 : 0} /> : null}
    </>
  );

  const hideAll = frame >= T_SHOW;

  return (
    <VideoShell data={DATA} bed="" withMusic={false}>
      <Invert3 at={[T_SLAM]} dur={5}>
        <Backdrop3 cy={1080} />
        <BgWord
          y={980}
          keys={[
            [0, "24H"],
            [T_D1, "DAY 1"],
            [T_D30, "DAY 30"],
            [T_QUIT0, "QUIT?"],
            [T_DOESNT, ""],
            [T_SLAM, "365"],
            [T_WHICH, "YOU?"],
            [T_SHOW, ""],
          ]}
        />
        <World cam={cam} off={{ x: sh.x + sh2.x, y: sh.y + sh2.y }}>
          <Svg>
            {/* divider between the two lives */}
            {!hideAll ? (
              <rect x={538} y={900} width={4} height={FLOOR - 900} fill="#fff" opacity={0.18 * (1 - p01(frame, T_SHOW, 3))} filter="url(#g3s)" />
            ) : null}
            <Spot x={RX} floor={FLOOR} w={190} on={glowR} color="yellow" />
            <Spot x={LX} floor={FLOOR} w={160} on={0.5 * (1 - darkL) * (1 - p01(frame, T_SHOW, 2))} />
            <Floor y={FLOOR} x0={-200} x1={1280} />
            <Reflect y={FLOOR} id="rf24">
              {figures}
            </Reflect>
            {!hideAll ? figures : null}
            {hideAll ? (
              <>
                <Stick x={RX} y={FLOOR} s={rs} pose={rightPose} mood="determined" bulk={1} seed={37} />
                <Barbell x={barX} y={barY} s={S * 0.82} plates={4} half={150} />
              </>
            ) : null}
          </Svg>

          {/* identical starting point */}
          <Tag text="AGE 16" x={LX} y={820} at={-10} until={T_24} size={28} />
          <Tag text="AGE 16" x={RX} y={820} at={-10} until={T_24} size={28} />
          <Tag text="24 HRS" x={LX} y={820} at={T_24} until={T_YEAR - 6} size={28} />
          <Tag text="24 HRS" x={RX} y={820} at={T_24 + 2} until={T_YEAR - 6} size={28} />
          <Bubble3 text="just 5 mins" x={LX + 90} y={1040} at={T_PHONE2 + 4} until={T_BAR} size={30} tail="left" />
          <Tag text="NO CHANGE" x={540} y={1500} at={T_NOTH + 4} until={T_D30} size={34} color="#9a9a9a" />
          <Bubble3 text="is this working?" x={RX - 190} y={1090} at={T_STILL + 8} until={T_DOESNT} size={40} tail="right" think />
          <Tag text="QUIT?" x={RX} y={1500} at={T_QUIT - 2} until={T_D365} size={34} color={RED} strikeAt={T_DOESNT} />
          {/* day 365 */}
          <Tag text="140 KG" x={RX} y={barY - 110} at={T_SLAM} until={T_SAME + 10} size={36} color={YELLOW} solid />
          <Tag text="1,460 HRS SCROLLED" x={LX} y={1500} at={T_SLAM + 8} until={T_SAME + 10} size={27} color={RED} />
          <Tag text="24 HRS" x={LX} y={1000} at={T_SAME + 6} until={T_DIFF - 2} size={28} />
          <Tag text="24 HRS" x={RX} y={700} at={T_SAME + 10} until={T_DIFF - 2} size={28} />
          <Bubble3 text="wait... that's him?" x={LX + 110} y={1010} at={T_DIFF + 4} until={T_WHICH} size={36} tail="left" />
          <Tag text="SCROLL" x={LX} y={1500} at={T_WHICH + 6} until={T_SHOW} size={34} color={RED} />
          <Tag text="TRAIN" x={RX} y={1500} at={T_YOU - 2} until={T_SHOW} size={34} color={YELLOW} solid />
          <Counter frame={frame} />
        </World>
        <Captions3 data={DATA} y={420} red={["QUIT"]} />
        <Flash3 at={T_SLAM} peak={0.75} />
        <Flash3 at={T_ANY} peak={0.55} />
        <Flash3 at={T_D1} peak={0.25} />
        <Finish />
      </Invert3>

      <Voice data={DATA} scene="main" />
      {chunkStarts(DATA).map((f, i) => (
        <Sfx key={`c${i}`} at={Math.max(0, f)} src="tick.wav" volume={0.1} />
      ))}
      <Sfx at={0} src="sub.wav" volume={0.32} />
      <Sfx at={T_YEAR - 34} src="whoosh.wav" volume={0.3} />
      {[T_24, T_24 + 2].map((f, i) => (
        <Sfx key={`a${i}`} at={f} src="click.wav" volume={0.3} />
      ))}
      <Sfx at={T_YEAR - 4} src="swish.wav" volume={0.26} />
      <Sfx at={T_PHONE - 2} src="swish.wav" volume={0.35} />
      <Sfx at={T_PHONE2 + 4} src="pop.wav" volume={0.35} />
      <Sfx at={T_BAR} src="whoosh.wav" volume={0.3} />
      <Sfx at={T_BAR2 + 6} src="click.wav" volume={0.4} />
      <Sfx at={T_D1} src="sub.wav" volume={0.45} />
      <Sfx at={T_NOTH + 4} src="click.wav" volume={0.3} />
      <Sfx at={T_D30} src="sub.wav" volume={0.4} />
      {[0, 3, 6, 9, 12].map((d) => (
        <Sfx key={`f${d}`} at={T_D30 + d} src="flick.wav" volume={0.35} />
      ))}
      <Sfx at={T_STILL + 8} src="pop.wav" volume={0.3} />
      <Sfx at={T_QUIT0 - 16} src="heartbeat.wav" volume={0.45} />
      <Sfx at={T_QUIT0 + 8} src="heartbeat.wav" volume={0.45} />
      <Sfx at={T_QUIT0 + 32} src="heartbeat.wav" volume={0.5} />
      <Sfx at={T_QUIT + 10} src="heartbeat.wav" volume={0.55} />
      <Sfx at={T_QUIT - 2} src="click.wav" volume={0.35} />
      <Sfx at={T_DOESNT} src="slam.wav" volume={0.26} />
      <Sfx at={T_DOESNT} src="sub.wav" volume={0.35} />
      <Sfx at={T_SLAM - 46} src="riser.wav" volume={0.26} />
      {new Array(14).fill(0).map((_, i) => (
        <Sfx key={`g${i}`} at={T_D365 + i * 2} src="flick.wav" volume={0.22} />
      ))}
      <Sfx at={T_SLAM} src="slam.wav" volume={0.4} />
      <Sfx at={T_SLAM} src="impact.wav" volume={0.18} />
      <Sfx at={T_SLAM + 8} src="click.wav" volume={0.3} />
      <Sfx at={T_SAME + 6} src="click.wav" volume={0.3} />
      <Sfx at={T_SAME + 10} src="click.wav" volume={0.3} />
      <Sfx at={T_SAME + 40} src="whoosh.wav" volume={0.28} />
      <Sfx at={T_PERSON - 6} src="swish.wav" volume={0.25} />
      <Sfx at={T_DIFF + 4} src="pop.wav" volume={0.35} />
      <Sfx at={T_WHICH - 14} src="whoosh.wav" volume={0.28} />
      <Sfx at={T_WHICH} src="sub.wav" volume={0.28} />
      <Sfx at={T_WHICH + 6} src="click.wav" volume={0.35} />
      <Sfx at={T_YOU - 2} src="click.wav" volume={0.35} />
      <Sfx at={T_SHOW - 12} src="swish.wav" volume={0.3} />
      <Sfx at={T_SHOW} src="sub.wav" volume={0.3} />
      <Sfx at={T_ANY} src="slam.wav" volume={0.36} />
    </VideoShell>
  );
};

export const Same24Video: React.FC = () => <Main />;
export const SAME24_DURATION = DATA.totalFrames;
