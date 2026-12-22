import { CameraRig, Cam, Exposure, Sun } from "../core/rig";
import { Earth, Stars } from "../hop/props";
import { Actor } from "../kit/actor";
import { V3, cam as kcam, clamp01, easeIn, easeOut, lerp, lerpV, smooth, win } from "../kit";
import { Drop, Sea, SeaSky, Spray, crown } from "../kit/sea";
import { DROP, DUR, ELBOW, END, HAIR, HATE, HIT, KM, LET_GO, LOOP, LOVE, SPACE, THIS, WIDE, YOU, ZOOM } from "./timeline";
import { City, FILM, FlyingPeople, HAIR_D, Hair, HumanBall, LEM_AT, Latecomers, R, Raft, SPLASH_G, T, Tower } from "./world";

export const cam = (p: V3, l: V3, f = 50, near = 1): Cam => ({ ...kcam(p, l, f), near, far: 60000 });
const mixCam = (a: Cam, b: Cam, k: number): Cam => ({ ...a, pos: lerpV(a.pos, b.pos, k), look: lerpV(a.look, b.look, k), fov: lerp(a.fov, b.fov, k) });
const shakeV = (t: number, a: number): V3 => [a * Math.sin(t * 61), a * Math.sin(t * 47 + 1), 0];
const P = 0.78;

const SUN: V3 = [-0.72, 0.3, -0.62];
const KEY: V3 = [-0.75, 0.62, 0.72];
const ZEN = "#2a70cc";
const HOR = "#ffdfb8";
const BY = 455; // the ball sits a little into the ground
const W0 = cam([60, 250, 2020], [0, 395, 0], 50, 20); // frame 0
const W1 = cam([20, 300, 1830], [0, 420, 0], 50, 20);
const KMC = cam([100, 330, 2680], [100, 400, 0], 50, 20);

const World: React.FC<{ t: number; children?: React.ReactNode; target: V3; size: number; dist: number; day?: boolean }> = ({ t, children, target, size, dist, day }) => (
  <>
    <SeaSky t={t} sun={SUN} zenith={day ? "#0f5fc4" : ZEN} horizon={day ? "#a9d8f2" : HOR} glow={day ? "#fff0c8" : "#ffb066"} env={0.5} />
    <hemisphereLight args={["#dbe6ff", "#8a5a3a", 0.7]} />
    <Sun target={target} dir={KEY} size={size} dist={dist} color="#ffdcae" intensity={3.3} />
    <directionalLight position={[3, 1.5, -4]} intensity={1.1} color="#ff9d5c" />
    {children}
  </>
);
const BigSea: React.FC<{ t: number } & Partial<React.ComponentProps<typeof Sea>>> = ({ t, ...o }) => <Sea t={t} sun={SUN} amp={3} len={42} haze={0.00016} horizon={HOR} zenith={ZEN} deep="#0a2f52" shallow="#1b8a9c" scale={30000} {...o} />;

