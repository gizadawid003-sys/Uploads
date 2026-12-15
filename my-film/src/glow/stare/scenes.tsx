import type React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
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
  Dumbbell,
  Finish,
  Flash3,
  Floor,
  Invert3,
  mixPose,
  p01,
  Phone,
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
  walk,
  World,
  wordAt,
  YELLOW,
  type Mood,
  type Pose,
} from "../kit3";
import tl from "../timelines/stare.json";

/** "Everyone at the gym will stare at you": the imagined gym (red, staring) vs the real one (nobody looks up). */
export const DATA = tl as TimelineData;
const W = (li: number, p?: string) => wordAt(DATA, li, p);

const FLOOR = 1390;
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
const T_WALK = W(6);
const T_NOBODY = W(7);
const T_LOOKS = W(7, "looks");
const T_UP = W(7, "up");
const T_BUSY = W(8);
const T_WORRY = W(8, "worrying");
const T_THEM = W(8, "themselves");
const T_EVEN = W(9);
const T_STARTED = W(9, "started");
const T_EMPTY = W(9, "empty");
const T_BAR = W(9, "bar");
const T_GO = W(10);
const T_BEGIN = W(10, "beginner");
const T_SHOW = W(11);
const T_ANY = W(11, "anyway");

/* gym-goers: G1 scrolls, G2 takes a selfie, G3 the big guy with headphones */
const G1 = 440;
const G2 = 680;
const G3 = 915;
const HERO_IN = 205;

const SELFIE: Pose = { ...POSE.stand, ls: -96, le: -104, rs: 150, re: 24, n: -6 };
const CROSS: Pose = { ...POSE.stand, ls: 34, le: 104, rs: -34, re: -104, n: 6 };

const Door: React.FC<{ x: number; open: number; light: number }> = ({ x, open, light }) => {
  const w = 250;
  const top = 840;
  return (
    <g>
      {/* light spilling out of the doorway */}
      <path
        d={`M ${x - w / 2} ${top} L ${x + w / 2} ${top} L ${x + w / 2 + 260 * light} ${FLOOR} L ${x - w / 2 - 260 * light} ${FLOOR} Z`}
        fill="#fff"
        opacity={0.08 * open + 0.25 * light}
      />
      <rect x={x - w / 2} y={top} width={w} height={FLOOR - top} fill="#fff" opacity={0.85 * Math.max(open, light)} filter="url(#g3)" />
      {/* door leaf swinging open (gets thinner) */}
      <rect
        x={x - w / 2}
        y={top}
        width={w * (1 - 0.86 * open)}
        height={FLOOR - top}
        fill="#0b0b0b"
        stroke="#fff"
        strokeWidth={6}
        filter="url(#g3s)"
      />
      <circle cx={x - w / 2 + w * (1 - 0.86 * open) - 26} cy={(top + FLOOR) / 2} r={9} fill="#fff" opacity={1 - open} />
      <rect x={x - w / 2 - 14} y={top - 14} width={w + 28} height={FLOOR - top + 14} fill="none" stroke="#fff" strokeWidth={7} filter="url(#g3s)" />
      {/* light leak under the door */}
      <rect x={x - w / 2 + 8} y={FLOOR - 6} width={w - 16} height={6} fill={YELLOW} opacity={0.9} filter="url(#g3)" />
    </g>
  );
};

const GymSign: React.FC<{ x: number; flicker: number }> = ({ x, flicker }) => (
  <div
    style={{
      position: "absolute",
      left: x,
      top: 760,
      translate: "-50% -50%",
      fontFamily,
      fontWeight: 800,
      fontSize: 64,
      letterSpacing: "0.2em",
      color: YELLOW,
      opacity: flicker,
      textShadow: `0 0 12px ${YELLOW}, 0 0 36px ${YELLOW}`,
    }}
  >
    GYM
  </div>
);

const Headphones: React.FC<{ head: { x: number; y: number }; r: number }> = ({ head, r }) => (
  <g filter="url(#g3s)">
    <path d={`M ${head.x - r * 1.05} ${head.y + 4} A ${r * 1.08} ${r * 1.15} 0 0 1 ${head.x + r * 1.05} ${head.y + 4}`} stroke={YELLOW} strokeWidth={r * 0.2} fill="none" />
    <rect x={head.x - r * 1.28} y={head.y - r * 0.2} width={r * 0.42} height={r * 0.72} rx={r * 0.15} fill={YELLOW} />
    <rect x={head.x + r * 0.86} y={head.y - r * 0.2} width={r * 0.42} height={r * 0.72} rx={r * 0.15} fill={YELLOW} />
  </g>
);

