import * as THREE from "three";
import { CameraRig, Cam, Exposure } from "../core/rig";
import { V3, bump, cam as kcam, clamp01, hash, lerp, lerpV, smooth, win } from "../kit";
import { Glow } from "../kit/fx";
import { Look } from "../kit/look";
import { add3, glide, handheld, hit, ring, spring01 } from "../kit/motion";
import { BALL } from "../kit/room";
import { Bod, Fruit, into, out } from "../float/people";
import { Baby, BabyProps, BROWTOP, CRADLE_HEAD, Cradle, FluffCape, LID, Moon, Paw, Tear } from "./creature";
import { Above, BED, BED_TOP, BedBoat, Blanket, Cape, Roof, Room, Splash, Street, Wave, boltAt, waterY } from "./world";
import { Mist } from "../cloud/world";
import { BLINK, BOLT, CALM, CHECK, CLOSE, COLD, CURL, DUR, GIFT, HOUR, LAY, LOCK, MONTH, NEAR, OFF, OPEN, PAT, PAW, POP, ROOF, RUN, SPLASH, SURF, TEAR, TELL, WOB } from "./timeline";

const PK = 0.9, PY = 0.735;
const k01 = (t: number, a: number, b: number) => smooth(win(t, a, b));
const mix = lerpV;
type Shot = { c: Cam; shake?: V3; expo: number; focus: V3; range?: number; blur?: number; bloom?: number; body: React.ReactNode };
const near = (c: Cam): Cam => ({ ...c, near: 0.05, far: 140 });
const H = (b: Bod, p: V3, w = 1): [number, number, number, number] => { const q = into(p, b); return [q[0], q[1], q[2], w]; };
const pip = (x: number, y: number, z: number, o: Partial<Bod> = {}): Bod => ({ c: [x, y, z], k: PK, ...o });
/** a point in the baby's head space -> world */
const BW = (b: { at: V3; s?: number; rx?: number; ry?: number; rz?: number }, p: V3): V3 => { const v = new THREE.Vector3(...p).multiplyScalar(b.s ?? 1).applyEuler(new THREE.Euler(b.rx ?? 0, b.ry ?? 0, b.rz ?? 0)); return add3(b.at, [v.x, v.y, v.z]); };
const snowM = new THREE.MeshStandardMaterial({ color: "#e8efff", roughness: 1 });
const wetM = new THREE.MeshPhysicalMaterial({ color: "#dff3ff", roughness: 0.02, clearcoat: 1, transparent: true, opacity: 0.8, emissive: "#9fd8ff", emissiveIntensity: 0.3 });
const Tears: React.FC<{ k: number }> = ({ k }) => k <= 0.02 ? null : <>{[-1, 1].map((s) => <mesh key={s} geometry={BALL} material={wetM} position={[s * 0.155, 0.022, 0.478]} scale={[0.075 * k, 0.022 * k, 0.022]} />)}</>;
const HUG = { handL: [-0.12, -0.2, 0.52, 1] as [number, number, number, number], handR: [0.14, -0.16, 0.52, 1] as [number, number, number, number] };

/* the roof, framed the same way at the start and the end so it loops */
const MOON: { at: V3; r: number } = { at: [0, 5.15, -14], r: 4.6 };
const FRAME0 = kcam([0, 0.95, 3.35], [0, 1.12, 0], 52);

