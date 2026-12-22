import { CameraRig, Cam, Exposure, Sun } from "../core/rig";
import { Actor } from "../kit/actor";
import { V3, cam as kcam, clamp01, easeIn, easeOut, hash, lerp, lerpV, smooth, win } from "../kit";
import { Drop, Sea, SeaSky, Spray, crown } from "../kit/sea";
import { CHILE, DUR, FACE, FIST, LAND, LAUNCH, NOPE, ONLY, PRESS, REAL, SLAM, SLAP, SPERM, SQ, SW, THIS, THROAT, TORCH } from "./timeline";
import { Cave, Fist, Fluke, Gullet, Kayak, Sardine, THROAT_Y, Tongue, WhaleBody, WhaleHead } from "./whale";

const cam = (p: V3, l: V3, f = 44): Cam => ({ ...kcam(p, l, f), near: 0.03, far: 6000 });
const mixCam = (a: Cam, b: Cam, k: number): Cam => ({ ...a, pos: lerpV(a.pos, b.pos, k), look: lerpV(a.look, b.look, k), fov: lerp(a.fov, b.fov, k) });
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const shakeV = (t: number, a: number): V3 => [a * Math.sin(t * 61), a * Math.sin(t * 47 + 1), 0];

const P = 0.78;
const SUN: V3 = [-0.45, 0.42, -0.8]; // for the water glitter
const KEY: V3 = [0.55, 0.95, 0.75]; // what lights the characters
const bob = (t: number, o = 0): V3 => [0.02 * Math.sin(t * 1.3 + o), 0.05 * Math.sin(t * 2.1 + o), 0];

const Outside: React.FC<{ t: number; children?: React.ReactNode; foam?: React.ComponentProps<typeof Sea>["foam"]; ring?: React.ComponentProps<typeof Sea>["ring"]; shape?: React.ComponentProps<typeof Sea>["shape"]; target?: V3 }> = ({ t, children, foam, ring, shape, target = [0, 0, 0] }) => (
  <>
    <SeaSky t={t} sun={SUN} zenith="#2673c8" horizon="#b9d9ea" env={0.55} />
    <hemisphereLight args={["#dff1ff", "#1d6f86", 0.55]} />
    <Sun target={target} dir={KEY} size={9} dist={60} color="#fff0d8" intensity={3.1} />
    <directionalLight position={[-4, 3, -7]} intensity={1.6} color="#ffd39a" />
    <Sea t={t} sun={SUN} amp={0.07} len={1.9} haze={0.0035} foam={foam} ring={ring} shape={shape} horizon="#b9d9ea" zenith="#2673c8" />
    {children}
  </>
);

