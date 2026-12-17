import type React from "react";
import { Audio } from "@remotion/media";
import { AbsoluteFill, Easing, interpolate, staticFile, useCurrentFrame } from "remotion";
import { fontFamily } from "../primitives";
import { Sfx, VideoShell } from "../shell";
import type { TimelineData } from "../timeline";
import { Barbell, camAt, clamp, Defs3, Dumbbell, Finish, mixPose, p01, Phone, POSE, rig, Spot, VH, VW, walk, wordAt, World, YELLOW, RED, type Mood, type Pose } from "../kit3";
import { Anxiety, Bed4, Bubble4, Captions4, DashFloor, Label4, Stake, Stick4, twos } from "../kit4";
import tl from "../timelines/stare4.json";

/**
 * v4 remake of "everyone at the gym will stare at you".
 * Human-feel pass: one continuous expressive voice take, thin-line figures animated on twos,
 * full-sentence captions, chapter pills, a running stake counter and ONE big hit (the door at "But").
 */
export const DATA = tl as unknown as TimelineData;
const VOICE = (tl as { file: string }).file;
const W = (li: number, p?: string) => wordAt(DATA, li, p);

const FLOOR = 1500;
const T_STARE0 = W(1);
const T_STARE = W(1, "stare");
const T_JUDGE = W(2);
const T_FORM = W(2, "form");
const T_LAUGH = W(3);
const T_LIGHT = W(3, "light");
const T_LIFT = W(3, "lift");
const T_HOME = W(4);
const T_AGAIN = W(4, "again");
const T_TWIST = W(5);
const T_ACTUALLY = W(5, "actually");
const T_WALK = W(6);
const T_NOBODY = W(6, "nobody");
const T_UP = W(6, "up");
const T_PHONE = W(7);
const T_SELFIE = W(8);
const T_BIG = W(9);
const T_OWN = W(9, "own");
const T_BUSY = W(10);
const T_WORRY = W(10, "worrying");
const T_THEM = W(10, "themselves");
const T_EVERY = W(11);
const T_STARTED = W(11, "started");
const T_BAR = W(11, "bar");
const T_GO = W(12);
const T_BEGIN = W(12, "beginner");
const T_SHOW = W(13);
const T_ANY = W(13, "anyway");
const END = DATA.totalFrames;

const G1 = 470;
const G2 = 715;
const G3 = 950;
const HERO_IN = 215;
const GS = 1.62;
const HS = 1.8;

const SELFIE: Pose = { ...POSE.stand, ls: -96, le: -104, rs: 150, re: 24, n: -6 };
const CROSS: Pose = { ...POSE.stand, ls: 34, le: 104, rs: -34, re: -104, n: 6 };
const SHRUG: Pose = { ...POSE.stand, ls: -40, le: -70, rs: 40, re: 70, n: 8 };

/** Camera key that keeps the floor at screen y `fy` (so figures sit low, captions stay clear). */
const K = (f: number, x: number, z: number, d?: number, fy = 1500) => ({ f, x, y: FLOOR - (fy - VH / 2) / z, z, d });

const Door: React.FC<{ x: number; open: number; light: number }> = ({ x, open, light }) => {
  const w = 230;
  const top = 960;
  return (
    <g>
      <path
        d={`M ${x - w / 2} ${top} L ${x + w / 2} ${top} L ${x + w / 2 + 300 * light} ${FLOOR} L ${x - w / 2 - 300 * light} ${FLOOR} Z`}
        fill="#fff"
        opacity={0.05 * open + 0.22 * light}
      />
      <rect x={x - w / 2} y={top} width={w} height={FLOOR - top} fill="#fff" opacity={0.85 * Math.max(open, light)} filter="url(#g3)" />
      <rect x={x - w / 2} y={top} width={w * (1 - 0.86 * open)} height={FLOOR - top} fill="#050505" stroke="#fff" strokeWidth={3.5} />
      <circle cx={x - w / 2 + w * (1 - 0.86 * open) - 24} cy={(top + FLOOR) / 2} r={7} fill="none" stroke="#fff" strokeWidth={3} opacity={1 - open} />
      <rect x={x - w / 2 - 12} y={top - 12} width={w + 24} height={FLOOR - top + 12} fill="none" stroke="#fff" strokeWidth={3.5} filter="url(#g3s)" />
      <rect x={x - w / 2 + 8} y={FLOOR - 4} width={w - 16} height={4} fill={YELLOW} opacity={0.9} filter="url(#g3)" />
    </g>
  );
};

