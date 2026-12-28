import { loadFont } from "@remotion/fonts";
import { AbsoluteFill, interpolate, spring, staticFile, useVideoConfig } from "remotion";
import { calloutsAt } from "./scene";
import { CAPTIONS, cm, compareAt, dayAt, feetInches, figureHeight, sectionAt, smooth } from "./timeline";

loadFont({ family: "DM Serif Display", url: staticFile("fonts/dm-serif-display-latin-400-normal.woff2") });
loadFont({ family: "DM Serif Display", url: staticFile("fonts/dm-serif-display-latin-400-italic.woff2"), style: "italic" });
loadFont({ family: "Inter", url: staticFile("fonts/inter-latin-700-normal.woff2"), weight: "700" });
loadFont({ family: "Inter", url: staticFile("fonts/inter-latin-800-normal.woff2"), weight: "800" });

const ACCENT = "#ffb35c";
const DANGER = "#ff4d3a";
const SERIF = "'DM Serif Display', serif";
const SANS = "Inter, sans-serif";
const SOFT = "0 2px 14px rgba(0,0,0,0.55), 0 1px 3px rgba(0,0,0,0.5)";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/* ---------- Counter: DAY n, height in feet and cm, comparison ---------- */
const Counter: React.FC<{ t: number }> = ({ t }) => {
  if (t >= 53.6) return null;
  const day = Math.floor(dayAt(t) + 1e-6);
  const h = figureHeight(t);
  const twist = t >= 40;
  const rewinding = t >= 42.5 && t < 45.6;
  const flicker = t >= 40 && t < 42.5 ? (Math.floor(t * 12) % 5 === 0 ? 0.55 : 1) : 1;
  const passWadlow = smooth((t - 13.2) / 0.15) * (1 - smooth((t - 14.2) / 0.5));
  return (
    <div style={{ position: "absolute", left: 64, top: 78, color: "white", textShadow: SOFT, opacity: flicker }}>
      <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 26, letterSpacing: "0.24em", opacity: 0.9 }}>DAY</div>
      <div style={{ fontFamily: SERIF, fontSize: 120, lineHeight: 1, marginTop: 2, color: twist && t >= 45.6 ? DANGER : "white", transform: `scale(${1 + passWadlow * 0.12})`, transformOrigin: "0% 50%" }}>
        {rewinding && <span style={{ fontFamily: SANS, fontWeight: 800, fontSize: 46, marginRight: 14, verticalAlign: "middle" }}>◀◀</span>}
        {day}
      </div>
      <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 34, marginTop: 6 }}>
        {feetInches(h)} <span style={{ opacity: 0.75 }}>· {cm(h)}</span>
      </div>
      <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 25, letterSpacing: "0.12em", opacity: 0.92, marginTop: 10, color: twist && t >= 45.6 ? "#ffd0c8" : "white" }}>{compareAt(t)}</div>
      {!twist && (
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 16 }}>
          <span style={{ width: 10, height: 10, borderRadius: 5, background: ACCENT, boxShadow: `0 0 12px ${ACCENT}` }} />
          <span style={{ fontFamily: SANS, fontWeight: 800, fontSize: 24, letterSpacing: "0.16em", color: "#ffc27a", textShadow: "0 1px 3px rgba(0,0,0,0.75)" }}>+1 INCH EVERY DAY</span>
        </div>
      )}
    </div>
  );
};

