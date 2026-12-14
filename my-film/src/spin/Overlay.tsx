import { AbsoluteFill, interpolate } from "remotion";
import { Bubbles, CLAMP, Captions, EndCard, Flash, MONO, SANS, SERIF, SOFT, Shade, bump, project, smooth, win } from "../kit";
import { HEAD_Y } from "../kit/actor";
import { camAt, pipAt, seaLevel } from "./scene";
import { CAPTIONS, CUTS, DAWN_AT, DUSK_AT, END_AT, HOME_AT, LINES, LOOP_AT, NIGHT_AT, PLAN_B, RECEDE_FROM, RECEDE_TO, STOP_AT, WALK_AT, YEAR_AT, setAt, spinAt } from "./timeline";

const ACCENT = "#ffc24a";
const RED = "#ff4d5e";
const fmt = (n: number) => Math.round(n).toLocaleString("en-US");

/* ---------------- equator speedometer ---------------- */
const Speedo: React.FC<{ t: number }> = ({ t }) => {
  const o = t < 13.6 ? 1 - smooth(win(t, 13.2, 13.6)) : 0;
  if (o <= 0.01 || (t > PLAN_B - 0.05 && t < PLAN_B + 0.5)) return null;
  const v = spinAt(t);
  const jitter = t < STOP_AT ? Math.sin(t * 40) * 6 : 0;
  const ang = -120 + (Math.min(1800, v + jitter) / 1800) * 240;
  const slam = t >= STOP_AT && t < STOP_AT + 0.4;
  const plan = t >= PLAN_B + 0.5;
  const years = 1 + Math.min(4, Math.floor(win(t, PLAN_B + 0.5, 13.1) * 5));
  const col = v > 1000 ? "#5ff2a8" : v > 0 ? ACCENT : RED;
  return (
    <div style={{ position: "absolute", top: 186, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: o }}>
      <div style={{ position: "relative", width: 420, height: 250, borderRadius: 26, background: "rgba(8,12,20,0.62)", border: `3px solid ${slam ? RED : "rgba(255,255,255,0.25)"}`, fontFamily: SANS, color: "white", textShadow: SOFT }}>
        <div style={{ position: "absolute", top: 12, left: 0, right: 0, textAlign: "center", fontWeight: 700, fontSize: 21, letterSpacing: "0.16em", opacity: 0.85 }}>{plan ? `SLOWING DOWN · YEAR ${years} OF 5` : "🌍 EARTH'S SPIN AT THE EQUATOR"}</div>
        <svg width={420} height={250} style={{ position: "absolute", left: 0, top: 0 }}>
          <path d="M 90 200 A 120 120 0 1 1 330 200" stroke="rgba(255,255,255,0.18)" strokeWidth={16} fill="none" strokeLinecap="round" />
          {Array.from({ length: 10 }).map((_, i) => {
            const a = ((-120 + i * (240 / 9)) * Math.PI) / 180;
            return <line key={i} x1={210 + Math.sin(a) * 100} y1={170 - Math.cos(a) * 100} x2={210 + Math.sin(a) * 112} y2={170 - Math.cos(a) * 112} stroke="white" strokeWidth={3} opacity={0.6} />;
          })}
          <g transform={`rotate(${ang} 210 170)`}>
            <line x1={210} y1={178} x2={210} y2={78} stroke={col} strokeWidth={7} strokeLinecap="round" />
          </g>
          <circle cx={210} cy={170} r={11} fill="white" />
        </svg>
        <div style={{ position: "absolute", bottom: 14, left: 0, right: 0, textAlign: "center", fontFamily: MONO, fontWeight: 800, fontSize: 46, color: col }}>
          {fmt(v)} <span style={{ fontSize: 26 }}>km/h</span>
        </div>
      </div>
    </div>
  );
};

/* ---------------- "you're moving at 1,670 km/h right now" ---------------- */
const RightNow: React.FC<{ t: number }> = ({ t }) => {
  const o = bump(t, 0.25, STOP_AT, 0.15, 0.08);
  if (o <= 0.01) return null;
  return (
    <div style={{ position: "absolute", top: 448, left: 0, right: 0, textAlign: "center", opacity: o, fontFamily: SANS, fontWeight: 800, fontSize: 30, letterSpacing: "0.1em", color: "white", textShadow: SOFT }}>
      ↑ THAT'S YOU. RIGHT NOW.
    </div>
  );
};