const Headphones: React.FC<{ head: { x: number; y: number }; r: number }> = ({ head, r }) => (
  <g stroke={YELLOW} strokeWidth={r * 0.13} fill="#000" filter="url(#g3s)">
    <path d={`M ${head.x - r * 1.0} ${head.y + 2} A ${r * 1.05} ${r * 1.12} 0 0 1 ${head.x + r * 1.0} ${head.y + 2}`} fill="none" />
    <rect x={head.x - r * 1.22} y={head.y - r * 0.18} width={r * 0.38} height={r * 0.66} rx={r * 0.15} />
    <rect x={head.x + r * 0.84} y={head.y - r * 0.18} width={r * 0.38} height={r * 0.66} rx={r * 0.15} />
  </g>
);

/** Hand-drawn style sign, letters outlined. */
const GymSign: React.FC<{ x: number; on: number }> = ({ x, on }) => (
  <div
    style={{
      position: "absolute",
      left: x,
      top: 905,
      translate: "-50% -50%",
      fontFamily,
      fontWeight: 800,
      fontSize: 54,
      letterSpacing: "0.3em",
      color: "transparent",
      WebkitTextStroke: `2px ${YELLOW}`,
      opacity: on,
      textShadow: `0 0 18px rgba(255,216,77,0.5)`,
    }}
  >
    GYM
  </div>
);