/* ---------- Captions (the voiceover) ---------- */
const Caption: React.FC<{ text: string; local: number; len: number; hook: boolean; danger: boolean }> = ({ text, local, len, hook, danger }) => {
  const fps = 30;
  const lf = local * fps;
  const lenF = len * fps;
  const inO = hook && local < 0.01 ? 1 : interpolate(lf, [0, 8], [0, 1], clamp);
  const out = interpolate(lf, [lenF - 6, lenF], [1, 0], clamp);
  const words = text.split(" ");
  let accent = false;
  return (
    <div style={{ position: "absolute", left: 60, right: 60, top: hook ? 330 : 1450, display: "flex", justifyContent: "center", opacity: Math.min(inO, out) }}>
      <div style={{ position: "absolute", inset: "-90px -40px", background: "radial-gradient(ellipse at center, rgba(8,4,20,0.58) 0%, rgba(8,4,20,0.26) 45%, rgba(8,4,20,0) 70%)" }} />
      <div style={{ position: "relative", textAlign: "center", fontFamily: SERIF, fontSize: hook ? 92 : 70, lineHeight: 1.08, color: "white", textShadow: SOFT, maxWidth: hook ? 940 : 900 }}>
        {words.map((w, i) => {
          const starts = w.startsWith("*");
          if (starts) accent = true;
          const isAccent = accent;
          if (w.replace(/[.,?…!:]+$/, "").endsWith("*")) accent = false;
          const clean = w.replace(/\*/g, "");
          const d = i * 1.6;
          const wIn = hook && local < 2.3 ? 1 : interpolate(lf, [d, d + 6], [0, 1], clamp);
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
                color: isAccent ? (danger ? "#ff7a64" : ACCENT) : "white",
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
  if (t >= 54) return null; // the end card carries the CTA
  return <Caption key={c.from} text={c.text} local={t - c.from} len={c.to - c.from} hook={!!c.hook} danger={t >= 40} />;
};

/* ---------- Labels with leader lines ---------- */
const Callouts: React.FC<{ t: number }> = ({ t }) => {
  const { width, height } = useVideoConfig();
  const items = calloutsAt(t, width, height);
  return (
    <>
      {items.map((c) => {
        const toLeft = c.side < 0 || c.x > width * 0.6;
        const dx = toLeft ? -100 : 100;
        const ex = c.x + dx;
        const ey = c.y - 80;
        return (
          <div key={c.key} style={{ position: "absolute", inset: 0, opacity: c.opacity }}>
            <svg width={width} height={height} style={{ position: "absolute", inset: 0 }}>
              <circle cx={c.x} cy={c.y} r={8} fill="none" stroke="white" strokeWidth={3} />
              <circle cx={c.x} cy={c.y} r={3} fill="white" />
              <polyline points={`${c.x + (toLeft ? -6 : 6)},${c.y - 6} ${ex},${ey} ${ex + (toLeft ? -50 : 50)},${ey}`} fill="none" stroke="white" strokeWidth={2.5} strokeOpacity={0.95} />
            </svg>
            <div
              style={{
                position: "absolute",
                top: ey - 62,
                left: toLeft ? undefined : ex + 4,
                right: toLeft ? width - ex - 4 : undefined,
                textAlign: toLeft ? "right" : "left",
                color: "white",
                textShadow: SOFT,
                whiteSpace: "nowrap",
              }}
            >
              <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 28, letterSpacing: "0.12em" }}>{c.label.toUpperCase()}</div>
              <div style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: 36 }}>{c.sub}</div>
            </div>
          </div>
        );
      })}
    </>
  );
};

/* ---------- Wadlow "passed" stamp ---------- */
const PassedStamp: React.FC<{ t: number }> = ({ t }) => {
  const l = t - 13.2;
  if (l < 0 || l > 1.6) return null;
  const s = spring({ frame: l * 30, fps: 30, config: { damping: 9, stiffness: 220 } });
  const o = interpolate(l, [1.1, 1.6], [1, 0], clamp);
  return (
    <div style={{ position: "absolute", right: 64, top: 120, textAlign: "right", transformOrigin: "100% 50%", transform: `scale(${0.6 + s * 0.4}) rotate(-4deg)`, opacity: o }}>
      <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 30, letterSpacing: "0.2em", color: "white", textShadow: SOFT }}>NEW RECORD</div>
      <div style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: 96, lineHeight: 1, color: "white", textShadow: `0 0 36px ${ACCENT}, ${SOFT}` }}>Tallest ever</div>
    </div>
  );
};

/* ---------- Square-cube cards: height x2 -> weight x8 -> bones x4 ---------- */
const ScaleCards: React.FC<{ t: number }> = ({ t }) => {
  if (t < 42.6 || t > 49.6) return null;
  const out = 1 - smooth((t - 49.0) / 0.5);
  const cards = [
    { at: 42.9, big: "×2", label: "HEIGHT", note: "every direction", color: "white" },
    { at: 44.2, big: "×8", label: "WEIGHT", note: "2 × 2 × 2", color: DANGER },
    { at: 46.6, big: "×4", label: "BONE STRENGTH", note: "2 × 2 (cross-section)", color: "#8fd8ff" },
  ];
  return (
    <div style={{ position: "absolute", right: 56, top: 560, display: "flex", flexDirection: "column", gap: 26, alignItems: "flex-end", opacity: out }}>
      {cards.map((c) => {
        const k = smooth((t - c.at) / 0.35);
        const pop = spring({ frame: Math.max(0, t - c.at) * 30, fps: 30, config: { damping: 10, stiffness: 200 } });
        return (
          <div
            key={c.label}
            style={{
              opacity: k,
              transform: `translateX(${(1 - k) * 60}px) scale(${0.85 + pop * 0.15})`,
              transformOrigin: "100% 50%",
              background: "rgba(10,12,24,0.62)",
              border: `2px solid ${c.color}`,
              borderRadius: 22,
              padding: "16px 26px",
              minWidth: 330,
              textAlign: "right",
              boxShadow: `0 0 30px ${c.color}44`,
            }}
          >
            <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 24, letterSpacing: "0.16em", color: "white", opacity: 0.85 }}>{c.label}</div>
            <div style={{ fontFamily: SERIF, fontSize: 100, lineHeight: 1, color: c.color }}>{c.big}</div>
            <div style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: 30, color: "white", opacity: 0.85 }}>{c.note}</div>
          </div>
        );
      })}
    </div>
  );
};

