import { loadFont } from "@remotion/fonts";
import { AbsoluteFill, interpolate, staticFile, useVideoConfig } from "remotion";
import { HOOVER_AT, TOWER_AT, VISHNU_AT, camAt, project } from "./scene";
import { BOOP_AT, CAPTIONS, FULL, levelAt, sectionAt, smooth, win, yearsAt } from "./timeline";
import { DAM_N, cx } from "./world";

loadFont({ family: "DM Serif Display", url: staticFile("fonts/dm-serif-display-latin-400-normal.woff2") });
loadFont({ family: "DM Serif Display", url: staticFile("fonts/dm-serif-display-latin-400-italic.woff2"), style: "italic" });
loadFont({ family: "Inter", url: staticFile("fonts/inter-latin-700-normal.woff2"), weight: "700" });
loadFont({ family: "Inter", url: staticFile("fonts/inter-latin-800-normal.woff2"), weight: "800" });

const ACCENT = "#ffc46b";
const AQUA = "#7fe3ee";
const SERIF = "'DM Serif Display', serif";
const SANS = "Inter, sans-serif";
const SOFT = "0 2px 14px rgba(0,0,0,0.55), 0 1px 3px rgba(0,0,0,0.5)";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/* ---------- captions ---------- */
const Caption: React.FC<{ text: string; local: number; len: number; hook: boolean }> = ({ text, local, len, hook }) => {
  const lf = local * 30;
  const lenF = len * 30;
  const inO = hook ? 1 : interpolate(lf, [0, 8], [0, 1], clamp);
  const out = interpolate(lf, [lenF - 6, lenF], [1, 0], clamp);
  const words = text.split(" ");
  let accent = false;
  return (
    <div style={{ position: "absolute", left: 60, right: 60, top: hook ? 330 : 1450, display: "flex", justifyContent: "center", opacity: Math.min(inO, out) }}>
      <div style={{ position: "absolute", inset: "-90px -40px", background: "radial-gradient(ellipse at center, rgba(4,12,18,0.6) 0%, rgba(4,12,18,0.28) 45%, rgba(4,12,18,0) 70%)" }} />
      <div style={{ position: "relative", textAlign: "center", fontFamily: SERIF, fontSize: hook ? 96 : 68, lineHeight: 1.08, color: "white", textShadow: SOFT, maxWidth: hook ? 940 : 920 }}>
        {words.map((w, i) => {
          if (w.startsWith("*")) accent = true;
          const isAccent = accent;
          if (w.replace(/[.,?…!:]+$/, "").endsWith("*")) accent = false;
          const clean = w.replace(/\*/g, "");
          const d = i * 1.6;
          const wIn = hook && local < 2.2 ? 1 : interpolate(lf, [d, d + 6], [0, 1], clamp);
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
                color: isAccent ? ACCENT : "white",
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
const Captions: React.FC<{ t: number }> = ({ t }) => {
  const c = CAPTIONS.find((c) => t >= c.from && t < c.to);
  if (!c) return null;
  return <Caption key={c.from} text={c.text} local={t - c.from} len={c.to - c.from} hook={!!c.hook} />;
};

/* ---------- labels pinned to 3D points ---------- */
const Label: React.FC<{ x: number; y: number; opacity: number; align?: "left" | "right"; title: string; sub?: string; color?: string }> = ({ x, y, opacity, align = "left", title, sub, color = "white" }) => (
  <div style={{ position: "absolute", left: x, top: y, transform: `translate(${align === "left" ? "0" : "-100%"}, -50%)`, textAlign: align, opacity, color, textShadow: SOFT, whiteSpace: "nowrap" }}>
    <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 26, letterSpacing: "0.14em" }}>{title}</div>
    {sub && <div style={{ fontFamily: SERIF, fontSize: 48, lineHeight: 1.05 }}>{sub}</div>}
  </div>
);
const Pins: React.FC<{ t: number }> = ({ t }) => {
  const { width, height } = useVideoConfig();
  const sec = sectionAt(t).id;
  const c = camAt(t);
  const P = (p: [number, number, number]) => project(p, c, width, height);
  if (sec === "scale") {
    const o = smooth(win(t, 4.6, 5.1));
    const top = P([TOWER_AT[0], TOWER_AT[1] + 1656, TOWER_AT[2]]);
    const mid = P([TOWER_AT[0], TOWER_AT[1] + 828, TOWER_AT[2]]);
    return (
      <AbsoluteFill>
        <Label x={top.x + 40} y={top.y} opacity={o} title="2 × BURJ KHALIFA" sub="1,656 m" color={ACCENT} />
        <div style={{ position: "absolute", left: mid.x - 70, top: mid.y - 2, width: 50, height: 4, background: "white", opacity: o * 0.8 }} />
      </AbsoluteFill>
    );
  }
  if (sec === "dams") {
    const o = smooth(win(t, 10.2, 10.6));
    const hv = P([HOOVER_AT[0], HOOVER_AT[1] + 230, HOOVER_AT[2]]);
    const dm = P([cx(DAM_N), 1900, DAM_N]);
    return (
      <AbsoluteFill>
        <Label x={dm.x - 30} y={dm.y - 70} opacity={smooth(win(t, 9.9, 10.3))} align="right" title="YOUR DAM" sub="~1,800 m" color={ACCENT} />
        <div style={{ position: "absolute", left: hv.x - 12, top: hv.y - 12, width: 24, height: 24, borderRadius: 12, border: `4px solid ${AQUA}`, opacity: o }} />
        <Label x={hv.x + 26} y={hv.y - 70} opacity={o} title="HOOVER DAM" sub="221 m" color={AQUA} />
      </AbsoluteFill>
    );
  }
  if (sec === "fill") {
    const vis = P(VISHNU_AT);
    const under = smooth((levelAt(t) - 120) / 80);
    return (
      <AbsoluteFill>
        <Label x={vis.x + 24} y={vis.y} opacity={smooth(win(t, 12.3, 12.8)) * (1 - under)} title="VISHNU SCHIST" sub="1.7 billion yrs" />
      </AbsoluteFill>
    );
  }
  return null;
};

/* ---------- year counter while it fills ---------- */
const FillHud: React.FC<{ t: number }> = ({ t }) => {
  if (t < 12 || t >= 22) return null;
  const k = smooth((t - 12.1) / 0.3) * (t > 17.8 ? 1 - smooth((t - 17.8) / 0.3) : 1);
  const lvl = levelAt(t);
  return (
    <div style={{ position: "absolute", top: 230, left: 0, right: 0, textAlign: "center", color: "white", textShadow: SOFT, opacity: k }}>
      <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 26, letterSpacing: "0.3em", opacity: 0.85 }}>YEAR</div>
      <div style={{ fontFamily: SERIF, fontSize: 130, lineHeight: 1 }}>{yearsAt(t)}</div>
      <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 28, letterSpacing: "0.14em", marginTop: 14, padding: "8px 18px", borderRadius: 8, display: "inline-block", background: "rgba(6,30,40,0.55)", color: AQUA }}>
        WATER DEPTH {Math.round(lvl).toLocaleString("en-GB")} m
      </div>
    </div>
  );
};

