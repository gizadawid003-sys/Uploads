import { loadFont } from "@remotion/fonts";
import { AbsoluteFill, interpolate, staticFile } from "remotion";
import { REX_PATH, STEGO_PATH } from "./city";
import { CAPTIONS, PIGEON_LAND, smooth, win } from "./timeline";

loadFont({ family: "DM Serif Display", url: staticFile("fonts/dm-serif-display-latin-400-normal.woff2") });
loadFont({ family: "DM Serif Display", url: staticFile("fonts/dm-serif-display-latin-400-italic.woff2"), style: "italic" });
loadFont({ family: "Inter", url: staticFile("fonts/inter-latin-700-normal.woff2"), weight: "700" });
loadFont({ family: "Inter", url: staticFile("fonts/inter-latin-800-normal.woff2"), weight: "800" });

const ACCENT = "#ffc46b";
const LEAF = "#9fe07a";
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
      <div style={{ position: "absolute", inset: "-90px -40px", background: "radial-gradient(ellipse at center, rgba(14,8,4,0.6) 0%, rgba(14,8,4,0.28) 45%, rgba(14,8,4,0) 70%)" }} />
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

/* ---------- 66,000,000 YEARS AGO → TODAY ---------- */
const DateHud: React.FC<{ t: number }> = ({ t }) => {
  if (t < 3 || t >= 8) return null;
  const k = smooth((t - 3) / 0.3) * (1 - smooth((t - 7.75) / 0.25));
  const run = smooth(win(t, 5.6, 7.3));
  const years = Math.round(66_000_000 * Math.pow(1 - run, 2.2));
  const today = t > 7.3;
  return (
    <div style={{ position: "absolute", top: 220, left: 0, right: 0, textAlign: "center", color: "white", textShadow: SOFT, opacity: k }}>
      <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 26, letterSpacing: "0.3em", opacity: 0.8 }}>{t < 5.6 ? "CRETACEOUS" : "ALTERNATE TIMELINE"}</div>
      <div style={{ fontFamily: SERIF, fontSize: today ? 140 : 104, lineHeight: 1.05, marginTop: 10, color: today ? ACCENT : "white" }}>
        {today ? "TODAY" : years.toLocaleString("en-GB")}
      </div>
      {!today && <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 34, letterSpacing: "0.2em", marginTop: 6 }}>YEARS AGO</div>}
      {t > 5.1 && t < 5.9 && (
        <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 44, letterSpacing: "0.12em", marginTop: 30, color: LEAF, opacity: 1 - smooth((t - 5.6) / 0.3) }}>MISSED.</div>
      )}
    </div>
  );
};

