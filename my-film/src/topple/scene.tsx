import { CameraRig, Cam, Exposure, Sun } from "../core/rig";
import { DustPuff } from "../hop/props";
import { Actor } from "../kit/actor";
import { V3, cam as kcam, easeIn, easeOut, lerp, lerpV, smooth, win } from "../kit";
import { Air, Land, Town } from "../kit/land";
import { ANG, BACK, BLESS, CHOO, UP, DARK, DUR, DUST, HIT, LAST, N, TW, TWX, X, YOU, angles, front, hOf } from "./timeline";
import { ClockTower, Dominoes, Droplets, Garden, Path, Pea, ROOF, Skyscraper, TOWN } from "./world";

const P = 0.78;
const SUN: V3 = [-0.62, 0.52, 0.55];
const HAZE = "#ffe3c4";
const ZEN = "#2b6fd0";
const mix = (a: Cam, b: Cam, k: number): Cam => ({ ...a, pos: lerpV(a.pos, b.pos, k), look: lerpV(a.look, b.look, k), fov: lerp(a.fov, b.fov, k) });

const Env: React.FC<{ t: number; target: V3; size: number; dist: number; den?: number; children?: React.ReactNode }> = ({ t, target, size, dist, den = 0.00012, children }) => (
  <>
    <Air sun={SUN} zenith={ZEN} horizon={HAZE} glow="#ffc476" cloud={0.95} t={t} env={0.6} />
    <hemisphereLight args={["#dfe9ff", "#8a7a4f", 0.75]} />
    <Sun target={target} dir={SUN} size={size} dist={dist} color="#ffe2b0" intensity={3.7} />
    <directionalLight position={[3, 1.4, -4]} intensity={0.9} color="#ff9d5c" />
    <group position={[0, -0.03, 0]}>
      <Land haze={HAZE} density={den} town={1950} />
    </group>
    {children}
  </>
);
/** Pip building up to it: ah... ah... CHOO */
const sneeze = (t: number) => {
  const build = Math.max(0, Math.min(1, t / CHOO));
  const hitch = Math.max(Math.exp(-(((t - 0.75) / 0.22) ** 2)), Math.exp(-(((t - 1.65) / 0.22) ** 2)) * 1.15, smooth(win(t, 2.35, CHOO - 0.1)) * 1.5 * (t < CHOO ? 1 : 0));
  const blow = t >= CHOO ? Math.exp(-(t - CHOO) * 3.2) : 0;
  return { pitch: -0.3 * hitch + 0.62 * blow, mouth: Math.min(1, 0.15 + 0.75 * hitch + blow), blink: Math.min(1, 0.25 * build + 0.55 * hitch + blow), squash: 1 + 0.09 * hitch - 0.2 * blow, build };
};
const PIP_AT: V3 = [-2.1, 0, -4.85];

const Micro: React.FC<{ t: number }> = ({ t }) => {
  const s = sneeze(t);
  return (
    <Env t={t} target={[-1, 0.2, -2.4]} size={4.2} dist={40}>
      <Path />
      <Garden />
      <Town list={TOWN} haze={HAZE} density={0.00012} />
      <Pea position={[-0.0085, 0.004, 0.0035]} />
      <Dominoes t={t} from={1} to={18} dust={false} />
      <Actor t={t} a={{ who: "pip", at: PIP_AT, spin: 0.45, scale: P, pose: { pitch: s.pitch, mouth: s.mouth, blink: s.blink, squash: s.squash, armsUp: 0.15 + 0.2 * s.build, lookX: 0.1, lookY: -0.5, flutter: t > CHOO ? 1 : 0, phase: t * 50, fear: t < CHOO ? 0.55 * s.build : 0 } }} />
      <Droplets a={t - CHOO} from={[PIP_AT[0] + 0.12, 0.55, PIP_AT[2] + 0.3]} to={[0.0, 0.015, 0.1]} />
    </Env>
  );
};

