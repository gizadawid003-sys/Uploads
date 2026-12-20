import type React from "react";
import { Audio } from "@remotion/media";
import { AbsoluteFill, staticFile, useCurrentFrame } from "remotion";
import { fontFamily } from "../primitives";
import { Sfx, VideoShell } from "../shell";
import type { TimelineData } from "../timeline";
import { camAt, mixPose, p01, wordAt, World, type Pose } from "../kit3";
import { Backdrop5, Bar5, Cap5, Defs5, ease, Fig, FloorLine, P5, Pill, rig5, VH5, VW5, Vignette, walk5 } from "../kit5";
import { Bubble6, Counter6, FLOOR6, Follow6, HookTitle, Notif, S6 } from "../kit6";
import tl from "../timelines/monday6.json";

/** "I'll start Monday": 52 Mondays crossed off a year; the people you envy started on a random Tuesday. */
export const DATA = tl as unknown as TimelineData;
const VOICE = (tl as { file: string }).file;
const W = (li: number, p?: string) => wordAt(DATA, li, p);

const T_GYM = W(1, "gym");
const T_BUS = W(2, "business");
const T_MONEY = W(3, "money");
const T_SOMETHING = W(4, "something");
const T_WEEK = W(5);
const T_YEAR = W(5, "year");
const T_TRUTH = W(6);
const T_PEOPLE = W(7);
const T_TUES = W(7, "random");
const T_SO = W(8);
const T_START = W(8, "start");
const T_TODAY = W(8, "today");
const T_ANY = W(9, "anyway");
const END = DATA.totalFrames;

const F = FLOOR6;
const PROUD: Pose = { ...P5.stand, t: -2, n: -6 };
const PHONE: Pose = { ...P5.stand, n: 24, ls: -10, le: 4, rs: 30, re: 100 };
const FILL_A = T_WEEK + 4;
const FILL_B = T_YEAR - 4;