/* ---------------- shots 1-3: the ball over the city ---------------- */
const ballShot = (t: number) => {
  const back = t >= KM;
  const wide = back ? KMC : mixCam(W0, W1, smooth(win(t, 0, ZOOM)));
  const n = T;
  const spot: V3 = [n.x * R, BY + n.y * R, n.z * R];
  // exponential dolly: the picture always magnifies at the same rate
  const k = back ? 1 - smooth(win(t, KM, WIDE + 0.1)) : smooth(win(t, ZOOM, YOU));
  const dw = Math.hypot(wide.pos[0] - spot[0], wide.pos[1] - spot[1], wide.pos[2] - spot[2]);
  const near = 2.75 - 0.5 * smooth(win(t, YOU, KM));
  const d = Math.exp(lerp(Math.log(dw), Math.log(near), k));
  const dir = lerpV([(wide.pos[0] - spot[0]) / dw, (wide.pos[1] - spot[1]) / dw, (wide.pos[2] - spot[2]) / dw], [n.x, n.y, n.z], smooth(k * 1.6));
  // slide the aim from the ball's middle to the spot, in proportion to what is on screen
  const aim = clamp01((d - near) / (dw - near));
  const off: V3 = [0.22 * k, 0.02 * k, 0];
  const pos: V3 = [spot[0] + dir[0] * d + off[0], spot[1] + dir[1] * d + off[1], spot[2] + dir[2] * d];
  const look = lerpV([spot[0] + off[0], spot[1] + off[1], spot[2]], wide.look, aim);
  return { c: { ...cam(pos, look, 50), near: Math.max(0.1, d * 0.06) }, d };
};
const BallShots: React.FC<{ t: number; tt: number; d: number }> = ({ t, tt, d }) => {
  const close = d < 60;
  const spot: V3 = [T.x * R, BY + T.y * R, T.z * R];
  const jab = smooth(win(t, ELBOW - 0.25, ELBOW - 0.05));
  const talk = t > ELBOW && t < ELBOW + 1.65 ? 0.35 + 0.35 * Math.abs(Math.sin(t * 17)) : 0.1;
  const wr = (0.05 + 0.07 * jab) * Math.sin(t * 9);
  return (
    <World t={t} target={close ? spot : [0, 380, 0]} size={close ? 4 : 900} dist={close ? 30 : 2600}>
      {!close && <City />}
      {!close && <BigSea t={t} />}
      <group position={[0, BY, 0]}>
        <HumanBall t={t} d={d}>
          {d < 200 && (
            <>
              <group position={[0, 0, 0.02]} rotation={[0, 0, wr]}>
                <Actor t={t} a={{ who: "pip", at: [0, -0.637, 0], spin: 0, scale: P, pose: { squash: 0.9 + 0.03 * Math.sin(t * 13), spread: 1, fear: t < ELBOW ? 0.7 : 0.2, mouth: t < ELBOW ? 0.8 : 0.25, lookX: 0.9 * jab, lookY: 0.2 * jab, flail: 0.25 * (1 - jab), phase: t * 14 } }} />
              </group>
              <group position={LEM_AT} rotation={[0, -0.12, -0.16 - 0.05 * Math.sin(t * 9)]}>
                <Actor t={t} a={{ who: "lemon", at: [0, -0.6, 0], spin: 0, scale: P * 0.95, pose: { squash: 0.92 - 0.07 * jab * Math.abs(Math.sin(t * 7)), blink: 0.75 * jab, mouth: talk, tuck: 1, clasp: 0, lookX: -0.8 } }} />
              </group>
            </>
          )}
        </HumanBall>
        {!close && tt < 2.2 && <Latecomers t={tt} />}
      </group>
      {!close && t > KM && <Tower position={[640, 0, 120]} rise={easeOut(win(t, WIDE - 0.25, WIDE + 0.3))} />}
    </World>
  );
};

/* ---------------- shot 4-5: over the sea, then the splash ---------------- */
const SPL: Drop[] = [
  ...crown(420, [0, 0, 0], 480, 1080, 420, 22, 0, 0.35, 11),
  ...crown(260, [0, 0, 0], 500, 760, 520, 42, 0, 0.25, 4100),
  ...crown(420, [0, 0, 0], 420, 1500, 250, 9, 0.05, 0.4, 900),
];
const ballY = (t: number) => {
  const h = 1350 + 14 * Math.sin(t * 2.2);
  if (t < LET_GO) return h;
  const k = win(t, LET_GO, HIT);
  return lerp(h, 330, Math.pow(k, 1.9));
};
const Plunge: React.FC<{ t: number }> = ({ t }) => {
  const a = Math.max(0, t - HIT);
  const y = t < HIT ? ballY(t) : 330 - 1150 * a;
  return (
    <World t={t} target={[0, Math.max(300, y), 0]} size={1300} dist={3200} day>
      <BigSea
        t={t}
        zenith="#0f5fc4"
        horizon="#a9d8f2"
        deep="#04386b"
        shallow="#12a3b4"
        shape={{ c: [0, 0], rx: 520, rz: 520, k: 0.55 * smooth(win(t, LET_GO, HIT)) }}
        ring={a > 0 ? { c: [0, 0], r: 480 + 1050 * a, a: 175 * Math.min(1, a * 9) * Math.exp(-a * 1.1), w: 130 } : undefined}
        foam={a > 0 ? { c: [0, 0], r: 700 + 700 * a, k: Math.min(1, a * 8) } : undefined}
      />
      {y > -560 && (
        <group position={[0, y, 0]} rotation={[0, 0.12 * Math.sin(t * 0.8), 0.05 * Math.sin(t * 3)]}>
          <HumanBall t={t * 1.6} d={2000} />
        </group>
      )}
      {a > 0 && <Spray t={a} drops={SPL} g={SPLASH_G} life={2.6} floor={-20} stretch={0.0007} />}
      {a > 0 && <FlyingPeople a={a} />}
    </World>
  );
};

