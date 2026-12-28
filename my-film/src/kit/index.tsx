// Shared building blocks for the "What if" shorts: maths, camera helpers,
// captions, speech bubbles, cut flashes, film grain, sound, end card.
import { loadFont } from "@remotion/fonts";
import { Audio } from "@remotion/media";
import * as THREE from "three";
import { AbsoluteFill, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import type { Cam } from "../core/rig";

loadFont({ family: "DM Serif Display", url: staticFile("fonts/dm-serif-display-latin-400-normal.woff2") });
loadFont({ family: "DM Serif Display", url: staticFile("fonts/dm-serif-display-latin-400-italic.woff2"), style: "italic" });
loadFont({ family: "Inter", url: staticFile("fonts/inter-latin-700-normal.woff2"), weight: "700" });
loadFont({ family: "Inter", url: staticFile("fonts/inter-latin-800-normal.woff2"), weight: "800" });

export const SERIF = "'DM Serif Display', serif";
export const SANS = "Inter, sans-serif";
export const MONO = "'Courier New', monospace";
export const SOFT = "0 2px 14px rgba(0,0,0,0.55), 0 1px 3px rgba(0,0,0,0.5)";
export const CLAMP = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/* ---------- maths ---------- */
export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const win = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const lerpV = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
export const smooth = (x: number) => {
  const k = clamp01(x);
  return k * k * (3 - 2 * k);
};
export const easeOut = (x: number) => 1 - Math.pow(1 - clamp01(x), 3);
export const easeIn = (x: number) => Math.pow(clamp01(x), 3);
export const bump = (t: number, a: number, b: number, fadeIn = 0.3, fadeOut = 0.3) => smooth((t - a) / fadeIn) * (1 - smooth((t - (b - fadeOut)) / fadeOut));
/** deterministic hash noise 0..1 */
export const hash = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};
export const shake = (t: number, amp: number, freq = 23): V3 => [amp * Math.sin(t * freq * 1.3 + 1.7) * Math.sin(t * freq * 0.71), amp * Math.sin(t * freq * 1.1 + 0.3), 0];

/* ---------- cameras ---------- */
export const cam = (pos: V3, look: V3, fov = 40): Cam => ({ pos, look, fov, near: 0.05, far: 4000 });
export const lerpCam = (a: Cam, b: Cam, k: number): Cam => ({ pos: lerpV(a.pos, b.pos, k), look: lerpV(a.look, b.look, k), fov: lerp(a.fov, b.fov, k), near: a.near, far: a.far });
/** A slow push from a to b over [t0, t1]. */
export const push = (t: number, t0: number, t1: number, a: Cam, b: Cam) => lerpCam(a, b, smooth(win(t, t0, t1)));
export const project = (p: V3, c: Cam, w: number, h: number) => {
  const pc = new THREE.PerspectiveCamera(c.fov, w / h, 0.05, 4000);
  pc.position.set(...c.pos);
  pc.lookAt(...c.look);
  pc.updateMatrixWorld();
  const v = new THREE.Vector3(...p).project(pc);
  return { x: ((v.x + 1) / 2) * w, y: ((1 - v.y) / 2) * h, behind: v.z > 1 };
};

