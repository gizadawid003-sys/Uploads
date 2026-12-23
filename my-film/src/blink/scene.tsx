import { CameraRig, Cam, Exposure } from "../core/rig";
import { Actor, ActorDef } from "../kit/actor";
import { V3, cam as kcam, clamp01, hash, lerp, lerpV, smooth, win } from "../kit";
import { Chunks } from "../kit/fx";
import { add3, dart, glide, handheld, hit, ring, spring01, talk } from "../kit/motion";
import { BALL, BOX, Beard, CYL, Chair, EyeTape, PartyHat, RM, Room, Table, std } from "../kit/room";
import { lineAt } from "../kit/v2";
import { B1, B2, B3, CHOO, DAY, DUR, FINE, LATE, N, NOSE, PEP, RATE, RATE1, VO, WAKE, YOU, nthBlink } from "./timeline";

const P = 0.92;
const near = (c: Cam): Cam => ({ ...c, near: 0.05, far: 200 });
const L = (id: string) => lineAt(VO, id);
const X = { toast: std("#d99a4a", 0.8), crust: std("#9a5a24", 0.85), plate: std("#ffffff", 0.25), cake: std("#ffd7e6", 0.6), icing: std("#ff7fb0", 0.4), choc: std("#6b3a22", 0.6), box: std("#d9b98a", 0.8), steel: std("#e6e9ef", 0.2, 1), wood: std("#7a4524", 0.4), milk: std("#4fc3e8", 0.3) };
const TOP = 0.5;
const tbl: V3 = [0, 0, 0.62];

