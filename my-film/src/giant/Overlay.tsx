import { AbsoluteFill, interpolate } from "remotion";
import { Bubbles, CLAMP, Captions, EndCard, Flash, SANS, SERIF, SOFT, Shade, bump, project, smooth, win } from "../kit";
import { HEAD_Y } from "../kit/actor";
import { camAt, pipAt } from "./scene";
import { BEASTS, BLACK, CAPTIONS, CUTS, END_AT, LINES, LOOP_AT, STARE, beastAt } from "./timeline";

const ACCENT = "#ffb347";
const RED = "#ff4d5e";
const GREEN = "#4dff9a";

/* ---------------- survivors scoreboard ---------------- */
const Survivors: React.FC<{ t: number }> = ({ t }) => {
  if (t < 2.9 || t >= STARE) return null;
  const o = smooth(win(t, 2.9, 3.2)) * (1 - smooth(win(t, STARE - 0.3, STARE)));
  const alive = BEASTS.filter((b) => b.ok && t >= b.verdictAt).length;
  const dead = BEASTS.filter((b) => !b.ok && t >= b.verdictAt).length;
  return (
    <div style={{ position: "absolute", top: 196, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: o }}>
      <div style={{ display: "flex", alignItems: "center", gap: 16, padding: "10px 24px", borderRadius: 22, background: "rgba(10,12,18,0.6)", border: "2px solid rgba(255,255,255,0.22)", fontFamily: SANS, fontWeight: 800, color: "white", textShadow: SOFT }}>
        <span style={{ fontSize: 28, letterSpacing: "0.14em", opacity: 0.85 }}>SURVIVED</span>
        <span style={{ fontSize: 44, color: alive ? GREEN : dead ? RED : "white", minWidth: 70, textAlign: "center" }}>
          {alive}/{BEASTS.length}
        </span>
        {BEASTS.map((b) => {
          const seen = t >= b.from - 0.2;
          const done = t >= b.verdictAt;
          const pop = done ? interpolate(t - b.verdictAt, [0, 0.12, 0.3], [1.6, 0.9, 1], CLAMP) : 1;
          return (
            <div key={b.name} style={{ position: "relative", width: 64, height: 64, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 46, opacity: seen ? 1 : 0.35, filter: seen ? "none" : "grayscale(1) brightness(0.6)" }}>
              {seen ? b.emoji : "?"}
              {done && <div style={{ position: "absolute", right: -8, bottom: -8, fontSize: 30, transform: `scale(${pop})` }}>{b.ok ? "✅" : "❌"}</div>}
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* ---------------- log-scale size ruler ---------------- */
const Y_MM = 1330;
const PER_DECADE = 150;
const yOf = (m: number) => Y_MM - (Math.log10(m) + 3) * PER_DECADE;
const TICKS: [number, string][] = [
  [0.001, "1 mm"],
  [0.01, "1 cm"],
  [0.1, "10 cm"],
  [1, "1 m"],
  [10, "10 m"],
  [100, "100 m"],
  [1000, "1 km"],
];
const MARKS: [number, string][] = [
  [1.2, "PIP"],
  [11, "🚌"],
  [330, "🗼"],
];
const Ruler: React.FC<{ t: number }> = ({ t }) => {
  if (t < 2.9 || t >= STARE) return null;
  const o = smooth(win(t, 2.9, 3.3)) * (1 - smooth(win(t, STARE - 0.3, STARE)));
  const cur = beastAt(t);
  const X = 1012;
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, opacity: o, fontFamily: SANS, color: "white", textShadow: SOFT }}>
      <div style={{ position: "absolute", left: X - 3, top: yOf(1000) - 10, width: 6, height: Y_MM - yOf(1000) + 20, borderRadius: 3, background: "rgba(255,255,255,0.75)", boxShadow: "0 0 10px rgba(0,0,0,0.5)" }} />
      <div style={{ position: "absolute", left: X - 70, top: yOf(1000) - 70, width: 110, textAlign: "center", fontWeight: 800, fontSize: 22, letterSpacing: "0.12em" }}>SIZE</div>
      {TICKS.map(([m, l]) => (
        <div key={l} style={{ position: "absolute", top: yOf(m) - 14, left: X - 150, width: 140, display: "flex", justifyContent: "flex-end", alignItems: "center", gap: 8, fontWeight: 700, fontSize: 22, opacity: 0.85 }}>
          {l}
          <div style={{ width: 18, height: 3, background: "white" }} />
        </div>
      ))}
      {MARKS.map(([m, l]) => (
        <div key={l} style={{ position: "absolute", top: yOf(m) - 16, left: X + 10, fontWeight: 800, fontSize: l.length > 2 ? 18 : 28, opacity: 0.8 }}>
          {l}
        </div>
      ))}
      {BEASTS.map((b) => {
        if (t < b.from) return null;
        const isCur = cur === b;
        const grow = smooth(win(t, b.from + 0.25, b.from + 1.15));
        const yR = yOf(b.real);
        const yB = yOf(b.big);
        const y = yR + (yB - yR) * grow;
        const fade = isCur ? 1 : 0.45;
        return (
          <div key={b.name} style={{ opacity: fade }}>
            <div style={{ position: "absolute", left: X - 2, top: y, width: 4, height: yR - y, background: isCur ? ACCENT : "rgba(255,255,255,0.5)", boxShadow: isCur ? `0 0 12px ${ACCENT}` : "none" }} />
            <div style={{ position: "absolute", left: X - 12, top: yR - 6, width: 24, height: 12, borderRadius: 6, background: "rgba(255,255,255,0.6)" }} />
            <div style={{ position: "absolute", left: X - 36, top: y - 36, width: 72, height: 72, display: "flex", alignItems: "center", justifyContent: "center", fontSize: isCur ? 56 : 36, filter: b.ok || t < b.verdictAt ? "none" : "grayscale(0.8)" }}>{b.emoji}</div>
            {isCur && grow > 0.05 && (
              <div style={{ position: "absolute", right: 1080 - X + 44, top: y - 30, whiteSpace: "nowrap", textAlign: "right", fontWeight: 800 }}>
                <div style={{ fontSize: 22, opacity: 0.8 }}>{b.realTxt} →</div>
                <div style={{ fontSize: 40, color: ACCENT }}>{b.bigTxt}</div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

/* ---------------- weight card ---------------- */
const Weight: React.FC<{ t: number }> = ({ t }) => {
  const b = beastAt(t);
  if (!b) return null;
  const l = t - b.from;
  const o = smooth(win(l, 0.9, 1.2)) * (b.verdictAt + 1.6 > t || b.ok ? 1 : 0.0) * (1 - smooth(win(t, STARE - 0.3, STARE)));
  if (o <= 0.01) return null;
  const pop = interpolate(l, [0.9, 1.05, 1.25], [0.7, 1.06, 1], CLAMP);
  return (
    <div style={{ position: "absolute", top: 320, left: 56, opacity: o, transform: `scale(${pop})`, transformOrigin: "0 0", fontFamily: SANS, color: "white", textShadow: SOFT }}>
      <div style={{ padding: "14px 26px 16px", borderRadius: 20, background: "rgba(10,12,18,0.58)", borderLeft: `8px solid ${ACCENT}` }}>
        <div style={{ fontWeight: 700, fontSize: 24, letterSpacing: "0.16em", opacity: 0.85 }}>{b.name} × 100 WEIGHS</div>
        <div style={{ fontFamily: SERIF, fontSize: 76, lineHeight: 1.05, color: ACCENT }}>{b.weight}</div>
        <div style={{ fontWeight: 800, fontSize: 30, marginTop: 4 }}>{b.like}</div>
      </div>
    </div>
  );
};

/* ---------------- square–cube bars ---------------- */
const SquareCube: React.FC<{ t: number }> = ({ t }) => {
  const o = Math.max(bump(t, 13.1, 18.3, 0.3, 0.3), bump(t, 31.2, 34.3, 0.3, 0.3));
  if (o <= 0.01) return null;
  const s0 = t < 25 ? 13.1 : 31.2;
  const k1 = smooth(win(t, s0 + 0.3, s0 + 0.9));
  const k2 = smooth(win(t, s0 + 1.0, s0 + 2.4));
  const over = t > s0 + 2.4;
  const blink = over && Math.floor(t * 6) % 2 === 0;
  const W = 760;
  const bar = (label: string, mult: string, frac: number, col: string, glow: boolean) => (
    <div style={{ marginTop: 14 }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 800, fontSize: 28, letterSpacing: "0.06em" }}>
        <span>{label}</span>
        <span style={{ color: col }}>{mult}</span>
      </div>
      <div style={{ marginTop: 6, width: W, height: 28, borderRadius: 14, background: "rgba(255,255,255,0.14)", overflow: "visible", position: "relative" }}>
        <div style={{ position: "absolute", left: 0, top: 0, height: 28, borderRadius: 14, width: Math.max(10, W * frac), background: col, boxShadow: glow ? `0 0 26px ${col}` : "none" }} />
      </div>
    </div>
  );
  return (
    <div style={{ position: "absolute", top: 1020, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: o, fontFamily: SANS, color: "white", textShadow: SOFT }}>
      <div style={{ padding: "18px 30px 24px", borderRadius: 24, background: "rgba(10,12,18,0.62)" }}>
        <div style={{ fontWeight: 700, fontSize: 24, letterSpacing: "0.2em", opacity: 0.8 }}>THE SQUARE–CUBE LAW · ×100 SIZE</div>
        {bar("STRENGTH (bone area)", "×10,000", 0.01 * k1, "#6fd6ff", false)}
        {bar("WEIGHT (volume)", "×1,000,000", k2, RED, over)}
        <div style={{ marginTop: 14, textAlign: "center", fontWeight: 800, fontSize: 36, color: blink ? RED : "white" }}>{over ? "STRESS ON BONES ×100 ⚠️" : " "}</div>
      </div>
    </div>
  );
};

/* ---------------- verdict stamp ---------------- */
const Verdict: React.FC<{ t: number }> = ({ t }) => {
  const b = BEASTS.find((x) => t >= x.verdictAt && t < x.verdictAt + 1.25);
  if (!b) return null;
  const l = t - b.verdictAt;
  const sc = interpolate(l, [0, 0.1, 0.22], [2.6, 0.92, 1], CLAMP);
  const o = interpolate(l, [0, 0.06, 1.0, 1.25], [0, 1, 1, 0], CLAMP);
  const col = b.ok ? GREEN : RED;
  return (
    <div style={{ position: "absolute", top: 760, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: o }}>
      <div style={{ transform: `rotate(-7deg) scale(${sc})`, border: `8px solid ${col}`, borderRadius: 18, padding: "10px 30px", fontFamily: SANS, fontWeight: 800, fontSize: 64, letterSpacing: "0.05em", color: col, background: "rgba(10,10,14,0.55)", textShadow: "0 3px 10px rgba(0,0,0,0.6)", whiteSpace: "nowrap" }}>
        {b.ok ? "✅ SURVIVES" : "❌ " + b.verdict}
        {b.ok && <div style={{ fontSize: 30, textAlign: "center", color: "white" }}>(it's a cat)</div>}
      </div>
    </div>
  );
};

/* ---------------- ×100 hook stamp ---------------- */
const Hook100: React.FC<{ t: number }> = ({ t }) => {
  const o = bump(t, 0.9, 2.55, 0.06, 0.25);
  if (o <= 0.01) return null;
  const sc = interpolate(t, [0.9, 1.02, 1.15], [3, 0.92, 1], CLAMP);
  return (
    <div style={{ position: "absolute", top: 640, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: o }}>
      <div style={{ transform: `rotate(-6deg) scale(${sc})`, fontFamily: SANS, fontWeight: 800, fontSize: 190, color: ACCENT, textShadow: "0 8px 30px rgba(0,0,0,0.55), 0 0 40px rgba(255,170,60,0.5)", letterSpacing: "-0.02em" }}>×100</div>
    </div>
  );
};

/* ---------------- "sound arrives later" ---------------- */
const SoundDelay: React.FC<{ t: number }> = ({ t }) => {
  const o = bump(t, 33.0, 35.75, 0.2, 0.05);
  if (o <= 0.01) return null;
  const left = Math.max(0, 35.8 - t);
  return (
    <div style={{ position: "absolute", top: 900, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: o }}>
      <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 40, color: "white", textShadow: SOFT, padding: "10px 26px", borderRadius: 16, background: "rgba(10,12,18,0.55)" }}>
        🔇 SOUND ARRIVING IN <span style={{ color: ACCENT }}>{left.toFixed(1)}s</span>
      </div>
    </div>
  );
};

export const GiantOverlay: React.FC<{ t: number }> = ({ t }) => {
  const st = t >= LOOP_AT ? 0 : t;
  const black = interpolate(t, [BLACK - 0.2, BLACK], [0, 1], CLAMP) * (t < LOOP_AT ? 1 : 0);
  const anchor = (tt: number) => {
    const a = pipAt(tt);
    const p = project([a.at[0], HEAD_Y, a.at[2]], camAt(tt), 1080, 1920);
    if (p.behind) return null;
    return { x: p.x, y: p.y };
  };
  return (
    <AbsoluteFill>
      <Shade />
      <Flash t={t} cuts={CUTS} strength={0.25} />
      <Hook100 t={st} />
      <Survivors t={t} />
      <Ruler t={t} />
      <Weight t={t} />
      <SquareCube t={t} />
      <SoundDelay t={t} />
      <Verdict t={t} />
      {t < BLACK && <Bubbles t={t} lines={LINES} anchor={anchor} tint={{ pip: "#ff8a3d" }} />}
      <AbsoluteFill style={{ background: "black", opacity: black }} />
      {(t < BLACK || t >= LOOP_AT) && <Captions t={st} list={CAPTIONS} accent={ACCENT} />}
      {t < LOOP_AT && (
        <EndCard t={t} at={END_AT} kicker="DID YOU SEE THE HILL BREATHING AT 0:01? 👀" title={<>Which animal would <i style={{ color: ACCENT }}>you</i> make 100× bigger?</>} cta="COMMENT ↓ · WATCH AGAIN ↺" accent={ACCENT} />
      )}
    </AbsoluteFill>
  );
};
