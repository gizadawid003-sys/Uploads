import { Pip, PipFx, PipExtras, PipPose, defaultPose } from "./Pip";
import type { V3 } from "../kit";

// A fruit character (Pip or a friend) standing on the ground at `at`.
export const H = 1.2;
export const S = H / 1.44;
export const BODY_Y = 0.98 * S;
export const HEAD_Y = 1.32; // roughly where a speech bubble should sit (above the leaf)
export const COLORS: Record<string, string | undefined> = { pip: undefined, lemon: "#ffd23f", lime: "#7cc943", plum: "#7a3b8f", berry: "#e0304a" };

const BLINKS = [2.6, 6.0, 9.4, 12.2, 15.1, 18.0, 21.7, 24.4, 27.3, 29.6, 33.0, 36.2, 40.6, 44.9, 49.3, 52.2, 55.6, 58.4];
export const blinkAt = (t: number, off = 0) => Math.max(0, ...BLINKS.map((b) => 1 - Math.abs(t + off - b) / 0.09));

export type ActorDef = {
  who: string;
  at: V3;
  spin: number;
  pose?: Partial<PipPose>;
  held?: React.ReactNode;
  both?: React.ReactNode;
  walking?: boolean;
  lift?: number; // extra height (jumps)
  scale?: number;
  fx?: Partial<PipFx>;
  visible?: boolean;
  blinks?: boolean; // false = no automatic blinks
  ink?: PipExtras["ink"];
  face?: React.ReactNode;
  thin?: number; // depth scale: 0.03 = pressed flat against a wall
};

export const Actor: React.FC<{ t: number; a: ActorDef }> = ({ t, a }) => {
  if (a.visible === false) return null;
  const off = a.who === "pip" ? 0 : a.who.length * 0.37;
  const p: PipPose = {
    ...defaultPose,
    squash: 1 + 0.012 * Math.sin(t * 3.1 + off),
    pedal: a.walking ? 1 : 0,
    phase: t * 40,
    time: t,
    ...a.pose,
    spin: a.spin,
    blink: a.blinks === false ? a.pose?.blink ?? 0 : Math.max(a.pose?.blink ?? 0, blinkAt(t, off)),
  };
  // running: two small hops a cycle, squashing on contact
  const run = p.run ?? 0;
  if (run > 0) p.squash *= 1 - 0.07 * run * Math.max(0, -Math.cos(2 * (p.stride ?? 0)));
  const hop = run * 0.07 * (0.5 + 0.5 * Math.cos(2 * (p.stride ?? 0)));
  const bob = a.walking ? Math.abs(Math.sin(t * 40 * 0.55)) * 0.018 : 0;
  const y = BODY_Y * p.squash * (1 - 0.2 * (p.tuck ?? 0)) + bob + hop + (a.lift ?? 0);
  const color = a.fx?.bodyColor ?? COLORS[a.who];
  const fx: PipFx | undefined = color || a.fx ? { xray: 0, stress: 0, crack: 0, ...a.fx, bodyColor: color } : undefined;
  return (
    <group position={a.at} scale={[a.scale ?? 1, a.scale ?? 1, (a.scale ?? 1) * (a.thin ?? 1)]}>
      <Pip pose={p} position={[0, y, 0]} scale={S} fx={fx} held={a.held} heldBoth={a.both} ink={a.ink} face={a.face} />
    </group>
  );
};