/* ---------------- plan B card ---------------- */
const PlanB: React.FC<{ t: number }> = ({ t }) => {
  const o = bump(t, PLAN_B - 0.05, PLAN_B + 0.75, 0.08, 0.25);
  if (o <= 0.01) return null;
  const slide = interpolate(t, [PLAN_B - 0.05, PLAN_B + 0.12], [-1080, 0], CLAMP);
  return (
    <AbsoluteFill style={{ opacity: o }}>
      <AbsoluteFill style={{ background: "#0d1b2a", transform: `translateX(${slide}px)`, alignItems: "center", justifyContent: "center", color: "white", textAlign: "center" }}>
        <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 40, letterSpacing: "0.3em", color: ACCENT }}>PLAN B</div>
        <div style={{ fontFamily: SERIF, fontSize: 110, lineHeight: 1.05, marginTop: 10 }}>🐢 The slow stop</div>
        <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 38, marginTop: 16, opacity: 0.85 }}>braking gently over 5 years</div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ---------------- stamp ---------------- */
const Stamp: React.FC<{ t: number }> = ({ t }) => {
  const list = [
    { at: 7.9, to: 9.55, txt: "☠️ SUDDEN STOP = GAME OVER", col: RED },
    { at: 21.0, to: 23.9, txt: "🏜️ NEW CONTINENT: THE EQUATOR", col: ACCENT },
  ];
  const s = list.find((x) => t >= x.at && t < x.to);
  if (!s) return null;
  const l = t - s.at;
  const sc = interpolate(l, [0, 0.1, 0.22], [2.6, 0.92, 1], CLAMP);
  const o = interpolate(t, [s.at, s.at + 0.06, s.to - 0.25, s.to], [0, 1, 1, 0], CLAMP);
  return (
    <div style={{ position: "absolute", top: 600, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: o }}>
      <div style={{ transform: `rotate(-6deg) scale(${sc})`, border: `8px solid ${s.col}`, borderRadius: 18, padding: "10px 28px", fontFamily: SANS, fontWeight: 800, fontSize: 54, color: s.col, background: "rgba(10,10,14,0.55)", whiteSpace: "nowrap" }}>{s.txt}</div>
    </div>
  );
};

/* ---------------- mini globe ---------------- */
const Globe: React.FC<{ t: number }> = ({ t }) => {
  if (t < 13.2 || t >= HOME_AT + 2.6) return null;
  const o = smooth(win(t, 13.2, 13.6)) * (1 - smooth(win(t, HOME_AT + 2.2, HOME_AT + 2.6)));
  const k = smooth(win(t, RECEDE_FROM, RECEDE_TO));
  const night = t >= DUSK_AT && t < DAWN_AT ? smooth(win(t, DUSK_AT, NIGHT_AT)) : 0;
  const walking = t >= WALK_AT - 0.5 && t < HOME_AT + 2.6;
  const R = 92;
  const topY = 100 - R + (R - 8) * (1 - k) + 46 * k - (1 - k) * 0;
  const capTop = 100 - lerpN(4, 50, k);
  const capBot = 100 + lerpN(4, 50, k);
  const term = walking ? 100 : t >= DAWN_AT ? 100 : 160;
  return (
    <div style={{ position: "absolute", top: 470, right: 40, width: 200, opacity: o, fontFamily: SANS, color: "white", textShadow: SOFT, textAlign: "center" }}>
      <svg width={200} height={200} viewBox="0 0 200 200">
        <defs>
          <clipPath id="g">
            <circle cx={100} cy={100} r={R} />
          </clipPath>
          <radialGradient id="sh" cx="35%" cy="30%" r="80%">
            <stop offset="0%" stopColor="rgba(255,255,255,0.25)" />
            <stop offset="100%" stopColor="rgba(0,0,0,0.35)" />
          </radialGradient>
        </defs>
        <g clipPath="url(#g)">
          <rect x={0} y={0} width={200} height={200} fill="#c79a5c" />
          <rect x={0} y={0} width={200} height={capTop} fill="#2d7fd0" />
          <rect x={0} y={capBot} width={200} height={200 - capBot} fill="#2d7fd0" />
          <g opacity={1 - k}>
            <rect x={0} y={0} width={200} height={200} fill="#2d7fd0" />
            <ellipse cx={70} cy={80} rx={30} ry={42} fill="#5c9a48" />
            <ellipse cx={135} cy={120} rx={26} ry={36} fill="#5c9a48" />
            <ellipse cx={120} cy={55} rx={22} ry={14} fill="#5c9a48" />
          </g>
          <rect x={0} y={0} width={200} height={14} fill="#eef4fb" />
          <rect x={0} y={186} width={200} height={14} fill="#eef4fb" />
          {(night > 0 || t >= DAWN_AT) && <rect x={t >= DAWN_AT ? term - 200 : 100 - 200 * night} y={0} width={200} height={200} fill="rgba(5,10,30,0.72)" />}
          {t >= YEAR_AT && t < DAWN_AT && night < 0.05 && <rect x={term} y={0} width={200} height={200} fill="rgba(5,10,30,0.72)" />}
          <line x1={0} y1={100} x2={200} y2={100} stroke="rgba(255,255,255,0.5)" strokeDasharray="5 5" strokeWidth={2} />
          <circle cx={100} cy={100} r={R} fill="url(#sh)" />
        </g>
        <circle cx={walking ? 101 : 100} cy={100} r={9} fill={RED} stroke="white" strokeWidth={3} />
        <circle cx={100} cy={100} r={R} fill="none" stroke="rgba(255,255,255,0.6)" strokeWidth={3} />
      </svg>
      <div style={{ fontWeight: 800, fontSize: 22, letterSpacing: "0.12em", marginTop: -4 }}>{k > 0.5 ? "OCEANS → POLES" : "YOU ARE HERE"}</div>
      {topY < 0 && null}
    </div>
  );
};
const lerpN = (a: number, b: number, k: number) => a + (b - a) * k;

