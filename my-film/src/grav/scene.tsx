import { CameraRig, Cam, Exposure, Sun } from "../core/rig";
import { DustPuff, House, Tree } from "../hop/props";
import { Actor } from "../kit/actor";
import { V3, cam as kcam, clamp01, easeIn, easeOut, hash, lerp, lerpV, smooth, win } from "../kit";
import { Air, Bld, Deck, Land, Town, makeTown } from "../kit/land";
import { PINNED, ANKLE, CARS, CITY, DUR, FACE, HOUSE, OFF, RIP, SKY, SLAM, T0, THIN, airH, beat, sec, squash, zap } from "./timeline";
import { Cracks, Hatch, RIM, SkyLayer, Storm, Trampoline } from "./world";

const P = 0.78;
const SUN: V3 = [-0.5, 0.6, 0.55];
const HAZE = "#cfe6f7";
const ZEN = "#1d6fdc";
const TOWN = makeTown({ r0: 62, r1: 1500, core: [60, -430], tall: 300, seed: 11, keep: (x, z) => !(z > 0 && Math.abs(x) < 170 && z < 700) });

/** every building folds straight down, tallest first */
const fold = (t: number) => (b: Bld) => {
  const s = sec(t);
  const creak = 0.05 * smooth((s - 3) / 4);
  const t0 = CITY + 0.12 + 1.0 * (1 - Math.min(1, b.h / 260)) * (0.75 + 0.25 * b.k) + 0.12 * b.k;
  const k = easeIn(win(t, t0, t0 + 0.55));
  if (t > OFF) return { sy: 1 };
  return { sy: lerp(1 - creak, Math.max(0.03, 2.4 / b.h), k), tx: (b.k - 0.5) * 0.12 * k, tz: (hash(b.k * 99) - 0.5) * 0.12 * k };
};

const World: React.FC<{ t: number; target: V3; size: number; dist: number; space?: number; layer?: number; children?: React.ReactNode; den?: number; house?: boolean }> = ({ t, target, size, dist, space = 0, layer = 0, children, den = 0.00018, house = true }) => {
  const H = airH(t);
  const hk = t > OFF ? 0 : easeIn(win(t, HOUSE, HOUSE + 0.35));
  const lean = t > OFF ? 0 : smooth((sec(t) - 2) / 5);
  const vis = 1 - space;
  return (
    <>
      <Air sun={SUN} zenith={ZEN} horizon={HAZE} cloud={0} t={t} env={lerp(0.6, 0.4, space)} space={space} />
      <hemisphereLight args={["#dcecff", "#7d8a4f", lerp(0.75, 0.5, space)]} />
      <Sun target={target} dir={SUN} size={size} dist={dist} color="#fff0d2" intensity={3.6} />
      <directionalLight position={[3, 1.5, -4]} intensity={0.8} color="#bcd8ff" />
      <Land haze={space > 0.5 ? "#3f86d8" : HAZE} density={lerp(den, 0.00005, space)} town={1550} />
      {vis > 0.02 && <Deck depth y={Math.max(3, (H / 8500) * 1500)} t={t} cover={0.5} size={lerp(420, 1500, clamp01(H / 8500))} opacity={vis * (t > OFF ? 0.9 : 1)} />}
      <Town list={TOWN} haze={HAZE} density={den * vis} at={fold(t)} />
      {house && (
        <group>
          <group scale={[1 + 0.1 * hk, Math.max(0.05, 1 - 0.95 * hk), 1 + 0.1 * hk]} rotation={[0, 0, 0.03 * lean * (1 - hk)]}>
            <House position={[-4.5, 0, -11]} w={8} h={5.4} d={6} wall="#ffd9c2" roof="#8d4a3a" door="#2f6fdb" brick={false} />
          </group>
          <group scale={[1, Math.max(0.05, 1 - 0.95 * easeIn(win(t, HOUSE + 0.12, HOUSE + 0.5)) * (t > OFF ? 0 : 1)), 1]}>
            <House position={[8, 0, -13]} rotation={-0.05} w={7.5} h={5} d={6} wall="#f3e6cf" roof="#5b6370" door="#d8433b" />
          </group>
          {[[-11, -7, 1.3], [2.4, -9, 1.35], [15, -8, 1.2], [-17, -13, 1.5], [22, -14, 1.4]].map(([x, z, s], i) => {
            const k = t > OFF ? 0 : smooth((sec(t) - 2.5 - i * 0.3) / 3.5);
            return (
              <group key={i} position={[x, 0, z]} scale={[1 + 0.35 * k, 1 - 0.86 * k, 1 + 0.35 * k]} rotation={[0, 0, (i % 2 ? 1 : -1) * 0.12 * k]}>
                <Tree position={[0, 0, 0]} s={s} color={["#4f8f3a", "#5d9a3d", "#3f7f35"][i % 3]} />
              </group>
            );
          })}
        </group>
      )}
      {children}
      {layer > 0 && <SkyLayer h={H} t={t} k={layer} />}
    </>
  );
};