/* ---------------- shot 6: microscopic ---------------- */
const Micro: React.FC<{ t: number }> = ({ t }) => {
  const rise = easeOut(win(t, THIS + 0.1, THIS + 0.6));
  const see = smooth(win(t, HAIR - 0.1, HAIR + 0.7));
  return (
    <>
      <color attach="background" args={["#07131f"]} />
      <SeaSky t={0} sun={[0.3, 0.7, 0.5]} zenith="#16344f" horizon="#0a1a2a" glow="#9fd8ff" env={0.9} cloud={0} />
      <hemisphereLight args={["#cfe8ff", "#24425a", 0.9]} />
      <Sun target={[0, 1, 0]} dir={[0.5, 0.9, 0.7]} size={7} dist={30} color="#fff3e0" intensity={3.2} />
      <pointLight position={[-3, 3, 3]} intensity={26} distance={16} color="#ffb070" />
      <pointLight position={[2.5, 0.7, 4]} intensity={22} distance={14} color="#ffd9b0" />
      {/* the whole ocean: a sheer cut face, and the sliver we added on top */}
      <mesh position={[0, -10, 0]} receiveShadow>
        <boxGeometry args={[60, 20, 5]} />
        <meshPhysicalMaterial color="#0d5c86" roughness={0.12} clearcoat={1} />
      </mesh>
      <mesh position={[0, (FILM * rise) / 2 + 0.001, 0]}>
        <boxGeometry args={[60.02, Math.max(0.0005, FILM * rise), 4.99]} />
        <meshPhysicalMaterial color="#1477a6" roughness={0.1} clearcoat={1} />
      </mesh>
      <mesh position={[0, (FILM * rise) / 2 + 0.001, 2.49]}>
        <boxGeometry args={[60.02, Math.max(0.0005, FILM * rise), 0.04]} />
        <meshStandardMaterial color="#5ff4ff" emissive="#2fe6ff" emissiveIntensity={1.4 + 0.5 * Math.sin(t * 8)} />
      </mesh>
      <group position={[0, lerp(6, 0, easeIn(win(t, HAIR - 0.45, HAIR + 0.05))), 0]}>{t > HAIR - 0.45 && <Hair position={[0, FILM + HAIR_D / 2, -0.75]} />}</group>
      <Actor
        t={t}
        a={{ who: "pip", at: [-0.12, FILM * rise, 1.65], spin: 0.1, scale: P, lift: 0.22 * Math.sin(Math.PI * win(t, HAIR + 0.02, HAIR + 0.32)), pose: { mouth: see > 0.2 ? 0.85 : 0.35, fear: see > 0.2 ? 0.5 : 0, lookY: see > 0.2 ? 0.9 : -0.9, pitch: see > 0.2 ? -0.25 : 0.35, armsUp: see, wave: see, wavePhase: t * 14, liftR: 0 } }}
      />
    </>
  );
};