/* ---------------- day counter ---------------- */
const Day: React.FC<{ t: number }> = ({ t }) => {
  if (t < YEAR_AT + 0.6 || t >= WALK_AT) return null;
  const o = smooth(win(t, YEAR_AT + 0.6, YEAR_AT + 1.0)) * (1 - smooth(win(t, WALK_AT - 0.3, WALK_AT)));
  let day: number;
  let label: string;
  let col = ACCENT;
  if (t < DUSK_AT) {
    day = 1 + Math.floor(Math.pow(win(t, YEAR_AT + 0.6, DUSK_AT), 1.4) * 181);
    label = "☀️ STILL NOON";
  } else if (t < DAWN_AT) {
    day = 183 + Math.floor(win(t, NIGHT_AT, DAWN_AT) * 181);
    label = "🌙 STILL NIGHT";
    col = "#8fb6ff";
  } else {
    day = 365;
    label = "🌅 SUNSET";
  }
  return (
    <div style={{ position: "absolute", top: 196, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: o }}>
      <div style={{ display: "flex", gap: 22, alignItems: "baseline", padding: "12px 30px", borderRadius: 20, background: "rgba(8,12,20,0.6)", border: `3px solid ${col}`, fontFamily: SANS, fontWeight: 800, color: "white", textShadow: SOFT }}>
        <span style={{ fontSize: 28, letterSpacing: "0.14em", opacity: 0.85 }}>DAY</span>
        <span style={{ fontFamily: MONO, fontSize: 56, color: col, minWidth: 120 }}>{day}</span>
        <span style={{ fontSize: 34 }}>{label}</span>
      </div>
    </div>
  );
};