const Main: React.FC = () => {
  const frame = useCurrentFrame();
  const imagined = frame >= T_STARE0 && frame < T_HOME;
  const outside = frame < T_STARE0 || (frame >= T_HOME && frame < T_WALK);
  const real = frame >= T_WALK;
  const tint = imagined ? "#ff8f8f" : undefined;

  /* ---------- camera ---------- */
  const cam0 = camAt(frame, [
    { f: 0, x: 520, y: 1050, z: 1.14 },
    { f: T_STARE0 - 2, x: 520, y: 1070, z: 1.24, d: 50 },
    { f: T_STARE0, x: 680, y: 1040, z: 1.12, d: 0 },
    { f: T_STARE, x: 660, y: 1030, z: 1.2, d: 6 },
    { f: T_JUDGE, x: G1, y: 1080, z: 1.55, d: 0 },
    { f: T_LAUGH, x: (G2 + G3) / 2, y: 1060, z: 1.3, d: 0 },
    { f: T_HOME, x: 540, y: 960, z: 1, d: 0 },
    { f: T_TWIST, x: 560, y: 1010, z: 1.15, d: 0 },
    { f: T_WALK, x: 560, y: 960, z: 1, d: 0 },
    { f: T_BUSY + 8, x: G1, y: 1050, z: 1.5, d: 6 },
    { f: T_WORRY, x: G2, y: 1050, z: 1.5, d: 6 },
    { f: T_THEM - 2, x: G3 - 40, y: 1050, z: 1.42, d: 6 },
    { f: T_STARTED, x: G3 - 60, y: 1080, z: 1.5, d: 10 },
    { f: T_GO, x: 560, y: 960, z: 1, d: 0 },
    { f: T_SHOW, x: HERO_IN + 120, y: 1060, z: 1.35, d: 0 },
  ]);
  const z = cam0.z * (1 + 0.012 * Math.sin(frame / 40)) + punch(frame, [T_STARE, T_TWIST, T_NOBODY, T_BAR, T_ANY], 0.06);
  const sh = shake(frame, [T_STARE, T_TWIST, T_BAR, T_ANY], 24);
  const sh2 = shake(frame, [T_LIGHT, T_LIFT], 9);
  const cam = { ...cam0, z };

  /* ---------- hero ("you") ---------- */
  const tremble = frame < T_TWIST ? Math.sin(frame * 1.9) * 2.5 : 0;
  let heroX = 330 + tremble;
  let heroPose: Pose = POSE.scared;
  let heroMood: Mood = "scared";
  let heroLook = 0.6;
  if (frame >= T_HOME && frame < T_TWIST) {
    // walk away from the door, slumped
    const t = interpolate(frame, [T_HOME + 6, T_TWIST], [0, 1], clamp);
    heroX = 330 - 300 * t;
    heroPose = walk(POSE.slump, (frame - T_HOME) / 3.2, frame >= T_HOME + 6 ? 1 : 0);
    heroMood = "sad";
    heroLook = -0.6;
  }
  if (frame >= T_TWIST && frame < T_WALK) {
    heroX = 330;
    heroPose = mixPose(POSE.scared, POSE.stand, p01(frame, T_TWIST + 8, 10));
    heroMood = frame < T_TWIST + 20 ? "shock" : "neutral";
    heroLook = 0.8;
  }
  if (real) {
    const t = interpolate(frame, [T_WALK, T_NOBODY - 4], [0, 1], { ...clamp, easing: Easing.out(Easing.quad) });
    heroX = 20 + (HERO_IN - 20) * t;
    heroPose = t < 1 ? walk(POSE.stand, (frame - T_WALK) / 3, 1) : POSE.stand;
    heroMood = frame < T_UP ? "scared" : frame < T_GO ? "shock" : "determined";
    heroLook = frame < T_LOOKS ? 1 : frame < T_UP ? Math.sin((frame - T_LOOKS) / 3) : 0.4;
  }
  // "go be the beginner": empty bar, press
  const heroLift = frame >= T_GO + 4;
  const pr = frame >= T_SHOW
    ? interpolate(frame, [T_SHOW, T_SHOW + 6, T_ANY - 2, T_ANY + 4], [0, 0.05, 0.05, 1], { ...clamp, easing: Easing.out(Easing.cubic) })
    : 0.5 - 0.5 * Math.cos(((frame - T_GO - 14) / 22) * Math.PI * 2) * (frame > T_GO + 14 ? 1 : -1);
  if (heroLift) heroPose = mixPose(POSE.stand, mixPose(POSE.rack, POSE.press, Math.max(0, Math.min(1, pr))), p01(frame, T_GO + 4, 6));
  const hr = rig(heroX, FLOOR, 1.7, heroPose);

  /* ---------- gym-goers ---------- */
  const stare = imagined && frame >= T_STARE - 2;
  const curl = 0.5 - 0.5 * Math.cos((frame / 16) * Math.PI * 2);
  const g1Pose = stare ? mixPose(POSE.phone, { ...CROSS, n: frame >= T_JUDGE ? -12 : 6 }, p01(frame, T_STARE - 2, 5)) : POSE.phone;
  const g2Pose = stare ? (frame >= T_LAUGH ? POSE.laugh : CROSS) : SELFIE;
  const g3Base = mixPose(POSE.curlDown, POSE.curlUp, curl);
  // flashback: the big guy on day one
  const flash = real ? p01(frame, T_STARTED - 4, 8) * (1 - p01(frame, T_GO - 6, 6)) : 0;
  const g3Pose = stare
    ? frame >= T_LAUGH ? POSE.laugh : CROSS
    : flash > 0.5
      ? mixPose(POSE.rack, POSE.press, 0.3 + 0.2 * Math.sin(frame / 2.2))
      : frame >= T_BEGIN - 6 && real
        ? poseAt(frame, [[0, g3Base], [T_BEGIN - 6, POSE.thumb, 6]])
        : g3Base;
  const gMood = (base: Mood): Mood => (stare ? (frame >= T_LAUGH && frame < T_HOME ? "laugh" : "stare") : base);
  const g3Bulk = 1 - flash;
  const g3S = 1.62 - 0.3 * flash;
  const g1r = rig(G1, FLOOR, 1.5, g1Pose);
  const g2r = rig(G2, FLOOR, 1.5, g2Pose);
  const g3r = rig(G3, FLOOR, g3S, g3Pose, g3Bulk);
  const look = (x: number) => (stare ? Math.max(-1, Math.min(1, (330 - x) / 300)) * 0.2 : 0);

  const people = (
    <>
      <g opacity={1 - 0.75 * flash}>
      <Stick x={G1} y={FLOOR} s={1.5} pose={g1Pose} mood={gMood("focus")} look={look(G1)} color={tint} seed={5} />
      {!stare || frame < T_STARE + 2 ? <Phone x={g1r.rhand.x - 4} y={g1r.rhand.y - 8} s={1.4} face={g1r.head} /> : null}
      <Stick x={G2} y={FLOOR} s={1.5} pose={g2Pose} mood={gMood("smug")} look={look(G2)} color={tint} seed={19} />
      {!stare ? <Phone x={g2r.rhand.x} y={g2r.rhand.y - 14} s={1.3} /> : null}
      </g>
      <Stick x={G3} y={FLOOR} s={g3S} pose={g3Pose} mood={gMood(flash > 0.5 ? "scared" : frame >= T_BEGIN && real ? "happy" : "focus")} look={look(G3)} bulk={g3Bulk} color={tint} seed={29} />
      {!stare && flash <= 0.5 && !(frame >= T_BEGIN - 6 && real) ? <Dumbbell x={g3r.rhand.x} y={g3r.rhand.y} s={1.6} rot={90} /> : null}
      {flash > 0.5 ? <Barbell x={(g3r.lh.x + g3r.rhand.x) / 2} y={(g3r.lh.y + g3r.rhand.y) / 2} s={1.1} plates={0} half={140} /> : null}
      {!stare && flash <= 0.5 ? <Headphones head={g3r.head} r={g3r.hr} /> : null}
    </>
  );

  const hero = (
    <>
      <Stick x={heroX} y={FLOOR} s={1.7} pose={heroPose} mood={heroMood} look={heroLook} seed={3} />
      {heroLift ? <Barbell x={(hr.lh.x + hr.rhand.x) / 2} y={(hr.lh.y + hr.rhand.y) / 2} s={1.05} plates={0} half={150} /> : null}
    </>
  );
  // ghost trail on "again": he has walked away before
  const ghosts = frame >= T_AGAIN - 2 && frame < T_TWIST ? [1, 2, 3] : [];
  const doorOpen = frame < T_STARE0 ? p01(frame, T_STARE0 - 8, 8) : frame >= T_TWIST + 6 && frame < T_WALK ? p01(frame, T_TWIST + 10, 10) : 0;
  const doorLight = frame >= T_TWIST + 6 && frame < T_WALK ? p01(frame, T_TWIST + 10, 12) : 0;
  const redVig = imagined ? 0.55 + 0.25 * Math.sin(frame / 4) : 0;

  return (
    <VideoShell data={DATA} bed="" withMusic={false}>
      <Invert3 at={[T_TWIST]} dur={5}>
        <Backdrop3 cy={1060} />
        <BgWord
          y={990}
          keys={[
            [0, "GYM"],
            [T_STARE0, "STARE"],
            [T_JUDGE, "JUDGE"],
            [T_LAUGH, "LOL"],
            [T_HOME, "HOME"],
            [T_TWIST, "REALITY"],
            [T_NOBODY, "NOBODY"],
            [T_BUSY, ""],
            [T_STARTED, "DAY 1"],
            [T_GO, "BEGIN"],
            [T_SHOW, ""],
          ]}
          size={T_TWIST <= frame && frame < T_NOBODY ? 220 : 300}
        />
        <World cam={cam} off={{ x: sh.x + sh2.x, y: sh.y + sh2.y }}>
          <Svg>
            {outside ? <Door x={720} open={doorOpen} light={doorLight} /> : null}
            {real ? <Spot x={G3} floor={FLOOR} w={190} on={flash > 0 ? 1 : 0.35} color={flash > 0 ? "yellow" : "white"} /> : null}
            {real && frame >= T_SHOW ? <Spot x={hr.hip.x} floor={FLOOR} w={190} color="yellow" /> : null}
            <Floor y={FLOOR} />
            <Reflect y={FLOOR} id="rfst">
              {imagined || real ? people : null}
              {!imagined ? hero : null}
            </Reflect>
            {imagined || real ? <g opacity={real && frame >= T_SHOW ? 0.25 : 1}>{people}</g> : null}
            {ghosts.map((g) => (
              <Stick key={g} x={heroX + g * 120} y={FLOOR} s={1.7} pose={walk(POSE.slump, g * 1.3, 1)} mood="sad" opacity={0.28 - g * 0.07} glow={false} />
            ))}
            {!imagined ? hero : null}
          </Svg>

          {outside ? <GymSign x={720} flicker={frame % 47 === 20 || frame % 47 === 22 ? 0.4 : 1} /> : null}
          {/* act 1: the fear */}
          <Tag text="YOU" x={330} y={1500} at={-10} until={T_STARE0} size={34} color={YELLOW} solid />
          <Bubble3 text="they'll all look at me" x={480} y={905} at={-10} until={T_STARE0 - 4} size={36} think tail="left" />
          <Bubble3 text="what is that form" x={G1 + 40} y={1000} at={T_FORM - 3} until={T_LAUGH} size={34} color="#ffb3b3" />
          <Bubble3 text="haha" x={G2 - 10} y={1010} at={T_LIGHT - 2} until={T_HOME} size={34} color="#ffb3b3" tail="right" />
          <Bubble3 text="empty bar lol" x={G3 - 20} y={910} at={T_LIFT - 2} until={T_HOME} size={34} color="#ffb3b3" tail="right" />
          <Tag text="AGAIN" x={330} y={1500} at={T_AGAIN - 2} until={T_TWIST} size={32} color={RED} />
          {/* act 2: reality */}
          <Tag text="YOU" x={HERO_IN} y={870} at={T_WALK + 6} until={T_BUSY} size={30} color={YELLOW} solid />
          <Tag text="SCROLLING" x={G1} y={1500} at={T_NOBODY + 2} until={T_EVEN} size={26} />
          <Tag text="SELFIE" x={G2} y={1500} at={T_LOOKS} until={T_EVEN} size={26} />
          <Tag text="OWN SET" x={G3} y={1500} at={T_UP} until={T_EVEN} size={26} />
          <Bubble3 text="do i look small?" x={G1 + 20} y={930} at={T_BUSY + 8} until={T_WORRY} size={34} think />
          <Bubble3 text="are my arms growing?" x={G2} y={900} at={T_WORRY} until={T_THEM - 2} size={34} think />
          <Bubble3 text="is my form ok?" x={G3 - 60} y={850} at={T_THEM - 2} until={T_STARTED - 4} size={34} think />
          <Tag text="DAY 1" x={G3 - 60} y={870} at={T_STARTED} until={T_GO} size={34} color={YELLOW} solid />
          <Tag text="EMPTY BAR" x={G3 - 60} y={1500} at={T_EMPTY} until={T_GO} size={34} />
          <Bubble3 text="respect" x={G3 - 40} y={900} at={T_BEGIN} until={T_SHOW} size={36} color={YELLOW} tail="right" />
        </World>
        <AbsoluteFill
          style={{
            pointerEvents: "none",
            opacity: redVig,
            background: "radial-gradient(ellipse at 50% 55%, rgba(255,40,40,0) 40%, rgba(255,40,40,0.45) 100%)",
          }}
        />
        <Captions3 data={DATA} y={420} red={["STARE", "JUDGE", "LAUGH"]} />
        <Flash3 at={T_TWIST} peak={0.8} />
        <Flash3 at={T_BAR} peak={0.45} color={YELLOW} />
        <Flash3 at={T_ANY} peak={0.55} />
        <Flash3 at={T_STARE0} peak={0.3} color={RED} />
        <Finish />
      </Invert3>

      <Voice data={DATA} scene="main" />
      {chunkStarts(DATA).map((f, i) => (
        <Sfx key={`c${i}`} at={Math.max(0, f)} src="tick.wav" volume={0.1} />
      ))}
      <Sfx at={0} src="heartbeat.wav" volume={0.45} />
      <Sfx at={26} src="heartbeat.wav" volume={0.5} />
      <Sfx at={T_STARE0 - 8} src="whoosh.wav" volume={0.3} />
      <Sfx at={T_STARE0} src="sub.wav" volume={0.32} />
      {[T_STARE0 + 6, T_STARE0 + 30].map((f) => (
        <Sfx key={f} at={f} src="heartbeat.wav" volume={0.55} />
      ))}
      <Sfx at={T_STARE - 2} src="slam.wav" volume={0.26} />
      <Sfx at={T_JUDGE} src="swish.wav" volume={0.3} />
      <Sfx at={T_FORM - 3} src="pop.wav" volume={0.35} />
      <Sfx at={T_LAUGH} src="swish.wav" volume={0.3} />
      <Sfx at={T_LIGHT - 2} src="pop.wav" volume={0.35} />
      <Sfx at={T_LIFT - 2} src="pop.wav" volume={0.35} />
      <Sfx at={T_HOME} src="drop.wav" volume={0.35} />
      <Sfx at={T_AGAIN - 2} src="click.wav" volume={0.35} />
      <Sfx at={T_TWIST - 46} src="riser.wav" volume={0.28} />
      <Sfx at={T_TWIST} src="slam.wav" volume={0.4} />
      <Sfx at={T_TWIST} src="impact.wav" volume={0.16} />
      <Sfx at={T_TWIST + 10} src="whoosh.wav" volume={0.3} />
      <Sfx at={T_WALK} src="sub.wav" volume={0.3} />
      {[T_NOBODY + 2, T_LOOKS, T_UP].map((f) => (
        <Sfx key={f} at={f} src="click.wav" volume={0.35} />
      ))}
      <Sfx at={T_BUSY - 12} src="whoosh.wav" volume={0.3} />
      <Sfx at={T_EVEN - 18} src="whoosh.wav" volume={0.32} />
      {[T_BUSY + 8, T_WORRY, T_THEM - 2].map((f) => (
        <Sfx key={f} at={f} src="swish.wav" volume={0.26} />
      ))}
      {[T_BUSY + 10, T_WORRY + 2, T_THEM].map((f) => (
        <Sfx key={`p${f}`} at={f} src="pop.wav" volume={0.3} />
      ))}
      <Sfx at={T_STARTED - 6} src="whoosh.wav" volume={0.3} />
      <Sfx at={T_STARTED} src="click.wav" volume={0.35} />
      <Sfx at={T_BAR - 40} src="riser.wav" volume={0.22} />
      <Sfx at={T_BAR} src="slam.wav" volume={0.32} />
      <Sfx at={T_GO} src="sub.wav" volume={0.28} />
      <Sfx at={T_BEGIN} src="pop.wav" volume={0.35} />
      <Sfx at={T_SHOW - 10} src="swish.wav" volume={0.3} />
      <Sfx at={T_SHOW} src="sub.wav" volume={0.28} />
      <Sfx at={T_ANY} src="slam.wav" volume={0.36} />
    </VideoShell>
  );
};

export const StareVideo: React.FC = () => <Main />;
export const STARE_DURATION = DATA.totalFrames;
