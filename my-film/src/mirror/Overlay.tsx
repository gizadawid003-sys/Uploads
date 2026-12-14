import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { Bubbles, CLAMP, Captions, EndCard, Flash, MONO, SANS, SOFT, Shade, V3, hash, project, smooth, win } from "../kit";
import { MX, MY0, MY1, SPLIT_END, camAt, isSplit, mcamAt, mirrorDark, worldAt } from "./scene";
import { AHEAD, BACK_AT, CAPTIONS, COUNTDOWNS, CUTS, DARK_AT, DECISIONS, END_AT, LINES, POV_AT } from "./timeline";

const ACCENT = "#7fe3d0";
const RED = "#ff4a5a";

const useMirrorQuad = (t: number) => {
  const { width, height } = useVideoConfig();
  const c = camAt(t);
  const pts: V3[] = [
    [-MX, MY0, 0],
    [MX, MY0, 0],
    [MX, MY1, 0],
    [-MX, MY1, 0],
  ];
  if (isSplit(t)) {
    const r = [
      { x: 0, y: 0, behind: false },
      { x: width, y: 0, behind: false },
      { x: width, y: 960, behind: false },
      { x: 0, y: 960, behind: false },
    ];
    return { p: r, vis: true, poly: r.map((q) => `${q.x},${q.y}`).join(" ") };
  }
  const p = pts.map((q) => project(q, c, width, height));
  const vis = !(t >= POV_AT && t < BACK_AT) && p.every((q) => !q.behind);
  return { p, vis, poly: p.map((q) => `${q.x},${q.y}`).join(" ") };
};

/** "+5s" tag pinned to the mirror's top-left corner */
const Tag: React.FC<{ t: number }> = ({ t }) => {
  const { p, vis } = useMirrorQuad(t);
  if (!vis || t >= END_AT) return null;
  if (isSplit(t)) return <SplitFrame t={t} />;
  const dark = mirrorDark(t) > 0.6;
  const o = smooth(win(t, 0.15, 0.4));
  const x = Math.max(70, Math.min(p[3].x, 900));
  const y = Math.max(250, p[3].y);
  return (
    <div style={{ position: "absolute", left: x + 8, top: y + 10, opacity: o, fontFamily: MONO, fontWeight: 800, fontSize: 30, color: dark ? RED : "#06231e", background: dark ? "rgba(0,0,0,0.7)" : ACCENT, padding: "4px 12px", borderRadius: 8, boxShadow: "0 4px 14px rgba(0,0,0,0.35)" }}>
      {dark ? "+5s · NO SIGNAL" : "MIRROR · +5.0s"}
    </div>
  );
};

const SplitFrame: React.FC<{ t: number }> = ({ t }) => {
  const o = smooth(win(t, 0.05, 0.3));
  const pill = (bg: string, fg: string): React.CSSProperties => ({ fontFamily: MONO, fontWeight: 800, fontSize: 32, color: fg, background: bg, padding: "6px 16px", borderRadius: 10, boxShadow: "0 4px 14px rgba(0,0,0,0.35)" });
  return (
    <AbsoluteFill style={{ opacity: o }}>
      {/* glass sheen + gold frame on the mirror half */}
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 960, background: "linear-gradient(125deg, rgba(255,255,255,0) 30%, rgba(255,255,255,0.10) 38%, rgba(255,255,255,0) 46%, rgba(255,255,255,0) 70%, rgba(255,255,255,0.07) 76%, rgba(255,255,255,0) 82%)", boxShadow: "inset 0 0 0 16px #c9a24a, inset 0 0 0 22px #8a6a28, inset 0 0 60px rgba(0,40,30,0.45)" }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 952, height: 16, background: "linear-gradient(180deg, #8a6a28, #e6c46a, #8a6a28)" }} />
      <div style={{ position: "absolute", left: 50, top: 235 }}>
        <span style={pill(ACCENT, "#06231e")}>🪞 MIRROR · +5.0s</span>
      </div>
      <div style={{ position: "absolute", left: 50, top: 1045 }}>
        <span style={pill("rgba(0,0,0,0.6)", "white")}>● REALITY · NOW</span>
      </div>
    </AbsoluteFill>
  );
};

/** Glitch when Pip changes the future; static as the future runs out. */
const MirrorFx: React.FC<{ t: number }> = ({ t }) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const { p, vis, poly } = useMirrorQuad(t);
  if (!vis) return null;
  const g = Math.max(0, ...DECISIONS.map((d) => (t >= d && t < d + 0.55 ? 1 - (t - d) / 0.55 : 0)));
  const stat = interpolate(t, [DARK_AT - 2.4, DARK_AT - 0.3], [0, 0.85], CLAMP) * (t < DARK_AT + 0.4 ? 1 : 0.25);
  const label = DECISIONS.find((d) => t >= d && t < d + 1.4);
  const xs = p.map((q) => q.x);
  const ys = p.map((q) => q.y);
  const bx = Math.min(...xs);
  const by = Math.min(...ys);
  const bw = Math.max(...xs) - bx;
  const bh = Math.max(...ys) - by;
  return (
    <AbsoluteFill>
      <svg width={width} height={height} style={{ position: "absolute" }}>
        <defs>
          <clipPath id="mq">
            <polygon points={poly} />
          </clipPath>
          <filter id="mstatic">
            <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="1" seed={frame % 50} />
            <feColorMatrix type="saturate" values="0" />
          </filter>
        </defs>
        <g clipPath="url(#mq)">
          {g > 0 &&
            Array.from({ length: 14 }).map((_, i) => {
              const h = hash(i + Math.floor(frame / 2) * 17);
              const y = by + h * bh;
              const hh = 8 + hash(i * 3 + frame) * 50;
              const dx = (hash(i * 7 + frame) - 0.5) * 120 * g;
              return <rect key={i} x={bx + dx} y={y} width={bw} height={hh} fill={i % 3 === 0 ? "#ff2a6a" : i % 3 === 1 ? "#2affea" : "#ffffff"} opacity={0.35 * g} />;
            })}
          {stat > 0 && <rect x={bx} y={by} width={bw} height={bh} filter="url(#mstatic)" opacity={stat} />}
        </g>
      </svg>
      {label !== undefined && (
        <div style={{ position: "absolute", left: bx, width: bw, top: by + bh * 0.42, textAlign: "center" }}>
          <span style={{ fontFamily: MONO, fontWeight: 800, fontSize: 40, color: "#06231e", background: ACCENT, padding: "6px 16px", borderRadius: 8, opacity: interpolate(t - label, [0, 0.1, 1.2, 1.4], [0, 1, 1, 0], CLAMP), transform: `translateX(${Math.sin(t * 60) * 4 * (t - label < 0.4 ? 1 : 0)}px)`, display: "inline-block" }}>FUTURE UPDATED</span>
        </div>
      )}
    </AbsoluteFill>
  );
};