/* ---------- the "who lived when" card ---------- */
const Sil: React.FC<{ d: string; w: number; color: string; flip?: boolean }> = ({ d, w, color, flip }) => (
  <svg width={w} height={w * 0.6} viewBox="0 0 100 60" style={{ transform: flip ? "scaleX(-1)" : undefined }}>
    <path d={d} fill={color} />
  </svg>
);
const TimelineCard: React.FC<{ t: number }> = ({ t }) => {
  if (t < 22 || t >= 26) return null;
  const k = smooth((t - 22) / 0.35) * (1 - smooth((t - 25.7) / 0.3));
  const a = smooth(win(t, 22.2, 22.6));
  const b = smooth(win(t, 22.8, 23.2));
  const c = smooth(win(t, 23.4, 23.8));
  const br1 = smooth(win(t, 24.0, 24.4));
  const br2 = smooth(win(t, 24.6, 25.0));
  // x positions on a 0..900 axis: 150 Mya → 0, today → 900
  const X = (mya: number) => 60 + (1 - mya / 150) * 780;
  const axisY = 520;
  return (
    <AbsoluteFill style={{ opacity: k }}>
      <AbsoluteFill style={{ background: "rgba(16,10,6,0.62)" }} />
      <div style={{ position: "absolute", top: 300, left: 0, right: 0, textAlign: "center", color: "white", textShadow: SOFT }}>
        <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 28, letterSpacing: "0.3em", opacity: 0.85 }}>FUN FACT</div>
        <div style={{ fontFamily: SERIF, fontSize: 84, lineHeight: 1.08, marginTop: 14 }}>
          T. rex lived <span style={{ fontStyle: "italic", color: ACCENT }}>closer to you</span>
          <br />
          than to Stegosaurus.
        </div>
      </div>
      <div style={{ position: "absolute", left: 90, top: 640, width: 900, height: 700 }}>
        <div style={{ position: "absolute", left: 40, right: 40, top: axisY, height: 6, borderRadius: 3, background: "rgba(255,255,255,0.85)" }} />
        {[
          { mya: 150, label: "STEGOSAURUS", sub: "150M years ago", k: a, d: STEGO_PATH, col: "#e8a25a" },
          { mya: 66, label: "T. REX", sub: "66M years ago", k: b, d: REX_PATH, col: "#9cc25a" },
        ].map((e) => (
          <div key={e.label} style={{ position: "absolute", left: X(e.mya), top: axisY - 250, transform: `translate(-50%, ${(1 - e.k) * 30}px)`, opacity: e.k, textAlign: "center", color: "white", textShadow: SOFT }}>
            <Sil d={e.d} w={220} color={e.col} />
            <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 30, letterSpacing: "0.12em", marginTop: 8 }}>{e.label}</div>
            <div style={{ fontFamily: SERIF, fontSize: 34 }}>{e.sub}</div>
            <div style={{ width: 4, height: 40, background: "white", margin: "8px auto 0" }} />
          </div>
        ))}
        <div style={{ position: "absolute", left: X(0), top: axisY - 150, transform: `translate(-50%, ${(1 - c) * 30}px)`, opacity: c, textAlign: "center", color: "white", textShadow: SOFT }}>
          <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 34, letterSpacing: "0.12em", color: ACCENT }}>YOU</div>
          <div style={{ fontFamily: SERIF, fontSize: 34 }}>today</div>
          <div style={{ width: 4, height: 40, background: ACCENT, margin: "8px auto 0" }} />
        </div>
        {/* brackets */}
        <svg width={900} height={700} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
          <path d={`M ${X(150)} ${axisY + 30} v 24 H ${X(66)} v -24`} stroke="white" strokeWidth={5} fill="none" opacity={br1} />
          <path d={`M ${X(66)} ${axisY + 30} v 24 H ${X(0)} v -24`} stroke={ACCENT} strokeWidth={5} fill="none" opacity={br2} />
        </svg>
        <div style={{ position: "absolute", left: X(108), top: axisY + 70, transform: "translateX(-50%)", fontFamily: SERIF, fontSize: 46, color: "white", textShadow: SOFT, opacity: br1 }}>84M yrs</div>
        <div style={{ position: "absolute", left: X(33), top: axisY + 70, transform: "translateX(-50%)", fontFamily: SERIF, fontSize: 46, color: ACCENT, textShadow: SOFT, opacity: br2 }}>66M yrs</div>
      </div>
    </AbsoluteFill>
  );
};

/* ---------- little comedy stamps ---------- */
const Stamp: React.FC<{ t: number; at: number; len: number; text: string; top: number; rot: number; color?: string }> = ({ t, at, len, text, top, rot, color = ACCENT }) => {
  const l = t - at;
  if (l < 0 || l > len) return null;
  const pop = interpolate(l, [0, 0.08, 0.16], [1.6, 0.92, 1], clamp);
  const o = interpolate(l, [0, 0.05, len - 0.2, len], [0, 1, 1, 0], clamp);
  return (
    <div style={{ position: "absolute", top, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: o }}>
      <div style={{ transform: `rotate(${rot}deg) scale(${pop})`, fontFamily: SANS, fontWeight: 800, fontSize: 64, letterSpacing: "0.08em", color, padding: "10px 26px", border: `6px solid ${color}`, borderRadius: 14, textShadow: SOFT, background: "rgba(10,6,2,0.35)" }}>
        {text}
      </div>
    </div>
  );
};

