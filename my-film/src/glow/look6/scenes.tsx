import type React from "react";
import { Audio } from "@remotion/media";
import { AbsoluteFill, staticFile, useCurrentFrame } from "remotion";
import { Sfx, VideoShell } from "../shell";
import type { TimelineData } from "../timeline";
import { camAt, mixPose, p01, wordAt, World, type Pose } from "../kit3";
import { Backdrop5, Cap5, Defs5, ease, Fig, FloorLine, P5, Pill, rig5, VH5, VW5, Vignette, walk5 } from "../kit5";
import { Bubble6, Counter6, FLOOR6, Follow6, HookTitle, money, Notif, S6 } from "../kit6";
import tl from "../timelines/look6.json";

/** "Paying to look rich": trainers, takeaways, a phone on a payment plan; 40 likes, £0. The ones getting rich look broke for years. */
export const DATA = tl as unknown as TimelineData;
const VOICE = (tl as { file: string }).file;
const W = (li: number, p?: string) => wordAt(DATA, li, p);

const T_LITTLE = W(0, "little");
const T_NEW = W(1);
const T_TRAINERS = W(1, "trainers");
const T_TAKE = W(2);
const T_DESERVE = W(2, "deserve");
const T_PHONE = W(3, "phone");
const T_PLAN = W(3, "plan");
const T_FORTY = W(4);
const T_ZERO = W(4, "zero");
const T_TRUTH = W(5);
const T_LOOK = W(5, "look");
const T_PEOPLE = W(6);
const T_THEY = W(6, "they");
const T_YEARS = W(6, "years");
const T_SO = W(7);
const T_STOP = W(7, "stop");
const T_IMPRESS = W(7, "impress");
const T_DONT = W(7, "don't");
const T_BILLS = W(7, "bills");
const T_SHOW = W(8);
const T_ANY = W(8, "anyway");
const END = DATA.totalFrames;

const F = FLOOR6;
const PROUD: Pose = { ...P5.stand, t: -2, n: -6 };
const BAGS: Pose = { ...P5.stand, t: -2, n: -4, ls: -18, le: 6, rs: 18, re: -6 };
const SHOES: Pose = { ...P5.stand, n: 26, ls: -18, le: 6, rs: 18, re: -6, lh: -12, rh: 12 };
const EAT: Pose = { ...P5.stand, n: 6, ls: -18, le: 6, rs: 40, re: 110 };
const SELFIE: Pose = { ...P5.stand, t: -3, n: -10, ls: -18, le: 6, rs: 150, re: -10, lh: -10, rh: 10 };

const Bag: React.FC<{ x: number; y: number; s?: number; opacity?: number }> = ({ x, y, s = 1, opacity = 1 }) => (
  <g opacity={opacity} stroke="#fff" strokeWidth={4} fill="#000" strokeLinejoin="round" filter="url(#glow5)">
    <path d={`M ${x - 14 * s} ${y + 8 * s} Q ${x - 14 * s} ${y - 6 * s} ${x} ${y - 6 * s} Q ${x + 14 * s} ${y - 6 * s} ${x + 14 * s} ${y + 8 * s}`} fill="none" />
    <rect x={x - 26 * s} y={y + 8 * s} width={52 * s} height={58 * s} rx={4} />
  </g>
);