const chase = (t: number): Cam => {
  const n = front(t);
  const i = Math.min(N - 1, Math.floor(n));
  const f = n - i;
  const H = hOf(n);
  const x = lerp(X[i], X[i + 1], (Math.pow(1.5, f) - 1) / 0.5);
  // drift round the chain so no two seconds share an angle
  const az = lerp(-0.5, 0.05, smooth(win(n, 2, 11))) + lerp(0, -0.45, smooth(win(n, 13, 22)));
  const D = lerp(3.9, 4.6, smooth(win(n, 8, 20)));
  const y = lerp(0.62, 0.42, smooth(win(n, 6, 16)));
  const near = { near: H * 0.08, far: 60000 };
  // 1: down the line, they fall towards you. 2: from above, ahead of the wave. 4: at the foot of the next one, looking up
  if (t >= ANG[0] && t < ANG[1]) { const k = win(t, ANG[0], ANG[1]); return { ...kcam([x + H * lerp(5.4, 4.6, k), H * lerp(0.5, 0.75, k), H * lerp(3.6, 3.0, k)], [x + H * 0.35, H * 0.72, 0], 46), ...near }; }
  if (t >= ANG[1] && t < ANG[2]) { const k = win(t, ANG[1], ANG[2]); return { ...kcam([x - H * lerp(2.6, 2.2, k), H * lerp(2.5, 1.9, k), H * lerp(3.0, 3.6, k)], [x + H * 1.2, H * 0.6, 0], 46), ...near }; }
  if (t >= ANG[3]) { const k = win(t, ANG[3], DARK); return { ...kcam([x + H * lerp(4.9, 4.2, k), H * lerp(0.2, 0.32, k), H * lerp(3.3, 2.7, k)], [x + H * 0.75, H * 0.95, 0], 50), ...near }; }
  return { ...kcam([x + H * (0.35 + D * Math.sin(az)), H * y + 0.0015, H * D * Math.cos(az)], [x + H * 0.36, H * 0.84, 0], 44), near: H * 0.08, far: 60000 };
};

const Chase: React.FC<{ t: number }> = ({ t }) => {
  const n = front(t);
  const H = hOf(n);
  const i = Math.floor(n);
  const x = X[Math.min(N, i)];
  const jump = win(t, YOU + 0.55, YOU + 1.05);
  const pipX = X[16] + 0.9;
  return (
    <Env t={t} target={[x + H, H * 0.6, 0]} size={H * 5} dist={H * 26 + 30} den={n > 22 ? 0.00022 : 0.00012}>
      <Path />
      <Garden />
      <Town list={TOWN} haze={HAZE} density={n > 22 ? 0.00022 : 0.00012} />
      <Dominoes t={t} from={i - 9} to={i + 6} />
      {n < 7 && <Pea position={[-0.0085, 0.004, 0.0035]} />}
      {n > 11 && n < 20 && (
        <Actor t={t} a={{ who: "pip", at: [pipX + 0.5 * jump, 0, 1.5 + 0.9 * jump], spin: lerp(-0.75, 0.1, jump), scale: P, lift: 1.1 * jump * (1 - jump), pose: { fear: 0.9, mouth: 0.8, armsUp: 0.4 + 0.6 * jump, flail: 0.8, phase: t * 26, lookX: -0.6, lookY: 0.8, pitch: -0.12 } }} />
      )}
      {n > 21 && <ClockTower position={[X[26] + 82, 0, 95]} rotation={-0.35} />}
      {n > 25 && <Skyscraper t={t} />}
    </Env>
  );
};