/* ---------------- the bite. tt = 0 is the first frame; negative tt is the end of the loop ---------------- */
const HOOK_A = cam([0.25, 6.2, 5.0], [0, 0.2, 0.35], 42);
const HOOK_B = cam([0.1, 5.2, 4.3], [0, 0.85, 0.35], 42);
const BITE_FOAM = { c: [0, 0.2] as [number, number], r: 3.3, k: 0.95, hole: 0.62 };
const biteCam = (tt: number) => mixCam(HOOK_A, HOOK_B, smooth(win(tt, 0, SLAM)));
const biteDrops: Drop[] = [...crown(260, [0, 0, 0.2], 2.3, 6.5, 2.0, 0.05, -0.55, 0.9, 1), ...crown(160, [0, 0.4, 0.2], 1.9, 5.5, 1.4, 0.042, 0.1, 1.1, 50)];
const Bite: React.FC<{ tt: number; t: number }> = ({ tt, t }) => {
  const rise = tt < 0 ? lerp(-9.6, -3.0, easeOut((tt + 0.72) / 0.72)) : lerp(-3.0, -1.8, smooth(tt / SLAM));
  const gape = 1 - easeIn(win(tt, 0.3, SLAM));
  return (
    <>
      <group position={[0, rise, 0.1]}>
        <WhaleHead gape={gape} upper={0.46} lower={0.47} />
      </group>
      <Spray t={tt} drops={biteDrops} life={1.7} floor={-0.1} />
      {Array.from({ length: 16 }).map((_, i) => {
        const a = hash(i) * 6.28;
        const t0 = -0.45 + 1.1 * hash(i * 3);
        const q = tt - t0;
        if (q < 0 || q > 1.2) return null;
        const r = 0.75 + 0.55 * hash(i * 5);
        return <Sardine key={i} s={0.95} position={[Math.cos(a) * r, 0.1 + 4.6 * q - 4.9 * q * q, Math.sin(a) * r * 1.3 + 0.2]} rotation={[-1.1 + q * 3, a + t * 2, Math.sin(t * 38 + i) * 0.35]} />;
      })}
    </>
  );
};
const PipKayak: React.FC<{ t: number; at?: V3; pose: Record<string, number>; roll?: number; spin?: number }> = ({ t, at = [0, 0, 0], pose, roll = 0, spin = 0 }) => (
  <group position={add(at, bob(t))} rotation={[0.03 * Math.sin(t * 1.7), 0, roll + 0.04 * Math.sin(t * 1.9)]}>
    <Kayak />
    <Actor t={t} a={{ who: "pip", at: [0, -0.02, 0], spin, scale: P, pose: { tuck: 1, ...pose } }} />
  </group>
);

/* ---------------- the flight: one slow-motion tumble from the whale's mouth into the kayak ---------------- */
const A0: V3 = [-3.2, 2.7, -8.6];
const tau = (t: number) => {
  // burst out, hang, drop in
  const k = win(t, LAUNCH, LAND);
  if (k < 0.12) return (k / 0.12) * 0.3;
  if (k < 0.86) return 0.3 + ((k - 0.12) / 0.74) * 0.42;
  return 0.72 + easeIn((k - 0.86) / 0.14) * 0.28;
};
const flyAt = (u: number): V3 => [lerp(A0[0], 0, u) + 0.5 * Math.sin(u * Math.PI), lerp(A0[1], 0.0, u) + 4 * 4.4 * u * (1 - u), lerp(A0[2], 0, u)];
const flyDrops: Drop[] = Array.from({ length: 620 }).map((_, i) => {
  const s = hash(i * 3);
  return { p: [A0[0] + (hash(i) - 0.5) * 0.9, A0[1] + (hash(i * 5) - 0.5) * 0.7, A0[2]], v: [(hash(i * 7) - 0.5) * 5.2, 5 + 6.5 * hash(i * 11), 1.5 + 8.6 * hash(i * 13)], t0: 0.22 * hash(i * 17), s: 0.012 + 0.05 * s * s * s };
});
const landDrops = crown(150, [0, 0, 0], 0.7, 4.2, 2.3, 0.042, 0, 0.1, 7);