const Plate: React.FC<{ at: V3; children?: React.ReactNode; s?: number }> = ({ at, children, s = 1 }) => <group position={at} scale={s}><mesh geometry={CYL} material={X.plate} scale={[0.2, 0.016, 0.2]} castShadow receiveShadow />{children}</group>;
const Toast: React.FC<{ at: V3; r?: V3; bite?: number }> = ({ at, r = [0, 0, 0], bite = 0 }) => (
  <group position={at} rotation={r}><mesh geometry={BOX} material={X.crust} scale={[0.2, 0.2, 0.034]} castShadow /><mesh geometry={BOX} material={X.toast} scale={[0.17, 0.17, 0.04]} />{bite > 0 && <mesh geometry={BALL} material={X.toast} position={[0.1, 0.1, 0]} scale={0.03} />}<mesh geometry={BOX} position={[0.01, 0.01, 0.024]} rotation={[0, 0, 0.2]} scale={[0.07, 0.06, 0.012]}><meshStandardMaterial color="#ffe45c" roughness={0.25} /></mesh></group>
);
const Crumbs: React.FC<{ at: V3; n?: number; r?: number; m?: typeof X.toast }> = ({ at, n = 14, r = 0.2, m = X.toast }) => <>{Array.from({ length: n }).map((_, i) => <mesh key={i} geometry={BOX} material={m} position={[at[0] + r * (hash(i) - 0.5) * 2, at[1] + 0.008, at[2] + r * (hash(i * 3) - 0.5) * 1.6]} rotation={[0, i, 0]} scale={0.014 + 0.014 * hash(i * 7)} />)}</>;
const Cake: React.FC<{ t: number; at: V3; lit?: boolean; eaten?: boolean }> = ({ t, at, lit, eaten }) => (
  <group position={at}>
    <mesh geometry={CYL} material={X.plate} position={[0, 0.01, 0]} scale={[0.36, 0.02, 0.36]} castShadow receiveShadow />
    <mesh position={[0, 0.11, 0]} material={X.choc} castShadow><cylinderGeometry args={[0.28, 0.28, 0.18, 40, 1, false, 0, eaten ? 1.5 : Math.PI * 2]} /></mesh>
    <mesh position={[0, 0.215, 0]} material={X.icing} castShadow><cylinderGeometry args={[0.29, 0.29, 0.05, 40, 1, false, 0, eaten ? 1.5 : Math.PI * 2]} /></mesh>
    {!eaten && Array.from({ length: 7 }).map((_, i) => { const a = (i / 7) * 6.28; return <group key={i} position={[0.19 * Math.cos(a), 0.24, 0.19 * Math.sin(a)]}><mesh geometry={CYL} position={[0, 0.06, 0]} scale={[0.013, 0.12, 0.013]}><meshStandardMaterial color={["#4fc3ff", "#ffe14f", "#7dff9a"][i % 3]} /></mesh>{lit && <mesh geometry={BALL} position={[0.004 * Math.sin(t * 14 + i), 0.15, 0]} scale={[0.017, 0.034 + 0.005 * Math.sin(t * 17 + i * 2), 0.017]}><meshBasicMaterial color="#ffd257" toneMapped={false} /></mesh>}</group>; })}
  </group>
);
const Balloon: React.FC<{ t: number; at: V3; c: string; flat?: number; i: number }> = ({ t, at, c, flat = 0, i }) => {
  const y = lerp(at[1] + 0.04 * Math.sin(t * 1.4 + i), 0.12, flat);
  return <group position={[at[0] + 0.04 * Math.sin(t * 0.9 + i * 2), y, at[2]]}><mesh geometry={BALL} scale={[0.2 - 0.07 * flat, 0.25 - 0.17 * flat, 0.2 - 0.05 * flat]} castShadow><meshPhysicalMaterial color={c} roughness={0.2} clearcoat={0.8} /></mesh>{!flat && <mesh geometry={CYL} position={[0, -0.6, 0]} scale={[0.004, 0.72, 0.004]}><meshBasicMaterial color="#fff" /></mesh>}</group>;
};
const PizzaBox: React.FC<{ at: V3; r: number }> = ({ at, r }) => <mesh geometry={BOX} material={X.box} position={at} rotation={[0, r, 0]} scale={[0.4, 0.05, 0.4]} castShadow receiveShadow />;
const Grinder: React.FC<{ turn: number }> = ({ turn }) => (
  <group rotation={[0.15, 0, -2.5]}>
    <mesh geometry={CYL} material={X.wood} position={[0, 0.2, 0]} scale={[0.075, 0.4, 0.075]} castShadow /><mesh geometry={CYL} material={X.steel} position={[0, 0.41, 0]} scale={[0.08, 0.035, 0.08]} />
    <group position={[0, -0.04, 0]} rotation={[0, turn, 0]}><mesh geometry={BALL} material={X.wood} scale={[0.09, 0.075, 0.09]} castShadow /><mesh geometry={BOX} material={X.steel} position={[0.07, -0.04, 0]} scale={[0.15, 0.025, 0.03]} /><mesh geometry={BALL} material={X.steel} position={[0.14, -0.07, 0]} scale={0.03} /></group>
  </group>
);
/** the hour on the wall clock: jumps on every blink, sweeps through the counting bit */
export const hourAt = (t: number) => {
  if (t < B1) return 8;
  if (t < B2) return 9;
  if (t < B3) return 19;
  if (t < RATE) return 20;
  if (t < FINE) { let h = 20; for (let i = 1; i <= N; i++) h += smooth(win(t, nthBlink(i) - 0.04, nthBlink(i) + 0.14)); return h; }
  if (t < DAY) return 11.2;
  if (t < PEP) return 12 + (t - DAY) * 1.2;
  if (t < CHOO + 0.22) return 11.4;
  return 15.7;
};
const eye = (t: number, b: number) => clamp01(1.25 - Math.abs(t - b) / 0.07);