/* ---------- 120 Lake Meads ---------- */
const VolumeCard: React.FC<{ t: number }> = ({ t }) => {
  if (t < 18 || t >= 22) return null;
  const k = smooth((t - 18) / 0.35) * (1 - smooth((t - 21.7) / 0.3));
  const fill = win(t, 18.9, 20.9);
  const n = Math.round(120 * fill);
  return (
    <AbsoluteFill style={{ opacity: k }}>
      <AbsoluteFill style={{ background: "rgba(4,14,20,0.6)" }} />
      <div style={{ position: "absolute", top: 300, left: 0, right: 0, textAlign: "center", color: "white", textShadow: SOFT }}>
        <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 28, letterSpacing: "0.3em", opacity: 0.85 }}>TOTAL WATER</div>
        <div style={{ fontFamily: SERIF, fontSize: 104, lineHeight: 1.05, marginTop: 10 }}>
          ~<span style={{ color: ACCENT, fontStyle: "italic" }}>4 trillion</span> m³
        </div>
      </div>
      <div style={{ position: "absolute", top: 640, left: 140, right: 140, display: "grid", gridTemplateColumns: "repeat(12, 1fr)", gap: 14 }}>
        {Array.from({ length: 120 }).map((_, i) => (
          <div key={i} style={{ height: 40, borderRadius: "50% 50% 46% 46%", background: i < n ? AQUA : "rgba(255,255,255,0.12)", boxShadow: i < n ? "0 0 12px rgba(127,227,238,0.5)" : "none", transform: `scale(${i < n ? 1 : 0.8})` }} />
        ))}
      </div>
      <div style={{ position: "absolute", top: 1240, left: 0, right: 0, textAlign: "center", color: "white", textShadow: SOFT }}>
        <div style={{ fontFamily: SERIF, fontSize: 80, lineHeight: 1 }}>
          <span style={{ color: AQUA }}>{n}</span> Lake Meads
        </div>
        <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 26, letterSpacing: "0.2em", opacity: 0.75, marginTop: 14 }}>1 DROP = THE BIGGEST RESERVOIR IN THE US</div>
      </div>
    </AbsoluteFill>
  );
};

