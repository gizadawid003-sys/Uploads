import { AbsoluteFill } from "remotion";
import { SANS, clamp01, smooth } from "../kit";
import { CutFlash, LikePrompt, VoCaptions } from "../kit/v2";
import { CUTS, DUR, MILLION, OVERTAKE, PICK1, S_D10, S_LEM, S_PICK, S_SWITCH, VO, dayAt, pounds, stackM } from "./timeline";

const STROKE = "0 4px 0 #000, 0 0 24px rgba(0,0,0,0.6)";
const BIG: React.CSSProperties = { fontFamily: SANS, fontWeight: 900, WebkitTextStroke: "8px #000", paintOrder: "stroke fill", textShadow: STROKE, fontVariantNumeric: "tabular-nums" };
const gbp = (x: number) => "£" + x.toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const len = (m: number) => (m < 1000 ? `${m.toFixed(m < 10 ? 2 : 0)} m` : `${Math.round(m / 1000).toLocaleString("en-GB")} km`);
const fade = (t: number, a: number, b: number, f = 0.18) => smooth(clamp01((t - a) / f)) * (1 - smooth(clamp01((t - (b - f)) / f)));

/** compact hook tag: one line, doesn't cover the action */
const HookTag: React.FC<{ t: number }> = ({ t }) => {
  const a = fade(t, 0, S_PICK, 0.15);
  if (a <= 0) return null;
  return (
    <div style={{ position: "absolute", top: 210, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: a }}>
      <div style={{ background: "#000", color: "#ffd23f", fontFamily: SANS, fontWeight: 900, fontSize: 58, padding: "12px 30px", borderRadius: 16, border: "4px solid #ffd23f" }}>1p DOUBLED FOR 30 DAYS</div>
    </div>
  );
};

/** the choice, with a reason to comment */
const Choice: React.FC<{ t: number }> = ({ t }) => {
  const a = fade(t, S_PICK + 0.1, S_LEM + 0.6);
  if (a <= 0) return null;
  const card = (bg: string, top: string, bottom: string, d: number): React.ReactNode => {
    const pop = smooth(clamp01((t - S_PICK - 0.1 - d) / 0.25));
    return (
      <div style={{ width: 400, background: bg, borderRadius: 22, border: "5px solid #000", padding: "18px 10px", textAlign: "center", transform: `scale(${0.7 + 0.3 * pop})`, opacity: pop, boxShadow: "0 10px 30px rgba(0,0,0,0.4)" }}>
        <div style={{ ...BIG, fontSize: 76, color: "#fff", WebkitTextStroke: "6px #000" }}>{top}</div>
        <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 38, color: "#fff", textShadow: STROKE }}>{bottom}</div>
      </div>
    );
  };
  const ask = smooth(clamp01((t - PICK1 + 0.05) / 0.2));
  return (
    <div style={{ position: "absolute", top: 200, left: 0, right: 0, opacity: a }}>
      <div style={{ display: "flex", justifyContent: "center", gap: 36 }}>
        {card("#1d4ed8", "£1M", "RIGHT NOW", 0)}
        {card("#b8692f", "1p", "×2 EVERY DAY", 0.9)}
      </div>
      <div style={{ marginTop: 22, display: "flex", justifyContent: "center", opacity: ask, transform: `scale(${0.8 + 0.2 * ask + 0.04 * Math.sin(t * 10)})` }}>
        <div style={{ background: "#fff", color: "#111", fontFamily: SANS, fontWeight: 900, fontSize: 52, padding: "10px 28px", borderRadius: 16, border: "5px solid #000" }}>COMMENT: CASE or PENNY</div>
      </div>
    </div>
  );
};

/** live money counter + a race bar against Lemon's million */
const Counter: React.FC<{ t: number }> = ({ t }) => {
  const a = fade(t, S_D10, S_SWITCH, 0.15);
  if (a <= 0) return null;
  const day = dayAt(t);
  const money = pounds(day);
  const won = day >= OVERTAKE;
  const frac = Math.min(1, money / 1e6);
  const pop = t >= MILLION - 0.1 ? 1 + 0.25 * Math.max(0, 1 - (t - MILLION + 0.1) / 0.4) : 1;
  return (
    <div style={{ position: "absolute", top: 170, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", opacity: a }}>
      <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 40, letterSpacing: 4, color: "#fff", textShadow: STROKE }}>
        DAY {Math.min(30, Math.floor(day + 0.001))} · STACK {len(stackM(day))}
      </div>
      <div style={{ ...BIG, fontSize: money >= 1e6 ? 118 : 132, lineHeight: 1.05, color: won ? "#ffd23f" : "#fff", transform: `scale(${pop})` }}>{gbp(money)}</div>
      <div style={{ marginTop: 14, width: 820, display: "flex", flexDirection: "column", gap: 10 }}>
        {[
          { who: "LEMON", f: 1, col: "#1d4ed8", label: "£1,000,000" },
          { who: "PIP", f: frac, col: won ? "#ffd23f" : "#c97a3d", label: won ? "WINNING" : `${(frac * 100).toFixed(frac < 0.01 ? 3 : 0)}%` },
        ].map((r) => (
          <div key={r.who} style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{ width: 150, fontFamily: SANS, fontWeight: 900, fontSize: 34, color: "#fff", textShadow: STROKE, textAlign: "right" }}>{r.who}</div>
            <div style={{ flex: 1, height: 44, background: "rgba(0,0,0,0.55)", borderRadius: 12, border: "4px solid #000", overflow: "hidden", position: "relative" }}>
              <div style={{ width: `${Math.max(1.2, r.f * 100)}%`, height: "100%", background: r.col }} />
              <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: SANS, fontWeight: 900, fontSize: 28, color: "#fff", textShadow: STROKE }}>{r.label}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

const GoldFlash: React.FC<{ t: number }> = ({ t }) => {
  const d = t - (MILLION - 0.1);
  if (d < 0 || d > 0.5) return null;
  return <AbsoluteFill style={{ background: "#ffd23f", opacity: 0.45 * (1 - d / 0.5) }} />;
};

export const PennyOverlay: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill>
    <GoldFlash t={t} />
    <HookTag t={t} />
    <Choice t={t} />
    <Counter t={t} />
    <LikePrompt t={t} from={S_SWITCH + 0.1} to={DUR} text={"♥ IF YOU'D TAKE\nTHE PENNY"} x0={540} y0={1750} top={200} />
    <VoCaptions t={t} vo={VO} top={1250} accent="#ffd23f" />
    <CutFlash t={t} cuts={CUTS} amt={0.2} />
  </AbsoluteFill>
);
export { DUR };