/* ---------- captions ---------- */
export type CaptionDef = { from: number; to: number; text: string; hook?: boolean; top?: number };
const Caption: React.FC<{ c: CaptionDef; local: number; accent: string; size?: number }> = ({ c, local, accent, size }) => {
  const { text, hook } = c;
  const len = c.to - c.from;
  const lf = local * 30;
  const lenF = len * 30;
  const inO = hook ? 1 : interpolate(lf, [0, 8], [0, 1], CLAMP);
  const out = interpolate(lf, [lenF - 6, lenF], [1, 0], CLAMP);
  const words = text.split(" ");
  let acc = false;
  return (
    <div style={{ position: "absolute", left: 60, right: 60, top: c.top ?? (hook ? 330 : 1450), display: "flex", justifyContent: "center", opacity: Math.min(inO, out) }}>
      <div style={{ position: "absolute", inset: "-90px -40px", background: "radial-gradient(ellipse at center, rgba(4,12,18,0.62) 0%, rgba(4,12,18,0.3) 45%, rgba(4,12,18,0) 70%)" }} />
      <div style={{ position: "relative", textAlign: "center", fontFamily: SERIF, fontSize: size ?? (hook ? 96 : 68), lineHeight: 1.08, color: "white", textShadow: SOFT, maxWidth: hook ? 940 : 920 }}>
        {words.map((w, i) => {
          if (w.startsWith("*")) acc = true;
          const isAccent = acc;
          if (w.replace(/[.,?…!:]+$/, "").endsWith("*")) acc = false;
          const clean = w.replace(/\*/g, "");
          const d = i * 1.6;
          const wIn = hook && local < 2.2 ? 1 : interpolate(lf, [d, d + 6], [0, 1], CLAMP);
          return (
            <span
              key={i}
              style={{
                display: "inline-block",
                marginRight: "0.24em",
                opacity: wIn,
                transform: `translateY(${(1 - wIn) * 14}px)`,
                filter: `blur(${(1 - wIn) * 6}px)`,
                fontStyle: isAccent ? "italic" : "normal",
                color: isAccent ? accent : "white",
              }}
            >
              {clean}
            </span>
          );
        })}
      </div>
    </div>
  );
};
export const Captions: React.FC<{ t: number; list: CaptionDef[]; accent: string }> = ({ t, list, accent }) => {
  const c = list.find((c) => t >= c.from && t < c.to);
  if (!c) return null;
  return <Caption key={c.from} c={c} local={t - c.from} accent={accent} />;
};