/* ---------- Flashes on cuts, freeze-frame bars, rewind lines, blackout ---------- */
const CUTS = [4, 11, 21, 25, 31];
const Flash: React.FC<{ t: number }> = ({ t }) => {
  let o = 0;
  for (const c of CUTS) o = Math.max(o, interpolate(t, [c - 0.05, c, c + 0.22], [0, 0.45, 0], clamp));
  o = Math.max(o, interpolate(t, [13.15, 13.2, 13.5], [0, 0.35, 0], clamp)); // pass Wadlow
  if (o <= 0) return null;
  return <AbsoluteFill style={{ background: "white", opacity: o }} />;
};

const Freeze: React.FC<{ t: number }> = ({ t }) => {
  if (t < 40 || t >= 45.8) return null;
  const k = smooth((t - 40) / 0.15);
  const rew = t >= 42.5;
  const lines = rew ? Array.from({ length: 7 }).map((_, i) => ((t * 1900 + i * 290) % 2100) - 100) : [];
  return (
    <AbsoluteFill style={{ opacity: k }}>
      {/* letterbox bars */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 26, background: "black" }} />
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 26, background: "black" }} />
      {!rew && (
        <div style={{ position: "absolute", right: 64, top: 112, fontFamily: SANS, fontWeight: 800, fontSize: 34, letterSpacing: "0.2em", color: "white", textShadow: SOFT }}>
          ❚❚ PAUSE
        </div>
      )}
      {rew &&
        lines.map((y, i) => <div key={i} style={{ position: "absolute", left: 0, right: 0, top: y, height: 3 + (i % 3) * 2, background: "rgba(255,255,255,0.22)" }} />)}
    </AbsoluteFill>
  );
};

const Blackout: React.FC<{ t: number }> = ({ t }) => {
  const o = interpolate(t, [53.55, 53.6, 54.0, 54.25], [0, 1, 1, 0], clamp);
  if (o <= 0) return null;
  return <AbsoluteFill style={{ background: "black", opacity: o }} />;
};

// Red pulse while the bones are overloaded
const Danger: React.FC<{ t: number }> = ({ t }) => {
  if (t < 46.5 || t >= 53.6) return null;
  const pulse = 0.5 + 0.5 * Math.sin((t - 46.5) * Math.PI * 2 * 1.1);
  const k = smooth((t - 46.5) / 1) * (0.25 + 0.35 * pulse) * (t > 51.8 ? 1.4 : 1);
  return <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 55%, rgba(255,0,0,0) 45%, rgba(200,10,10,0.75) 100%)", opacity: Math.min(1, k) }} />;
};

/* ---------- End card ---------- */
const EndCard: React.FC<{ t: number }> = ({ t }) => {
  const l = t - 54;
  if (l < 0) return null;
  const a = interpolate(l, [0.2, 0.7], [0, 1], clamp);
  const b = interpolate(l, [0.5, 1.1], [0, 1], clamp);
  const c = interpolate(l, [1.4, 1.9], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ alignItems: "center", color: "white", textAlign: "center", textShadow: SOFT }}>
      <div style={{ position: "absolute", top: 210, left: 60, right: 60 }}>
        <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 28, letterSpacing: "0.3em", opacity: a * 0.85 }}>PART 2</div>
        <div style={{ fontFamily: SERIF, fontSize: 104, lineHeight: 1.05, marginTop: 16, opacity: b, filter: `blur(${(1 - b) * 10}px)` }}>
          What if you <span style={{ fontStyle: "italic", color: ACCENT }}>shrank</span> one inch a day?
        </div>
      </div>
      <div style={{ position: "absolute", bottom: 330, opacity: c, fontFamily: SERIF, fontStyle: "italic", fontSize: 54 }}>Follow so you don't miss it.</div>
    </AbsoluteFill>
  );
};

export const GrowOverlay: React.FC<{ t: number }> = ({ t }) => {
  const fadeOut = interpolate(t, [57.6, 58], [0, 1], clamp);
  const sec = sectionAt(t);
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(10,5,25,0.34) 0%, rgba(10,5,25,0) 28%, rgba(10,5,25,0) 64%, rgba(10,5,25,0.32) 100%)" }} />
      <Danger t={t} />
      {sec.id !== "cta" && <Callouts t={t} />}
      <Counter t={t} />
      <PassedStamp t={t} />
      <ScaleCards t={t} />
      <Captions t={t} />
      <Freeze t={t} />
      <EndCard t={t} />
      <Flash t={t} />
      <Blackout t={t} />
      <AbsoluteFill style={{ background: "black", opacity: fadeOut }} />
    </AbsoluteFill>
  );
};