/* ---------------- montage: distance + place ---------------- */
const Walk: React.FC<{ t: number }> = ({ t }) => {
  if (t < WALK_AT || t >= HOME_AT + 2.6) return null;
  const o = smooth(win(t, WALK_AT, WALK_AT + 0.3)) * (1 - smooth(win(t, HOME_AT + 2.2, HOME_AT + 2.6)));
  const km = 40075 * Math.min(1, Math.pow(win(t, WALK_AT, HOME_AT + 0.4), 1.15));
  const s = setAt(t);
  const label = s ? s.label : "📍 HOME · DAY 365";
  const pop = interpolate(t - (s ? s.from : HOME_AT), [0, 0.12, 0.3], [1.25, 0.96, 1], CLAMP);
  return (
    <>
      <div style={{ position: "absolute", top: 196, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: o }}>
        <div style={{ padding: "12px 30px", borderRadius: 20, background: "rgba(8,12,20,0.6)", border: `3px solid ${ACCENT}`, fontFamily: SANS, fontWeight: 800, color: "white", textShadow: SOFT, display: "flex", gap: 18, alignItems: "baseline" }}>
          <span style={{ fontSize: 34 }}>👣</span>
          <span style={{ fontFamily: MONO, fontSize: 54, color: ACCENT }}>{fmt(km)}</span>
          <span style={{ fontSize: 30 }}>km walked</span>
        </div>
      </div>
      <div style={{ position: "absolute", top: 330, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: o }}>
        <div style={{ transform: `scale(${pop})`, fontFamily: SANS, fontWeight: 800, fontSize: 36, color: "white", textShadow: SOFT, padding: "8px 22px", borderRadius: 14, background: "rgba(0,0,0,0.35)" }}>{label}</div>
      </div>
    </>
  );
};

/* ---------------- sea level readout ---------------- */
const SeaTag: React.FC<{ t: number }> = ({ t }) => {
  const o = bump(t, RECEDE_FROM + 0.3, 23.9, 0.3, 0.3);
  if (o <= 0.01) return null;
  const m = Math.max(0, -seaLevel(t)) * 1000 / 12 * 1.1;
  return (
    <div style={{ position: "absolute", top: 196, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: o }}>
      <div style={{ padding: "12px 30px", borderRadius: 20, background: "rgba(8,12,20,0.6)", border: "3px solid #5fc8ff", fontFamily: SANS, fontWeight: 800, color: "white", textShadow: SOFT, display: "flex", gap: 18, alignItems: "baseline" }}>
        <span style={{ fontSize: 28, letterSpacing: "0.12em" }}>🌊 SEA LEVEL</span>
        <span style={{ fontFamily: MONO, fontSize: 52, color: "#5fc8ff" }}>−{fmt(m)} m</span>
      </div>
    </div>
  );
};

export const SpinOverlay: React.FC<{ t: number }> = ({ t }) => {
  const st = t >= LOOP_AT ? 0 : t;
  const anchor = (tt: number) => {
    const a = pipAt(tt);
    const hx = a.roll !== undefined ? a.at[0] - 1.2 : a.at[0];
    const hy = a.roll !== undefined ? a.at[1] + 0.5 : HEAD_Y;
    const p = project([hx, hy, a.at[2]], camAt(tt), 1080, 1920);
    if (p.behind) return null;
    return { x: p.x, y: p.y };
  };
  const dim = interpolate(t, [END_AT - 0.2, END_AT + 0.4], [0, 0.55], CLAMP) * (t < LOOP_AT ? 1 : 0);
  const frost = t >= NIGHT_AT && t < DAWN_AT + 1.5 ? smooth(win(t, NIGHT_AT, NIGHT_AT + 1.5)) * (1 - smooth(win(t, DAWN_AT, DAWN_AT + 1.5))) : 0;
  return (
    <AbsoluteFill>
      <Shade />
      {frost > 0.01 && <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, rgba(180,220,255,0) 55%, rgba(200,230,255,0.45) 100%)", opacity: frost }} />}
      <Flash t={t} cuts={[...CUTS, STOP_AT]} strength={0.3} />
      <Speedo t={st} />
      <RightNow t={st} />
      <SeaTag t={t} />
      <Day t={t} />
      <Walk t={t} />
      <Globe t={t} />
      <Stamp t={t} />
      {t < END_AT && <Bubbles t={t} lines={LINES} anchor={anchor} tint={{ pip: "#ff8a3d" }} />}
      <AbsoluteFill style={{ background: "black", opacity: dim }} />
      {(t < END_AT || t >= LOOP_AT) && <Captions t={st} list={CAPTIONS} accent={ACCENT} />}
      <PlanB t={t} />
      {t < LOOP_AT && <EndCard t={t} at={END_AT} kicker="THOSE FOOTPRINTS AT 0:01? THEY'RE PIP'S 👣" title={<>Would <i style={{ color: ACCENT }}>you</i> walk with the sunset forever?</>} cta="COMMENT ↓ · WATCH AGAIN ↺" accent={ACCENT} />}
    </AbsoluteFill>
  );
};