/* Lemon on the skyscraper roof, and the biggest domino in the world behind him */
const Roof: React.FC<{ t: number }> = ({ t }) => {
  const dark = smooth(win(t, DARK + 0.1, DARK + 0.55));
  const turn = smooth(win(t, DARK + 0.75, DARK + 1.05));
  return (
    <Env t={t} target={[TWX, ROOF, 0]} size={14} dist={1200} den={0.00022}>
      <Town list={TOWN} haze={HAZE} density={0.00022} shadow={false} />
      <Dominoes t={t} from={26} to={29} />
      <Skyscraper t={DARK}>
        <group position={[-20, ROOF - 7, 0]}>
          <group position={[0, 0.02, 0]} rotation={[0, Math.PI / 2, 0]}>
            {/* deckchair */}
            {[-0.45, 0.45].map((x) => (
              <mesh key={x} position={[x, 0.3, -0.1]} rotation={[-0.95, 0, 0]} castShadow>
                <boxGeometry args={[0.05, 1.35, 0.05]} />
                <meshStandardMaterial color="#8a5a34" />
              </mesh>
            ))}
            {[-0.34, -0.17, 0, 0.17, 0.34].map((x, i) => (
              <mesh key={x} position={[x, 0.34, -0.06]} rotation={[-0.95, 0, 0]} castShadow receiveShadow>
                <boxGeometry args={[0.17, 1.25, 0.02]} />
                <meshStandardMaterial color={i % 2 ? "#ffffff" : "#ff4a5a"} />
              </mesh>
            ))}
            <Actor t={t} a={{ who: "lemon", at: [0, 0.12, 0.02], spin: 0.5 * turn, scale: P * 0.95, pose: { pitch: lerp(-0.42, -0.1, turn), tuck: 0.8, mouth: t > DARK + 0.15 && t < LAST ? 0.35 + 0.35 * Math.abs(Math.sin(t * 15)) : 0.4, lookX: 0.9 * turn, lookY: 0.4 * dark, spread: 0.3 * (1 - dark), fear: 0.45 * turn } }} />
          </group>
        </group>
      </Skyscraper>
      <pointLight position={[TWX - 14, ROOF + 1, 3]} intensity={lerp(60, 14, dark)} distance={30} color="#fff0d8" />
    </Env>
  );
};

const Fall: React.FC<{ t: number }> = ({ t }) => {
  const a = t - HIT;
  const th = angles(t)[N + 1];
  const fly = Math.max(0, a);
  return (
    <Env t={t} target={[TWX - 120, 150, 0]} size={520} dist={2400} den={0.00016}>
      <Town list={TOWN} haze={HAZE} density={0.00016} />
      <Dominoes t={t} from={22} to={29} />
      <Skyscraper t={t} />
      <ClockTower position={[X[26] + 82, 0, 95]} rotation={-0.35} />
      {a > 0 && (
        <>
          <group position={[TWX - TW.th / 2 - 12, 330 - 40 * th, 0]}>
            <DustPuff k={win(a, 0, 1.6)} count={26} spread={120} size={85} lift={50} color="#f1dfc4" opacity={0.95} seed={5} />
          </group>
          <group position={[TWX + 20, 0, 40]}>
            <DustPuff k={win(a, 0.25, 2.4)} count={30} spread={260} size={150} lift={60} color="#e8d5b8" opacity={0.95} seed={9} />
          </group>
          <Actor t={t} a={{ who: "lemon", at: [TWX - 10 - 120 * fly, 330 + 90 * fly - 160 * fly * fly, 40 + 560 * fly], spin: 0.2, scale: 38, pose: { fear: 1, mouth: 1, spread: 1, flail: 1, pedal: 1, phase: t * 30, pitch: -fly * 3.4 } }} />
        </>
      )}
    </Env>
  );
};

const Dust: React.FC<{ t: number }> = ({ t }) => {
  const a = t - DUST;
  const again = smooth(win(t, BLESS + 0.85, DUR));
  const land = Math.exp(-Math.max(0, a - 0.12) * 7) * (a > 0.12 ? 1 : 0);
  const talk = t > BLESS && t < BLESS + 0.85 ? 0.35 + 0.4 * Math.abs(Math.sin(t * 14)) : 0.15;
  return (
    <Env t={t} target={[0, 0.3, -0.6]} size={6} dist={60} den={0.012}>
      <Path />
      <Garden />
      <Dominoes t={t} from={8} to={19} dust={false} />
      <Actor t={t} a={{ who: "pip", at: [-0.42, 0, -0.9], spin: 0.35, scale: P, pose: { mouth: 0.15 + 0.7 * again, blink: 0.3 + 0.4 * again, pitch: -0.28 * again, squash: 1 + 0.08 * again, armsUp: 0.15, lookX: 0.6 * (1 - again), fear: 0.5 * again }, fx: { bodyColor: "#b9a48c" } }} />
      <Actor t={t} a={{ who: "lemon", at: [0.5, 0, -0.72], spin: -0.45, scale: P * 0.95, lift: 3 * Math.max(0, 0.12 - a) * 8, pose: { squash: 1 - 0.4 * land, mouth: talk, blink: 0.45, lookX: -0.8, tilt: 0.06 }, fx: { bodyColor: "#c9bf9a" } }} />
      <group position={[0.5, 0, -0.7]}>
        <DustPuff k={win(a, 0.1, 1.3)} count={18} spread={1.1} size={0.7} lift={0.4} color="#e8d9bf" opacity={0.9} seed={4} />
      </group>
      <group position={[0, 0, -3]}>
        <DustPuff k={0.18 + 0.4 * win(a, 0, 1.9)} count={20} spread={4} size={2.6} lift={1.4} color="#e8d9bf" opacity={0.75} seed={12} />
      </group>
    </Env>
  );
};