/* ---------- dive depth gauge ---------- */
const DepthGauge: React.FC<{ t: number }> = ({ t }) => {
  if (t < 26 || t >= 32) return null;
  const c = camAt(t);
  const depth = Math.max(0, FULL - c.pos[1]);
  const o = smooth((t - 26.2) / 0.3) * (1 - smooth((t - 31.7) / 0.3));
  const dark = depth > 200;
  return (
    <div style={{ position: "absolute", top: 220, left: 0, right: 0, textAlign: "center", color: "white", textShadow: SOFT, opacity: o }}>
      <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 26, letterSpacing: "0.3em", opacity: 0.85 }}>DEPTH</div>
      <div style={{ fontFamily: SERIF, fontSize: 130, lineHeight: 1, color: dark ? AQUA : "white" }}>
        {Math.round(depth).toLocaleString("en-GB")}
        <span style={{ fontFamily: SANS, fontWeight: 800, fontSize: 46, marginLeft: 12 }}>m</span>
      </div>
      <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 26, letterSpacing: "0.14em", marginTop: 12, opacity: depth > 1000 ? 1 : 0.0 }}>NO SUNLIGHT</div>
    </div>
  );
};

/* ---------- fish finder ---------- */
const FishFinder: React.FC<{ t: number }> = ({ t }) => {
  if (t < 32.6 || t >= 40.2) return null;
  const o = smooth((t - 32.6) / 0.3) * (1 - smooth((t - 39.9) / 0.3));
  const blip = smooth(win(t, 33.4, 35.2));
  const near = smooth(win(t, 35.5, 39.5));
  const W = 620;
  const Hh = 380;
  const cols = 40;
  const beep = Math.floor(t * (2 + near * 6)) % 2 === 0;
  return (
    <div style={{ position: "absolute", top: 190, left: (1080 - W) / 2, width: W, opacity: o }}>
      <div style={{ background: "#0b1418", border: "6px solid #2b3338", borderRadius: 26, padding: 16, boxShadow: "0 18px 50px rgba(0,0,0,0.45)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontFamily: SANS, fontWeight: 800, fontSize: 22, letterSpacing: "0.12em", color: "#9ff0b8", marginBottom: 10 }}>
          <span>SONAR</span>
          <span style={{ color: blip > 0.5 && beep ? "#ff5a4a" : "#9ff0b8" }}>{blip > 0.5 ? "⚠ LARGE TARGET" : "SCANNING"}</span>
        </div>
        <svg width={W - 44} height={Hh} style={{ display: "block", background: "linear-gradient(180deg,#0f3b52,#071822)" }}>
          {Array.from({ length: cols }).map((_, i) => {
            const x = (i / cols) * (W - 44);
            const bot = Hh - 40 - 18 * Math.sin(i * 0.5) - 10 * Math.sin(i * 1.3);
            return <rect key={i} x={x} y={bot} width={(W - 44) / cols + 1} height={Hh - bot} fill="#c46a3a" />;
          })}
          {[0.25, 0.5, 0.75].map((f) => (
            <line key={f} x1={0} x2={W - 44} y1={Hh * f} y2={Hh * f} stroke="rgba(255,255,255,0.12)" strokeDasharray="6 8" />
          ))}
          {blip > 0 && (
            <g opacity={blip} transform={`translate(${(W - 44) * 0.55}, ${Hh * (0.72 - 0.55 * near)})`}>
              <ellipse rx={30 + near * 150} ry={10 + near * 26} fill="#ff4d3a" opacity={0.85} />
              <ellipse rx={18 + near * 110} ry={6 + near * 16} fill="#ffd34a" />
            </g>
          )}
        </svg>
        <div style={{ display: "flex", justifyContent: "space-between", fontFamily: SANS, fontWeight: 800, fontSize: 30, color: "white", marginTop: 12 }}>
          <span>DEPTH {Math.round(lerp2(60, 3, near))} m</span>
          <span style={{ color: ACCENT }}>{blip > 0.3 ? `${Math.round(4 + 8 * blip)} m LONG` : "—"}</span>
        </div>
      </div>
    </div>
  );
};
const lerp2 = (a: number, b: number, k: number) => a + (b - a) * k;

/* ---------- stamps, flashes, end card ---------- */
const Stamp: React.FC<{ t: number; at: number; len: number; text: string; top: number; rot: number; color?: string }> = ({ t, at, len, text, top, rot, color = ACCENT }) => {
  const l = t - at;
  if (l < 0 || l > len) return null;
  const pop = interpolate(l, [0, 0.08, 0.16], [1.6, 0.92, 1], clamp);
  const o = interpolate(l, [0, 0.05, len - 0.2, len], [0, 1, 1, 0], clamp);
  return (
    <div style={{ position: "absolute", top, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: o }}>
      <div style={{ transform: `rotate(${rot}deg) scale(${pop})`, fontFamily: SANS, fontWeight: 800, fontSize: 72, letterSpacing: "0.08em", color, padding: "10px 30px", border: `6px solid ${color}`, borderRadius: 14, textShadow: SOFT, background: "rgba(2,10,14,0.35)" }}>{text}</div>
    </div>
  );
};
const CUTS = [3, 8, 12, 18, 22, 26, 32, 40, 44, 50, 55];
const Flash: React.FC<{ t: number }> = ({ t }) => {
  const o = Math.max(0, ...CUTS.map((c) => (t >= c ? 1 - (t - c) / 0.12 : 0)));
  if (o <= 0) return null;
  return <AbsoluteFill style={{ background: "white", opacity: o * 0.45 }} />;
};
const EndCard: React.FC<{ t: number }> = ({ t }) => {
  const l = t - 55.3;
  if (l < 0) return null;
  const a = interpolate(l, [0.15, 0.6], [0, 1], clamp);
  const b = interpolate(l, [0.4, 1.0], [0, 1], clamp);
  const c = interpolate(l, [1.8, 2.3], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ alignItems: "center", color: "white", textAlign: "center", textShadow: SOFT }}>
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(20,8,0,0.45) 0%, rgba(0,0,0,0) 34%, rgba(0,0,0,0) 72%, rgba(0,0,0,0.6) 100%)", opacity: a }} />
      <div style={{ position: "absolute", top: 200, left: 60, right: 60 }}>
        <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 28, letterSpacing: "0.3em", opacity: a * 0.85 }}>1,800 m DEEP · 12 m FISH</div>
        <div style={{ fontFamily: SERIF, fontSize: 92, lineHeight: 1.05, marginTop: 16, opacity: b, filter: `blur(${(1 - b) * 10}px)` }}>
          Would <span style={{ fontStyle: "italic", color: ACCENT }}>you</span> swim in it?
        </div>
        <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 40, letterSpacing: "0.14em", marginTop: 28, opacity: b }}>COMMENT BELOW ↓</div>
      </div>
      <div style={{ position: "absolute", bottom: 130, left: 80, right: 80, opacity: c, fontFamily: SERIF, fontStyle: "italic", fontSize: 50, lineHeight: 1.15 }}>Follow for more What Ifs with Pip</div>
    </AbsoluteFill>
  );
};
// underwater tint for the dive
const DeepTint: React.FC<{ t: number }> = ({ t }) => {
  if (t < 26 || t >= 32) return null;
  return <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 40%, rgba(0,0,0,0) 35%, rgba(0,8,12,0.7) 100%)" }} />;
};

export const CanyonOverlay: React.FC<{ t: number }> = ({ t }) => {
  const fadeOut = interpolate(t, [59.6, 60], [0, 1], clamp);
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(4,12,18,0.38) 0%, rgba(4,12,18,0) 28%, rgba(4,12,18,0) 64%, rgba(4,12,18,0.34) 100%)" }} />
      <DeepTint t={t} />
      <Pins t={t} />
      <FillHud t={t} />
      <VolumeCard t={t} />
      <DepthGauge t={t} />
      <FishFinder t={t} />
      <Captions t={t} />
      <Stamp t={t} at={BOOP_AT + 0.05} len={1.0} text="BOOP" top={330} rot={-6} />
      <EndCard t={t} />
      <Flash t={t} />
      <AbsoluteFill style={{ background: "black", opacity: fadeOut }} />
    </AbsoluteFill>
  );
};