/** squash from the ground up, so a fruit turns into a pancake with a face */
const Pancake: React.FC<{ at: V3; k: number; extra?: number; children: React.ReactNode }> = ({ at, k, extra = 0, children }) => {
  const q = Math.max(0.1, k + extra);
  return (
    <group position={at} scale={[1 / Math.pow(q, 0.32), q, 1 / Math.pow(q, 0.32)]}>
      {children}
    </group>
  );
};

/* the last bounce: up, down harder, down hardest */
const bounceY = (t: number) => {
  const arc = (a: number, b: number, h: number) => 4 * h * win(t, a, b) * (1 - win(t, a, b));
  if (t < 0.95) return RIM + 1.95 - 6.9 * (t - 0.22) ** 2 * (t > 0.22 ? 0.52 : 0.6);
  if (t < 1.4) return RIM + 0.1 - 0.42 * Math.sin(Math.PI * win(t, 0.95, 1.4));
  if (t < 2.05) return RIM + 0.1 + arc(1.4, 2.05, 0.5);
  if (t < RIP) return RIM + 0.1 - 0.62 * smooth(win(t, 2.05, RIP));
  return lerp(RIM - 0.52, 0, easeIn(win(t, RIP, SLAM)));
};

const Faces: React.FC<{ t: number; gap?: number; fear?: number; z?: number }> = ({ t, gap = 0.5, fear = 1, z = 0 }) => {
  const q = squash(t);
  const s = sec(t);
  const strain = Math.sin(t * 43) * 0.012 * Math.min(1, s / 4);
  const b = beat(t);
  const z0 = zap(t);
  const lids = clamp01((s - 2.4) / 1.2) * (s < 5.4 ? 0.75 : 0.35);
  return (
    <>
      <Pancake at={[-gap, 0, z]} k={q} extra={strain - 0.05 * b}>
        <Actor t={t} a={{ who: "pip", at: [0, 0, 0], spin: 0.22, scale: P, pose: { fear, mouth: 0.75, spread: 0.55 + 0.2 * b, blink: lids, lookX: 0.5 * Math.sin(t * 1.7), lookY: s > 8 ? 0.8 : -0.2 } }} />
      </Pancake>
      <Pancake at={[gap + 0.03 * z0 * Math.sin(t * 90), 0.05 * z0, z - 0.5]} k={q * 0.94} extra={-strain - 0.05 * b + 0.12 * z0}>
        <Actor t={t} a={{ who: "lemon", at: [0, 0, 0], spin: -0.25, scale: P * 0.95, pose: { fear: fear * 0.9, mouth: 0.6, spread: 0.7, blink: lids * 0.8 * (1 - Math.min(1, z0 * 3)), flutter: z0, phase: t * 60, lookX: -0.4, lookY: s > 8 ? 0.9 : 0.1 } }} />
      </Pancake>
    </>
  );
};