const Main: React.FC<{ music?: boolean }> = ({ music = false }) => {
  const frame = useCurrentFrame();
  const f2 = twos(frame); // all character animation is on twos
  const imagined = frame >= T_STARE0 && frame < T_HOME;
  const outside = frame < T_STARE0 || (frame >= T_HOME && frame < T_WALK);
  const real = frame >= T_WALK;
  const tint = imagined ? "#ff9a9a" : "#fff";

  /* ---------- camera: slow push-ins, a cut per beat, no shakes ---------- */
  const cam = camAt(frame, [
    K(0, 540, 1.0),
    K(T_STARE0 - 1, 560, 1.1, 60),
    K(T_STARE0, 690, 1.0, 0),
    K(T_STARE + 10, 690, 1.08, 40),
    K(T_JUDGE, G1 + 20, 1.32, 0),
    K(T_LAUGH, (G2 + G3) / 2, 1.22, 0),
    K(T_LIFT + 6, (G2 + G3) / 2, 1.28, 30),
    K(T_HOME, 430, 1.0, 0),
    K(T_TWIST - 1, 400, 1.06, 50),
    K(T_TWIST, 560, 1.0, 0),
    K(T_ACTUALLY + 14, 560, 1.12, 24),
    K(T_WALK, 520, 0.96, 0),
    K(T_NOBODY + 20, 560, 1.0, 30),
    K(T_PHONE, G1, 1.34, 0),
    K(T_SELFIE, G2, 1.34, 0),
    K(T_BIG, G3 - 40, 1.3, 0),
    K(T_OWN + 10, G3 - 40, 1.38, 30),
    K(T_BUSY, 580, 1.0, 0),
    K(T_THEM + 10, 600, 1.06, 60),
    K(T_EVERY, 690, 1.04, 0),
    K(T_BAR + 6, 690, 1.12, 40),
    K(T_GO, 440, 1.08, 0),
    K(T_SHOW, HERO_IN + 120, 1.22, 0),
    K(END, HERO_IN + 120, 1.34, END - T_SHOW),
  ]);
  // the single big hit: a short zoom kick at "But"
  const kick = frame >= T_TWIST ? 0.07 * Math.exp(-(frame - T_TWIST) / 5) : 0;
  const camZ = { ...cam, z: cam.z * (1 + kick) };

  /* ---------- hero ---------- */
  const tremble = frame < T_TWIST ? Math.sin(f2 * 1.7) * 2.2 : 0;
  let heroX = 380 + tremble;
  let heroPose: Pose = POSE.scared;
  let heroMood: Mood = "scared";
  let heroLook = 0.6;
  if (frame >= T_HOME && frame < T_TWIST) {
    const t = interpolate(f2, [T_HOME + 4, T_TWIST - 4], [0, 1], clamp);
    heroX = 380 - 330 * t;
    heroPose = walk(POSE.slump, (f2 - T_HOME) / 3.4, frame >= T_HOME + 4 ? 1 : 0);
    heroMood = "sad";
    heroLook = -0.6;
  }
  if (frame >= T_TWIST && frame < T_WALK) {
    heroX = 210;
    heroPose = mixPose(POSE.slump, POSE.stand, p01(f2, T_TWIST + 6, 10));
    heroMood = frame < T_TWIST + 22 ? "shock" : "neutral";
    heroLook = 0.9;
  }
  if (real) {
    const t = interpolate(f2, [T_WALK, T_NOBODY - 2], [0, 1], { ...clamp, easing: Easing.out(Easing.quad) });
    heroX = 10 + (HERO_IN - 10) * t;
    heroPose = t < 1 ? walk(POSE.stand, (f2 - T_WALK) / 3.2, 1) : POSE.stand;
    heroMood = frame < T_NOBODY ? "scared" : frame < T_GO ? "neutral" : "determined";
    heroLook = frame < T_NOBODY ? 1 : frame < T_UP + 10 ? Math.sin((f2 - T_NOBODY) / 4) : 0.5;
  }
  const heroLift = frame >= T_GO + 2;
  if (heroLift) {
    const pr = frame < T_SHOW ? 0 : interpolate(f2, [T_SHOW + 2, T_ANY + 4], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
    heroPose = mixPose(POSE.stand, mixPose(POSE.rack, POSE.press, pr), p01(f2, T_GO + 2, 8));
    heroMood = frame >= T_ANY ? "determined" : "focus";
  }
  const hr = rig(heroX, FLOOR, HS, heroPose);

  /* ---------- gym-goers ---------- */
  const stare = imagined && frame >= T_STARE - 4;
  const curl = 0.5 - 0.5 * Math.cos((f2 / 18) * Math.PI * 2);
  const g3Base = mixPose(POSE.curlDown, POSE.curlUp, curl);
  // flashback: everyone back on day one with an empty bar
  const flash = real ? p01(f2, T_EVERY + 6, 12) * (1 - p01(f2, T_GO - 4, 6)) : 0;
  const fb = flash > 0.5;
  const fbPress = fb ? interpolate(f2, [T_STARTED, T_BAR - 2, T_BAR + 6], [0, 0.15, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) }) : 0;
  const fbPose = mixPose(POSE.rack, POSE.press, fbPress);
  const g1Pose = fb ? fbPose : stare ? (frame >= T_JUDGE && frame < T_LAUGH ? CROSS : frame >= T_LAUGH ? POSE.laugh : POSE.stand) : POSE.phone;
  const g2Pose = fb ? fbPose : stare ? (frame >= T_LAUGH ? POSE.laugh : SHRUG) : SELFIE;
  const g3Pose = fb
    ? fbPose
    : stare
      ? frame >= T_LAUGH ? POSE.laugh : CROSS
      : real && frame >= T_BEGIN - 4
        ? mixPose(g3Base, POSE.thumb, p01(f2, T_BEGIN - 4, 6))
        : g3Base;
  const worry = frame >= T_BUSY && frame < T_EVERY;
  const gMood = (base: Mood): Mood => (stare ? (frame >= T_LAUGH ? "laugh" : "stare") : fb ? "scared" : worry ? "sad" : base);
  const g3Bulk = 1 - flash;
  const g3S = GS * (1.1 - 0.12 * flash);
  const g1r = rig(G1, FLOOR, GS, g1Pose);
  const g2r = rig(G2, FLOOR, GS, g2Pose);
  const g3r = rig(G3, FLOOR, g3S, g3Pose, g3Bulk);
  const dimOthers = real && frame >= T_GO ? 0.35 : 1;

  const people = (
    <g opacity={dimOthers}>
      <Stick4 x={G1} y={FLOOR} s={GS} pose={g1Pose} mood={gMood("focus")} look={stare ? -0.5 : 0} color={tint} seed={5} />
      {!stare && !fb ? <Phone x={g1r.rhand.x - 4} y={g1r.rhand.y - 8} s={1.3} face={g1r.head} /> : null}
      <Stick4 x={G2} y={FLOOR} s={GS} pose={g2Pose} mood={gMood("smug")} look={stare ? -0.6 : 0} color={tint} seed={19} />
      {!stare && !fb ? <Phone x={g2r.rhand.x} y={g2r.rhand.y - 14} s={1.2} /> : null}
      <Stick4 x={G3} y={FLOOR} s={g3S} pose={g3Pose} mood={gMood(frame >= T_BEGIN && real ? "happy" : "focus")} look={stare ? -0.7 : 0} bulk={g3Bulk} color={tint} seed={29} />
      {!stare && !fb && !(real && frame >= T_BEGIN - 4) ? <Dumbbell x={g3r.rhand.x} y={g3r.rhand.y} s={1.4} rot={90} /> : null}
      {!stare && !fb ? <Headphones head={g3r.head} r={g3r.hr * 0.92} /> : null}
      {fb
        ? [g1r, g2r, g3r].map((r, i) => <Barbell key={i} x={(r.lh.x + r.rhand.x) / 2} y={(r.lh.y + r.rhand.y) / 2} s={0.9} plates={0} half={130} color={YELLOW} />)
        : null}
    </g>
  );

  const hero = (
    <>
      <Stick4 x={heroX} y={FLOOR} s={HS} pose={heroPose} mood={heroMood} look={heroLook} seed={3} />
      {heroLift ? <Barbell x={(hr.lh.x + hr.rhand.x) / 2} y={(hr.lh.y + hr.rhand.y) / 2} s={1.0} plates={0} half={150} color={frame >= T_SHOW ? YELLOW : "#fff"} /> : null}
    </>
  );
  const ghosts = frame >= T_AGAIN - 2 && frame < T_TWIST ? [1, 2, 3] : [];
  const doorOpen = frame < T_STARE0 ? p01(frame, T_STARE0 - 10, 10) : frame >= T_TWIST && frame < T_WALK ? p01(frame, T_TWIST, 6) : 0;
  const doorLight = frame >= T_TWIST && frame < T_WALK ? p01(frame, T_TWIST, 8) : 0;

  return (
    <VideoShell data={DATA} bed="" withMusic={false}>
      <AbsoluteFill>
        {/* subtle backdrop: one soft pool of light, no HUD rings */}
        <AbsoluteFill style={{ background: "radial-gradient(ellipse 70% 40% at 50% 70%, #151515 0%, #000 70%)" }} />
        <World cam={camZ}>
          <svg viewBox={`0 0 ${VW} ${VH}`} width={VW} height={VH} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
            <Defs3 />
            {outside ? <Door x={760} open={doorOpen} light={doorLight} /> : null}
            {real && fb ? <Spot x={G2} floor={FLOOR} w={420} on={0.5} color="yellow" /> : null}
            {real && frame >= T_SHOW ? <Spot x={hr.hip.x} floor={FLOOR} w={190} color="yellow" on={p01(frame, T_SHOW, 6)} /> : null}
            <DashFloor y={FLOOR} />
            {imagined || real ? people : null}
            {ghosts.map((g) => (
              <Stick4 key={g} x={heroX + g * 110} y={FLOOR} s={HS} pose={walk(POSE.slump, g * 1.3, 1)} mood="sad" opacity={0.26 - g * 0.06} seed={40 + g} shadow={false} />
            ))}
            {!imagined ? hero : null}
          </svg>
          {outside ? <GymSign x={760} on={frame % 53 === 30 ? 0.4 : 1} /> : null}

          {/* THE FEAR */}
          <Bubble4 text="what if they laugh?" x={430} y={990} at={-10} until={T_STARE0 - 3} size={36} think tail="left" />
          <Bubble4 text="what is that form" x={G1 + 30} y={1030} at={T_FORM - 3} until={T_LAUGH} size={32} color="#ff9a9a" />
          <Bubble4 text="haha" x={G2 - 10} y={1030} at={T_LIGHT - 2} until={T_HOME} size={32} color="#ff9a9a" tail="right" />
          <Bubble4 text="empty bar lol" x={G3 - 60} y={940} at={T_LIFT - 2} until={T_HOME} size={32} color="#ff9a9a" tail="right" />
          <Label4 text="AGAIN" x={heroX + 20} y={FLOOR + 50} at={T_AGAIN - 2} until={T_TWIST} color={RED} />
          {/* REALITY */}
          <Label4 text="YOU" x={HERO_IN} y={FLOOR + 50} at={T_NOBODY - 2} until={T_PHONE} color={YELLOW} />
          <Label4 text="SCROLLING" x={G1} y={FLOOR + 50} at={T_PHONE + 6} until={T_SELFIE - 2} size={30} />
          <Label4 text="FILMING HIMSELF" x={G2} y={FLOOR + 50} at={T_SELFIE + 8} until={T_BIG - 2} size={28} />
          <Label4 text="OWN WORLD" x={G3 - 40} y={FLOOR + 50} at={T_OWN} until={T_BUSY} size={30} />
          {/* THE TRUTH */}
          <Bubble4 text="do i look small?" x={G1 - 10} y={1010} at={T_BUSY + 10} until={T_EVERY} size={36} think />
          <Bubble4 text="is this working?" x={G2} y={880} at={T_WORRY - 4} until={T_EVERY} size={36} think />
          <Bubble4 text="is my form ok?" x={G3 - 110} y={1000} at={T_THEM - 6} until={T_EVERY} size={36} think tail="right" />
          <Label4 text="DAY 1" x={G1} y={FLOOR + 50} at={T_STARTED} until={T_GO} color={YELLOW} />
          <Label4 text="DAY 1" x={G2} y={FLOOR + 50} at={T_STARTED + 4} until={T_GO} color={YELLOW} />
          <Label4 text="DAY 1" x={G3} y={FLOOR + 50} at={T_STARTED + 8} until={T_GO} color={YELLOW} />
          {/* YOUR MOVE */}
          <Bubble4 text="respect" x={G3 - 60} y={990} at={T_BEGIN} until={T_SHOW + 4} size={32} color={YELLOW} tail="right" />
        </World>
        <Anxiety on={imagined ? p01(frame, T_STARE0, 8) : 0} />
        <Stake
          keys={[
            { f: 0, label: "TIMES YOU WENT HOME", value: 2 },
            { f: T_STARE, label: "PEOPLE STARING", value: 3, color: RED },
            { f: T_HOME, label: "TIMES YOU WENT HOME", value: 2 },
            { f: T_AGAIN, label: "TIMES YOU WENT HOME", value: 3, color: RED },
            { f: T_WALK, label: "PEOPLE WATCHING YOU", value: 3 },
            { f: T_NOBODY, label: "PEOPLE WATCHING YOU", value: 0, color: YELLOW },
            { f: T_STARTED, label: "WHERE THEY STARTED", value: 20, suffix: "KG", color: YELLOW },
            { f: T_SHOW, label: "DAY", value: 1, color: YELLOW },
          ]}
        />
        <Captions4 data={DATA} y={480} />
        {/* the one big hit: light floods out of the door */}
        <AbsoluteFill style={{ background: "#fff", opacity: frame >= T_TWIST ? 0.55 * Math.exp(-(frame - T_TWIST) / 4) : 0, pointerEvents: "none" }} />
        <Finish />
      </AbsoluteFill>

      <Audio src={staticFile(VOICE)} volume={0.85} />
      {music ? <Bed4 src="bed/stare4.wav" /> : null}
      {/* fear: heartbeat under the first act */}
      {[0, 26, T_STARE0 + 4, T_STARE0 + 30, T_LAUGH - 4, T_LAUGH + 22].map((f) => (
        <Sfx key={`h${f}`} at={f} src="heartbeat.wav" volume={0.4} />
      ))}
      <Sfx at={T_STARE0 - 6} src="whoosh.wav" volume={0.2} />
      <Sfx at={T_JUDGE - 2} src="swish.wav" volume={0.18} />
      <Sfx at={T_FORM - 3} src="click.wav" volume={0.25} />
      <Sfx at={T_LAUGH - 2} src="swish.wav" volume={0.18} />
      <Sfx at={T_LIGHT - 2} src="click.wav" volume={0.22} />
      <Sfx at={T_LIFT - 2} src="click.wav" volume={0.22} />
      <Sfx at={T_HOME - 4} src="whoosh.wav" volume={0.2} />
      <Sfx at={T_AGAIN} src="click.wav" volume={0.3} />
      {/* the twist: riser into the door */}
      <Sfx at={T_TWIST - 40} src="riser.wav" volume={0.2} />
      <Sfx at={T_TWIST} src="sub.wav" volume={0.42} />
      <Sfx at={T_TWIST} src="impact.wav" volume={0.14} />
      <Sfx at={T_WALK - 6} src="whoosh.wav" volume={0.18} />
      <Sfx at={T_NOBODY} src="click.wav" volume={0.3} />
      {[T_PHONE, T_SELFIE, T_BIG].map((f) => (
        <Sfx key={`s${f}`} at={f - 2} src="swish.wav" volume={0.16} />
      ))}
      <Sfx at={T_BUSY - 4} src="whoosh.wav" volume={0.18} />
      {[T_BUSY + 10, T_WORRY - 4, T_THEM - 6].map((f) => (
        <Sfx key={`p${f}`} at={f} src="pop.wav" volume={0.2} />
      ))}
      <Sfx at={T_EVERY - 4} src="whoosh.wav" volume={0.2} />
      <Sfx at={T_STARTED} src="click.wav" volume={0.28} />
      <Sfx at={T_BAR} src="sub.wav" volume={0.28} />
      <Sfx at={T_GO - 4} src="swish.wav" volume={0.18} />
      <Sfx at={T_BEGIN} src="pop.wav" volume={0.22} />
      <Sfx at={T_SHOW} src="click.wav" volume={0.28} />
      <Sfx at={T_ANY + 4} src="sub.wav" volume={0.34} />
    </VideoShell>
  );
};

export const Stare4Video: React.FC = () => <Main />;
export const Stare4MusicVideo: React.FC = () => <Main music />;
export const STARE4_DURATION = DATA.totalFrames;