const Main: React.FC = () => {
  const frame = useCurrentFrame();
  const spending = frame >= T_NEW && frame < T_FORTY;
  const twist = frame >= T_TRUTH && frame < T_SO;
  const end = frame >= T_SO;

  const cam = camAt(frame, [
    { f: 0, x: 540, y: 960, z: 1 },
    { f: T_NEW - 1, x: 540, y: 975, z: 1.04, d: T_NEW - 1 },
    { f: T_NEW, x: 540, y: 960, z: 1, d: 0 },
    { f: T_FORTY, x: 540, y: 960, z: 1, d: 0 },
    { f: T_TRUTH - 1, x: 540, y: 1060, z: 1.12, d: T_TRUTH - 1 - T_FORTY },
    { f: T_TRUTH, x: 540, y: 960, z: 1.07, d: 0 },
    { f: T_TRUTH + 16, x: 540, y: 960, z: 1, d: 16 },
    { f: T_SO, x: 540, y: 960, z: 1, d: 0 },
    { f: END, x: 540, y: 990, z: 1.06, d: END - T_SO },
  ]);

  /* ---------- hero ---------- */
  let pose: Pose = mixPose(P5.stand, P5.think, p01(frame, 8, 10));
  if (frame >= T_LITTLE + 4) pose = mixPose(P5.think, P5.stand, p01(frame, T_LITTLE + 4, 8));
  if (spending) {
    pose = BAGS;
    if (frame >= T_TRAINERS - 4 && frame < T_TAKE) pose = mixPose(BAGS, SHOES, p01(frame, T_TRAINERS - 4, 8));
    if (frame >= T_TAKE && frame < T_PHONE - 4) pose = mixPose(BAGS, { ...EAT, re: 110 + 12 * Math.sin(frame * 0.5) }, p01(frame, T_TAKE, 8));
    if (frame >= T_PHONE - 4) pose = mixPose(EAT, SELFIE, p01(frame, T_PHONE - 4, 8));
  }
  if (frame >= T_FORTY && frame < T_TRUTH) pose = mixPose(SELFIE, P5.slump, p01(frame, T_ZERO - 6, 10));
  let heroX = 540;
  let heroOp = 1;
  if (twist) {
    heroX = 300;
    pose = P5.slump;
    heroOp = frame >= T_PEOPLE ? 1 - 0.55 * p01(frame, T_PEOPLE, 10) : 1;
  }
  const dropBags = end ? p01(frame, T_STOP, 10) : 0;
  if (end) {
    const walkIn = ease(frame, T_STOP + 4, 26);
    heroX = 300 + 240 * walkIn;
    pose = walkIn > 0 && walkIn < 1 ? walk5(PROUD, frame / 3.2, 1) : walkIn >= 1 ? PROUD : P5.slump;
  }
  const r = rig5(heroX, F, S6, pose);
  const hasBags = frame >= T_NEW && !(end && dropBags >= 1);
  const hasShoes = frame >= T_TRAINERS - 2;
  const holdingFood = frame >= T_TAKE && frame < T_PHONE - 4;
  const holdingPhone = frame >= T_PHONE - 4 && frame < T_TRUTH;

  /* ---------- the one getting rich ---------- */
  const themIn = ease(frame, T_PEOPLE + 4, 22);
  const themOp = twist ? Math.min(1, themIn * 2) : 0;
  const themX = 1200 - 420 * themIn;
  const themPose = themIn > 0 && themIn < 1 ? walk5(P5.stand, frame / 3.2, 1) : P5.stand;

  /* ---------- the audience being impressed ---------- */
  const crowdA = end ? p01(frame, T_IMPRESS - 4, 8) * (1 - p01(frame, T_DONT, 10)) : 0;

  /* ---------- counters ---------- */
  let bank = 1200;
  if (frame >= T_TRAINERS) bank -= 180 * ease(frame, T_TRAINERS, 10);
  if (frame >= T_DESERVE) bank -= 260 * ease(frame, T_DESERVE, 10);
  if (frame >= T_PLAN) bank -= 89 * ease(frame, T_PLAN, 8);
  if (frame >= T_ZERO - 4) bank -= 671 * ease(frame, T_ZERO - 4, 12);
  let likes = 0;
  if (frame >= T_TRAINERS) likes += 12 * ease(frame, T_TRAINERS, 10);
  if (frame >= T_DESERVE) likes += 9 * ease(frame, T_DESERVE, 10);
  if (frame >= T_PLAN) likes += 19 * ease(frame, T_PLAN, 12);
  const saved = 18400 * ease(frame, T_THEY, 40);
  const year = 1 + Math.floor(3.99 * ease(frame, T_THEY, 40));
  const start = 40 * ease(frame, T_SHOW, 16);

  const flash = frame >= T_PHONE + 2 && frame < T_PHONE + 6 ? 0.25 : 0;

  return (
    <VideoShell data={DATA} bed="" withMusic={false}>
      <AbsoluteFill>
        <Backdrop5 cy={1150} />
        <World cam={cam}>
          <svg viewBox={`0 0 ${VW5} ${VH5}`} width={VW5} height={VH5} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
            <Defs5 />
            <FloorLine y={F} />
            {/* people you are trying to impress */}
            {crowdA > 0
              ? [130, 950].map((x, i) => <Fig key={i} x={x} y={F} s={1.0} pose={{ ...P5.stand, n: -8 }} opacity={0.35 * crowdA} pool={0.3} />)
              : null}
            {themOp > 0 ? <Fig x={themX} y={F} s={S6} pose={themPose} opacity={themOp} pool={1.3} /> : null}
            <g opacity={heroOp}>
              <Fig x={heroX} y={F} s={S6} pose={pose} pool={1 + 0.5 * p01(frame, T_ANY, 6) * (end ? 1 : 0)} />
              {hasShoes ? (
                <g fill="#fff" filter="url(#glow5)" opacity={frame < T_TRAINERS + 6 ? p01(frame, T_TRAINERS - 2, 6) : 1}>
                  <rect x={r.lf.x - 26} y={r.lf.y - 10} width={34} height={14} rx={6} />
                  <rect x={r.rf.x - 8} y={r.rf.y - 10} width={34} height={14} rx={6} />
                </g>
              ) : null}
              {hasBags && !holdingPhone && !holdingFood ? (
                <>
                  <Bag x={r.lhand.x} y={r.lhand.y + 56 * dropBags} opacity={1 - 0.6 * dropBags} />
                  <Bag x={r.rhand.x} y={r.rhand.y + 56 * dropBags} opacity={1 - 0.6 * dropBags} />
                </>
              ) : null}
              {hasBags && (holdingPhone || holdingFood) ? <Bag x={r.lhand.x} y={r.lhand.y} /> : null}
              {holdingFood ? <rect x={r.rhand.x - 28} y={r.rhand.y - 20} width={56} height={36} rx={4} fill="#000" stroke="#fff" strokeWidth={4} filter="url(#glow5)" /> : null}
              {holdingPhone ? <rect x={r.rhand.x - 13} y={r.rhand.y - 24} width={26} height={44} rx={5} fill="#fff" filter="url(#glow5)" /> : null}
            </g>
            {end && dropBags > 0 && dropBags >= 1 ? (
              <>
                <Bag x={300 - 60} y={F - 70} opacity={0.4} />
                <Bag x={300 + 60} y={F - 70} opacity={0.4} />
              </>
            ) : null}
          </svg>

          {/* hook */}
          <Bubble6 x={540} y={905} at={8} until={T_NEW - 2} text="i just need a raise." />
          <Pill text="YOU" x={540} y={1510} at={-10} until={T_NEW} />
          {/* spending */}
          <Pill text="TRAINERS  −£180" x={250} y={1180} at={T_TRAINERS} until={T_FORTY} size={26} />
          <Pill text="TAKEAWAYS ×9  −£260" x={820} y={1100} at={T_DESERVE} until={T_FORTY} size={26} />
          <Pill text="PHONE  −£89/MONTH" x={250} y={1280} at={T_PLAN} until={T_FORTY} size={26} />
          <Pill text="LOOKING RICH" x={540} y={1510} at={T_NEW + 2} until={T_ZERO} />
          <Pill text="BROKE" x={540} y={1510} at={T_ZERO + 2} until={T_TRUTH} solid />
          {/* twist */}
          <Pill text="PAYING TO LOOK RICH" x={300} y={1510} at={T_TRUTH + 2} until={T_SO} size={22} />
          <Pill text="LOOKS BROKE" x={780} y={1510} at={T_PEOPLE + 20} until={T_SO} size={22} solid />
          <Pill text="SAME PHONE · 4 YEARS" x={780} y={1170} at={T_THEY} until={T_SO} size={22} />
          <Pill text="OLD TRAINERS" x={780} y={1250} at={T_YEARS - 6} until={T_SO} size={22} />
          {/* end */}
          <Pill text="♥" x={130} y={1010} at={T_IMPRESS - 4} until={T_DONT} size={26} dim />
          <Pill text="♥" x={950} y={1010} at={T_IMPRESS} until={T_DONT} size={26} dim />
          <Pill text="BAGS DOWN" x={300} y={1510} at={T_STOP + 2} until={T_BILLS} size={22} />
          <Pill text="DAY 1" x={540} y={1510} at={T_BILLS} solid />
        </World>

        {/* centre counters */}
        <Counter6 label="BANK" value={money(Math.max(0, bank))} x={320} y={620} size={96} align="center" pulse={frame >= T_ZERO + 8 ? Math.exp(-(frame - T_ZERO - 8) / 5) : 0} opacity={spending || (frame >= T_FORTY && frame < T_TRUTH) ? 1 : 0} />
        <Counter6 label="LIKES" value={`♥ ${Math.round(likes)}`} x={760} y={620} size={96} align="center" pulse={frame >= T_FORTY ? Math.exp(-(frame - T_FORTY) / 5) : 0} opacity={spending || (frame >= T_FORTY && frame < T_TRUTH) ? 1 - 0.6 * p01(frame, T_ZERO, 6) : 0} />
        <Counter6 label="YOUR BANK" value="£0" x={300} y={720} size={84} align="center" opacity={twist ? 1 - 0.55 * p01(frame, T_PEOPLE, 10) : 0} />
        <Counter6 label={`THEIR SAVINGS · YEAR ${year}`} value={money(saved)} x={780} y={720} size={84} align="center" opacity={twist ? p01(frame, T_THEY - 2, 6) : 0} />
        <Counter6 label="SAVED" value={money(start)} x={540} y={720} size={110} align="center" opacity={frame >= T_BILLS - 2 ? p01(frame, T_BILLS - 2, 6) : 0} />
        <Notif y={860} at={T_PLAN} until={T_FORTY + 6} from="BANK" text="£89 payment due tomorrow" />

        {/* top-left stake */}
        <Counter6 label={frame < T_TRUTH ? "PAYDAY" : "TAKE-HOME"} value={money(1200)} x={70} y={270} size={60} opacity={frame < T_SO ? 1 : 0.3} />

        <AbsoluteFill style={{ background: "#fff", opacity: flash }} />
        <HookTitle text="You're not broke because you earn too little." em="little" until={T_NEW} y={560} />
        {frame < T_NEW ? null : <Cap5 data={DATA} y={430} size={72} />}
        <Follow6 at={T_ANY + 2} text="FOLLOW IF YOU'RE DONE PRETENDING" y={600} />
        <Vignette />
      </AbsoluteFill>

      <Audio src={staticFile(VOICE)} volume={0.85} />
      <Sfx at={0} src="sub.wav" volume={0.2} />
      <Sfx at={8} src="pop.wav" volume={0.15} />
      <Sfx at={T_NEW} src="sub.wav" volume={0.18} />
      {[T_TRAINERS, T_DESERVE, T_PLAN].map((f) => (
        <Sfx key={`c${f}`} at={f} src="click.wav" volume={0.22} />
      ))}
      {[T_TRAINERS + 4, T_DESERVE + 4, T_PLAN + 4].map((f) => (
        <Sfx key={`p${f}`} at={f} src="pop.wav" volume={0.14} />
      ))}
      <Sfx at={T_PHONE + 2} src="flick.wav" volume={0.22} />
      <Sfx at={T_FORTY} src="pop.wav" volume={0.16} />
      {[0, 3, 6, 9].map((d) => (
        <Sfx key={`t${d}`} at={T_ZERO - 4 + d} src="tick.wav" volume={0.15} />
      ))}
      <Sfx at={T_ZERO + 8} src="drop.wav" volume={0.22} />
      <Sfx at={T_ZERO + 18} src="heartbeat.wav" volume={0.2} />
      <Sfx at={T_TRUTH - 30} src="riser.wav" volume={0.12} />
      <Sfx at={T_TRUTH - 2} src="sub.wav" volume={0.3} />
      <Sfx at={T_PEOPLE + 4} src="whoosh.wav" volume={0.14} />
      {[0, 5, 10, 15, 20, 25, 30, 35].map((d) => (
        <Sfx key={`s${d}`} at={T_THEY + d} src="tick.wav" volume={0.13} />
      ))}
      <Sfx at={T_LOOK} src="click.wav" volume={0.16} />
      <Sfx at={T_STOP} src="drop.wav" volume={0.18} />
      <Sfx at={T_STOP + 6} src="swish.wav" volume={0.12} />
      <Sfx at={T_BILLS} src="click.wav" volume={0.2} />
      <Sfx at={T_ANY + 4} src="sub.wav" volume={0.28} />
    </VideoShell>
  );
};

export const Look6Video: React.FC = () => <Main />;
export const LOOK6_DURATION = DATA.totalFrames;