export const GravScene: React.FC<{ t: number }> = ({ t }) => {
  const b = beat(t);
  const sh = (a: number): V3 => [a * b * Math.sin(t * 77), a * b * Math.cos(t * 63) * 1.4, 0];
  let c: Cam;
  let shake: V3 = [0, 0, 0];
  let expo = 0.92;
  let body: React.ReactNode;
  if (t < FACE) {
    // in mid-air, and then very much not
    const y = bounceY(t);
    const hit = t > SLAM ? Math.exp(-(t - SLAM) * 6) : 0;
    const k = smooth(win(t, 0.3, RIP));
    c = { ...kcam(lerpV([0.5, 1.25, 5.2], [0.1, 2.05, 5.0], k), [0, lerp(2.3, 1.35, smooth(win(t, 0.35, 1.1))) - 0.7 * smooth(win(t, RIP - 0.35, SLAM)), 0], 46), far: 9e5 };
    shake = [0.14 * hit * Math.sin(t * 70), 0.18 * hit * Math.cos(t * 58), 0];
    const press = y < RIM + 0.1 ? RIM + 0.1 - y : 0;
    const air = t < 0.95 || (t > 1.42 && t < 2.03);
    const land = t > SLAM;
    const q = land ? squash(t) * (1 - 0.35 * hit) : 1 - 0.35 * Math.min(1, press * 1.6) * (t < RIP ? 1 : 0);
    const fear = smooth(win(t, 1.0, 1.35));
    body = (
      <World t={t} target={[0, 1.2, 0]} size={5.5} dist={60}>
        <Trampoline sag={t < RIP ? 0.02 + press * 1.05 : 0.3} rip={smooth(win(t, RIP, SLAM + 0.1))} />
        <Pancake at={[-0.62, Math.max(0, y), 0.1]} k={q}>
          <Actor t={t} a={{ who: "pip", at: [0, 0, 0], spin: 0.25, scale: P, pose: { armsUp: air ? 1 - 0.4 * fear : 0.2, wave: 0, spread: air ? 0.2 : 0.7, mouth: 0.95, fear, tuck: air ? 0.55 : 0, pedal: air ? 0.7 : 0, flutter: 1, phase: t * 26, lookX: 0.3, lookY: fear > 0.5 ? -0.6 : 0.3 } }} />
        </Pancake>
        <Pancake at={[0.66, Math.max(0, y - (t < 0.95 ? 0.42 * Math.sin(Math.PI * win(t, -0.3, 0.95)) : 0)), -0.1]} k={q * 0.97}>
          <Actor t={t} a={{ who: "lemon", at: [0, 0, 0], spin: -0.3, scale: P * 0.95, pose: { armsUp: air ? 0.9 - 0.4 * fear : 0.1, spread: air ? 0.3 : 0.8, mouth: 0.85, fear: fear * 0.9, tuck: air ? 0.3 : 0, pedal: air ? 0.8 : 0, phase: t * 24 + 9, lookX: -0.3 } }} />
        </Pancake>
        {land && <DustPuff k={win(t, SLAM, SLAM + 0.7)} count={18} spread={2.4} size={0.9} lift={0.5} color="#d9cbb0" opacity={0.9} seed={4} />}
      </World>
    );
  } else if (t < CARS) {
    // nose to nose with it: three, four, five seconds
    const k = win(t, FACE, CARS);
    c = { ...kcam(lerpV([0.3, 0.6, 4.3], [0.05, 0.4, 3.5], k), [0, lerp(0.5, 0.36, k), 0], 44), far: 9e5 };
    shake = sh(0.05);
    body = (
      <World t={t} target={[0, 0.3, 0]} size={4.5} dist={60}>
        <Cracks r={1.3 + 0.45 * Math.floor(sec(t) - 1)} at={[0, 0, 0]} />
        <Faces t={t} />
        {/* apples, coming in like bullets */}
        {Array.from({ length: 16 }).map((_, i) => {
          const at = FACE + 0.15 + i * 0.21;
          const f = win(t, at, at + 0.13);
          if (f <= 0) return null;
          const x = (hash(i * 3) - 0.5) * 4.6;
          const z = -0.9 - 1.8 * hash(i * 5);
          return (
            <group key={i}>
              <mesh position={[x, lerp(4.2, 0.02, f), z]} scale={f < 1 ? [0.1, 0.16, 0.1] : [0.19, 0.03, 0.19]} castShadow>
                <sphereGeometry args={[1, 20, 14]} />
                <meshPhysicalMaterial color="#d8202c" roughness={0.25} clearcoat={0.8} />
              </mesh>
              <group position={[x, 0, z]}>
                <DustPuff k={win(t, at + 0.12, at + 0.5)} count={7} spread={0.5} size={0.26} lift={0.35} color="#b79f7c" opacity={0.9} seed={i} />
              </group>
            </group>
          );
        })}
      </World>
    );
  } else if (t < CITY) {
    // sixteen tonnes of hatchback
    const k = win(t, CARS, CITY);
    const s = sec(t);
    const crush = clamp01(0.12 + 0.3 * smooth((s - 5.5) / 0.2) + 0.28 * smooth((s - 6) / 0.2) + 0.3 * smooth((s - 7) / 0.2));
    c = { ...kcam(lerpV([1.9, 1.0, 7.4], [0.3, 0.85, 6.0], smooth(k)), [lerp(0.25, 0.05, k), 0.72, -0.8], 46), far: 9e5 };
    shake = sh(0.09);
    body = (
      <World t={t} target={[0, 0.5, -1]} size={7} dist={60}>
        <Cracks r={3.4} />
        <Cracks r={3} at={[1.1, 0, -2.4]} seed={9} />
        <Faces t={t} gap={0.58} z={1.1} />
        <Hatch position={[1.15, 0, -2.3]} rotation={-0.35} k={crush} />
        <Hatch position={[-2.6, 0, -3.6]} rotation={0.5} k={clamp01(crush - 0.06)} blue />
        {[6.5, 7, 8].map((q, i) => (
          <group key={q} position={[1.1, 0, -1.9]}>
            <DustPuff k={win(t, q, q + 0.7)} count={14} spread={2.6} size={0.8} lift={0.4} color="#cfc3ae" opacity={0.85} seed={i + 3} />
          </group>
        ))}
      </World>
    );
  } else if (t < SKY) {
    const k = win(t, CITY, SKY);
    c = { ...kcam(lerpV([-60, 70, 330], [-20, 88, 250], smooth(k)), [50, lerp(105, 40, smooth(k)), -430], 46), near: 1, far: 9e5 };
    shake = [2.2 * Math.sin(t * 58) * win(t, CITY + 0.3, CITY + 0.9), 2.2 * Math.cos(t * 49) * win(t, CITY + 0.3, CITY + 0.9), 0];
    body = (
      <World t={t} target={[50, 60, -400]} size={480} dist={1500} den={0.0003} house={false} space={0.5 * smooth(k)}>
        {Array.from({ length: 16 }).map((_, i) => (
          <group key={i} position={[50 + (hash(i * 3) - 0.5) * 620, 0, -430 + (hash(i * 5) - 0.5) * 420]}>
            <DustPuff k={win(t, CITY + 0.45 + 0.7 * hash(i), CITY + 2.4 + 0.7 * hash(i))} count={14} spread={90} size={74} lift={36} color="#cdbfa8" opacity={0.9} seed={i} />
          </group>
        ))}
      </World>
    );
  } else if (t < ANKLE) {
    // the sky slides down past the roof, and there is space above it
    const k = win(t, SKY, ANKLE);
    const H = airH(t);
    const top = Math.max(H, 0.35);
    // the camera rides just above the top of the air
    const cy = 0.72 + 1.12 * H;
    c = { ...kcam([lerp(5.5, 0.6, smooth(k)), cy, lerp(13.5, 4.9, smooth(win(t, SKY + 0.6, ANKLE - 0.2)))], [lerp(-1.6, 0, k), 0.3 + 0.62 * H, lerp(-9, 0, smooth(win(t, SKY + 1.0, ANKLE - 0.2)))], 50), near: 0.1, far: 9e5 };
    if (t >= PINNED) { const q = win(t, PINNED, ANKLE); c = { ...kcam([lerp(-1.7, -0.55, q), lerp(0.95, 0.62, q), lerp(4.1, 2.9, q)], [0, lerp(0.75, 0.32, smooth(q)), 0], 48), near: 0.05, far: 9e5 }; }
    shake = sh(0.05 + 0.02 * Math.min(top, 5));
    expo = 0.95;
    const fall = t > HOUSE + 0.3 ? Math.exp(-(t - HOUSE - 0.3) * 5) : 0;
    shake = [shake[0] + 0.12 * fall * Math.sin(t * 70), shake[1] + 0.16 * fall * Math.cos(t * 61), 0];
    body = (
      <World t={t} target={[0, 2, -5]} size={17} dist={80} space={smooth(win(t, SKY - 0.3, SKY + 0.35)) * 0.5 + 0.5} layer={1}>
        <Cracks r={3.4} />
        <Faces t={t} />
        <Hatch position={[3.6, 0, -4.6]} rotation={-0.35} k={1} />
        {[[-4.5, -9], [8, -11]].map(([x, z], i) => (
          <group key={i} position={[x, 0, z]}>
            <DustPuff k={win(t, HOUSE + 0.25 + 0.12 * i, HOUSE + 1.3)} count={22} spread={6} size={2.2} lift={0.5} color="#e0d2bc" opacity={0.95} seed={i + 6} />
          </group>
        ))}
      </World>
    );
  } else if (t < THIN) {
    // ankle deep in what used to be the sky; then the whole thing lets go
    const a = t - OFF;
    const k = win(t, ANKLE, OFF);
    if (a < 0) {
      c = { ...kcam(lerpV([1.9, 0.8, 4.2], [-0.5, 0.46, 3.2], smooth(k)), [lerp(0, 0.06, k), 0.24, -0.2], 44), far: 9e5 };
      shake = sh(0.03);
    } else {
      const up = 5.2 * a - 2.4 * a * a;
      c = { ...kcam([0.3, 0.55 + 0.3 * a, 3.6 + 1.6 * a], [0, 0.35 + up * 0.8, 0], 50), far: 9e5 };
      shake = [0.05 * Math.exp(-a * 5) * Math.sin(t * 80), 0.05 * Math.exp(-a * 5) * Math.cos(t * 71), 0];
    }
    const y = a > 0 ? Math.max(0, 5.2 * a - 2.4 * a * a) : 0;
    const wob = a > 0 ? 0.35 * Math.exp(-a * 3.2) * Math.sin(a * 26) : 0;
    const back = a > 0 ? smooth(a / 0.3) : 0;
    body = (
      <World t={t} target={[0, 0.3 + y, 0]} size={5} dist={60} space={1 - back} layer={1 - back}>
        <Cracks r={2} />
        {a < 0 ? (
          <>
            <Faces t={t} gap={0.52} />
            <Storm t={t} at={[lerp(1.7, 0.2, smooth(win(t, ANKLE + 0.35, 17.35))) - 1.3 * smooth(win(t, 18.15, OFF + 0.6)), 0.2, 0.42]} zap={zap(t)} />
          </>
        ) : (
          <>
            <group position={[-0.7, y, 0]} scale={[1 - wob * 0.6, 1 + wob, 1 - wob * 0.6]}>
              <Actor t={t} a={{ who: "pip", at: [0, 0, 0], spin: 0.25, scale: P, pose: { armsUp: 1, mouth: 1, tuck: 0.3, pedal: 1, flutter: 1, phase: t * 30, lookY: 0.4 } }} />
            </group>
            <group position={[0.7, y * 0.92, 0]} scale={[1 - wob * 0.6, 1 + wob * 1.2, 1 - wob * 0.6]}>
              <Actor t={t} a={{ who: "lemon", at: [0, 0, 0], spin: -0.25, scale: P * 0.95, pose: { armsUp: 0.9, mouth: 1, tuck: 0.3, pedal: 1, phase: t * 28 } }} />
            </group>
            <DustPuff k={win(a, 0, 0.7)} count={18} spread={2.6} size={0.8} lift={1.2} color="#d9cbb0" opacity={0.85} />
          </>
        )}
      </World>
    );
  } else {
    // Lemon has come back a different shape
    const a = t - THIN;
    const k = win(t, THIN, DUR);
    const wob = 0.14 * Math.exp(-a * 3) * Math.sin(a * 24);
    const talk = t > THIN + 0.15 && t < THIN + 1.25 ? 0.35 + 0.45 * Math.abs(Math.sin(t * 15)) : 0.4;
    const go = easeOut(win(t, DUR - 0.32, DUR));
    c = { ...kcam(lerpV([0.35, 0.85, 4.5], [0.1, 0.95, 4.1], smooth(k)), [0, lerp(0.86, 1.5, go), 0], 44), far: 9e5 };
    body = (
      <World t={0.5} target={[0, 0.8, 0]} size={5} dist={60}>
        <Cracks r={2} />
        <group position={[-0.72, 1.5 * go, 0]}>
          <Pancake at={[0, 0, 0]} k={0.9 + wob * 0.5}>
            <Actor t={t} a={{ who: "pip", at: [0, 0, 0], spin: lerp(0.5, 0.25, go), scale: P, pose: { mouth: 0.5 + 0.4 * go, lookX: 0.9 * (1 - go), lookY: 0.35, armsUp: go, tuck: 0.5 * go, blink: 0 } }} />
          </Pancake>
        </group>
        <group position={[0.62, 0.7 * go, 0]} rotation={[0, 0, 0.05 * Math.sin(t * 5)]} scale={[0.6 - wob * 0.4, 1.85 + wob * 2, 0.6 - wob * 0.4]}>
          <Actor t={t} a={{ who: "lemon", at: [0, 0, 0], spin: -0.2 + 0.35 * Math.sin(a * 3.2), scale: P * 0.95, pose: { mouth: talk, spread: 0.45, lookX: -0.7, blink: 0.2, armsUp: go } }} />
        </group>
      </World>
    );
  }
  void T0;
  return (
    <>
      <CameraRig c={c} shake={shake} />
      <Exposure value={expo} />
      {body}
    </>
  );
};