/* ---------- speech bubbles ---------- */
export type Line = { a: number; b: number; who: string; text: string };
export const Bubble: React.FC<{ x: number; y: number; opacity: number; scale: number; color: string; ghost?: boolean; big?: boolean; children: React.ReactNode }> = ({ x, y, opacity, scale, color, ghost, big, children }) => (
  <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%, -100%) scale(${scale})`, transformOrigin: "50% 100%", opacity }}>
    <div
      style={{
        position: "relative",
        background: ghost ? "rgba(255,255,255,0.82)" : "rgba(255,255,255,0.97)",
        color: "#14161d",
        borderRadius: 34,
        padding: big ? "12px 40px" : "16px 28px",
        fontFamily: SANS,
        fontWeight: 800,
        fontStyle: ghost ? "italic" : "normal",
        fontSize: big ? (/^[\x00-\x7F…]*$/.test(String(children)) ? 84 : 130) : 40,
        lineHeight: 1.1,
        whiteSpace: "nowrap",
        boxShadow: "0 8px 30px rgba(0,0,0,0.35)",
        borderBottom: `6px ${ghost ? "dashed" : "solid"} ${color}`,
        outline: ghost ? `3px dashed ${color}` : "none",
      }}
    >
      {children}
      <div style={{ position: "absolute", bottom: -24, left: "50%", marginLeft: -16, width: 0, height: 0, borderLeft: "16px solid transparent", borderRight: "16px solid transparent", borderTop: `24px solid ${color}` }} />
    </div>
  </div>
);
/** Bubbles anchored above a 3D head position (or a fixed screen point). */
export const Bubbles: React.FC<{
  t: number;
  lines: Line[];
  anchor: (t: number, who: string) => { x: number; y: number } | null;
  tint: Record<string, string>;
  ghost?: (who: string, t: number) => boolean;
}> = ({ t, lines, anchor, tint, ghost }) => {
  const { width } = useVideoConfig();
  const out: React.ReactNode[] = [];
  for (const l of lines) {
    const o = bump(t, l.a, l.b, 0.12, 0.2);
    if (o <= 0.01) continue;
    const p = anchor(t, l.who);
    if (!p) continue;
    const pop = spring({ frame: Math.max(0, t - l.a) * 30, fps: 30, config: { damping: 11, stiffness: 220 } });
    const big = l.text.length <= 3;
    const half = big ? 90 : Math.min(500, (l.text.length * 25 + 60) / 2 + 24);
    const x = Math.min(width - half, Math.max(half, p.x));
    out.push(
      <Bubble key={l.a} x={x} y={Math.max(200, p.y - 30)} opacity={o} scale={0.8 + 0.2 * pop} color={tint[l.who] ?? "#888"} ghost={ghost?.(l.who, t)} big={big}>
        {l.text}
      </Bubble>,
    );
  }
  return <>{out}</>;
};

/* ---------- step pill ("PROBLEM ●●○") ---------- */
export const Pill: React.FC<{ t: number; label: string; n: number; of: number; since: number; until: number; accent: string; top?: number }> = ({ t, label, n, of, since, until, accent, top = 220 }) => {
  if (n <= 0 || t < since || t >= until) return null;
  const l = t - since;
  const pop = interpolate(l, [0, 0.1, 0.2], [1.5, 0.92, 1], CLAMP);
  const o = interpolate(l, [0, 0.1], [0, 1], CLAMP) * (1 - smooth(win(t, until - 0.25, until)));
  return (
    <div style={{ position: "absolute", top, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: o }}>
      <div style={{ transform: `scale(${pop})`, display: "flex", gap: 14, alignItems: "center", fontFamily: SANS, fontWeight: 800, fontSize: 34, letterSpacing: "0.14em", color: "white", padding: "10px 26px", borderRadius: 40, background: "rgba(0,0,0,0.45)", border: `4px solid ${accent}`, textShadow: SOFT }}>
        {label}
        {Array.from({ length: of }, (_, i) => i + 1).map((i) => (
          <span key={i} style={{ width: 22, height: 22, borderRadius: 11, background: i <= n ? accent : "rgba(255,255,255,0.25)", display: "inline-block" }} />
        ))}
      </div>
    </div>
  );
};

/* ---------- looks ---------- */
export const FilmLook: React.FC<{ vignette?: number; grain?: number }> = ({ vignette = 0.42, grain = 0.14 }) => {
  const frame = useCurrentFrame();
  return (
    <>
      <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 46%, rgba(0,0,0,0) 52%, rgba(4,8,12,${vignette}) 100%)` }} />
      <AbsoluteFill style={{ mixBlendMode: "overlay", opacity: grain }}>
        <svg width="100%" height="100%">
          <filter id="grain">
            <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed={frame % 97} stitchTiles="stitch" />
            <feColorMatrix type="saturate" values="0" />
          </filter>
          <rect width="100%" height="100%" filter="url(#grain)" />
        </svg>
      </AbsoluteFill>
    </>
  );
};
export const Flash: React.FC<{ t: number; cuts: number[]; strength?: number; color?: string }> = ({ t, cuts, strength = 0.35, color = "white" }) => {
  const o = Math.max(0, ...cuts.map((c) => (t >= c ? 1 - (t - c) / 0.12 : 0)));
  if (o <= 0) return null;
  return <AbsoluteFill style={{ background: color, opacity: o * strength }} />;
};
export const Shade: React.FC = () => <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(4,8,14,0.34) 0%, rgba(4,8,14,0) 26%, rgba(4,8,14,0) 64%, rgba(4,8,14,0.34) 100%)" }} />;
export const FadeOut: React.FC<{ t: number; at?: number }> = ({ t, at = 59.6 }) => <AbsoluteFill style={{ background: "black", opacity: interpolate(t, [at, at + 0.4], [0, 1], CLAMP) }} />;

/** VHS scanlines + chroma offset (for rewinds, recordings). */
export const Vhs: React.FC<{ label?: string; strength?: number }> = ({ label, strength = 1 }) => {
  const frame = useCurrentFrame();
  const blink = Math.floor(frame / 20) % 2 === 0;
  return (
    <AbsoluteFill style={{ opacity: strength }}>
      <AbsoluteFill style={{ background: "repeating-linear-gradient(0deg, rgba(0,0,0,0.18) 0px, rgba(0,0,0,0.18) 3px, rgba(0,0,0,0) 3px, rgba(0,0,0,0) 7px)" }} />
      <AbsoluteFill style={{ background: "rgba(30,60,120,0.16)" }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: ((frame * 37) % 1920) - 60, height: 60, background: "rgba(255,255,255,0.08)" }} />
      {label && <div style={{ position: "absolute", top: 300, left: 80, fontFamily: MONO, fontWeight: 800, fontSize: 64, color: "white", textShadow: "3px 0 #ff2a6a, -3px 0 #2affea", opacity: blink ? 1 : 0.6 }}>{label}</div>}
    </AbsoluteFill>
  );
};