const Countdown: React.FC<{ t: number }> = ({ t }) => {
  const c = COUNTDOWNS.find((c) => t >= c.from && t < c.at + 0.25);
  if (!c) return null;
  const left = c.at - t;
  const n = Math.max(0, Math.ceil(left));
  const frac = left - Math.floor(left);
  const pop = interpolate(1 - frac, [0, 0.12, 0.25], [1.5, 0.95, 1], CLAMP);
  const red = c.at > 33;
  const o = smooth(win(t, c.from, c.from + 0.2)) * (1 - smooth(win(t, c.at, c.at + 0.25)));
  return (
    <div style={{ position: "absolute", top: isSplit(t) ? 1040 : 1210, right: isSplit(t) ? 60 : 0, left: isSplit(t) ? undefined : 0, textAlign: isSplit(t) ? "right" : "center", opacity: o }}>
      <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 26, letterSpacing: "0.22em", color: "white", textShadow: SOFT }}>{c.label}</div>
      <div style={{ fontFamily: MONO, fontWeight: 800, fontSize: 130, lineHeight: 1, color: red ? RED : ACCENT, textShadow: "0 4px 24px rgba(0,0,0,0.6)", transform: `scale(${pop})` }}>{n > 0 ? n : "NOW"}</div>
    </div>
  );
};

const PovLabel: React.FC<{ t: number }> = ({ t }) => {
  if (t < POV_AT || t >= BACK_AT) return null;
  const o = smooth(win(t, POV_AT + 0.1, POV_AT + 0.4));
  return (
    <AbsoluteFill style={{ opacity: o }}>
      <div style={{ position: "absolute", top: 220, left: 0, right: 0, textAlign: "center", fontFamily: MONO, fontWeight: 800, fontSize: 34, letterSpacing: "0.2em", color: ACCENT, textShadow: SOFT }}>👁 THE MIRROR'S VIEW</div>
      <AbsoluteFill style={{ boxShadow: `inset 0 0 0 14px ${ACCENT}55` }} />
    </AbsoluteFill>
  );
};

const TINT = { pip: "#ff7a1a", lemon: "#d9a800" };
export const MirrorOverlay: React.FC<{ t: number }> = ({ t }) => {
  const { width, height } = useVideoConfig();
  const anchor = (tq: number, who: string) => {
    const h = worldAt(tq, tq).heads[who];
    if (!h) return null;
    if (isSplit(tq)) {
      const q = project(h, camAt(tq), width, 960);
      return q.behind ? null : { x: q.x, y: Math.max(1180, q.y + 960) };
    }
    const q = project(h, camAt(tq), width, height);
    return q.behind ? null : q;
  };
  const futureLines = LINES.map((l) => ({ ...l, a: l.a - AHEAD, b: l.b - AHEAD })).filter((l) => l.a + AHEAD < SPLIT_END + AHEAD);
  const fanchor = (tq: number, who: string) => {
    if (!isSplit(tq)) return null;
    const h = worldAt(tq + AHEAD, tq).heads[who];
    if (!h) return null;
    const q = project(h, mcamAt(tq), width, 960);
    return q.behind ? null : { x: width - q.x, y: Math.min(900, Math.max(450, q.y)) };
  };
  const caps = CAPTIONS.map((c) => (c.from < SPLIT_END ? { ...c, top: c.hook ? 690 : 860 } : c));
  return (
    <AbsoluteFill>
      <Shade />
      <MirrorFx t={t} />
      <Tag t={t} />
      <PovLabel t={t} />
      <Bubbles t={t} lines={LINES} anchor={anchor} tint={TINT} />
      <div style={{ opacity: 0.85 }}>
        <Bubbles t={t} lines={futureLines} anchor={fanchor} tint={TINT} ghost={() => true} />
      </div>
      <Countdown t={t} />
      <Captions t={t} list={caps} accent={ACCENT} />
      <EndCard
        t={t}
        at={END_AT}
        kicker="DID YOU SEE THE CAMERA IN THE MIRROR AT 0:08? 👀"
        title={
          <>
            What would <span style={{ fontStyle: "italic", color: ACCENT }}>you</span> do with 5 seconds of future?
          </>
        }
        cta="COMMENT ↓"
        accent={ACCENT}
      />
      <Flash t={t} cuts={CUTS} />
      <AbsoluteFill style={{ background: "black", opacity: interpolate(t, [59.6, 60], [0, 1], CLAMP) }} />
    </AbsoluteFill>
  );
};
