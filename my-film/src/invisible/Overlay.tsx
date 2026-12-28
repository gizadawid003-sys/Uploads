import { loadFont } from "@remotion/fonts";
import { AbsoluteFill, interpolate, spring, staticFile, useVideoConfig } from "remotion";
import { bodyOf, bonkPoint, camAt, eggCup, headOf, project } from "./scene";
import { BARS_AT, BONK_AT, CAM_OFF, CAM_ON, CAPTIONS, CENSOR_AT, EGG_T, LINES, LOCK_AT, REVEAL_AT, REWIND_AT, REWIND_END, bump, problemAt, sectionAt, smooth, win } from "./timeline";

loadFont({ family: "DM Serif Display", url: staticFile("fonts/dm-serif-display-latin-400-normal.woff2") });
loadFont({ family: "DM Serif Display", url: staticFile("fonts/dm-serif-display-latin-400-italic.woff2"), style: "italic" });
loadFont({ family: "Inter", url: staticFile("fonts/inter-latin-700-normal.woff2"), weight: "700" });
loadFont({ family: "Inter", url: staticFile("fonts/inter-latin-800-normal.woff2"), weight: "800" });

const ACCENT = "#ffc46b";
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




/* ---------- speech bubbles ---------- */
const TINT = { pip: "#ff7a1a", lemon: "#d9a800", other: "#9aa3b5" } as const;
const Bubble: React.FC<{ x: number; y: number; opacity: number; scale: number; color: string; ghost?: boolean; big?: boolean; children: React.ReactNode }> = ({ x, y, opacity, scale, color, ghost, big, children }) => (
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
        fontSize: big ? 70 : 40,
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
const Bubbles: React.FC<{ t: number }> = ({ t }) => {
  const { width, height } = useVideoConfig();
  if (t >= REWIND_AT && t < REWIND_END) return null;
  const c = camAt(t);
  const out: React.ReactNode[] = [];
  for (const l of LINES) {
    const o = bump(t, l.a, l.b, 0.12, 0.2);
    if (o <= 0.01) continue;
    const head = headOf(t, l.who);
    if (!head) continue;
    const p = project(head, c, width, height);
    const pop = spring({ frame: Math.max(0, t - l.a) * 30, fps: 30, config: { damping: 11, stiffness: 220 } });
    const big = l.text === "?!";
    const half = big ? 90 : (l.text.length * 25 + 60) / 2 + 24;
    const x = Math.min(width - half, Math.max(half, p.x));
    out.push(
      <Bubble key={l.a} x={x} y={Math.max(200, p.y - 30)} opacity={o} scale={0.8 + 0.2 * pop} color={TINT[l.who]} ghost={l.who === "other" || (l.who === "pip" && t > 1)} big={big}>
        {l.text}
      </Bubble>,
    );
  }
  return <>{out}</>;
};

/* ---------- PROBLEM n/3 ---------- */
const Problem: React.FC<{ t: number }> = ({ t }) => {
  const n = problemAt(t);
  if (!n) return null;
  const starts = [3, 16, 23];
  const ends = [CENSOR_AT, 23, 31];
  const l = t - starts[n - 1];
  const pop = interpolate(l, [0, 0.1, 0.2], [1.5, 0.92, 1], clamp);
  const o = interpolate(l, [0, 0.1], [0, 1], clamp) * (1 - smooth(win(t, ends[n - 1] - 0.25, ends[n - 1])));
  return (
    <div style={{ position: "absolute", top: 220, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: o }}>
      <div style={{ transform: `scale(${pop})`, display: "flex", gap: 14, alignItems: "center", fontFamily: SANS, fontWeight: 800, fontSize: 34, letterSpacing: "0.14em", color: "white", padding: "10px 26px", borderRadius: 40, background: "rgba(0,0,0,0.45)", border: `4px solid ${ACCENT}`, textShadow: SOFT }}>
        PROBLEM
        {[1, 2, 3].map((i) => (
          <span key={i} style={{ width: 22, height: 22, borderRadius: 11, background: i <= n ? ACCENT : "rgba(255,255,255,0.25)", display: "inline-block" }} />
        ))}
      </div>
    </div>
  );
};

/* ---------- the dirty thought, and its censoring ---------- */
const THOUGHT = [
  { at: 11.15, text: "Naked." },
  { at: 11.75, text: "In public." },
  { at: 12.4, text: "Totally unseen… 😏" },
  { at: 13.15, text: "I could finally—" },
];
const Thought: React.FC<{ t: number }> = ({ t }) => {
  if (t < 11 || t >= CENSOR_AT) return null;
  const o = smooth(win(t, 11, 11.2));
  const wob = Math.sin(t * 2.2) * 6;
  return (
    <AbsoluteFill style={{ opacity: o }}>
      {[0, 1, 2].map((i) => (
        <div key={i} style={{ position: "absolute", left: 470 + i * 34, top: 1150 - i * 90, width: 30 + i * 18, height: 30 + i * 18, borderRadius: "50%", background: "rgba(255,255,255,0.95)", boxShadow: "0 6px 20px rgba(0,0,0,0.3)" }} />
      ))}
      <div style={{ position: "absolute", left: 120, right: 120, top: 520 + wob, padding: "60px 50px", borderRadius: 220, background: "rgba(255,255,255,0.96)", boxShadow: "0 0 0 16px rgba(255,255,255,0.5), 0 14px 50px rgba(0,0,0,0.35)", textAlign: "center", color: "#1a1420" }}>
        <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 26, letterSpacing: "0.25em", color: "#b06ad8", marginBottom: 10 }}>PIP'S THOUGHTS</div>
        {THOUGHT.map((l, i) => {
          const k = smooth(win(t, l.at, l.at + 0.2));
          if (k <= 0) return null;
          return (
            <div key={i} style={{ fontFamily: SERIF, fontSize: i === 2 ? 76 : 64, lineHeight: 1.12, opacity: k, transform: `translateY(${(1 - k) * 16}px)`, fontStyle: i >= 2 ? "italic" : "normal", color: i === 2 ? "#d0347a" : "#1a1420" }}>
              {l.text}
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
const BARS = ["#c0c0c0", "#c0c000", "#00c0c0", "#00c000", "#c000c0", "#c00000", "#0000c0"];
const Censored: React.FC<{ t: number }> = ({ t }) => {
  const l = t - CENSOR_AT;
  if (l < 0 || l > 2.1) return null;
  const bars = l < 0.5;
  const pop = interpolate(l, [0, 0.08, 0.16], [1.7, 0.9, 1], clamp);
  const o = interpolate(l, [1.8, 2.1], [1, 0], clamp);
  return (
    <AbsoluteFill style={{ opacity: o }}>
      {bars && (
        <AbsoluteFill style={{ display: "flex", flexDirection: "row" }}>
          {BARS.map((c, i) => (
            <div key={i} style={{ flex: 1, background: c, transform: `translateX(${(Math.sin(l * 90 + i) * 12) | 0}px)` }} />
          ))}
        </AbsoluteFill>
      )}
      <div style={{ position: "absolute", top: 760, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
        <div style={{ transform: `rotate(-7deg) scale(${pop})`, background: "#111", color: "white", fontFamily: SANS, fontWeight: 800, fontSize: 84, letterSpacing: "0.06em", padding: "18px 40px", border: "8px solid #ff3a2a", borderRadius: 14, boxShadow: "0 14px 40px rgba(0,0,0,0.5)", textAlign: "center", lineHeight: 1.0 }}>
          THOUGHT
          <br />
          <span style={{ color: "#ff3a2a" }}>CENSORED</span>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ---------- why invisible = blind ---------- */
const EyeDiagram: React.FC<{ t: number }> = ({ t }) => {
  if (t < 16 || t >= 19.5) return null;
  const o = smooth(win(t, 16.05, 16.3)) * (1 - smooth(win(t, 19.25, 19.5)));
  const ghost = smooth(win(t, 17.8, 18.1));
  const phase = t < 17.8 ? win(t, 16.4, 17.2) : win(t, 18.1, 18.9);
  // ray from the left edge to the retina (normal) or straight out the back (invisible)
  const x0 = 60;
  const xEnd = ghost < 0.5 ? 760 : 1020;
  const x1 = x0 + (xEnd - x0) * phase;
  const hit = ghost < 0.5 && phase >= 1;
  return (
    <AbsoluteFill style={{ opacity: o }}>
      <AbsoluteFill style={{ background: "rgba(4,8,16,0.72)" }} />
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
        <g transform="translate(0, 860)">
          <circle cx={560} cy={0} r={230} fill={`rgba(255,255,255,${0.95 * (1 - ghost)})`} stroke="white" strokeWidth={8} strokeDasharray={ghost > 0.5 ? "26 18" : "0"} />
          <ellipse cx={345} cy={0} rx={34} ry={92} fill={`rgba(150,200,255,${0.9 * (1 - ghost)})`} stroke="#9fd0ff" strokeWidth={6} strokeDasharray={ghost > 0.5 ? "14 10" : "0"} />
          <path d="M 760 -150 A 230 230 0 0 1 760 150" fill="none" stroke={hit ? "#ffd23f" : `rgba(255,90,120,${1 - ghost * 0.7})`} strokeWidth={hit ? 30 : 18} strokeDasharray={ghost > 0.5 ? "16 12" : "0"} />
          <line x1={x0} y1={0} x2={x1} y2={0} stroke="#ffd23f" strokeWidth={14} strokeLinecap="round" />
          {hit && <circle cx={760} cy={0} r={60} fill="rgba(255,210,63,0.35)" />}
        </g>
      </svg>
      <div style={{ position: "absolute", top: 470, left: 0, right: 0, textAlign: "center", fontFamily: SANS, fontWeight: 800, fontSize: 46, letterSpacing: "0.12em", color: ghost > 0.5 ? "#ff7a8a" : ACCENT, textShadow: SOFT }}>{ghost > 0.5 ? "INVISIBLE EYE" : "NORMAL EYE"}</div>
      <div style={{ position: "absolute", top: 1140, left: 60, right: 60, textAlign: "center", fontFamily: SERIF, fontSize: 56, color: "white", textShadow: SOFT, opacity: phase >= 1 ? 1 : 0 }}>
        {ghost > 0.5 ? (
          <>
            light passes straight through → <span style={{ color: "#ff7a8a", fontStyle: "italic" }}>you see nothing</span>
          </>
        ) : (
          <>
            retina absorbs the light → <span style={{ color: ACCENT, fontStyle: "italic" }}>you see</span>
          </>
        )}
      </div>
    </AbsoluteFill>
  );
};

/* ---------- BONK ---------- */
const Bonk: React.FC<{ t: number }> = ({ t }) => {
  const { width, height } = useVideoConfig();
  const l = t - BONK_AT;
  if (l < 0 || l > 2.2) return null;
  const p = project(bonkPoint, camAt(t), width, height);
  const pop = interpolate(l, [0, 0.07, 0.15], [0.3, 1.25, 1], clamp);
  const o = interpolate(l, [1.6, 2.2], [1, 0], clamp);
  return (
    <AbsoluteFill style={{ opacity: o }}>
      {l < 0.9 && (
        <div style={{ position: "absolute", left: p.x - 190, top: p.y - 250, transform: `rotate(-12deg) scale(${pop})`, fontFamily: SANS, fontWeight: 800, fontSize: 110, color: "#ffd23f", WebkitTextStroke: "6px #14161d", textShadow: "0 8px 0 #14161d" }}>BONK!</div>
      )}
      {[0, 1, 2, 3].map((i) => {
        const a = l * 5 + (i / 4) * Math.PI * 2;
        return (
          <div key={i} style={{ position: "absolute", left: p.x + Math.cos(a) * 80 - 22, top: p.y - 40 + Math.sin(a) * 24 - 22, fontSize: 44, transform: `scale(${0.8 + 0.3 * Math.sin(a)})` }}>
            ⭐
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/* ---------- thermal HUD ---------- */
const Corner: React.FC<{ x: number; y: number; r: number }> = ({ x, y, r }) => (
  <div style={{ position: "absolute", left: x, top: y, width: 90, height: 90, borderLeft: "6px solid white", borderTop: "6px solid white", transform: `rotate(${r}deg)`, opacity: 0.85 }} />
);
const ThermalHud: React.FC<{ t: number }> = ({ t }) => {
  const { width, height } = useVideoConfig();
  const own = sectionAt(t).id === "thermal";
  const phone = t >= CAM_ON && t < CAM_OFF;
  if (!own && !phone) return null;
  const c = camAt(t);
  const lock = own && t >= LOCK_AT;
  const target = project(bodyOf("other", t), c, width, height);
  const blink = Math.floor(t * 2) % 2 === 0;
  const bars = phone && t >= BARS_AT;
  const barPop = interpolate(t - BARS_AT, [0, 0.08, 0.16], [1.6, 0.92, 1], clamp);
  return (
    <AbsoluteFill>
      <Corner x={50} y={170} r={0} />
      <Corner x={940} y={170} r={90} />
      <Corner x={940} y={1640} r={180} />
      <Corner x={50} y={1640} r={270} />
      <div style={{ position: "absolute", top: 300, left: 90, fontFamily: SANS, fontWeight: 800, fontSize: 30, letterSpacing: "0.16em", color: "white", textShadow: SOFT }}>
        <span style={{ color: "#ff3a2a", opacity: blink ? 1 : 0.2 }}>●</span> {phone ? "THERMAL CAM APP" : "THERMAL · IR"}
      </div>
      {/* temperature scale */}
      <div style={{ position: "absolute", right: 70, top: 420, width: 26, height: 560, borderRadius: 13, background: "linear-gradient(0deg, #12001e, #5a0a78, #c0186a, #f04a1a, #ffb21a, #fff6c0)", border: "3px solid white" }} />
      <div style={{ position: "absolute", right: 108, top: 405, fontFamily: SANS, fontWeight: 800, fontSize: 26, color: "white", textShadow: SOFT }}>37°</div>
      <div style={{ position: "absolute", right: 108, top: 960, fontFamily: SANS, fontWeight: 800, fontSize: 26, color: "white", textShadow: SOFT }}>15°</div>
      {lock && (
        <div style={{ position: "absolute", left: target.x - 150, top: target.y - 260, width: 300, height: 470, border: `6px solid ${blink ? "#3dff7a" : "#a8ffc4"}`, borderRadius: 10, transform: `scale(${interpolate(t - LOCK_AT, [0, 0.2], [1.6, 1], clamp)})` }}>
          <div style={{ position: "absolute", top: -64, left: -6, whiteSpace: "nowrap", background: "#3dff7a", color: "#04140a", fontFamily: SANS, fontWeight: 800, fontSize: 30, padding: "6px 14px", letterSpacing: "0.1em" }}>36.9°C · UNKNOWN</div>
        </div>
      )}
      {own && t < REVEAL_AT && (
        <div style={{ position: "absolute", left: 540 - 40, top: 860 - 40, width: 80, height: 80, border: "4px solid white", borderRadius: "50%", opacity: 0.7 }} />
      )}
      {bars &&
        (["pip", "other"] as const).map((w) => {
          const b = project(bodyOf(w, t), c, width, height);
          return (
            <div key={w} style={{ position: "absolute", left: b.x - 150, top: b.y - 30, width: 300, height: 110, background: "#000", transform: `rotate(${w === "pip" ? -4 : 3}deg) scale(${barPop})`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: SANS, fontWeight: 800, fontSize: 44, letterSpacing: "0.1em", color: "white", boxShadow: "0 6px 20px rgba(0,0,0,0.5)" }}>
              CENSORED
            </div>
          );
        })}
      {phone && (
        <div style={{ position: "absolute", bottom: 90, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
          <div style={{ width: 120, height: 120, borderRadius: 60, border: "8px solid white", background: "rgba(255,255,255,0.25)" }} />
        </div>
      )}
    </AbsoluteFill>
  );
};

/* ---------- the rewind to 0:02 ---------- */
const Rewind: React.FC<{ t: number }> = ({ t }) => {
  const { width, height } = useVideoConfig();
  if (t < REWIND_AT || t >= REWIND_END) return null;
  const p = project(eggCup, camAt(EGG_T), width, height);
  const ring = smooth(win(t, REWIND_AT + 0.35, REWIND_AT + 0.6));
  const blink = Math.floor(t * 3) % 2 === 0;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ background: "repeating-linear-gradient(0deg, rgba(0,0,0,0.18) 0px, rgba(0,0,0,0.18) 3px, rgba(0,0,0,0) 3px, rgba(0,0,0,0) 7px)" }} />
      <AbsoluteFill style={{ background: "rgba(30,60,120,0.16)" }} />
      <div style={{ position: "absolute", top: 200, left: 80, fontFamily: "monospace", fontWeight: 800, fontSize: 64, color: "white", textShadow: "3px 0 #ff2a6a, -3px 0 #2affea", opacity: blink ? 1 : 0.6 }}>◀◀ 0:02</div>
      <div style={{ position: "absolute", left: p.x - 110, top: p.y - 110, width: 220, height: 220, borderRadius: "50%", border: "10px solid #ff3a2a", transform: `scale(${2 - ring})`, opacity: ring, boxShadow: "0 0 30px rgba(255,58,42,0.6)" }} />
      <div style={{ position: "absolute", left: Math.min(width - 440, p.x - 200), top: p.y + 120, width: 400, textAlign: "center", opacity: ring, fontFamily: SANS, fontWeight: 800, fontSize: 40, color: "#ff3a2a", textShadow: "0 2px 10px rgba(0,0,0,0.8)" }}>👀 FLOATING CUP</div>
    </AbsoluteFill>
  );
};

/* ---------- flashes, end card ---------- */
const CUTS = [3, 4.6, 8, 11, CENSOR_AT + 0.5, 16, 19.5, 23, 31, REWIND_AT, REWIND_END, 38, 46, CAM_ON, CAM_OFF, 54, 56];
const Flash: React.FC<{ t: number }> = ({ t }) => {
  const o = Math.max(0, ...CUTS.map((c) => (t >= c ? 1 - (t - c) / 0.12 : 0)));
  if (o <= 0) return null;
  return <AbsoluteFill style={{ background: "white", opacity: o * 0.35 }} />;
};
const EndCard: React.FC<{ t: number }> = ({ t }) => {
  const l = t - 56.1;
  if (l < 0) return null;
  const a = interpolate(l, [0.0, 0.4], [0, 1], clamp);
  const b = interpolate(l, [0.2, 0.7], [0, 1], clamp);
  const c = interpolate(l, [1.2, 1.6], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ alignItems: "center", color: "white", textAlign: "center", textShadow: SOFT }}>
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,4,14,0.65) 0%, rgba(0,0,0,0) 40%, rgba(0,0,0,0) 72%, rgba(0,0,0,0.6) 100%)", opacity: a }} />
      <div style={{ position: "absolute", top: 190, left: 60, right: 60 }}>
        <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 30, letterSpacing: "0.22em", opacity: a * 0.9 }}>DID YOU SPOT THEM AT 0:02? 👀</div>
        <div style={{ fontFamily: SERIF, fontSize: 84, lineHeight: 1.05, marginTop: 16, opacity: b, filter: `blur(${(1 - b) * 10}px)` }}>
          First thing <span style={{ fontStyle: "italic", color: ACCENT }}>you'd</span> do invisible?
        </div>
        <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 38, letterSpacing: "0.12em", marginTop: 26, opacity: b }}>KEEP IT PG 😏 · COMMENT ↓</div>
      </div>
      <div style={{ position: "absolute", bottom: 130, left: 80, right: 80, opacity: c, fontFamily: SERIF, fontStyle: "italic", fontSize: 50, lineHeight: 1.15 }}>Follow for more What Ifs with Pip</div>
    </AbsoluteFill>
  );
};

export const InvisibleOverlay: React.FC<{ t: number }> = ({ t }) => {
  const fadeOut = interpolate(t, [59.6, 60], [0, 1], clamp);
  const rewind = t >= REWIND_AT && t < REWIND_END;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(4,8,14,0.34) 0%, rgba(4,8,14,0) 26%, rgba(4,8,14,0) 64%, rgba(4,8,14,0.34) 100%)" }} />
      <EyeDiagram t={t} />
      <ThermalHud t={t} />
      {!rewind && <Problem t={t} />}
      <Bubbles t={t} />
      <Bonk t={t} />
      <Thought t={t} />
      <Rewind t={t} />
      <Captions t={t} />
      <Censored t={t} />
      <EndCard t={t} />
      <Flash t={t} />
      <AbsoluteFill style={{ background: "black", opacity: fadeOut }} />
    </AbsoluteFill>
  );
};