/* ---------- end card ---------- */
export const EndCard: React.FC<{ t: number; at: number; kicker: string; title: React.ReactNode; cta: string; accent: string; follow?: string }> = ({ t, at, kicker, title, cta, follow = "Follow for more What Ifs with Pip" }) => {
  const l = t - at;
  if (l < 0) return null;
  const a = interpolate(l, [0.0, 0.4], [0, 1], CLAMP);
  const b = interpolate(l, [0.2, 0.7], [0, 1], CLAMP);
  const c = interpolate(l, [1.2, 1.6], [0, 1], CLAMP);
  return (
    <AbsoluteFill style={{ alignItems: "center", color: "white", textAlign: "center", textShadow: SOFT }}>
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,4,14,0.7) 0%, rgba(0,0,0,0) 40%, rgba(0,0,0,0) 72%, rgba(0,0,0,0.6) 100%)", opacity: a }} />
      <div style={{ position: "absolute", top: 190, left: 60, right: 60 }}>
        <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 30, letterSpacing: "0.22em", opacity: a * 0.9 }}>{kicker}</div>
        <div style={{ fontFamily: SERIF, fontSize: 84, lineHeight: 1.05, marginTop: 16, opacity: b, filter: `blur(${(1 - b) * 10}px)` }}>{title}</div>
        <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 38, letterSpacing: "0.12em", marginTop: 26, opacity: b }}>{cta}</div>
      </div>
      <div style={{ position: "absolute", bottom: 130, left: 80, right: 80, opacity: c, fontFamily: SERIF, fontStyle: "italic", fontSize: 50, lineHeight: 1.15 }}>{follow}</div>
    </AbsoluteFill>
  );
};

/* ---------- sound ---------- */
export type Sfx = { at: number; src: string; vol: number };
/** `duck`: while one of these lines is spoken, music and effects drop to `to` of their level */
export const Sounds: React.FC<{ music: string; musicVol?: number; sfx: Sfx[]; duck?: { lines: { start: number; end: number }[]; to: number } }> = ({ music, musicVol = 0.6, sfx, duck }) => {
  const { fps } = useVideoConfig();
  const under = (t: number) => {
    if (!duck) return 1;
    const k = Math.max(0, ...duck.lines.map((l) => Math.min(1, Math.max(0, Math.min((t - l.start + 0.1) / 0.1, (l.end + 0.18 - t) / 0.18)))));
    return 1 - (1 - duck.to) * k;
  };
  const r = (s: number) => Math.round(s * fps);
  return (
    <>
      <Audio src={staticFile(music)} volume={(f) => musicVol * interpolate(f, [0, r(0.2)], [0, 1], CLAMP) * under(f / fps)} />
      {sfx.map((s, i) => (
        <Sequence key={i} from={r(s.at)} layout="none">
          <Audio src={staticFile(s.src)} volume={duck ? (f) => (s.vol ?? 1) * under(s.at + f / fps) : s.vol} />
        </Sequence>
      ))}
    </>
  );
};
export const popsAndWhooshes = (lineStarts: number[], cuts: number[]): Sfx[] => [
  ...lineStarts.map((at) => ({ at, src: "audio/pop.wav", vol: 0.28 })),
  ...cuts.map((at) => ({ at: Math.max(0, at - 0.05), src: "audio/whoosh.wav", vol: 0.3 })),
];

/* ---------- 3D stage ---------- */
import { ThreeCanvas } from "@remotion/three";
export const Stage: React.FC<{ filter?: string; exposure?: number; w?: number; h?: number; style?: React.CSSProperties; children: React.ReactNode }> = ({ filter = "contrast(1.08) saturate(1.25) brightness(1.02)", w, h, style, children }) => {
  const cfg = useVideoConfig();
  const width = w ?? cfg.width;
  const height = h ?? cfg.height;
  return (
    <ThreeCanvas
      width={width}
      height={height}
      shadows={{ type: THREE.PCFSoftShadowMap }}
      gl={{ antialias: true, preserveDrawingBuffer: true, powerPreference: "high-performance" }}
      camera={{ fov: 40, position: [0, 1, 6], near: 0.05, far: 4000 }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
      }}
      style={{ filter, ...style }}
    >
      {children}
    </ThreeCanvas>
  );
};