/* ---------------- shot 7-8: everyone in the water, then up and up ---------------- */
const wave = (t: number) => (x: number, z: number) => 0.07 * Math.sin(x * 1.1 + t * 1.9) + 0.06 * Math.sin(z * 1.4 - t * 1.6 + x * 0.5);
const DAY = { zenith: "#2673c8", horizon: "#b9d9ea" };
const Floating: React.FC<{ t: number; alt: number }> = ({ t, alt }) => {
  const w = wave(t);
  const hop = win(t, HATE - 0.42, HATE);
  const dunk = smooth(win(t, HATE, HATE + 0.14));
  const pipY = w(0, 0) - 0.38 * dunk;
  const plum: V3 = [lerp(1.25, 0.02, hop), lerp(-0.7, 0.42, hop) + 1.7 * hop * (1 - hop) + (pipY + 0.38 * dunk - 0.38 * dunk) * hop, lerp(0.35, 0.02, hop)];
  const hug = smooth(win(t, LOVE + 0.05, LOVE + 0.4)) * (1 - dunk);
  return (
    <>
      <SeaSky t={t} sun={[-0.45, 0.42, -0.8]} {...DAY} env={0.55} />
      <hemisphereLight args={["#dff1ff", "#1d6f86", 0.6]} />
      <Sun target={[0, 0, 0]} dir={[0.4, 0.95, 0.8]} size={Math.min(60, 6 + alt)} dist={90} color="#fff0d8" intensity={3.1} />
      <Sea t={t} sun={[-0.45, 0.42, -0.8]} amp={0.07} len={1.4} haze={0.00004} {...DAY} scale={400000} />
      <Raft t={t} alt={alt} wave={w} />
      {alt < 60 && (
        <>
          <Actor t={t} a={{ who: "pip", at: [0, pipY - 0.52, 0], spin: 0.25 * hug, scale: P, pose: { mouth: dunk ? 0.9 : 0.55, fear: dunk, armsUp: dunk, wave: dunk, wavePhase: t * 24, spread: 0.6 * hug, lookX: 0.5 * hug, tilt: -0.12 * hug, blink: dunk > 0.5 ? 0.5 : 0 } }} />
          <Actor t={t} a={{ who: "lemon", at: [lerp(1.25, 0.76, hug), w(0.8, 0) - 0.48, 0.02], spin: -0.4 * hug, scale: P * 0.95, pose: { mouth: dunk ? 0.8 : 0.6, spread: 0.6 * hug, lookX: dunk ? -0.9 : -0.4, tilt: 0.14 * hug, blink: hug * 0.35 } }} />
          {t > HATE - 0.42 && <Actor t={t} a={{ who: "plum", at: plum, spin: 0, scale: P * 0.92, pose: { tuck: 1, mouth: 0.75, armsUp: 1 - dunk, wave: 1, wavePhase: t * 18, squash: 1 - 0.25 * Math.exp(-Math.max(0, t - HATE) * 9) * dunk } }} />}
          <Spray t={t - HATE} drops={DUNK} life={0.9} floor={-0.05} />
        </>
      )}
    </>
  );
};
const DUNK = crown(130, [0, 0, 0.1], 0.45, 3.6, 1.7, 0.035, 0, 0.1, 77);