export const GulpScene: React.FC<{ t: number }> = ({ t }) => {
  let c: Cam;
  let shake: V3 = [0, 0, 0];
  let body: React.ReactNode;
  let expo = 0.78;

  if (t < SLAM) {
    c = biteCam(t);
    shake = shakeV(t, 0.02 + 0.05 * easeIn(t / SLAM));
    body = (
      <Outside t={t} foam={BITE_FOAM} shape={{ c: [0, 0.1], rx: 3.4, rz: 7.5, k: 0.97 }}>
        <Bite tt={t} t={t} />
        <PipKayak t={t} at={[0, 0.15 + 0.75 * smooth(t / SLAM), 0]} roll={0.12 * Math.sin(t * 9)} pose={{ fear: 1, mouth: 1, armsUp: 1, wave: 1, wavePhase: t * 26, pitch: -0.62, blink: 0 }} />
      </Outside>
    );
  } else if (t < TORCH) {
    // black: only two eyes (Overlay)
    c = cam([0, 1.2, 3], [0, 1, 0]);
    body = <color attach="background" args={["#000"]} />;
  } else if (t < THROAT) {
    /* ---------- inside the mouth ---------- */
    expo = 0.95;
    const rise = smooth(win(t, SQ, PRESS + 0.15)) * (1 - 0.72 * smooth(win(t, SW + 0.1, SW + 0.6)));
    const slide = easeIn(win(t, SW + 0.1, THROAT));
    const level = lerp(0.42, -0.6, smooth(win(t, SQ + 0.1, SW)));
    const wave = lerp(3.5, -3.4, win(t, SW - 0.1, THROAT));
    const press = smooth(win(t, PRESS - 0.1, PRESS + 0.12)) * (1 - smooth(win(t, SW + 0.05, SW + 0.25)));
    const slap = t > SLAP ? Math.exp(-(t - SLAP) * 7) : 0;
    const top = lerp(0.06, 1.02, rise);
    const pz = lerp(0.75, -2.9, slide);
    const at: V3 = [0.12 * Math.sin(slide * 9) * (1 - slide), lerp(top, THROAT_Y - 0.5, slide), pz];
    const base = mixCam(cam([0.15, 1.12, 3.9], [0, 0.6, 0.2], 50), cam([0, 1.2, 3.3], [0, 0.92, 0.2], 50), smooth(win(t, TORCH, SW)));
    c = mixCam(base, cam([0, 1.55, 2.0], [0, 0.95, -2.6], 56), smooth(slide * 1.05));
    shake = shakeV(t, 0.006 + 0.02 * press + 0.012 * slide);
    const on = t < TORCH + 0.05 ? 0.2 : t < TORCH + 0.09 ? 0.02 : 1;
    const jets: Drop[] = Array.from({ length: 260 }).map((_, i) => {
      const sd = i % 2 ? 1 : -1;
      return { p: [sd * (0.7 + 0.5 * hash(i)), 0.4 + 1.0 * hash(i * 3), 2.6 - 3.6 * hash(i * 5)], v: [sd * (3 + 4 * hash(i * 7)), 0.6 + 1.5 * hash(i * 9), (hash(i * 11) - 0.5) * 1.5], t0: SQ + 0.15 + 1.1 * hash(i * 13), s: 0.02 + 0.045 * hash(i * 17) ** 2 };
    });
    body = (
      <>
        <color attach="background" args={["#050001"]} />
        <ambientLight intensity={0.32 * on} color="#ff9d94" />
        <pointLight position={[0, 2.0, 3.6]} intensity={6 * on} distance={9} decay={1.5} color="#fff0dc" />
        <pointLight position={[at[0], at[1] + 0.7, at[2] + 0.7]} intensity={1.1 * on} distance={4} color="#fff4e6" />
        <pointLight position={[0, 1.2, -2.3]} intensity={1.6 * on} distance={3.2} color="#ff4a3a" />
        {[-1, 1].map((s) => (
          <pointLight key={s} position={[s * 1.12, 1.45, 0.9]} intensity={2.4 * on} distance={2.2} color="#ffe9c8" />
        ))}
        <Cave t={t} />
        <Tongue rise={rise} wave={wave} />
        {level > -0.5 && (
          <mesh position={[0, level + 0.02 * Math.sin(t * 5), 0.6]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[2.4, 7, 1, 1]} />
            <meshPhysicalMaterial color="#1c8f98" roughness={0.08} clearcoat={1} transparent opacity={0.62} />
          </mesh>
        )}
        <Spray t={t} drops={jets} life={0.7} g={5} />
        <group position={[-0.62, 1.0 + 0.3 * rise, -1.0]} rotation={[0.9, 0.3, 0.9]} scale={0.62}>
          <Kayak />
        </group>
        {Array.from({ length: 22 }).map((_, i) => {
          const b = Math.abs(Math.sin(t * (3.4 + 2 * hash(i)) + i));
          const z0 = 1.7 - 2.9 * hash(i * 3);
          const z = lerp(z0, -3.3, clamp01(slide * (1.2 + 0.5 * hash(i * 7))));
          const x = (i % 2 ? 1 : -1) * (0.42 + 0.45 * hash(i * 5));
          const gone = z < -3.1;
          return gone ? null : <Sardine key={i} s={0.5 + 0.3 * hash(i * 9)} position={[lerp(x, 0, slide * 0.8), Math.max(level, -0.05 + 0.85 * rise * (1 - Math.min(1, x * x))) + 0.1 + 0.42 * b * (1 - 0.5 * slide), z]} rotation={[Math.cos(t * 7 + i) * 0.6, i * 2.1 + t, Math.PI / 2 + Math.sin(t * 24 + i) * 0.5]} />;
        })}
        {t > SLAP - 0.22 && t < SLAP + 0.7 && (
          <Sardine
            s={1.25}
            position={t < SLAP ? lerpV([1.5, 1.9, 1.7], add(at, [0.1, 0.72, 0.5]), win(t, SLAP - 0.22, SLAP)) : add(at, [0.1 - 0.5 * (t - SLAP), 0.72 - 3.2 * (t - SLAP) ** 2, 0.5 + 0.4 * (t - SLAP)])}
            rotation={[0.2, 1.4, t < SLAP ? 1.2 : 0.25 + 3 * (t - SLAP)]}
          />
        )}
        <Actor
          t={t}
          a={{
            who: "pip",
            at,
            spin: -0.18 * slap,
            scale: P,
            pose: {
              squash: lerp(1, 0.62, press) - 0.12 * slap,
              tuck: clamp01(press + slide),
              fear: clamp01((t < SLAP ? 0.45 : 0.75) + press + slide),
              mouth: t < SLAP ? 0.25 : 0.6 + 0.4 * slide,
              blink: slap > 0.35 ? 1 : 0,
              tilt: -0.5 * slap + 0.12 * Math.sin(t * 9) * slide,
              lookY: press > 0.3 ? 0.7 : 0,
              lookX: t < SLAP - 0.25 ? 0.7 * Math.sin((t - TORCH) * 5) : 0,
              armsUp: Math.max(press, slide),
              wave: slide,
              wavePhase: t * 24,
              pitch: -0.35 * slide,
            },
          }}
        />
      </>
    );
  } else if (t < THIS) {
    /* ---------- in the throat, looking back up at him ---------- */
    expo = 0.95;
    const inK = smooth(win(t, FIST - 0.28, FIST)) * (1 - easeIn(win(t, FACE - 0.18, FACE)));
    const face = easeOut(win(t, FACE + 0.02, FACE + 0.24));
    const str = face * (0.5 + 0.5 * Math.sin((t - FACE) * 17));
    const hole = lerp(0.1 + 0.075 * inK + 0.03 * Math.sin(Math.PI * win(t, THROAT, THROAT + 0.3)), 0.262 + 0.012 * str, face);
    c = mixCam(cam([0.06, 0.05, -2.3], [0, -0.07, 0.1], 40), cam([-0.03, 0.02, -1.62], [0, -0.1, 0.1], 40), smooth(win(t, THROAT, THIS)));
    shake = shakeV(t, 0.003 + 0.01 * face);
    body = (
      <>
        <color attach="background" args={["#1a0305"]} />
        <ambientLight intensity={0.35} color="#ffd9d0" />
        <pointLight position={[0.35, 0.5, -1.7]} intensity={2.4 + 1.8 * face} distance={5} color="#fff6ea" />
        <pointLight position={[-0.6, -0.5, -1.0]} intensity={0.9} distance={3} color="#ff5a44" />
        <pointLight position={[0, 0.25, 0.75]} intensity={1.0 * (1 - face)} distance={2.0} color="#ffb070" />
        <Gullet hole={hole} squeeze={0.5 + 0.5 * Math.sin(t * 5)} />
        {/* the fish fits */}
        {[0, 0.12, 0.22].map((o, i) => {
          const q = win(t, THROAT + o - 0.05, THROAT + o + 0.42);
          return q > 0 && q < 1 ? <Sardine key={i} s={0.95} position={[0.1 * (i - 1) * q, -0.02 - 0.25 * q * q + 0.1 * (i % 2) * q, lerp(0.7, -2.6, q)]} rotation={[0.1 * Math.sin(t * 40 + i), Math.PI + 0.15 * Math.sin(t * 46 + i), 0.4 * i]} /> : null;
        })}
        {inK > 0.01 && <Fist position={[0, 0, lerp(0.7, -0.28, inK)]} roll={0.35 * Math.sin((t - FIST) * 13) * inK} s={1.0} />}
        {face > 0 && (
          <group position={[0, 0, lerp(1.1, 0.235, face) - 0.02 * str]} rotation={[0, 0, 0.12 * Math.sin(t * 9)]} scale={[1 - 0.05 * str, 1 - 0.05 * str, 1.15]}>
            <Actor t={t} a={{ who: "pip", at: [0, -0.66, 0], spin: Math.PI, scale: P, pose: { fear: 0.25, mouth: 0.75, blink: 0.12 + 0.5 * str, squash: 1, lookX: 0.35 * Math.sin(t * 6), lookY: 0, tuck: 0 } }} />
          </group>
        )}
      </>
    );
  } else if (t < ONLY) {
    /* ---------- spat out ---------- */
    const u = tau(t);
    const real = t < LAUNCH ? t - LAUNCH : u * 1.55; // droplets share the slow motion
    const pip = flyAt(u);
    const pre = t < LAUNCH;
    const swell = pre ? win(t, THIS, LAUNCH) : 0;
    const gape = pre ? 0.0 : easeOut(win(t, LAUNCH, LAUNCH + 0.1)) * (1 - smooth(win(t, CHILE + 0.2, CHILE + 1.4)));
    const sink = smooth(win(t, CHILE + 0.7, LAND - 0.3)) * 7;
    const landed = win(t, LAND, LAND + 0.12);
    const flips = -Math.PI * 4 * (1 - easeOut(win(t, LAUNCH, CHILE - 0.25))) + (t > CHILE - 0.1 ? Math.PI * 4 * smooth(win(t, CHILE - 0.1, LAND - 0.1)) : 0);
    const rev = t >= CHILE - 0.1 && t < LAND - 0.22;
    // the camera flies with him, then settles in front of the two kayaks
    const orbit = lerp(0.42, -0.35, smooth(win(t, LAUNCH, LAND)));
    const d = lerp(3.1, 2.35, smooth(win(t, LAUNCH + 0.3, LAND - 0.4)));
    const wide = cam([5.6, 2.0, -8.2], [-4.1, 1.5, -11.2], 40);
    const tight = cam([4.0, 1.8, -7.8], [-3.9, 1.6, -10.9], 40);
    const chase = cam(add(pip, [Math.sin(orbit) * d, 0.3, Math.cos(orbit) * d]), add(pip, [0, 0.42, 0]), 46);
    const rest = cam([0.7, 1.35, 5.9], [0.55, 0.62, 0], 41);
    c = pre ? mixCam(wide, tight, swell) : mixCam(mixCam(tight, chase, easeOut(win(t, LAUNCH + 0.02, LAUNCH + 0.38))), rest, smooth(win(t, LAND - 0.36, LAND - 0.22)));
    shake = shakeV(t, pre ? 0.01 + 0.09 * swell * swell : 0.07 * Math.exp(-(t - LAUNCH) * 5) + (t > LAND ? 0.06 * Math.exp(-(t - LAND) * 8) : 0));
    if (rev) {
      // reverse angle: over Lemon's shoulder, the whale beyond, Pip coming over in an arc
      const k = smooth(win(t, CHILE - 0.1, LAND - 0.22));
      c = cam([lerp(2.7, 2.2, k), 0.95, lerp(4.7, 5.2, k)], [pip[0] + 0.5, pip[1] - lerp(1.7, 0.95, k), pip[2]], 56);
    }
    const cheeks = pre ? 1 + 0.045 * swell * Math.sin(t * 46) + 0.26 * swell * swell : 1 + 0.12 * Math.exp(-(t - LAUNCH) * 6) * Math.cos((t - LAUNCH) * 30);
    const flukes = smooth(win(t, LAND - 0.75, LAND - 0.05)) * (1 - smooth(win(t, LAND + 0.25, ONLY + 0.3)));
    body = (
      <Outside t={t} target={landed > 0 ? [0, 0, 0] : pip} foam={{ c: [-4.6, -11.6], r: 5, k: 1 - 0.6 * win(t, LAUNCH + 2, ONLY) }} ring={t > LAND ? { c: [0, 0], r: (t - LAND) * 3.2, a: 0.16 * Math.exp(-(t - LAND) * 1.6), w: 0.35 } : undefined}>
        <group position={[-5.4, -1.0 - sink + 0.25 * swell, -13.4 - sink * 0.4]} rotation={[0, 0.42, 0]}><group rotation={[0.86, 0, 0]} scale={[cheeks, 1, cheeks]}>
          <WhaleHead gape={gape} upper={0.42} lower={0.4} />
          <WhaleBody />
        </group></group>
        {flukes > 0.01 && (
          <group position={[-1.7, -3.3 + 4.6 * flukes, -9.5]} rotation={[-0.25, 0.35, 0]} scale={1.05}>
            <Fluke curl={0.5 - 0.9 * flukes} />
          </group>
        )}
        <Spray t={real} drops={flyDrops} life={2.4} floor={0} g={9} />
        {!pre &&
          landed === 0 &&
          Array.from({ length: 11 }).map((_, i) => {
            const a = (i / 11) * 6.28;
            const lag = 0.03 + 0.09 * hash(i * 3);
            const q = flyAt(Math.max(0, u - lag));
            return <Sardine key={i} s={1.1} position={[q[0] + Math.cos(a) * (0.7 + 0.8 * hash(i)), q[1] + 0.5 + Math.sin(a) * (0.7 + 0.7 * hash(i * 7)), q[2] - 0.4 * hash(i * 5)]} rotation={[u * 14 + i, i * 1.3, Math.sin(t * 20 + i) * 0.4]} />;
          })}
        {landed > 0 ? (
          <PipKayak t={t} at={[0, -0.16 * Math.exp(-(t - LAND) * 6) * Math.cos((t - LAND) * 16), 0]} roll={0.25 * Math.exp(-(t - LAND) * 3) * Math.sin((t - LAND) * 11)} pose={{ squash: 1 - 0.3 * Math.exp(-(t - LAND) * 7), mouth: 0.65, armsUp: smooth(win(t, LAND + 0.18, LAND + 0.35)), wave: 1, wavePhase: t * 15 }} />
        ) : (
          <>
            <group position={bob(t)}>
              <Kayak />
            </group>
            <group position={add(pip, [0, 0.62, 0])} rotation={[flips, 0.4 * Math.sin(u * 5), 0]}>
              <Actor t={t} a={{ who: "pip", at: [0, -0.62, 0], spin: 0, scale: P, visible: !pre, pose: { fear: 1, mouth: 1, spread: 1, flail: 1, phase: t * 22, wave: 1, wavePhase: t * 20, armsUp: 0.5 + 0.5 * Math.sin(t * 7), tilt: 0.25 * Math.sin(t * 5), blink: 0 } }} />
            </group>
          </>
        )}
        <Spray t={t - LAND} drops={landDrops} life={1.0} floor={-0.05} />
        <LemonKayak t={t} at={[1.15, 0, -0.25]} pose={landed > 0 ? { mouth: 0.7, fear: 0.4, lookX: -0.8 } : { lookY: 0.9, mouth: 0.5, fear: 0.5 }} />
      </Outside>
    );
  } else {
    /* ---------- "but one whale can swallow you whole" -> loop ---------- */
    const up = smooth(win(t, ONLY + 0.25, SPERM + 0.15));
    const tt = t - DUR;
    const front = cam([0.7, 1.35, 5.9], [0.55, 0.62, 0], 41);
    const over = mixCam(cam([0.7, 6.6, 5.6], [0.6, 0.0, 0], 41), HOOK_A, smooth(win(t, NOPE + 0.1, DUR)));
    c = mixCam(front, over, up);
    const gone = easeIn(win(t, NOPE + 0.12, NOPE + 0.95));
    const sh = smooth(win(t, ONLY + 0.7, DUR - 0.45));
    shake = shakeV(t, 0.03 * easeIn(win(t, SPERM, DUR)));
    const look = smooth(win(t, ONLY + 0.15, ONLY + 0.4)) * (1 - smooth(win(t, SPERM + 0.1, SPERM + 0.35)));
    const terror = smooth(win(t, SPERM + 0.1, SPERM + 0.35));
    const lift = smooth(win(t, DUR - 0.25, DUR)) * 0.15;
    body = (
      <Outside t={tt} shape={{ c: [0.2 * (1 - sh), 0.1], rx: lerp(0.5, 3.4, sh), rz: lerp(1.6, 7.5, sh), k: 0.97 * smooth(win(t, ONLY + 0.6, SPERM)) }} foam={{ ...BITE_FOAM, k: smooth(win(tt, -0.5, -0.05)) }}>
        {tt > -0.72 && <Bite tt={tt} t={tt} />}
        <PipKayak t={tt} at={[0, lift, 0]} roll={0.12 * Math.sin(tt * 9) * smooth(win(tt, -0.6, 0))} pose={{ fear: terror, mouth: lerp(lerp(0.4, 0.15, look), 1, smooth(win(t, NOPE + 0.3, DUR))), lookY: -0.95 * look, lookX: 0.8 * smooth(win(t, NOPE, NOPE + 0.1)) * (1 - smooth(win(t, NOPE + 0.5, NOPE + 0.7))), armsUp: smooth(win(t, NOPE + 0.55, DUR - 0.1)), wave: 1, wavePhase: tt * 26, pitch: -0.62 * terror, blink: 0 }} />
        <LemonKayak t={t} at={[1.15 + 6.5 * gone, 0, -0.25 - 1.5 * gone]} yaw={1.15 * smooth(win(t, NOPE + 0.02, NOPE + 0.22))} go={t > NOPE + 0.02} paddle={t * 34} pose={{ mouth: t > NOPE && t < NOPE + 0.4 ? 0.7 : 0.15, lookY: -0.95 * look, pitch: -0.5 * terror * (1 - gone), fear: terror, lookX: -0.4 }} />
        <Spray t={t} drops={wake} life={0.8} floor={-0.1} />
      </Outside>
    );
  }
  void REAL;
  return (
    <>
      <CameraRig c={c} shake={shake} />
      <Exposure value={expo} />
      {body}
    </>
  );
};
const wake: Drop[] = Array.from({ length: 90 }).map((_, i) => {
  const k = hash(i * 3);
  return { p: [1.0 + 6 * easeIn(k), 0.05, -0.3 - 1.4 * easeIn(k)], v: [-1.5 - 1.5 * hash(i), 2.2 * hash(i * 5) + 0.8, (hash(i * 7) - 0.5) * 2], t0: NOPE + 0.12 + 0.83 * k, s: 0.025 + 0.05 * hash(i * 9) ** 2 };
});
const LemonKayak: React.FC<{ t: number; at: V3; pose: Record<string, number>; yaw?: number; paddle?: number; go?: boolean }> = ({ t, at, pose, yaw = 0, paddle = 0, go = false }) => (
  <group position={add(at, bob(t, 2))} rotation={[0, yaw, 0.04 * Math.sin(t * 1.8 + 1)]}>
    <Kayak color="#27b36a" paddle={paddle} rest={!go} />
    <Actor t={t} a={{ who: "lemon", at: [0, -0.02, 0], spin: 0, scale: P * 0.95, pose: { tuck: 1, clasp: 1, ...pose } }} />
  </group>
);