/* ---------- cuts ---------- */
const CUTS = [3, 8, 11, 14, 16, 18, 20, 22, 26, 29.3, 32.2, 35.2, 38, 44, 48.35, 49.6, 50, 56];
const Flash: React.FC<{ t: number }> = ({ t }) => {
  const o = Math.max(0, ...CUTS.map((c) => (t >= c ? 1 - (t - c) / 0.12 : 0)));
  const impact = t > 7.3 && t < 7.7 ? 1 - (t - 7.3) / 0.4 : 0;
  const v = Math.max(o * 0.45, impact * 0.6);
  if (v <= 0) return null;
  return <AbsoluteFill style={{ background: "white", opacity: v }} />;
};
// the stalk gets darker and redder as it nears
const Dread: React.FC<{ t: number }> = ({ t }) => {
  const k = smooth(win(t, 26, 30)) * (1 - smooth(win(t, 38.4, 39.2)));
  if (k <= 0) return null;
  return <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 40%, rgba(40,4,0,0.55) 100%)", opacity: k }} />;
};

/* ---------- end card ---------- */
const EndCard: React.FC<{ t: number }> = ({ t }) => {
  const l = t - 56;
  if (l < 0) return null;
  const a = interpolate(l, [0.15, 0.6], [0, 1], clamp);
  const b = interpolate(l, [0.4, 1.0], [0, 1], clamp);
  const c = interpolate(l, [2.0, 2.5], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ alignItems: "center", color: "white", textAlign: "center", textShadow: SOFT }}>
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(20,8,0,0.45) 0%, rgba(0,0,0,0) 34%, rgba(0,0,0,0) 72%, rgba(0,0,0,0.6) 100%)", opacity: a }} />
      <div style={{ position: "absolute", top: 200, left: 60, right: 60 }}>
        <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 28, letterSpacing: "0.3em", opacity: a * 0.85 }}>BISCUIT SAYS HI</div>
        <div style={{ fontFamily: SERIF, fontSize: 100, lineHeight: 1.05, marginTop: 16, opacity: b, filter: `blur(${(1 - b) * 10}px)` }}>
          Which dinosaur would <span style={{ fontStyle: "italic", color: ACCENT }}>you</span> keep as a pet?
        </div>
        <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 40, letterSpacing: "0.14em", marginTop: 28, opacity: b }}>COMMENT BELOW ↓</div>
      </div>
      <div style={{ position: "absolute", bottom: 130, left: 80, right: 80, opacity: c, fontFamily: SERIF, fontStyle: "italic", fontSize: 50, lineHeight: 1.15 }}>
        Follow for part 2: what if Biscuit got loose?
      </div>
    </AbsoluteFill>
  );
};

export const DinoOverlay: React.FC<{ t: number }> = ({ t }) => {
  const fadeOut = interpolate(t, [59.6, 60], [0, 1], clamp);
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(14,8,4,0.38) 0%, rgba(14,8,4,0) 28%, rgba(14,8,4,0) 64%, rgba(14,8,4,0.34) 100%)" }} />
      <Dread t={t} />
      <DateHud t={t} />
      <TimelineCard t={t} />
      <Captions t={t} />
      <Stamp t={t} at={21.05} len={0.9} text="UPDATED 2026" top={1300} rot={-6} />
      <Stamp t={t} at={46.55} len={0.9} text="GOOD BOY" top={330} rot={-5} color={LEAF} />
      <Stamp t={t} at={48.8} len={1.1} text="NOT A GOOD BOY" top={330} rot={4} color="#ff6a5a" />
      <Stamp t={t} at={PIGEON_LAND + 0.6} len={1.4} text="BIRD = DINO" top={330} rot={-4} />
      <EndCard t={t} />
      <Flash t={t} />
      <AbsoluteFill style={{ background: "black", opacity: fadeOut }} />
    </AbsoluteFill>
  );
};