const ERAD = 6;
const Space: React.FC<{ t: number }> = ({ t }) => (
  <>
    <color attach="background" args={["#01030a"]} />
    <Stars count={1800} radius={900} />
    <ambientLight intensity={0.12} />
    <directionalLight position={[-4, 3.5, 9]} intensity={3.4} color="#fff4e2" />
    <Earth position={[0, 0, 0]} radius={ERAD} rotation={EARTH_ROT + 0.02 * (t - SPACE)} />
    {/* 8 billion floating people cover about 70 km: this dot is generous */}
    <group position={[0, 0.35, ERAD * 1.0]}>
      {Array.from({ length: 14 }).map((_, i) => (
        <mesh key={i} position={[0.024 * Math.cos(i * 2.4) * Math.sqrt(i / 14), 0.024 * Math.sin(i * 2.4) * Math.sqrt(i / 14), 0.02]}>
          <sphereGeometry args={[0.008, 8, 6]} />
          <meshBasicMaterial color={["#ff7a1a", "#ffd23f", "#7cc943", "#e0304a", "#ff9ab0"][i % 5]} />
        </mesh>
      ))}
    </group>
  </>
);
export const EARTH_ROT = 1.88;
export const spaceCam = (t: number): Cam => {
  const k = win(t, SPACE, LOOP);
  const d = Math.exp(lerp(Math.log(1.6), Math.log(19), easeOut(k)));
  return { ...kcam([0.3, 0.35, ERAD + d], lerpV([0, 0.35, ERAD], [0, 0, 0], smooth(k * 1.1)), 44), near: 0.05, far: 3000 };
};

export const CrowdScene: React.FC<{ t: number }> = ({ t }) => {
  let c: Cam;
  let shake: V3 = [0, 0, 0];
  let body: React.ReactNode;
  let expo = 0.8;
  if (t < DROP || t >= LOOP + 0.1) {
    const tt = t >= LOOP ? t - DUR : t;
    const s = ballShot(Math.max(tt, 0));
    c = s.c;
    if (tt < 0) c = { ...c, pos: [c.pos[0], c.pos[1] - tt * 700, c.pos[2] - tt * 2600] };
    const rush = win(tt, ZOOM, YOU) * (1 - win(tt, YOU, YOU + 0.25));
    shake = shakeV(t, 0.012 * rush * Math.min(s.d, 8) + 0.02 * Math.exp(-Math.max(0, tt - YOU) * 9) * (tt > YOU ? 1 : 0));
    body = <BallShots t={Math.max(tt, 0)} tt={tt} d={s.d} />;
  } else if (t < THIS) {
    const k = smooth(win(t, DROP, HIT));
    const by = t < HIT ? ballY(t) : 330;
    c = cam([lerp(-160, 60, k), lerp(330, 150, k), lerp(2650, 2250, k)], [0, by + lerp(-190, 90, k), 0], 50, 20);
    const a = t - HIT;
    if (a > 0) shake = shakeV(t, 34 * Math.exp(-a * 3.5));
    body = <Plunge t={t} />;
  } else if (t < LOVE) {
    expo = 0.95;
    const near = cam([0.5, 0.45, 5.6], [0.05, 0.36, 1.6], 36, 0.05);
    const mid = cam([0.4, 0.5, 6.0], [-0.05, 0.4, 1.4], 36, 0.05);
    const far = cam([0.9, 1.5, 12.3], [0, 0.85, 0], 40, 0.05);
    c = mixCam(mixCam(near, mid, smooth(win(t, THIS, HAIR - 0.3))), far, smooth(win(t, HAIR - 0.35, HAIR + 0.75)));
    shake = shakeV(t, t > HAIR + 0.05 ? 0.07 * Math.exp(-(t - HAIR - 0.05) * 7) : 0);
    body = <Micro t={t} />;
  } else if (t < SPACE) {
    const k = easeIn(win(t, END, SPACE + 0.05));
    const alt = Math.exp(lerp(Math.log(1.15), Math.log(60000), k ** 0.8));
    const tilt = smooth(clamp01((Math.log(alt) - 0.4) / 2.2));
    c = { ...kcam([0.35, alt, lerp(3.7, alt * 0.35, tilt)], [0.35, lerp(0.42, 0, tilt), 0], 44), near: Math.max(0.05, alt * 0.02), far: 900000 };
    body = <Floating t={t} alt={Math.max(alt, 1.2)} />;
  } else {
    c = spaceCam(t);
    expo = 1;
    body = <Space t={t} />;
  }
  return (
    <>
      <CameraRig c={c} shake={shake} />
      <Exposure value={expo} />
      {body}
    </>
  );
};
export { KMC };