export const BlinkScene: React.FC<{ t: number }> = ({ t }) => {
  const h = hourAt(t);
  let c: Cam;
  let shake: V3 = [0, 0, 0];
  let expo = 0.98;
  let body: React.ReactNode;
  if (t < B2) {
    // frame 0: toast on its way to an open mouth. then it isn't.
    const gone = t >= B1;
    const a = t - B1;
    const k = glide(t, 0, B2);
    c = near(kcam(lerpV([0.32, 1.16, 3.05], [-0.16, 1.1, 2.62], k), [lerp(0.02, 0.1, k), lerp(0.95, 0.98, k), 0], 50));
    shake = add3(handheld(t, 0.012), [0, 0.03 * ring(a, 7, 6), 0]);
    const bite = smooth(win(t, 0, B1 + 0.1));
    body = (
      <Room h={h}>
        <Table at={tbl} />
        <Actor t={t} a={{ who: "pip", at: [gone ? -0.44 : 0, 0.05, -0.08], spin: gone ? 0.35 * spring01(a - 0.25, 2.6, 0.6) : 0, scale: P, blinks: false, pose: { blink: eye(t, B1), mouth: gone ? 0.35 + 0.4 * hit(a, 0.7) : lerp(0.75, 1, bite), fear: gone ? smooth(win(a, 0.25, 0.4)) : 0, lookX: gone ? lerp(0, 0.9, spring01(a - 0.3, 3, 0.6)) : 0, lookY: gone ? -0.4 + 0.5 * smooth(win(a, 0.6, 0.8)) : -0.5, handL: gone ? undefined : [-0.18, lerp(-0.34, -0.14, bite), 0.62, 1], handR: gone ? undefined : [0.18, lerp(-0.34, -0.14, bite), 0.62, 1], squash: 1 + 0.06 * ring(a - 0.25, 5, 5) } }} />
        {!gone && <Toast at={[0, lerp(0.62, 0.79, bite), 0.52]} r={[-0.25, 0, 0]} />}
        {gone && <Actor t={t} a={{ who: "lemon", at: [0.46, 0.05, -0.04], spin: -0.25, scale: P * 0.95, blinks: false, pose: { mouth: 0.15 + 0.4 * Math.abs(Math.sin(a * 13)), squash: 1 + 0.045 * Math.sin(a * 26), lookX: -0.7 * smooth(win(a, 0.7, 0.85)), blink: 0.18, handR: [0.42, -0.2, 0.5, 1] } }} />}
        <Plate at={[0, TOP + 0.01, 0.72]}>{!gone && <Toast at={[0.02, 0.035, 0]} r={[-1.55, 0, 0.4]} />}</Plate>
        {gone && <Crumbs at={[0.1, TOP + 0.01, 0.74]} n={26} r={0.3} />}
        <mesh geometry={CYL} material={X.milk} position={[-0.42, TOP + 0.09, 0.78]} scale={[0.07, 0.18, 0.07]} castShadow />
      </Room>
    );
  } else if (t < RATE) {
    const over = t >= B3;
    const a = over ? t - B3 : t - B2;
    const k = glide(t, B2, RATE);
    c = near(kcam(lerpV([0.0, 1.3, 4.35], [0.12, 1.2, 3.8], k), [0, lerp(0.98, 0.92, k), 0], 50));
    shake = handheld(t, 0.014);
    const cols = ["#ff5a6e", "#4fc3ff", "#ffe14f", "#7dff9a", "#c98bff"];
    const cheer = (o: number): ActorDef["pose"] => ({ armsUp: 0.85 + 0.15 * Math.sin(t * 13 + o), mouth: 0.9, squash: 1 + 0.06 * Math.sin(t * 13 + o) });
    body = (
      <Room h={h}>
        <Table at={tbl} />
        {([[-1.25, 2.1, -0.9], [-0.75, 2.45, -1.1], [0.35, 2.55, -1.2], [1.35, 2.0, -0.8], [0.9, 2.42, -1.05]] as V3[]).map((p, i) => <Balloon key={i} t={t} at={over ? [p[0] * 0.95, 0, p[2] + 0.75] : p} c={cols[i]} i={i} flat={over ? 1 : 0} />)}
        {Array.from({ length: 13 }).map((_, i) => { const u = i / 12; return <mesh key={i} position={[lerp(-2, 2, u), 3.0 - 0.45 * Math.sin(Math.PI * u) - (over ? 1.15 * u : 0), -1.7]} rotation={[0, 0, Math.PI]}><coneGeometry args={[0.12, 0.24, 3]} /><meshStandardMaterial color={cols[i % 5]} side={2} /></mesh>; })}
        <Actor t={t} a={{ who: "pip", at: [0, 0.05, -0.1], spin: 0, scale: P, blinks: false, face: <PartyHat />, pose: over ? { blink: eye(t, B3), fear: smooth(win(a, 0.12, 0.25)), mouth: 0.9, lookX: 0.8 * Math.sin(a * 6), lookY: -0.2, squash: 1 + 0.05 * ring(a, 5, 5) } : { blink: eye(t, B2) || eye(t, B3), mouth: lerp(0.3, 0.9, smooth(win(a, 0.1, 0.6))), pitch: 0.12 * smooth(win(a, 0.4, 0.9)), lookY: -0.4, spread: 0.5 } }} />
        {!over && ([["lemon", -0.78, 0.35], ["lime", 0.8, -0.35], ["plum", -1.2, 0.5], ["berry", 1.25, -0.5]] as const).map(([w, x, s], i) => <Actor key={w} t={t} a={{ who: w, at: [x, 0, i > 1 ? -0.95 : -0.35], spin: s, scale: P * 0.92, lift: 0.1 * Math.abs(Math.sin(t * 6.5 + i * 1.3)), face: <PartyHat c={cols[(i + 2) % 5]} />, pose: cheer(i * 1.7) }} />)}
        {over && <Actor t={t} a={{ who: "lemon", at: [0.68, 0.32 + 0.012 * Math.sin(a * 5), 0.5], spin: -0.5, scale: P * 0.86, blinks: false, face: <PartyHat c="#ffe14f" />, pose: { blink: 1, mouth: 0.35 + 0.25 * Math.sin(a * 5), pitch: 0.95, tuck: 0.6 } }} />}
        <Cake t={t} at={over ? [-0.12, TOP, 0.72] : [0, TOP, 0.72]} lit={!over} eaten={over} />
        {over && <><Crumbs at={[0.1, TOP, 0.72]} n={34} r={0.62} m={X.choc} /><Crumbs at={[0, 0.02, 1.0]} n={40} r={1.1} m={X.icing} /></>}
      </Room>
    );
  } else if (t < FINE) {
    // fifteen blinks: Pip stays put, the rest of the room lives a whole day
    const n = Array.from({ length: N }).filter((_, i) => t > nthBlink(i + 1)).length;
    const last = n ? nthBlink(n) : RATE - 1;
    const a = t - last;
    const k = glide(t, RATE, FINE);
    c = near(kcam(lerpV([-0.4, 1.15, 4.5], [0.3, 1.3, 5.0], k), [0, lerp(0.95, 1.0, k), 0], 50));
    shake = handheld(t, 0.012);
    const pop = 1 + 0.09 * ring(a, 6, 7);
    const LEM: ActorDef[] = [
      { who: "lemon", at: [0.92, 0, 0.1], spin: -0.4, pose: { mouth: 0.8, armsUp: 0.9 } },
      { who: "lemon", at: [-0.95, 0.42, -0.5], spin: 0.3, pose: { blink: 1, tilt: 1.35, mouth: 0.3 } },
      { who: "lemon", at: [0.92, 0, 0.4], spin: -0.9, pose: { spread: 1, liftR: 0.9, tilt: 0.25, mouth: 0.9 } },
      { who: "lemon", at: [-0.92, 0, 0.4], spin: 0.7, pose: { mouth: 1, handR: [0.3, 0.1, 0.55, 1] } },
      { who: "lemon", at: [0.95, 0.35, -0.4], spin: 0, pose: { shoot: 1, mouth: 0.9 } },
    ];
    const l = LEM[n % 5];
    body = (
      <Room h={h}>
        <Chair at={[0, 0, -0.12]} />
        <Actor t={t} a={{ who: "pip", at: [0, 0.38, 0.02], spin: 0, scale: P, blinks: false, pose: { blink: Math.max(0, ...Array.from({ length: N }).map((_, i) => eye(t, nthBlink(i + 1)))), tuck: 0.75, fear: 0.75, mouth: 0.35 + 0.4 * hit(a, 0.2), lookX: l.at[0] * 0.8, squash: 1 + 0.03 * ring(a, 6, 7), tired: win(n, 4, 14) } }} />
        <Actor t={t} a={{ ...l, scale: P * 0.95 * pop, blinks: false }} />
        {Array.from({ length: Math.floor(n * 0.8) }).map((_, i) => <PizzaBox key={i} at={[-1.0 + (i % 2) * 2.1, 0.03 + Math.floor(i / 2) * 0.055, 1.0]} r={hash(i) * 0.6} />)}
        <Crumbs at={[0, 0.02, 0.9]} n={n * 4} r={1.3} />
      </Room>
    );
  } else if (t < DAY) {
    // tape. obviously.
    const a = t - FINE;
    const k = glide(t, FINE, DAY);
    c = near(kcam(lerpV([0.1, 1.0, 2.45], [-0.05, 0.97, 1.95], k), [0, lerp(0.84, 0.86, k), 0.1], 46));
    shake = handheld(t, 0.008);
    body = (
      <Room h={h}>
        <Actor t={t} a={{ who: "pip", at: [0, 0, 0], spin: 0, scale: P, blinks: false, face: <EyeTape k={spring01(a, 3, 0.5)} />, pose: { blink: -0.28, mouth: Math.max(0.12, talk(t, L("fine"))), lookX: 0.07 * Math.sin(t * 37), lookY: 0.05 * Math.sin(t * 31), handL: [-0.5, -0.12, 0.3, 0.7], squash: 1 + 0.05 * ring(a, 5, 5) } }} />
      </Room>
    );
  } else if (t < PEP) {
    // what one ordinary day of blinking would cost
    const a = t - DAY;
    const k = win(t, DAY, PEP);
    const g = smooth(k * 1.15);
    c = near(kcam(lerpV([-0.3, 1.0, 3.0], [0.2, 1.25, 3.9], glide(t, DAY, PEP)), [0, lerp(0.92, 1.02, k), 0], 50));
    shake = handheld(t, 0.01);
    const s = k * 6.4; // seasons go by outside
    const hills = ["#7fd05a", "#4fa845", "#e08a2e", "#f4f7ff"][Math.floor(s) % 4];
    body = (
      <Room h={h} ruin={g} hills={hills} clock={false}>
        <Chair at={[0, 0, -0.12]} m={RM.teal} />
        <Actor t={t} a={{ who: "pip", at: [0, 0.38, 0.02], spin: 0, scale: P, blinks: false, fx: { shrivel: 0.45 * g }, face: <Beard k={1.7 * g} />, pose: { tuck: 0.75, fear: 0.35, mouth: 0.25, blink: 0.12 + 0.18 * g, lookX: 0.6 * Math.sin(a * 2.2), tired: g } }} />
        {Array.from({ length: 46 }).map((_, i) => { const t0 = (i / 46) * 2.9, u = (a - t0) / 0.95; if (u <= 0 || u >= 1) return null; const th = hash(i * 3) * 1.4 - 0.7; return <group key={i} position={[1.0 + 2.2 * u * Math.sin(th) - 0.8 * u, 1.55 + 0.9 * u - 1.7 * u * u, -1.7 + 4.2 * u]} rotation={[u * 5 + i, u * 4, i]}><mesh><planeGeometry args={[0.26, 0.3]} /><meshStandardMaterial color="#fffdf5" side={2} roughness={0.8} /></mesh><mesh position={[0, 0.11, 0.002]}><planeGeometry args={[0.26, 0.08]} /><meshStandardMaterial color="#e2483a" side={2} /></mesh></group>; })}
        <mesh geometry={BOX} position={[0.98, 1.42, -1.84]} scale={[0.46, 0.5, 0.05]} castShadow><meshStandardMaterial color="#fffdf5" /></mesh><mesh geometry={BOX} material={RM.red} position={[0.98, 1.62, -1.83]} scale={[0.47, 0.13, 0.06]} />
      </Room>
    );
  } else if (t < CHOO + 0.24) {
    const a = t - PEP;
    const u = smooth(win(t, NOSE - 0.25, CHOO));
    const b = t - CHOO;
    const k = glide(t, PEP, CHOO);
    c = near(kcam(lerpV([0.3, 1.2, 3.15], [-0.04, 1.1, 2.0], smooth(k * 0.9)), [lerp(0.18, 0, k), lerp(1.12, 1.02, k), 0], 48));
    shake = handheld(t, 0.01 + 0.03 * u, 0.8 * u);
    body = (
      <Room h={h}>
        <Actor t={t} a={{ who: "pip", at: [0, 0, 0], spin: 0, scale: P, blinks: false, face: <EyeTape />, pose: { blink: -0.28, fear: u, mouth: b > 0 ? 1 : 0.15 + 0.85 * u, lookX: a < 1 ? 0.7 : 0, lookY: a < 1 ? 0.8 : 0.5 * (1 - u), pitch: b > 0 ? 0.55 * smooth(b / 0.07) : -0.34 * u, squash: b > 0 ? 0.84 : 1 + 0.16 * u + 0.02 * Math.sin(t * 60) * u, spread: 0.5 * u, flail: 0.3 * u, phase: t * 40 } }} />
        <Actor t={t} a={{ who: "lemon", at: [0.86, 0.42, -0.12], spin: -0.5, scale: P * 0.95, held: <Grinder turn={t * 14 * (1 - u)} />, pose: { mouth: 0.8, lookX: -0.9, lookY: -0.3, handL: [-0.72, 0.62, 0.35, 1], handR: [-0.35, 0.86, 0.38, 0.9], tilt: 0.05 * Math.sin(t * 14), blink: 0.15 } }} />
        <mesh geometry={CYL} material={RM.wood} position={[0.86, 0.21, -0.12]} scale={[0.27, 0.42, 0.27]} castShadow receiveShadow />
        {Array.from({ length: 60 }).map((_, i) => { const t0 = PEP + 0.15 + hash(i) * 1.7, u2 = (t - t0) / 0.75; if (u2 <= 0 || u2 >= 1) return null; return <mesh key={i} geometry={BOX} material={RM.black} position={[0.13 - 0.16 * u2 + 0.16 * (hash(i * 3) - 0.5), 1.62 - 0.72 * u2 * (0.4 + 0.6 * u2), 0.26 + 0.22 * hash(i * 5)]} rotation={[i, i * 2, 0]} scale={0.014 + 0.01 * hash(i * 7)} />; })}
        {b > 0 && <Chunks a={b} at={[0, 0.95, 0.5]} n={90} v={3.4} up={0.8} g={3} size={0.03} color="#d8f3ff" dir={[0, 0, 1]} />}
      </Room>
    );
  } else {
    // one sneeze = the longest blink of the lot
    const a = t - WAKE;
    const face = t >= YOU;
    const k = face ? glide(t, YOU, DUR) : glide(t, WAKE, YOU);
    c = face ? near(kcam(lerpV([-0.36, 1.0, 2.5], [-0.42, 0.97, 1.6], k), [-0.42, lerp(0.86, 0.92, k), 0.1], 46)) : near(kcam(lerpV([0.0, 1.12, 3.0], [0.1, 1.2, 3.7], k), [0, 1.0, 0], 50));
    shake = handheld(t, 0.01);
    const turn = spring01(t - LATE + 0.15, 2.4, 0.6);
    body = (
      <Room h={h} ruin={1} hills="#e08a2e">
        <Actor t={t} a={{ who: "pip", at: [-0.45, 0, 0], spin: face ? 0 : lerp(0, 0.5, clamp01(turn)), scale: P, blinks: false, fx: { shrivel: 0.4 }, face: <><Beard k={1.5} /><EyeTape loose={1} /></>, pose: face ? { mouth: talk(t, L("you")), lookX: 0, lookY: 0, blink: Math.max(eye(t, YOU + 0.5), eye(t, DUR - 0.03)), handR: [0.3, 0.02, 0.85, spring01(t - YOU - 0.05, 2.6, 0.6)], squash: 1 + 0.02 * Math.sin(t * 8) } : { fear: 1, mouth: 0.7, blink: eye(t, WAKE + 0.35), lookX: a < 0.6 ? 0.9 * Math.sin(a * 9) : 0.9 * clamp01(turn), lookY: a < 0.6 ? 0.4 : 0, squash: 1 + 0.07 * ring(a, 4, 4) } }} />
        <Actor t={t} a={{ who: "lemon", at: [0.55, 0, -0.05], spin: -0.4, scale: P * 0.95, blinks: false, fx: { bodyColor: "#ffd23f" }, face: <><Beard k={2.1} /><PartyHat /></>, held: undefined, pose: { mouth: talk(t, L("late")), lookX: face ? -0.6 : -0.7 * clamp01(turn), blink: 0.32, handR: [0.62, 0.05, 0.45, 0.9], tilt: 0.04 * Math.sin(t * 2) } }} />
        <Crumbs at={[0, 0.02, 0.6]} n={40} r={1.3} m={RM.leaf} />
      </Room>
    );
  }
  const [dx, dy] = dart(t, 1);
  void dx; void dy; void RATE1;
  return (
    <>
      <Exposure value={expo} />
      <CameraRig c={c} shake={shake} />
      {body}
    </>
  );
};