const shot = (t: number): Shot => {
  /* 1. something in the Moon is looking at him */
  if (t < POP) {
    const bl = bump(t, BLINK, BLINK + 0.17, 0.07, 0.09), p = glide(t, 0, POP, 0.3), rum = k01(t, 0.75, POP);
    return {
      c: near(kcam(mix(FRAME0.pos, [0, 0.98, 3.05], p), mix(FRAME0.look, [0, 1.2, 0], p), 52)), shake: add3(handheld(t, 0.008, 0.1), [0.012 * rum * Math.sin(t * 71), 0.012 * rum * Math.sin(t * 83), 0]), expo: 1.12, focus: [0, 0.9, 0.2], range: 60, blur: 0.4, bloom: 0.7,
      body: (
        <Roof t={t} moon={1}>
          <Moon t={t} {...MOON} at={add3(MOON.at, [0.05 * rum * Math.sin(t * 60), 0.05 * rum * Math.sin(t * 77), 0])} crack={0.8 + 0.2 * rum} open={0.42 + 0.1 * rum} eye={{ look: [0.1, -0.45], blink: bl, wet: 0.6, reflect: 1 }} glow={1} />
          <Fruit t={t} b={pip(0, PY, 0, { ry: 0.18 * Math.sin(t * 1.3) })} blinks={false} pose={{ fear: 0.9, mouth: lerp(0.2, 0.55, k01(t, BLINK, BLINK + 0.2)), lookX: 0.55 * Math.sin(t * 6) * (t < 0.45 ? 1 : 0.2), lookY: lerp(0.2, 0.85, k01(t, 0.05, 0.3)), squash: 1 + 0.02 * Math.sin(t * 38), ...HUG, flutter: 0.4 * rum, phase: t * 60 }} hat={<Cape t={t} />} />
        </Roof>
      ),
    };
  }
  /* 2. it hatches, and it thinks he's its mom */
  if (t < RUN) {
    const a = t - POP, up = clamp01(spring01(a - 0.05, 1.7, 0.42)), lean = glide(t, POP + 0.45, RUN, 0.4), turn = k01(a, 0.1, 0.3) * (1 - k01(a, 0.75, 0.95));
    const bb: BabyProps = { t, at: [0.25 * Math.sin(a * 4) * (1 - lean), lerp(0.2, 5.4, up) - 0.9 * lean, lerp(-14, -9.2, lean)], s: 3.7, rx: 0.28 * lean, rz: 0.14 * Math.sin(a * 5) };
    return {
      c: near(kcam(mix([0, 0.98, 3.2], [0, 1.0, 3.4], lean), mix([0, 1.35, 0], [0, 1.42, 0], lean), 54)), shake: add3(handheld(t, 0.01, 0.2), [0, 0.1 * ring(a, 8, 5), 0]), expo: 1.1, focus: [0, 0.9, 0.2], range: 60, blur: 0.4, bloom: 0.75,
      body: (
        <Roof t={t} moon={1}>
          <Moon t={t} at={MOON.at} r={MOON.r} burst={a} glow={1} open={1} />
          <Glow at={[0, 5.3, -12]} s={22} color="#fff2cf" k={0.9 * hit(a, 0.4)} />
          <Baby {...bb} cap={1} smile={1} open={0.35 + 0.5 * bump(a, 0.2, 1.1, 0.15, 0.4)} look={[0, -0.75]} blink={a < 0.12 ? 1 : bump(a, 0.55, 0.68, 0.05, 0.05)} ears={[0.35 + 0.5 * ring(a, 2.2, 2.5), 0.35 + 0.5 * ring(a - 0.06, 2.2, 2.5)]} pawL={[-0.95 - 0.1 * Math.sin(a * 9), lerp(-1.1, -0.72, lean), 0.95]} pawR={[0.95 + 0.1 * Math.sin(a * 9 + 1), lerp(-1.1, -0.72, lean), 0.95]} reflect={1} glow={0.5} />
          <Fruit t={t} b={pip(0, PY + 0.12 * hit(a, 0.35), 0, { ry: lerp(0, 2.5, turn) })} blinks={false} pose={{ fear: 0.95, mouth: lerp(0.9, 0.12, k01(a, 0.8, 1.0)), lookX: 0, lookY: turn > 0.3 ? 0.8 : lerp(0.3, 0, k01(a, 0.9, 1.05)), squash: 1 + 0.09 * ring(a, 4, 5), handL: [-0.55, 0.1, 0.25, 1 - k01(a, 0.8, 1)], handR: [0.55, 0.1, 0.25, 1 - k01(a, 0.8, 1)], flutter: 1 - lean, phase: t * 60 }} hat={<Cape t={t} wind={hit(a, 0.9)} />} />
        </Roof>
      ),
    };
  }
  /* 3. he runs, it follows */
  if (t < LOCK) {
    const a = t - RUN, st = t - PAW, z = -5.2 + 4.7 * a, ph = a * 21, big = glide(t, RUN, LOCK, 0.4), hop = clamp01(1 - st / 0.55) * (st > 0 ? 1 : 0);
    const b = pip(0.14 * Math.sin(a * 5), PY + 0.07 * Math.abs(Math.sin(ph)) + 0.32 * bump(t, PAW, PAW + 0.42, 0.18, 0.22), z, { rx: 0.2, rz: 0.08 * Math.sin(ph * 0.5) });
    return {
      c: near(kcam([0.05, 0.5 + 0.08 * big, z + 3.2], [0.04, 1.5, z], 68)), shake: add3(handheld(t, 0.02, 0.4), [0, 0.16 * ring(st, 9, 6) + 0.02 * Math.sin(ph * 2), 0]), expo: 1.12, focus: [0, 0.8, z], range: 60, blur: 0.4, bloom: 0.8,
      body: (
        <Street t={t} moon={0.75} hop={hop}>
          <Baby t={t} at={[0.7 * Math.sin(a * 3.4), lerp(7.4, 9.0, big) + 0.35 * Math.abs(Math.sin(a * 5)), z - 13.5 + 1.2 * big]} s={3.5} rx={0.3} rz={0.12 * Math.sin(a * 3.4)} cap={1} smile={1} open={0.7} look={[-0.3 * Math.sin(a * 3.4), -0.6]} ears={[0.45 + 0.4 * Math.sin(a * 9), 0.45 + 0.4 * Math.cos(a * 9)]} glow={0.4} body />
          <Paw t={t} at={[-1.05, lerp(7, 0.12, st < 0 ? clamp01(1 + st / 0.34) ** 2.2 : 1), z - 4.6 - 3.4 * Math.max(0, st) ]} s={1.15} ry={-0.2} rx={-0.12} rz={0.34} curl={0.25 * hit(st, 0.4)} />
          <Fruit t={t} b={b} blinks={false} pose={{ run: 1 - 0.7 * bump(t, PAW, PAW + 0.42, 0.18, 0.22), stride: ph, mouth: 0.95, fear: 1, lookX: 0.5 * Math.sin(a * 7), lookY: 0.15, flutter: 1, phase: t * 60, squash: 1 + 0.08 * ring(st, 4, 6) }} hat={<Cape t={t} wind={0.9} swing={0.3 * Math.sin(ph)} />} />
        </Street>
      ),
    };
  }
  /* 4. safe */
  if (t < ROOF) {
    const a = t - LOCK, bo = k01(t, BOLT - 0.1, BOLT + 0.04), ph = k01(t, BOLT + 0.15, BOLT + 0.4), rat = k01(t, ROOF - 0.3, ROOF - 0.12);
    const b = pip(-0.42, PY - 0.12 * ph + 0.01 * Math.sin(t * 60) * rat, -1.18, { ry: lerp(0.75, 0.2, ph), rz: 0.05 * ph });
    return {
      c: near(kcam(mix([0.05, 1.15, 2.1], [-0.05, 1.05, 1.7], glide(t, LOCK, ROOF, 0.4)), [-0.32, 0.9, -1.2], 50)), shake: add3(handheld(t, 0.01, 0.1), [0.01 * rat * Math.sin(t * 70), 0.04 * ring(a - 0.02, 9, 7) + 0.03 * ring(t - BOLT, 10, 8), 0]), expo: 1.1, focus: [-0.4, 0.8, -0.8], range: 1.6, blur: 1.6, bloom: 0.6,
      body: (
        <Room t={t} lid={0} moon={0.4} shake={rat} bolt={bo}>
          <Fruit t={t} b={b} blinks={false} pose={{ mouth: lerp(0.6, 0.32, ph) - 0.2 * rat, fear: lerp(0.95, 0.3, ph) + 0.6 * rat, blink: ph * (1 - rat) * 0.96, lookX: rat * 0.2, lookY: 0.9 * rat, tired: 0.2, squash: 1 + 0.06 * ring(t - BOLT, 4, 6) - 0.03 * ph, handR: H(b, add3(boltAt(bo), [0, 0, 0.1]), 1 - ph), handL: [-0.52, -0.2, 0.05, 1] }} hat={<Cape t={t} swing={0.3 * ring(a, 2, 3)} />} />
        </Room>
      ),
    };
  }
  const BT: V3 = [BED.at[0], BED.top + PY, BED.at[2]]; // Pip standing on his bed
  /* 5. the roof comes off */
  if (t < TELL) {
    const a = t - ROOF, lid = glide(t, ROOF, ROOF + 0.85, 0.35), peek = clamp01(spring01(a - 0.22, 1.6, 0.55)), j = clamp01((a - 0.34) / 0.36), c0: V3 = [-0.42, PY - 0.1, -0.95];
    const b: Bod = pip(lerp(c0[0], BT[0], j), lerp(c0[1], BT[1], j) + 0.45 * Math.sin(j * 3.1416), lerp(c0[2], BT[2], j), { ry: lerp(0.2, -0.35, j), rz: -0.3 * Math.sin(j * 3.1416) });
    return {
      c: near(kcam(mix([0.05, 0.65, 2.95], [0.25, 0.8, 3.05], glide(t, ROOF, TELL, 0.4)), mix([0, 1.35, -0.8], [0.3, 1.97, -0.8], k01(a, 0.05, 0.6)), 60)), shake: add3(handheld(t, 0.012, 0.2), [0, 0.07 * ring(a, 8, 5) + 0.03 * ring(a - 0.7, 8, 7), 0]), expo: 1.12, focus: [0.2, 1.1, -0.8], range: 60, blur: 0.4, bloom: 0.7,
      body: (
        <Room t={t} lid={lid} moon={0.4 + 0.5 * lid} shake={1 - k01(a, 0.5, 0.9)} bolt={1}>
          <Baby t={t} at={[0.15, lerp(8.2, 5.5, peek), -4.6]} s={1.95} rx={0.3} rz={0.16 * Math.sin(a * 4)} cap={1} smile={1} open={0.3 + 0.5 * bump(a, 0.45, 1.1, 0.12, 0.3)} look={[0.25, -0.85]} blink={bump(a, 0.82, 0.96, 0.05, 0.06)} ears={[0.5 + 0.4 * ring(a - 0.3, 2, 2.5), 0.5 + 0.4 * ring(a - 0.36, 2, 2.5)]} pawL={[-1.15, -0.95, 1.0]} pawR={[1.15, -0.95, 1.0]} glow={0.45} reflect={1} />
          <Fruit t={t} b={b} blinks={false} pose={{ mouth: 0.95, fear: 1, lookX: -0.1, lookY: 0.95, armsUp: 0.7 * Math.sin(j * 3.1416), squash: 1 + 0.08 * ring(a, 4, 5) - 0.12 * hit(a - 0.7, 0.25), tuck: 0.6 * Math.sin(j * 3.1416) }} hat={<Cape t={t} wind={0.5 * lid} />} />
        </Room>
      ),
    };
  }
  /* 6. he tells it */
  if (t < WOB) {
    const a = t - TELL, wag = Math.sin(a * 13), pt = bump(t, TELL + 0.15, WOB - 0.1, 0.15, 0.2);
    const b = pip(BT[0], BT[1] + 0.03 * Math.abs(wag), BT[2] + 0.1, { ry: -0.62, rz: -0.05 + 0.03 * wag });
    return {
      c: near(kcam(mix([0.72, 1.0, 1.1], [0.66, 1.0, 0.95], glide(t, TELL, WOB, 0.4)), [0.66, 1.62, -0.8], 66)), shake: handheld(t, 0.01, 0.1), expo: 1.12, focus: [0.3, 1.2, -0.6], range: 60, blur: 0.4, bloom: 0.7,
      body: (
        <Room t={t} lid={1} moon={0.9} bolt={1}>
          <Baby t={t} at={[0.32, 4.95, -4.5]} s={1.72} rx={0.26} ry={0.1} rz={lerp(0.05, -0.22, k01(a, 0.35, 0.7))} cap={1} smile={lerp(0.9, 0.1, k01(a, 1.0, 1.5))} open={0.15 * (1 - k01(a, 0.9, 1.3))} look={[0.4, -0.85]} blink={bump(a, 0.75, 0.9, 0.05, 0.06)} worry={0.5 * k01(a, 1.1, 1.6)} ears={[0.3 + 0.4 * k01(a, 0.35, 0.7), 0.25 + 0.5 * k01(a, 1.1, 1.5)]} glow={0.45} reflect={1} />
          <Fruit t={t} b={b} blinks={false} pose={{ mouth: 0.2 + 0.5 * Math.abs(Math.sin(a * 9)), fear: 0.12, lookX: -0.55, lookY: 0.7, handR: [0.24 + 0.1 * wag, 0.62, 0.42, pt], handL: [-0.5, -0.28, 0.3, 1], squash: 1 + 0.025 * wag }} hat={<Cape t={t} swing={0.15 * wag} />} />
        </Room>
      ),
    };
  }
  /* 7. bad idea */
  if (t < SPLASH) {
    const a = t - WOB, w = k01(t, TEAR - 0.42, TEAR - 0.18), dr = t - TEAR, wob = (1 - w) * k01(a, 0.05, 0.4);
    const bb: BabyProps = { t, at: [0.38, 5.05 + 0.05 * Math.sin(t * 30) * w, -4.4], s: 1.85, rx: 0.24 - 0.12 * w, rz: 0.03 * Math.sin(t * 24) * w };
    const l = BW(bb, LID[1]), ty = Math.max(-2, l[1] - 5 * Math.max(0, dr) ** 2 * 2.6);
    return {
      c: near(kcam(mix([0.4, 1.05, 2.6], [0.45, 1.15, 2.05], glide(t, WOB, TEAR, 0.45)), mix(mix([0.42, 1.85, -0.8], [0.45, 1.8, -0.8], k01(a, 0, 1.1)), [0.5, 1.7, -0.8], k01(dr, 0.08, 0.45)), 58)), shake: add3(handheld(t, 0.01, 0.1), [0.035 * w * Math.sin(t * 57), 0.035 * w * Math.sin(t * 66), 0]), expo: 1.12, focus: [0, 2, -2.5], range: 60, blur: 0.4, bloom: 0.7,
      body: (
        <Room t={t} lid={1} moon={0.9} bolt={1} shake={w}>
          <Baby {...bb} cap={1} smile={lerp(-0.45 - 0.35 * Math.abs(Math.sin(t * 17)) * wob, -1, w)} open={lerp(0.05 + 0.05 * wob * Math.sin(t * 23), 1, w)} look={[0.25, -0.8 + 0.5 * w]} worry={k01(a, 0, 0.4)} wet={k01(a, 0.25, 1.0)} blink={0.3 * w + bump(a, 0.5, 0.64, 0.05, 0.05)} ears={[lerp(0.6, 1, k01(a, 0, 0.3)) - 0.3 * w * Math.abs(Math.sin(t * 24)), lerp(0.6, 1, k01(a, 0.06, 0.36)) - 0.3 * w * Math.abs(Math.cos(t * 24))]} glow={0.45} />
          {dr > -0.35 && <Tear t={t} at={dr < 0 ? add3(l, [0, -0.1, 0.1]) : [l[0], ty, l[2] + 0.15]} s={0.62 * clamp01((dr + 0.35) / 0.3)} stretch={0.25 * clamp01(dr * 5)} />}
          <Fruit t={t} b={pip(BT[0], BT[1], BT[2] + 0.15, { ry: -0.35 })} blinks={false} pose={{ mouth: lerp(0.08, 0.8, w), fear: 0.4 + 0.6 * w, lookX: lerp(-0.35, 0, w), lookY: 0.9, handR: [lerp(0.24, 0.6, k01(a, 0.1, 0.5)), lerp(0.55, -0.25, k01(a, 0.1, 0.5)), 0.42, 1 - w], ...(w > 0.4 ? { handL: [-0.54, 0, 0.22, w] as [number, number, number, number], handR: [0.54, 0, 0.22, w] as [number, number, number, number] } : {}), squash: 1 - 0.04 * w + 0.02 * w * Math.sin(t * 50), flutter: w, phase: t * 60 }} hat={<Cape t={t} wind={0.8 * w} />} />
        </Room>
      ),
    };
  }
  /* 8. one tear */
  if (t < SURF) {
    const a = t - SPLASH, T = 0.2, y = a < T ? lerp(7.5, 0.9, (a / T) ** 1.6) : 0, im = a - T;
    return {
      c: near(kcam(mix([0.1, 1.5, 3.6], [0.08, 2.1, 4.6], glide(t, SPLASH, SURF, 0.5)), [0, 1.9, -6], 54)), shake: add3(handheld(t, 0.015, 0.2), [0, 0.2 * ring(im, 8, 5), 0]), expo: 1.12, focus: [0, 1.5, -5], range: 60, blur: 0.4, bloom: 0.8,
      body: (
        <Street t={t} moon={0.6} hop={im > 0 ? clamp01(1 - im / 0.5) : 0} flood={0.9 * k01(im, 0.12, 0.42)} rough={1} flow={6 * Math.max(0, im)}>
          <Baby t={t} at={[0, 9.0, -27]} s={5.2} fluff={0.4} smile={-1} open={1} worry={1} wet={1} blink={1} ears={[0.9, 0.9]} glow={0.4} />
          {im < 0 && <Tear t={t} at={[0, y, -6.5]} s={1.05} stretch={0.5} />}
          <Splash a={im} at={[0, 0.1, -6.5]} s={3.1} />
          {im > 0.1 && <Wave t={t} z={-6 + 15 * (im - 0.1)} h={2.6 * k01(im, 0.1, 0.3)} />}
        </Street>
      ),
    };
  }
  /* 9. his bed is a boat now */
  if (t < HOUR) {
    const a = t - SURF, T = HOUR - SURF, fl = 1.05, z = -21 + 20.5 * (a / T) ** 0.92, j = clamp01((a - 0.75) / 0.62), air = j > 0 && j < 1 ? 1.35 * Math.sin(j * 3.1416) : 0, ld = a - 1.37;
    const by = waterY(0, z, t, fl, 1) + air - 0.12 * hit(ld, 0.3), lean = 0.22 * Math.sin(a * 5.2), rx = (j > 0 && j < 1 ? -0.42 * Math.cos(j * 3.1416) : -0.06) + 0.12 * ring(ld, 3, 4), x = 0.42 * Math.sin(a * 2.6);
    const b = pip(x + 0.05 * lean, by + BED_TOP + PY - 0.13 + 0.12 * (air > 0 ? Math.sin(j * 3.1416) : 0), z + 0.1, { ry: 0.55 + 0.2 * Math.sin(a * 3), rz: -lean * 1.1, rx: 0.05 });
    return {
      c: near(kcam([0.1 + 0.4 * x, by + 1.0 - 0.45 * air, z + 3.75], [0.6 * x, by + 1.25, z], 56)), shake: add3(handheld(t, 0.03, 0.5), [0, 0.12 * ring(ld, 8, 6), 0]), expo: 1.12, focus: [0, 1.5, z], range: 60, blur: 0.4, bloom: 0.8,
      body: (
        <Street t={t} moon={0.55} flood={fl} rough={1} flow={9 * a}>
          <Wave t={t} z={z - 3.7} h={2.7 + 0.5 * Math.sin(a * 6)} />
          <Baby t={t} at={[0, 9.2, -31]} s={5.2} fluff={0.4} smile={-1} open={0.9} worry={1} wet={1} blink={1} ears={[0.9, 0.9]} glow={0.35} />
          <BedBoat t={t} at={[x, by, z]} ry={0.12 * Math.sin(a * 2.6 + 1) + 6.2832 * smooth(j)} rx={rx * (1 - Math.sin(j * 3.1416) * 0.6)} rz={lean} wake={air > 0 ? 0.15 : 1} />
          <Fruit t={t} b={b} blinks={false} pose={{ mouth: 0.95, fear: 1, spread: 1, armsUp: 0.35 + 0.35 * (air > 0 ? 1 : 0), flail: 0.6, phase: t * 60, lookX: 0.15, lookY: 0.05, squash: 1 - 0.18 * hit(ld, 0.3) + 0.05 * ring(ld, 4, 5), flutter: 1 }} hat={<Cape t={t} wind={1} />} />
          <Splash a={ld} at={[x, fl - 0.1, z - 1.3]} s={0.75} />
        </Street>
      ),
    };
  }
  /* 10. it was only an hour old */
  if (t < NEAR) {
    const a = t - HOUR, p = glide(t, HOUR, NEAR, 0.45), turn = k01(a, 0.55, 1.0), z = -1.2 - 0.9 * p, y = waterY(0, z, t, 0.95, 0.06), sob = Math.max(0, Math.sin(t * 5.5)) ** 3;
    return {
      c: near(kcam(mix([0.1, 2.35, 3.4], [0.05, 2.3, 2.2], p), mix([0, 2.45, -3], [0, 2.95, -5], p), 50)), shake: handheld(t, 0.012, 0.05), expo: 1.18, focus: [0, 3, -14], range: 60, blur: 0.4, bloom: 0.7,
      body: (
        <Street t={t} moon={0.12} flood={0.95} rough={0.06} flow={20 + 0.25 * a}>
          <Baby t={t} at={[0, 4.75 + 0.05 * sob, -16.5]} s={2.85} rx={0.16} rz={0.05} cap={0} smile={-0.6} open={0.04 + 0.1 * sob} worry={1} wet={1} shiver={0.8} look={[0.1, -0.35 + 0.3 * turn]} blink={0.15 + bump(a, 1.0, 1.16, 0.06, 0.07)} ears={[1, 1]} pawL={[-0.38, -0.86, 0.95]} pawR={[0.38, -0.86, 0.95]} glow={0.5} />
          <BedBoat t={t} at={[0, y, z]} ry={0.06 * Math.sin(t * 0.8)} rz={0.025 * Math.sin(t * 1.4)} rx={0.02 * Math.sin(t * 1.1)} />
          <Fruit t={t} b={pip(0, y + BED_TOP + PY - 0.13, z + 0.05, { ry: lerp(0.15, 2.75, turn) })} pose={{ mouth: 0.1, fear: 0.35, lookX: lerp(0.7, 0, turn), lookY: lerp(-0.1, 0.4, turn), handL: [-0.4, -0.3, 0.32, 1], handR: [0.4, -0.3, 0.32, 1] }} hat={<Cape t={t} />} />
        </Street>
      ),
    };
  }
  /* 11. all he has */
  if (t < CURL) {
    const a = t - NEAR, o = t - OFF, l = t - LAY, c = t - CALM, off = k01(o, 0.05, 0.4), lay = k01(t, OFF + 0.4, LAY), still = k01(l, 0.0, 0.3), happy = k01(c, 0.05, 0.6), p = glide(t, NEAR, CURL, 0.4), y = waterY(-0.7, -3, t, 0.95, 0.05);
    const bb: BabyProps = { t, at: [0.16, 3.3 + 0.03 * Math.sin(t * 2), -6.6 + 0.22 * bump(c, 0.0, 0.7, 0.2, 0.3)], s: 2.6, rx: 0.1 + 0.05 * happy, rz: 0.05 * Math.sin(c * 9) * bump(c, 0.0, 0.8, 0.15, 0.25) };
    const nose = BW(bb, BROWTOP), b = pip(lerp(-1.0, -0.86, lay), y + BED_TOP + PY - 0.1 + 0.16 * lay, lerp(-2.6, -3.05, lay), { ry: lerp(1.15, 1.35, lay) - 0.45 * happy, rz: -0.1 * lay });
    const sh = out([0, -0.05, 0.62], b), app = 1 - k01(l, -0.06, 0.16), hold = mix(sh, add3(nose, [0, 0.1 + 0.22 * app, 0.2 + 0.62 * app]), lay), hp = l > 0.25 ? add3(nose, [-0.42, 0.05 + 0.05 * Math.abs(Math.sin(l * 6)), 0.2]) : null;
    return {
      c: near(kcam(mix([-0.25, 2.55, 3.0], [-0.1, 2.75, 1.9], p), mix([-0.12, 2.75, -5], [0.0, 2.95, -5], p), 50)), shake: handheld(t, 0.008, 0.03), expo: 1.18, focus: [0, 2.8, -4], range: 3.2, blur: 1.4, bloom: 0.7,
      body: (
        <Street t={t} moon={0.16} flood={0.95} rough={0.05} flow={20.5 + 0.2 * a} lamp={0.18}>
          <Baby {...bb} smile={lerp(-0.55, 0.75, happy)} open={0.04} worry={lerp(1, 0.25, happy)} wet={lerp(1, 0.7, happy)} shiver={0.7 * (1 - still)} look={l < 0 ? [lerp(-0.25, -0.35, off), lerp(-0.45, -0.3, off)] : [lerp(0, -0.75, k01(c, 0.6, 0.8)), lerp(-0.5, -0.75, still)]} blink={bump(a, 0.35, 0.5, 0.05, 0.06) + clamp01(bump(c, 0.04, 0.74, 0.12, 0.12)) + 0.15 * happy} ears={[lerp(1, 0.45, happy), lerp(1, 0.55, happy)]} sniff={bump(l, 0.12, 0.45, 0.1, 0.15)} glow={lerp(0.5, 0.8, happy)} reflect={0.6} />
          <BedBoat t={t} at={[-0.95, y, -2.5]} ry={0.5} rz={0.02 * Math.sin(t * 1.4)} />
          <Fruit t={t} b={b} pose={{ mouth: lerp(0.1, 0.4, happy), fear: 0.35 * (1 - lay), lookX: 0.3, lookY: lerp(0.35, -0.1, off * (1 - lay)) + 0.2 * lay, handL: off < 0.02 ? [-0.3, 0.1, 0.42, 1] : H(b, hp ?? add3(hold, [-0.32, 0.02, 0.1])), handR: off < 0.02 ? [0.3, 0.1, 0.42, 1] : H(b, hp ? add3(hp, [-0.05, -0.25, 0.1]) : add3(hold, [-0.3, 0.02, -0.16])) }} hat={off < 0.98 ? <Cape t={t} k={1 - off} swing={0.3 * ring(o, 2, 3)} /> : undefined} />
          {off > 0.05 && <Blanket t={t} at={hold} rot={[lerp(0.9, 1.0, lay), lerp(0.5, 0, lay), 0]} w={1.45 * off} h={1.1 * off} drape={0.75 / Math.max(0.05, k01(l, -0.05, 0.2))} flutter={(1 - still) * off} />}
        </Street>
      ),
    };
  }
  /* 12. back in the shell */
  if (t < COLD) {
    const a = t - CURL, cl = k01(t, CLOSE, COLD - 0.12), p = glide(t, CURL + 0.25, COLD, 0.5), r = 3, rise = -4.6 * (1 - k01(a, -0.1, 0.75)), jp = k01(t, CLOSE + 0.02, CLOSE + 0.55), hs = CRADLE_HEAD.s * r, ha: V3 = [CRADLE_HEAD.at[0] * r, CRADLE_HEAD.at[1] * r, CRADLE_HEAD.at[2] * r];
    const n = BW({ at: ha, s: hs, ry: CRADLE_HEAD.ry }, BROWTOP), wave = k01(t, CLOSE - 0.1, CLOSE + 0.2);
    const b: Bod = { c: [n[0] - 1.3 - 0.8 * jp, n[1] - 0.16 + 0.02 * Math.sin(t * 2) + 0.7 * Math.sin(jp * 3.1416) - 4.6 * jp * jp + rise, n[2] + 0.15 + 0.7 * jp], k: 0.62, ry: lerp(1.35, 0.4, wave), rz: -0.08 + 2.2 * jp * jp };
    return {
      c: near(kcam(mix([-0.5, n[1] + 0.35 + rise * 0.86, n[2] + 5.8], [0, 1.6, 17.5], p), mix([-0.28, n[1] + 0.12 + rise * 0.92, 0], [0, 0.35, 0], p), 48)), shake: handheld(t, 0.01, 0.02), expo: 1.16, focus: [0, 0.6, 2], range: 60, blur: 0.4, bloom: 1.0,
      body: (
        <Above t={t} moon={0.8}>
          <Cradle t={t} at={[0, rise, 0]} r={r} close={cl} breathe={0.5 + 0.5 * Math.sin(t * 2.2)} blink={lerp(0.55, 1, k01(a, 0.15, 0.7))} glow={lerp(0.7, 1, cl)}>
            <Blanket t={t} at={add3(BROWTOP, [0, 0.03, 0.04])} rot={[1, 0, 0]} w={0.5} h={0.4} drape={0.28} />
          </Cradle>
          {a < 0.8 && <Mist color="#aab4f2" list={Array.from({ length: 16 }).map((_, i) => ({ p: [(hash(i) - 0.5) * 7, n[1] + rise * 0.86 + 5 * (hash(i * 3) - 0.5) - 5.5 * a + 1.2, n[2] + 1 + 3 * hash(i * 5)] as V3, s: 2.4 + 2 * hash(i * 7), o: 0.75 * (1 - k01(a, 0.25, 0.8)), r: i }))} />}
          {jp < 1 && <Fruit t={t} b={b} pose={{ mouth: 0.4, lookX: lerp(0.2, 0, wave), lookY: 0, handR: wave < 0.5 ? [0.3, 0.12 + 0.12 * Math.abs(Math.sin(a * 5)), 0.55, 1] : [0.55, 0.45 + 0.1 * Math.sin(t * 12), 0.2, 1], handL: [-0.4, -0.2, 0.36, 1] }} />}
        </Above>
      ),
    };
  }
  /* 13. and he is cold */
  if (t < MONTH) {
    const a = t - COLD, g = t - GIFT, q = t - PAT, dn = clamp01(spring01(g, 1.15, 0.85)), on = clamp01(spring01(q, 2.6, 0.5)), sh = 1 - k01(q, 0, 0.25), up = k01(q, 0.95, 1.5), pats = Math.max(0, Math.sin((q - 0.28) * 13)) * (q > 0.28 && q < 0.77 ? 1 : 0), see = k01(g, 0.12, 0.35) * (1 - k01(q, 0, 0.2));
    const dropIn = 1 - clamp01(a / 0.2), hug = g < 0;
    const b = pip(0.024 * Math.sin(t * 62) * sh * (a > 0.25 ? 1 : 0), PY - 0.03 * pats + 1.6 * dropIn * dropIn, 0, { rx: 0.04, rz: 0.03 * Math.sin(t * 2) + 0.08 * on * k01(q, 0.7, 1.1) });
    const pw: V3 = [lerp(1.1, 0.36, dn) + 0.3 * up, lerp(6.5, 1.17, dn) - 0.12 * pats + 5.5 * up, lerp(-1.6, -0.14, dn)];
    return {
      c: near(kcam(mix([0, 1.0, 3.0], [0, 1.0, 2.8], glide(t, COLD, MONTH, 0.4)), mix([0, 1.0, 0], [0, 1.08, 0], glide(t, COLD, MONTH, 0.4)), 50)), shake: add3(handheld(t, 0.008, 0.05), [0, 0.012 * pats, 0]), expo: 1.16, focus: [0, 0.9, 0.2], range: 2.4, blur: 1.5, bloom: 0.9,
      body: (
        <Roof t={t} moon={0.5} snow={0.7}>
          <Moon t={t} at={[1.1, 8.0, -18]} r={2.6} open={lerp(0.05, 0.4, k01(t, GIFT - 0.3, GIFT + 0.1) * (1 - k01(q, 1.1, 1.5)))} eye={{ look: [0, 0], blink: 1 }} glow={1} />
          <Fruit t={t} b={b} blinks={q > 0} pose={{ mouth: q > 0.05 ? lerp(0.3, 0.55, k01(q, 0.3, 0.7)) : see > 0.3 ? 0.35 : 0.1 + 0.14 * Math.abs(Math.sin(t * 40)), fear: 0.75 * sh, lookX: lerp(0, 0.6, see) - 0.25 * k01(q, 0.7, 1), lookY: lerp(0.15, 0.95, see) + 0.5 * up, blink: a > 0.35 && g < 0 ? 0.42 : q > 0.3 && q < 0.85 ? 0.9 : 0, ...(q < 0.1 ? { handL: [-0.3 + (hug ? 0 : 0.1), -0.32, 0.45, 1], handR: [0.3 - (hug ? 0 : 0.1), -0.32, 0.45, 1] } as Partial<typeof HUG> : { handL: [-0.17, -0.3, 0.52, 1], handR: [0.17, -0.3, 0.52, 1] } as Partial<typeof HUG>), squash: 1 - 0.07 * pats + 0.05 * ring(q, 3, 5) - 0.2 * hit(a - 0.2, 0.25) }} hat={<>{q > 0 && <FluffCape t={t} k={on} glow={0.6} />}{q < 0.05 && Array.from({ length: 15 }).map((_, i) => { const w = i * 2.4, rr = 0.27 * Math.sqrt(hash(i)), k = clamp01((a - 0.3 - 0.5 * hash(i * 3)) / 0.2); return <mesh key={i} geometry={BALL} material={snowM} position={[rr * Math.cos(w), 0.4 + 0.09 * (1 - rr / 0.28), rr * Math.sin(w)]} scale={(0.07 + 0.03 * hash(i * 5)) * k + 0.0001} />; })}<Tears k={0.9 * k01(q, 0.5, 0.9)} /></>} />
          {a > 0.3 && q < 0 && [0, 1].map((i) => { const u = ((a - 0.3) * 1.5 + i * 0.5) % 1; return <Mist key={i} color="#e8efff" list={[0, 1, 2].map((m) => ({ p: [0.1 + 0.32 * u + 0.05 * m, 0.6 + 0.14 * u + 0.03 * m, 0.55 + 0.12 * u] as V3, s: 0.12 + 0.24 * u, o: 0.5 * (1 - u) * Math.min(1, u * 6), r: m + i }))} />; })}
          {g > -0.05 && up < 0.98 && <Paw t={t} at={pw} s={0.62} rx={-0.1} rz={-0.12} curl={q < 0 ? 0.85 : 0.25} />}
          {g > 0 && q < 0.05 && <group position={add3(pw, [0, -0.12, 0.05])} scale={0.55}><FluffCape t={t} k={0.5} glow={0.8} /></group>}
          {q > 0 && Array.from({ length: 22 }).map((_, i) => { const u = clamp01(q / (0.9 + 0.7 * hash(i))), an = hash(i * 3) * 6.28; return <mesh key={i} geometry={BALL} position={[0.55 * Math.cos(an) * (0.6 + 0.9 * u), 0.8 + 0.5 * (hash(i * 5) - 0.3) + 0.5 * u - 0.2 * u * u, 0.4 * Math.sin(an) + 0.3]} scale={0.018 * Math.sin(u * 3.1416)}><meshBasicMaterial color={[1.6, 1.5, 1.2] as never} toneMapped={false} /></mesh>; })}
        </Roof>
      ),
    };
  }
  /* 14. nights go by, and it wakes up. 15. just to check on him */
  const PH = 0.36, m = t - MONTH, n = Math.min(3, Math.floor(m / PH)), f = (m - n * PH) / PH, ck = t - CHECK, op = clamp01(spring01(t - OPEN, 1.5, 0.6)), full = t >= OPEN - 0.12, p2 = glide(t, CHECK, DUR - 0.2, 0.45);
  const open = full ? lerp(0.62, 1, op) : [0.07, 0.24, 0.42, 0.62][n] + 0.1 * smooth(clamp01(f)), found = k01(t, OPEN + 0.42, OPEN + 0.62), smile = k01(ck, 0.15, 0.5) * (1 - k01(t, DUR - 0.55, DUR - 0.15)), wv = bump(t, CHECK + 0.25, CHECK + 1.7, 0.2, 0.3), hc = ck - 1.95, hic = hit(hc, 0.32), lol = bump(ck, 2.2, 3.05, 0.1, 0.3);
  const eb = bump(t, OPEN + 0.12, OPEN + 0.26, 0.05, 0.06) + bump(ck, 1.9, 2.12, 0.05, 0.07) + 0.9 * bump(ck, 2.35, 2.85, 0.1, 0.12), hopw = 0.05 * Math.abs(Math.sin(ck * 9)) * wv;
  return {
    c: near(ck < 0 ? kcam(mix([0, 1.2, 5.4], [0, 1.0, 3.75], glide(t, MONTH, CHECK, 0.4)), mix([0, 1.42, 0], [0, 1.28, 0], glide(t, MONTH, CHECK, 0.4)), 52) : kcam(mix([0, 1.0, 3.75], FRAME0.pos, p2), mix([0, 1.28, 0], FRAME0.look, p2), 52)),
    shake: add3(handheld(t, 0.008, 0.05), [0, 0.02 * hit(m - n * PH, 0.15) * (full ? 0 : 1) + 0.07 * ring(hc, 8, 6), 0]), expo: 1.12, focus: [0, 0.9, 0.2], range: 60, blur: 0.4, bloom: 0.8,
    body: (
      <Roof t={t} moon={lerp(0.45, 1, clamp01(open))} season={full ? 0 : n} snow={!full && n === 2 ? 1 : 0}>
        <Moon t={t} {...MOON} at={add3(MOON.at, [0, 0.75 * ring(hc, 2.4, 4.5) + 0.06 * Math.sin(ck * 22) * lol, 0])} open={open * (ck > 0 ? lerp(1, 0.46, k01(t, DUR - 1.1, DUR - 0.1)) : 1)} crack={ck > 0 ? k01(t, DUR - 1.1, DUR - 0.1) : 0} eye={full ? { look: found > 0 ? [0, lerp(0.2, -0.75, found)] : [0.7 * Math.sin((t - OPEN) * 9), 0.1], blink: clamp01(eb + (1 - op) * 0.8), wet: 0.6, reflect: 1, smile } : { look: [0, 0], blink: 1 }} glow={1} />
        <Fruit t={t} b={pip(0, PY + hopw + 0.42 * Math.max(0, Math.sin(clamp01(hc / 0.42) * 3.1416)) + 0.02 * Math.abs(Math.sin(ck * 14)) * lol, 0, { ry: ck < 0 ? lerp(-0.25, 0.95, k01(t, OPEN + 0.15, OPEN + 0.45)) : lerp(0.95, 0.08, k01(ck, 1.45, 1.8)), rz: 0.06 * Math.sin(ck * 9) * wv })} pose={{ mouth: ck < 0 ? 0.3 : lerp(0.3, 0.6, k01(ck, 0, 0.15)) + 0.35 * hic + 0.25 * lol, lookX: 0, lookY: ck < 0 ? lerp(0.3, 0.95, k01(t, OPEN + 0.1, OPEN + 0.4)) : lerp(0.95, 0.35, k01(ck, 1.5, 1.95)), handR: [0.86 + 0.05 * Math.sin(ck * 18), 0.2 + 0.15 * Math.sin(ck * 18), 0.3, wv], handL: [-0.17, -0.3, 0.52, 1], ...(wv < 0.02 ? { handR: [0.17, -0.3, 0.52, 1] as [number, number, number, number] } : {}), blink: 0.9 * bump(ck, 2.4, 2.95, 0.1, 0.15), fear: 0.7 * hic, flutter: hic, phase: t * 60, squash: 1 + 0.03 * Math.sin(ck * 18) * wv + 0.1 * ring(hc, 4, 5) }} hat={<FluffCape t={t} k={1 + 0.22 * hic} glow={0.6} />} />
      </Roof>
    ),
  };
};

export const HatchScene: React.FC<{ t: number }> = ({ t }) => {
  const s = shot(t);
  return (
    <>
      <CameraRig c={s.c} shake={s.shake} />
      <Exposure value={s.expo} />
      {s.body}
      <Look bloom={s.bloom ?? 0.7} threshold={1} ao={0} />
    </>
  );
};