export const ToppleScene: React.FC<{ t: number }> = ({ t }) => {
  let c: Cam;
  let shake: V3 = [0, 0, 0];
  let body: React.ReactNode;
  let expo = 0.92;
  const m0: Cam = { ...kcam([0.0155, 0.0065, 0.0385], [0.0006, 0.0056, 0], 42), near: 0.004, far: 9000 };
  const m1: Cam = { ...kcam([0.0125, 0.0056, 0.031], [0.0003, 0.005, 0], 42), near: 0.004, far: 9000 };
  if (t < CHOO + 0.12) {
    c = mix(m0, m1, smooth(win(t, 0, CHOO)));
    if (t >= UP && t < BACK) {
      // nose to nose with the problem
      const k = win(t, UP, BACK);
      c = { ...kcam([PIP_AT[0] + lerp(1.05, 0.85, k), 0.62, PIP_AT[2] + lerp(1.95, 1.5, k)], [PIP_AT[0] + 0.02, lerp(0.72, 0.7, k), PIP_AT[2]], 42), near: 0.05, far: 9000 };
    }
    if (t > CHOO) shake = [0.0006 * Math.sin(t * 80), 0.0006 * Math.cos(t * 71), 0];
    body = <Micro t={t} />;
  } else if (t < DARK) {
    const k = smooth(win(t, CHOO + 0.12, CHOO + 0.85));
    c = k < 1 ? { ...mix(m1, chase(t), k), near: 0.004, far: 9000 } : chase(t);
    const H = hOf(front(t));
    const beat = front(t) % 1;
    if (front(t) > 9) shake = [H * 0.012 * Math.sin(t * 70) * Math.exp(-beat * 6), H * 0.014 * Math.cos(t * 63) * Math.exp(-beat * 6), 0];
    body = t < CHOO + 0.6 ? <Micro t={t} /> : <Chase t={t} />;
  } else if (t < LAST) {
    const k = win(t, DARK, LAST);
    const b: V3 = [TWX - 20, ROOF - 7, 0];
    c = { ...kcam([b[0] + 3.7 - 0.5 * k, b[1] + 0.35, b[2] + 1.1], [b[0], b[1] + 1.0 + 0.35 * k, b[2] + 0.05], 48), near: 0.1, far: 60000 };
    expo = lerp(0.98, 0.78, smooth(win(t, DARK + 0.1, DARK + 0.55)));
    body = <Roof t={t} />;
  } else if (t < DUST) {
    const k = win(t, LAST, HIT);
    const a = Math.max(0, t - HIT);
    c = { ...kcam([TWX + lerp(-60, -30, k), lerp(26, 60, k), lerp(900, 820, k) + 60 * easeOut(a)], [TWX - 150 + 50 * easeIn(k) + 110 * easeOut(a), 235 - 30 * a, 0], 44), near: 4, far: 60000 };
    if (a > 0) shake = [16 * Math.sin(t * 66) * Math.exp(-a * 2.6), 16 * Math.cos(t * 59) * Math.exp(-a * 2.6), 0];
    body = <Fall t={t} />;
  } else {
    const k = smooth(win(t, DUST, DUR));
    c = kcam(lerpV([0.14, 0.55, 3.0], [0.05, 0.45, 2.6], k), [0.06, 0.55, -0.8], 42);
    if (t < DUST + 0.4) shake = [0.02 * Math.sin(t * 60) * Math.exp(-(t - DUST) * 6), 0.02 * Math.cos(t * 53) * Math.exp(-(t - DUST) * 6), 0];
    body = <Dust t={t} />;
  }
  return (
    <>
      <CameraRig c={c} shake={shake} />
      <Exposure value={expo} />
      {body}
    </>
  );
};