/** 52-week grid; `n` weeks crossed. */
const YearGrid: React.FC<{ n: number; opacity: number; pulse: number }> = ({ n, opacity, pulse }) =>
  opacity <= 0.001 ? null : (
    <div style={{ position: "absolute", left: 540, top: 745, translate: "-50% -50%", opacity, scale: String(1 + 0.05 * pulse), fontFamily, textAlign: "center" }}>
      <div style={{ fontWeight: 700, fontSize: 24, letterSpacing: "0.2em", color: "rgba(255,255,255,0.6)", marginBottom: 14 }}>EVERY MONDAY · 2026</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(13, 50px)", gap: 9 }}>
        {Array.from({ length: 52 }, (_, i) => {
          const on = i < n;
          return (
            <div key={i} style={{ width: 50, height: 50, borderRadius: 8, border: `2px solid rgba(255,255,255,${on ? 0.9 : 0.3})`, position: "relative", boxShadow: on ? "0 0 10px rgba(255,255,255,0.25)" : "none" }}>
              {on ? (
                <svg width={50} height={50} style={{ position: "absolute", inset: 0 }}>
                  <path d="M 13 13 L 37 37 M 37 13 L 13 37" stroke="#fff" strokeWidth={4} strokeLinecap="round" />
                </svg>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );

/** Tear-off calendar page. */
const DayCard: React.FC<{ x: number; y?: number; top: string; big: string; at: number; until?: number }> = ({ x, y = 690, top, big, at, until = 1e9 }) => {
  const frame = useCurrentFrame();
  const a = p01(frame, at, 7) * (1 - p01(frame, until, 6));
  if (a <= 0.001) return null;
  return (
    <div style={{ position: "absolute", left: x, top: y, translate: "-50% -50%", opacity: a, scale: String(0.85 + 0.15 * a), width: 260, borderRadius: 18, border: "3px solid #fff", background: "#000", overflow: "hidden", fontFamily, textAlign: "center", boxShadow: "0 0 30px rgba(255,255,255,0.3)" }}>
      <div style={{ background: "#fff", color: "#000", fontWeight: 800, fontSize: 30, letterSpacing: "0.16em", padding: "10px 0" }}>{top}</div>
      <div style={{ color: "#fff", fontWeight: 800, fontSize: big.length > 3 ? 64 : 120, padding: "18px 0 22px", lineHeight: 1 }}>{big}</div>
    </div>
  );
};

const Main: React.FC = () => {
  const frame = useCurrentFrame();
  const twist = frame >= T_TRUTH && frame < T_SO;
  const end = frame >= T_SO;

  const cam = camAt(frame, [
    { f: 0, x: 540, y: 960, z: 1 },
    { f: T_GYM - 1, x: 540, y: 975, z: 1.04, d: T_GYM - 1 },
    { f: T_GYM, x: 540, y: 960, z: 1, d: 0 },
    { f: T_WEEK, x: 540, y: 960, z: 1, d: 0 },
    { f: T_TRUTH - 1, x: 540, y: 990, z: 1.05, d: T_TRUTH - 1 - T_WEEK },
    { f: T_TRUTH, x: 540, y: 960, z: 1.07, d: 0 },
    { f: T_TRUTH + 16, x: 540, y: 960, z: 1, d: 16 },
    { f: T_SO, x: 540, y: 960, z: 1, d: 0 },
    { f: END, x: 540, y: 990, z: 1.06, d: END - T_SO },
  ]);

  /* ---------- hero ---------- */
  let heroX = 540;
  let pose: Pose = P5.think;
  if (frame >= T_GYM - 4) pose = mixPose(P5.think, P5.rack, p01(frame, T_GYM - 4, 8));
  if (frame >= T_BUS - 4) pose = mixPose(P5.rack, P5.point, p01(frame, T_BUS - 4, 8));
  if (frame >= T_MONEY - 6) pose = mixPose(P5.point, PROUD, p01(frame, T_MONEY - 6, 8));
  if (frame >= T_SOMETHING - 6) pose = mixPose(PROUD, PHONE, p01(frame, T_SOMETHING - 6, 8));
  if (frame >= T_WEEK) pose = mixPose(PHONE, P5.slump, p01(frame, T_WEEK, 10));
  if (twist) {
    heroX = 300;
    pose = P5.slump;
  }
  let lifting = false;
  if (end) {
    const w = ease(frame, T_SO + 2, 24);
    heroX = 300 + 240 * w;
    pose = w > 0 && w < 1 ? walk5(P5.stand, frame / 3.2, 1) : w >= 1 ? P5.stand : P5.slump;
    if (frame >= T_START - 4) {
      lifting = true;
      let rr = 0;
      if (frame >= T_TODAY) rr = frame < T_TODAY + 10 ? ease(frame, T_TODAY, 8) : 0.5 + 0.5 * Math.cos(((frame - T_TODAY - 10) / 22) * Math.PI * 2);
      pose = mixPose(P5.stand, mixPose(P5.rack, P5.press, rr), p01(frame, T_START - 4, 8));
    }
  }
  const hr = rig5(heroX, F, S6, pose);
  const holdPhone = frame >= T_SOMETHING - 4 && frame < T_TRUTH;

  /* ---------- the one who started on a Tuesday ---------- */
  const themIn = ease(frame, T_PEOPLE + 2, 20);
  const themOp = twist ? Math.min(1, themIn * 2) : end ? 1 - p01(frame, T_SO, 10) : 0;
  const themX = 1200 - 420 * themIn;
  let themPose: Pose = themIn > 0 && themIn < 1 ? walk5(P5.stand, frame / 3.2, 1) : P5.stand;
  const themLift = themIn >= 1 || end;
  if (themLift) {
    const rr = 0.5 - 0.5 * Math.cos(((frame - T_PEOPLE - 22) / 20) * Math.PI * 2);
    themPose = mixPose(P5.rack, P5.press, frame >= T_PEOPLE + 22 ? rr : 0);
  }
  const tr = rig5(themX, F, S6, themPose);

  const crossed = frame < FILL_A ? 0 : Math.round(52 * ease(frame, FILL_A, FILL_B - FILL_A));
  const gridOp = frame >= T_WEEK && frame < T_TRUTH ? p01(frame, T_WEEK, 6) * (1 - p01(frame, T_TRUTH - 4, 4)) : 0;

  return (
    <VideoShell data={DATA} bed="" withMusic={false}>
      <AbsoluteFill>
        <Backdrop5 cy={1150} />
        <AbsoluteFill style={{ background: "radial-gradient(ellipse 60% 40% at 50% 70%, rgba(255,255,255,0.10), transparent 70%)", opacity: p01(frame, T_TODAY, 10) }} />
        <World cam={cam}>
          <svg viewBox={`0 0 ${VW5} ${VH5}`} width={VW5} height={VH5} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
            <Defs5 />
            <FloorLine y={F} />
            {themOp > 0.001 ? (
              <g opacity={themOp}>
                <Fig x={themX} y={F} s={S6} pose={themPose} pool={1.3} />
                {themLift ? <Bar5 x={(tr.lhand.x + tr.rhand.x) / 2} y={(tr.lhand.y + tr.rhand.y) / 2} half={140} plates={2} /> : null}
              </g>
            ) : null}
            <Fig x={heroX} y={F} s={S6} pose={pose} pool={1 + 0.7 * p01(frame, T_TODAY, 6)} />
            {holdPhone ? <rect x={hr.rhand.x - 13} y={hr.rhand.y - 24} width={26} height={44} rx={5} fill="#fff" filter="url(#glow5)" opacity={frame < T_WEEK ? 1 : 0.5} /> : null}
            {lifting ? <Bar5 x={(hr.lhand.x + hr.rhand.x) / 2} y={(hr.lhand.y + hr.rhand.y) / 2} half={140} plates={1} opacity={p01(frame, T_START - 4, 6)} /> : null}
          </svg>

          {/* hook */}
          <Bubble6 x={540} y={905} at={14} until={T_GYM - 2} text="i'll start monday." />
          <Pill text="YOU" x={540} y={1510} at={-10} until={T_GYM} />
          {/* the plans */}
          <Pill text="GYM → MONDAY" x={250} y={1080} at={T_GYM - 2} until={T_SOMETHING} size={26} />
          <Pill text="BUSINESS → MONDAY" x={800} y={1160} at={T_BUS - 2} until={T_SOMETHING} size={26} />
          <Pill text="SAVING → MONDAY" x={250} y={1240} at={T_MONEY - 2} until={T_SOMETHING} size={26} />
          <Pill text="STARTING MONDAY" x={540} y={1510} at={T_GYM} until={T_SOMETHING} />
          <Pill text="NEXT MONDAY" x={540} y={1510} at={T_SOMETHING + 2} until={T_YEAR} />
          <Pill text="1 YEAR GONE" x={540} y={1510} at={T_YEAR} until={T_TRUTH} solid />
          {/* twist */}
          <Pill text="STILL WAITING" x={300} y={1510} at={T_TRUTH + 2} until={T_SO} size={22} />
          <Pill text="STARTED ON A TUESDAY" x={780} y={1510} at={T_PEOPLE + 14} until={T_SO} size={22} solid />
          <Pill text="DAY 1" x={540} y={1510} at={T_TODAY} solid />
        </World>

        <Notif y={640} at={T_SOMETHING - 4} until={T_WEEK} from="MATE" text="pub tonight? 🍺" />
        <Notif y={765} at={T_SOMETHING + 4} until={T_WEEK} from="WEATHER" text="rain all day" />
        <Notif y={890} at={T_SOMETHING + 12} until={T_WEEK} from="YOU" text="ok next week then" />
        <YearGrid n={crossed} opacity={gridOp} pulse={frame >= T_YEAR ? Math.exp(-(frame - T_YEAR) / 5) : 0} />
        <Pill text="MONDAY" x={540} y={760} at={T_TRUTH} until={T_PEOPLE - 6} size={44} solid />
        <DayCard x={780} y={765} top="TUESDAY" big="14" at={T_TUES} until={T_SO + 4} />
        <DayCard x={540} top="TODAY" big="DAY 1" at={T_START - 2} until={T_ANY} />

        {/* top-left stake */}
        <Counter6
          label={frame < T_TODAY ? "MONDAYS MISSED" : "DAYS STARTED"}
          value={String(frame < T_TODAY ? 52 : 1)}
          x={70}
          y={270}
          size={60}
          pulse={frame >= T_TODAY ? Math.exp(-(frame - T_TODAY) / 5) : 0}
        />

        <HookTitle text={'You\'ve said "I\'ll start Monday" 52 times.'} em="52" until={T_GYM} y={560} />
        {frame < T_GYM ? null : <Cap5 data={DATA} y={430} size={72} />}
        <Follow6 at={T_ANY + 2} text="FOLLOW IF TODAY IS DAY 1" y={600} />
        <Vignette />
      </AbsoluteFill>

      <Audio src={staticFile(VOICE)} volume={0.85} />
      <Sfx at={0} src="sub.wav" volume={0.2} />
      <Sfx at={14} src="pop.wav" volume={0.15} />
      <Sfx at={T_GYM} src="sub.wav" volume={0.18} />
      {[T_GYM - 2, T_BUS - 2, T_MONEY - 2].map((f) => (
        <Sfx key={`c${f}`} at={f} src="click.wav" volume={0.22} />
      ))}
      {[T_SOMETHING - 4, T_SOMETHING + 4, T_SOMETHING + 12].map((f) => (
        <Sfx key={`n${f}`} at={f} src="pop.wav" volume={0.16} />
      ))}
      {Array.from({ length: 13 }, (_, i) => (
        <Sfx key={`t${i}`} at={FILL_A + Math.round((i * (FILL_B - FILL_A)) / 13)} src="tick.wav" volume={0.13} />
      ))}
      <Sfx at={T_YEAR} src="drop.wav" volume={0.2} />
      <Sfx at={T_YEAR + 8} src="heartbeat.wav" volume={0.2} />
      <Sfx at={T_TRUTH - 26} src="riser.wav" volume={0.12} />
      <Sfx at={T_TRUTH - 2} src="sub.wav" volume={0.3} />
      <Sfx at={T_PEOPLE} src="whoosh.wav" volume={0.14} />
      <Sfx at={T_TUES} src="click.wav" volume={0.22} />
      <Sfx at={T_SO + 2} src="swish.wav" volume={0.12} />
      <Sfx at={T_START - 2} src="click.wav" volume={0.2} />
      <Sfx at={T_TODAY} src="impact.wav" volume={0.22} />
      <Sfx at={T_ANY + 4} src="sub.wav" volume={0.28} />
    </VideoShell>
  );
};

export const Monday6Video: React.FC = () => <Main />;
export const MONDAY6_DURATION = DATA.totalFrames;
