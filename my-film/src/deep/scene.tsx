import { CameraRig, Cam, Exposure } from "../core/rig";
import { CutawayEarth } from "../core/world";
import { DustPuff, foliageGeo } from "../hop/props";
import { Actor, ActorDef } from "../kit/actor";
import { V3, cam as kcam, clamp01, hash, lerp, lerpV, smooth, win } from "../kit";
import { Puffs, RoomLight, flame } from "../kit/fx";
import { add3, glide, handheld, hit, ring, spring01, talk } from "../kit/motion";
import { BALL, BOX, CYL } from "../kit/room";
import { lineAt } from "../kit/v2";
import { A1, A2, DONT, DUR, FALL1, FALL2, HELL, HOLE, MINE, PCT, PLATE, PRESS, PUSH, ROCK, TUBE, VO, WIDE, depthAt } from "./timeline";
import { Cap, DM, Helmet, Lift, Lights, Mine, Panel, Shaft, Station, Sweat } from "./world";

const P = 0.92;
const near = (c: Cam): Cam => ({ ...c, near: 0.05, far: 200 });
const L = (id: string) => lineAt(VO, id);
const PAN: V3 = [0.02, 1.72, -0.78];
const press3 = (t: number, l: number[]) => Math.max(0, ...l.map((a) => (t < a ? 0 : 1 - clamp01((t - a - 0.06) / 0.16))));
/** Lemon hopping up to slap the button. b = times of each slap */
const slapper = (t: number, l: number[], x = 0.62): Partial<ActorDef> => {
  const j = Math.max(0, ...l.map((a) => { const u = (t - a + 0.2) / 0.42; return u > 0 && u < 1 ? Math.sin(Math.PI * u) : 0; }));
  return { at: [x, 0, -0.1], lift: 0.3 * j, spin: lerp(-0.25, -0.95, j), pose: { handL: [-0.45, 0.78, -0.12, j], mouth: 0.75, squash: 1 + 0.14 * j - 0.06 * (j > 0 && j < 0.2 ? 1 : 0), lookX: -0.5, lookY: 0.7 * j } };
};
const scream = (t: number, o = 0): ActorDef["pose"] => ({ fear: 1, mouth: 0.95, armsUp: 0.85, flail: 0.8, phase: t * 30 + o, tilt: 0.06 * Math.sin(t * 14 + o), squash: 1.05 + 0.04 * Math.sin(t * 18 + o) });
const bake = (k: number, who: "pip" | "lemon") => ({ bodyColor: (who === "pip" ? ["#ff7000", "#f0600a", "#d14c0c", "#9c3a10"] : ["#ffd23f", "#f3b434", "#d08a28", "#97581e"])[Math.min(3, Math.floor(k * 3.99))] });

export const DeepScene: React.FC<{ t: number }> = ({ t }) => {
  const m = depthAt(t);
  let c: Cam;
  let shake: V3 = handheld(t, 0.012);
  let expo = 0.98;
  let body: React.ReactNode;
  if (t < TUBE) {
    // frame 0: already falling, already pressing it again
    const k = glide(t, 0, TUBE);
    const S3 = [0.12, PRESS + 0.42, PRESS + 0.86, PRESS + 1.3];
    const v = 1 - 0.55 * smooth(win(t, TUBE - 0.4, TUBE));
    c = near(kcam(lerpV([-0.2, 1.3, 4.7], [0.16, 1.28, 4.1], k), [0.0, 1.14, 0], 50));
    shake = add3(handheld(t, 0.014, 1.1 * v), [0, 0.035 * Math.max(0, ...S3.map((a) => ring(t - a, 6, 7))), 0]);
    const lem = slapper(t, S3);
    body = (
      <>
        <color attach="background" args={["#1b1416"]} />
        <Lights warm={0.1} />
        <Shaft y={t * 9} m={20 + 90 * t} blur={0.4 * v} />
        <Lift>
          <Panel at={PAN} press={press3(t, S3)} s={1.25} />
          <Actor t={t} a={{ who: "pip", at: [-0.6, 0.05 + 0.03 * Math.sin(t * 9), 0.1], spin: 0.25, scale: P, pose: t < PRESS ? { ...scream(t), lookX: 0.3 } : { fear: 1, mouth: 0.8, lookX: 0.9, lookY: 0.2, handR: [0.75, 0.3, 0.3, spring01(t - PRESS - 0.1, 2.6, 0.6)], squash: 1 + 0.03 * Math.sin(t * 17) } }} />
          <Actor t={t} a={{ who: "lemon", scale: P * 0.95, ...lem } as ActorDef} />
        </Lift>
      </>
    );
  } else if (t < A1) {
    const a = t - TUBE;
    const k = glide(t, TUBE, A1);
    c = near(kcam(lerpV([0.6, 1.1, 5.9], [-0.15, 1.18, 5.3], k), [0, 1.0, 0], 50));
    body = (
      <>
        <color attach="background" args={["#20242c"]} />
        <Lights warm={0.12} k={1.05} />
        <Station t={t} train={1 - Math.exp(-a * 1.7)} />
        <Actor t={t} a={{ who: "pip", at: [-0.62, 0, 1.25], spin: 0.2, scale: P, pose: { mouth: 0.75, blink: 0.25, handL: [-0.2, -0.05, 0.6, 1 - smooth(win(a, 1.1, 1.4))], squash: 1 + 0.045 * Math.sin(a * 5), lookX: 0.5, spread: 0.7 * smooth(win(a, 1.1, 1.5)) } }} />
        <Actor t={t} a={{ who: "lemon", at: [0.62, 0, 1.25], spin: -0.2, scale: P * 0.95, pose: { mouth: 0.15, blink: 0.45, lookX: a > 1.3 ? 0.9 : -0.3, lookY: a > 1.3 ? 0.5 : 0, tilt: a > 1.3 ? -0.08 : 0, squash: 1 + 0.02 * Math.sin(a * 4) } }} />
      </>
    );
  } else if (t < MINE || (t >= A2 && t < HOLE)) {
    // the button, and the only person in here who likes it
    const two = t >= A2;
    const s = two ? A2 : A1, f = two ? FALL2 : FALL1, e = two ? HOLE : MINE;
    const a = t - s, b = t - f;
    const hitAt = s + 0.34;
    const k = glide(t, s, e);
    const pr = press3(t, [hitAt, hitAt + 0.26, hitAt + 0.48]);
    c = near(kcam(lerpV([0.14, 1.4, 3.75], [0.03, 1.38, 3.3], k), [0.02, 1.18, -0.2], 50));
    shake = add3(handheld(t, 0.012, b > 0 ? 2 : 0.3), [0, 0.05 * ring(t - hitAt, 7, 6) - 0.1 * hit(b, 0.3), 0]);
    const lem = slapper(t, [hitAt, hitAt + 0.26, hitAt + 0.48], 0.6);
    body = (
      <>
        <color attach="background" args={["#1b1416"]} />
        <Lights warm={two ? 0.55 : 0.15} />
        <Shaft y={b > 0 ? b * b * 40 + b * 6 : 0} m={two ? 4200 + 5000 * clamp01(b * 2) : 80} blur={b > 0 ? 0.8 : 0} seams={two ? "gold" : null} />
        <Lift hot={two ? 0.6 : 0}>
          <Panel at={PAN} press={pr} hot={two ? 1 : 0} s={1.25} />
          <Actor t={t} a={{ who: "pip", at: [-0.62, b > 0 ? Math.min(0.5, 1.6 * b) : 0, 0], spin: 0.55, scale: P, fx: two ? bake(0.3, "pip") : undefined, face: two ? <Helmet /> : undefined, pose: b > 0 ? scream(t) : { fear: 1, mouth: 0.9, handR: [0.8, 0.35, 0.25, spring01(a - 0.05, 3, 0.5)], lookX: 0.8, lookY: 0.4 } }} />
          <Actor t={t} a={{ who: "lemon", scale: P * 0.95, face: two ? <Helmet c="#ff5a3c" /> : undefined, ...lem, lift: (lem.lift ?? 0) + (b > 0 ? 0.6 * b : 0), pose: { ...lem.pose, mouth: Math.max(0.7, talk(t, L(two ? "again2" : "again"))) } } as ActorDef} />
          {two && <Sweat t={t} at={[-0.62, 0.95, 0]} n={8} />}
        </Lift>
      </>
    );
  } else if (t < ROCK) {
    const a = t - MINE;
    const k = glide(t, MINE, ROCK);
    c = near(kcam(lerpV([-0.55, 1.0, 4.4], [0.15, 1.12, 3.75], k), [0, 1.0, 0], 50));
    shake = add3(handheld(t, 0.012), [0, -0.09 * ring(a, 4, 5), 0]);
    const swing = Math.sin(t * 7.5);
    body = (
      <>
        <color attach="background" args={["#140d0b"]} />
        <Lights warm={0.4} k={0.9} />
        <Mine t={t} />
        <Actor t={t} a={{ who: "pip", at: [-0.6, 0, 0.45], spin: 0.2, scale: P, face: <Helmet />, fx: bake(0.3, "pip"), pose: { fear: 0.8, mouth: 0.7, lookX: 0.6 * Math.sin(t * 4), lookY: 0.4, squash: 1 + 0.08 * ring(a, 4, 4), handL: [-0.5, -0.1, 0.35, 0.7] } }} />
        <Actor t={t} a={{ who: "lemon", at: [0.62, 0, 0.45], spin: -0.55, scale: P * 0.95, face: <Helmet c="#ff5a3c" />, held: <group rotation={[0, 0, 0.9 * swing]}><mesh geometry={CYL} material={DM.wood} position={[0, 0.14, 0]} scale={[0.022, 0.62, 0.022]} castShadow /><mesh position={[0, 0.44, 0]} rotation={[Math.PI / 2, Math.PI / 2, 0]} material={DM.steel} castShadow><torusGeometry args={[0.3, 0.028, 8, 20, 1.3]} /></mesh></group>, pose: { handL: [-0.6, 0.25 + 0.3 * swing, 0.4, 1], mouth: 0.8, squash: 1 + 0.05 * swing } }} />
        <Sweat t={t} at={[-0.6, 0.95, 0.45]} n={9} />
      </>
    );
  } else if (t < A2) {
    // 66 degree rock does eggs
    const a = t - ROCK;
    const k = glide(t, ROCK, A2);
    const set = smooth(win(a, 0.2, 1.1));
    c = near(kcam(lerpV([0.2, 1.6, 3.7], [-0.1, 1.45, 3.25], k), [0, 0.74, 0.2], 50));
    body = (
      <>
        <color attach="background" args={["#140d0b"]} />
        <Lights warm={0.5} k={0.95} />
        <Mine t={t} />
        <mesh geometry={foliageGeo} position={[0.02, 0.2, 0.82]} rotation={[0.1, 1, 0]} scale={[0.5, 0.36, 0.38]} castShadow receiveShadow><meshStandardMaterial color="#8a5140" roughness={0.9} emissive="#ff3a08" emissiveIntensity={0.16} /></mesh>
        <group position={[0.02, 0.635, 0.86]} rotation={[0.22, 0, 0]} scale={1.15}><mesh geometry={BALL} scale={[0.2 * lerp(0.5, 1, set), 0.02, 0.15 * lerp(0.5, 1, set)]} castShadow><meshPhysicalMaterial color="#ffffff" roughness={0.3} clearcoat={0.6} transparent opacity={0.45 + 0.55 * set} /></mesh><mesh geometry={BALL} position={[0.01, 0.02, 0]} scale={[0.066, 0.042, 0.066]}><meshPhysicalMaterial color="#ffb31a" roughness={0.12} clearcoat={1} /></mesh></group>
        {[0, 1, 2, 3].map((i) => { const u = (t * 0.8 + i / 4) % 1; return <group key={i} position={[0.05 * Math.sin(t * 3 + i * 2), 0.7 + 0.55 * u, 0.86]}><DustPuff k={0.15 + 0.8 * u} count={3} spread={0.1} size={0.16} lift={0.3} color="#fff4e6" opacity={0.4} seed={i} /></group>; })}
        <Actor t={t} a={{ who: "pip", at: [-0.6, 0, 0.3], spin: 0.45, scale: P, face: <Helmet />, fx: bake(0.55, "pip"), pose: { fear: 0.9, mouth: 0.55, tired: 0.5, lookX: 0.6, lookY: -0.5, squash: 0.95 + 0.035 * Math.sin(t * 9), handL: [-0.35, 0.35, 0.42, 0.9] } }} />
        <Actor t={t} a={{ who: "lemon", at: [0.62, 0, 0.3], spin: -0.5, scale: P * 0.95, face: <Helmet c="#ff5a3c" />, held: <group rotation={[0.4, 0, -0.9]}><mesh geometry={CYL} material={DM.steel} position={[0, 0.16, 0]} scale={[0.014, 0.34, 0.014]} /><mesh geometry={BOX} material={DM.steel} position={[0, 0.38, 0]} scale={[0.11, 0.15, 0.012]} castShadow /></group>, pose: { handL: [-0.45, 0.06 + 0.05 * Math.sin(t * 8), 0.5, 1], mouth: 0.7, blink: 0.2, lookX: -0.6, lookY: -0.5, squash: 1 + 0.03 * Math.sin(t * 8) } }} />
        <Sweat t={t} at={[-0.6, 0.95, 0.3]} n={12} seed={4} />
      </>
    );
  } else if (t < PLATE) {
    // the walls come in until two pieces of fruit share 23 centimetres
    const sq = smooth(win(t, HOLE + 0.7, WIDE + 0.25));
    const v = 1 - smooth(win(t, HOLE, HOLE + 1.0));
    const nar = lerp(1, 0.44, sq);
    const k = glide(t, HOLE, PLATE);
    c = near(kcam(lerpV([-0.3, 1.32, 4.2], [0.12, 1.18, 2.75], smooth(k * 0.95)), [0, lerp(1.18, 1.0, k), 0], 50));
    shake = handheld(t, 0.013, 0.4 + 1.6 * v + 0.8 * sq);
    const x = lerp(0.6, 0.235, sq), th = lerp(1, 0.56, sq);
    body = (
      <>
        <color attach="background" args={["#1a0c08"]} />
        <Lights warm={0.8} />
        <Shaft y={-0.8 * Math.pow(Math.max(0, 1 - win(t, HOLE, HOLE + 1.0)), 2) * 12} m={m} blur={0.6 * v} inner={1.28} seams="lava" />
        {sq > 0.02 && [-1, 1].map((s) => <group key={s} position={[s * lerp(2.4, 1.0, sq), 0, 0]}>{Array.from({ length: 34 }).map((_, i) => <mesh key={i} geometry={foliageGeo} position={[s * 0.75 * hash(i * 3), -0.6 + 4.2 * hash(i * 5), 0.95 - 0.5 * hash(i * 7)]} rotation={[i, i * 2, 0]} scale={0.32 + 0.22 * hash(i * 9)} castShadow receiveShadow><meshStandardMaterial color={["#6a2c1c", "#7d3620", "#54221a"][i % 3]} roughness={0.9} emissive="#ff3a08" emissiveIntensity={0.22} /></mesh>)}</group>)}
        <Lift hot={1} narrow={nar}>
          <Actor t={t} a={{ who: "pip", at: [-x, 0, 0.18], spin: lerp(0.2, 0.05, sq), scale: P, face: <Helmet />, fx: bake(0.55 + 0.4 * sq, "pip"), pose: { fear: 1, mouth: 0.6 + 0.3 * Math.sin(t * 9), squash: lerp(1, 1.42, sq) + 0.03 * Math.sin(t * 13), lookX: 0.8, lookY: 0.2 * Math.sin(t * 5), armsUp: sq, tired: 0.6 } }} />
          <Actor t={t} a={{ who: "lemon", at: [x, 0, 0.12], spin: lerp(-0.2, -0.05, sq), scale: P * 0.95, face: <Helmet c="#ff5a3c" />, fx: bake(0.4 + 0.45 * sq, "lemon"), pose: { mouth: 0.6, blink: 0.3, squash: lerp(1, 1.45, sq) + 0.03 * Math.sin(t * 12 + 1), lookX: -0.8, armsUp: sq * 0.9 } }} />
          <Sweat t={t} at={[0, 1.1, 0.2]} n={16} seed={9} />
        </Lift>
        {void th}
      </>
    );
  } else if (t < PCT) {
    // the real size of the hole, at the surface
    const a = t - PLATE;
    const drop = clamp01((a - 0.1) / 0.32);
    const k = glide(t, PLATE, PCT);
    const y = lerp(1.15, 0.07, drop * drop) + (drop >= 1 ? 0.03 * Math.max(0, ring(a - 0.42, 5, 6)) : 0);
    c = near(kcam(lerpV([0.3, 1.75, 3.9], [0.05, 1.6, 3.2], k), [0, 0.52, -0.1], 48));
    body = (
      <>
        <color attach="background" args={["#a9d8f5"]} />
        <RoomLight k={0.35} />
        <hemisphereLight args={["#eaf6ff", "#8a8f70", 1.0]} />
        <directionalLight position={[2, 4, 3]} intensity={2.4} color="#fff2da" />
        <mesh rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[40, 40]} /><meshStandardMaterial color="#8d9a78" roughness={1} /></mesh>
        <mesh position={[0, 0.03, 0]}><cylinderGeometry args={[0.62, 0.7, 0.06, 48]} /><meshStandardMaterial color="#7a7f86" metalness={0.7} roughness={0.45} /></mesh>
        {Array.from({ length: 12 }).map((_, i) => <mesh key={i} geometry={CYL} material={DM.dark} position={[0.55 * Math.cos(i * 0.5236), 0.075, 0.55 * Math.sin(i * 0.5236)]} scale={[0.035, 0.04, 0.035]} />)}
        <mesh position={[0, 0.063, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.4, 48]} /><meshBasicMaterial color="#160706" /></mesh>
        <mesh position={[0, 0.066, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[0.38, 0.425, 48]} /><meshBasicMaterial color="#ff8a3a" toneMapped={false} /></mesh>
        <group position={[0, y, 0]} rotation={[lerp(0.5, 0, drop), a * 2, 0]}><mesh castShadow><cylinderGeometry args={[0.42, 0.26, 0.035, 48]} /><meshPhysicalMaterial color="#fdfdfb" roughness={0.12} clearcoat={1} /></mesh><mesh position={[0, 0.019, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[0.33, 0.38, 48]} /><meshBasicMaterial color="#3f7fd0" /></mesh></group>
        <Actor t={t} a={{ who: "lime", at: [-0.84, 0, -0.7], spin: 0.6, scale: P * 0.95, pose: { mouth: 0.5, fear: smooth(win(a, 0.45, 0.6)), lookX: 0.4, lookY: -0.6, handR: [0.7, 0.1, 0.5, 1], squash: 1 + 0.06 * ring(a - 0.42, 4, 5) } }} />
        <Actor t={t} a={{ who: "plum", at: [0.84, 0, -0.7], spin: -0.6, scale: P * 0.95, pose: { mouth: 0.4, fear: smooth(win(a, 0.45, 0.6)), lookX: -0.4, lookY: -0.6, squash: 1 + 0.06 * ring(a - 0.46, 4, 5) } }} />
      </>
    );
  } else if (t < DONT) {
    // how far that really was
    const k = 1 - Math.pow(1 - win(t, PCT, DONT), 2.6);
    c = near(kcam(lerpV([0.35, 1.62, 1.75], [0.0, 0.5, 5.9], k), lerpV([0.24, 1.42, 0.32], [0, 0.45, 0], k), 44));
    body = (
      <>
        <color attach="background" args={["#05060f"]} />
        {Array.from({ length: 150 }).map((_, i) => <mesh key={i} geometry={BALL} position={[(hash(i) - 0.5) * 24, (hash(i * 3) - 0.5) * 34, -13 - 6 * hash(i * 5)]} scale={0.02 + 0.03 * hash(i * 7)}><meshBasicMaterial color="#ffffff" toneMapped={false} /></mesh>)}
        <ambientLight intensity={1.3} /><directionalLight position={[4, 3, 6]} intensity={5.5} />
        <CutawayEarth position={[0, 0, 0]} heat={1} t={t} spin={-0.78 + 0.05 * t} s={1.55} tilt={0.18} />
      </>
    );
  } else if (t < HELL) {
    const b = t - PUSH;
    const k = glide(t, DONT, PUSH);
    const hov = 0.03 * Math.sin(t * 23) * (b < 0 ? 1 : 0);
    const pr = b < 0 ? 0 : 1;
    const fall = Math.max(0, b);
    c = near(kcam(lerpV([-0.05, 1.42, 3.6], [0.03, 1.4, 2.9], b > 0 ? 1 - 0.5 * smooth(b * 1.6) : k), [0.0, 1.2, -0.25], 50));
    shake = add3(handheld(t, 0.01 + 0.03 * clamp01(b * 2), 0.4 + 2.4 * clamp01(b * 2)), [0, 0.06 * ring(b, 6, 6), 0]);
    expo = 0.98 + 0.22 * smooth(win(b, 0.4, 1.0));
    body = (
      <>
        <color attach="background" args={["#1a0c08"]} />
        <Lights warm={0.8} />
        <Shaft y={fall * fall * 60} m={12262 + 60000 * smooth(fall)} blur={fall > 0 ? 1 : 0} seams="lava" />
        <Lift hot={1}>
          <Panel at={PAN} press={pr} hot={1 + 2 * clamp01(b)} s={1.25} />
          <Actor t={t} a={{ who: "pip", at: [-0.6, Math.min(0.55, 2 * fall), 0.05], spin: 0.7, scale: P, fx: bake(0.75, "pip"), face: <Helmet />, pose: b > 0.1 ? scream(t) : { blink: 0.35, mouth: talk(t, L("dont")), handR: [0.55, 0.3, 0.45, 0.8], lookX: 0.9, lookY: 0.3, fear: b > -0.25 ? 0.6 : 0 } }} />
          <Actor t={t} a={{ who: "lemon", at: [0.62, 0.17 + Math.min(0.4, 1.4 * fall), -0.22], spin: -0.6, scale: P * 0.95, fx: bake(0.5, "lemon"), face: <Helmet c="#ff5a3c" />, pose: { handL: [-0.55 + (b < 0 ? 0.05 : 0), 0.62 + hov, -0.1, 1], mouth: b > 0 ? 0.95 : 0.35, lookX: b < 0 ? 0.0 : -0.5, lookY: b < 0 ? -0.05 : 0.5, blink: b < 0 ? 0.25 : 0, squash: 1 + 0.02 * Math.sin(t * 20) } }} />
        </Lift>
      </>
    );
  } else {
    // doors. a man in a very small hat.
    const a = t - HELL;
    const open = clamp01(spring01(a - 0.08, 1.7, 0.75));
    const k = glide(t, HELL, DUR);
    c = near(kcam(lerpV([0.0, 1.5, 4.5], [0, 1.36, 3.7], k), [0, 1.0, -0.6], 48));
    shake = add3(handheld(t, 0.01), [0, -0.1 * ring(a, 4, 5), 0]);
    expo = 1.02;
    const up = spring01(t - L("up").start + 0.1, 2.6, 0.5);
    body = (
      <>
        <color attach="background" args={["#ff7a24"]} />
        <Lights warm={1} k={0.95} />
        <pointLight position={[0, 1.6, -0.4]} color="#ff8a3a" intensity={9} distance={7} />
        <mesh position={[0, 1, -7]}><planeGeometry args={[24, 18]} /><meshBasicMaterial color="#ff7a20" toneMapped={false} /></mesh>
        {Array.from({ length: 46 }).map((_, i) => { const s = i % 2 ? 1 : -1; return <mesh key={i} geometry={foliageGeo} position={[s * (1.55 + 2.4 * hash(i * 3)), -0.3 + 3.6 * hash(i * 5), -2.1 - 3.5 * hash(i * 7)]} rotation={[i, i * 2, 0]} scale={0.6 + 0.5 * hash(i * 9)}><meshStandardMaterial color="#4b1a12" roughness={0.9} emissive="#ff3a08" emissiveIntensity={0.3} /></mesh>; })}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, -3]}><planeGeometry args={[14, 7]} /><meshStandardMaterial color="#5b2012" roughness={0.8} emissive="#ff4a10" emissiveIntensity={0.35} /></mesh>
        <Puffs t={t} max={70} list={[...flame(t, [-1.35, 0, -2.0], 0.5, 1.5, 22, 3), ...flame(t, [1.35, 0, -2.0], 0.5, 1.6, 22, 21), ...flame(t, [0, 0, -3.6], 1.2, 1.7, 22, 41)]} hot={0.95} />
        <Actor t={t} a={{ who: "berry", at: [0, 0, -1.15], spin: 0, scale: 1.2, face: <Cap />, pose: { mouth: Math.max(0.25, talk(t, L("up"))), blink: 0.28, handR: [0.62, 0.5 + 0.05 * Math.sin(t * 5), 0.35, clamp01(up)], tilt: 0.05 * up, squash: 1 + 0.03 * Math.sin(t * 4) } }} />
        <group position={[0, 0, -0.35]}>
          {[-1, 1].map((s) => <group key={s} position={[s * (0.55 + 1.02 * open), 1.25, 0]}><mesh geometry={BOX} material={DM.steel} scale={[1.1, 2.6, 0.06]} castShadow /><mesh geometry={BOX} material={DM.dark} position={[-s * 0.535, 0, 0.02]} scale={[0.03, 2.6, 0.05]} /></group>)}
          {[-1, 1].map((s) => <mesh key={`f${s}`} geometry={BOX} material={DM.frame} position={[s * 1.24, 1.25, 0.1]} scale={[0.26, 2.8, 0.2]} castShadow />)}
          <mesh geometry={BOX} material={DM.frame} position={[0, 2.68, 0.1]} scale={[2.75, 0.3, 0.2]} />
          {[-1, 1].map((s) => <mesh key={`w${s}`} geometry={BOX} material={DM.panel} position={[s * 2.2, 1.25, 0.06]} scale={[1.7, 4.4, 0.12]} />)}<mesh geometry={BOX} material={DM.panel} position={[0, 3.6, 0.06]} scale={[6, 1.6, 0.12]} />
        </group>
        <mesh geometry={BOX} material={DM.floor} position={[0, -0.05, 1]} scale={[5, 0.1, 2.6]} receiveShadow />
        <Actor t={t} a={{ who: "pip", at: [-0.84, -0.12, 0.75], spin: Math.PI - 0.5, scale: P * 0.8, face: <Helmet />, fx: bake(0.8, "pip"), pose: { fear: 1, mouth: 0.8, squash: 1 + 0.03 * Math.sin(t * 24), clasp: 0.6 } }} />
        <Actor t={t} a={{ who: "lemon", at: [0.84, -0.12, 0.75], spin: Math.PI + 0.5, scale: P * 0.78, lift: 0.14 * Math.abs(Math.sin(t * 8)) * win(a, 0.4, 0.6), face: <Helmet c="#ff5a3c" />, fx: bake(0.5, "lemon"), pose: { mouth: 0.8 } }} />
      </>
    );
  }
  return (
    <>
      <Exposure value={expo} />
      <CameraRig c={c} shake={shake} />
      {body}
    </>
  );
};
