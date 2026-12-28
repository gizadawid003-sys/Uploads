import { AbsoluteFill } from "remotion";
import { SANS, clamp01, smooth } from "../kit";
import { BigStat, CutFlash, LikePrompt, VoCaptions } from "../kit/v2";
import { ARRESTED, CUTS, DUR, JAMS, METRES, NINE, SIX, S_CROWD, S_GATE, S_GUESS, S_LOW, S_REAL, S_WEE, S_WHY, TWOH, VO, YEAR, BIGGER } from "./timeline";

const STROKE = "0 4px 0 #000, 0 0 24px rgba(0,0,0,0.6)";
const BIG: React.CSSProperties = { fontFamily: SANS, fontWeight: 900, WebkitTextStroke: "8px #000", paintOrder: "stroke fill", textShadow: STROKE, fontVariantNumeric: "tabular-nums" };
const fade = (t: number, a: number, b: number, f = 0.18) => smooth(clamp01((t - a) / f)) * (1 - smooth(clamp01((t - (b - f)) / f)));
const pill = (bg: string, fg: string): React.CSSProperties => ({ background: bg, color: fg, fontFamily: SANS, fontWeight: 900, padding: "10px 26px", borderRadius: 16, border: "5px solid #000" });

const HookTag: React.FC<{ t: number }> = ({ t }) => {
  const a = t < S_GUESS - 0.15 ? 1 : fade(t, -1, S_GUESS, 0.15);
  if (a <= 0) return null;
  return (
    <div style={{ position: "absolute", top: 230, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: a }}>
      <div style={{ ...pill("#000", "#ffd23f"), fontSize: 56, border: "4px solid #ffd23f" }}>OPENING THE DOOR · 35,000 ft</div>
    </div>
  );
};

/** the live counter that never moves */
const Moved: React.FC<{ t: number }> = ({ t }) => {
  const a = fade(t, 0, S_WHY, 0.12) + fade(t, S_CROWD, S_REAL, 0.12);
  if (a <= 0) return null;
  const jitter = (Math.sin(t * 37) * 0.04).toFixed(2);
  return (
    <div style={{ position: "absolute", top: 120, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: Math.min(1, a) }}>
      <div style={{ background: "rgba(0,0,0,0.6)", borderRadius: 14, padding: "6px 22px", fontFamily: SANS, fontWeight: 900, fontSize: 44, color: "#fff", fontVariantNumeric: "tabular-nums" }}>
        DOOR OPENED: <span style={{ color: "#ff3b3b" }}>{Math.abs(Number(jitter)) < 0.02 ? "0.00" : "0.00"} mm</span>
      </div>
    </div>
  );
};

const Guess: React.FC<{ t: number }> = ({ t }) => {
  const a = fade(t, S_GUESS + 0.2, S_WHY + 0.05);
  if (a <= 0) return null;
  return (
    <div style={{ position: "absolute", top: 330, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: a, transform: `scale(${1 + 0.04 * Math.sin(t * 10)})` }}>
      <div style={{ ...pill("#fff", "#111"), fontSize: 56 }}>CAN HE? YES or NO 👇</div>
    </div>
  );
};

/** labels on the slice diagram */
const Diagram: React.FC<{ t: number }> = ({ t }) => {
  const a = fade(t, S_WHY + 0.1, NINE - 0.25);
  if (a <= 0) return null;
  const lab = (txt: string, top: number, col: string, on: number) => (
    <div style={{ position: "absolute", top, left: 0, right: 0, textAlign: "center", opacity: on }}>
      <span style={{ ...pill("rgba(0,0,0,0.65)", col), fontSize: 46, border: "3px solid " + col }}>{txt}</span>
    </div>
  );
  return (
    <div style={{ position: "absolute", inset: 0, opacity: a }}>
      {lab("OUTSIDE · THIN AIR", 170, "#9fb3c8", 1)}
      {lab("DOOR > HOLE", 520, "#ffd23f", smooth(clamp01((t - BIGGER) / 0.2)))}
      {lab("INSIDE · AIR PUSHING OUT", 1500, "#7fe0ff", smooth(clamp01((t - JAMS + 0.1) / 0.2)))}
    </div>
  );
};

const Crowd: React.FC<{ t: number }> = ({ t }) => {
  const a = fade(t, TWOH - 0.1, S_REAL);
  if (a <= 0) return null;
  const n = Math.round(200 * smooth(clamp01((t - TWOH + 0.1) / 0.7)));
  return (
    <div style={{ position: "absolute", top: 230, left: 0, right: 0, textAlign: "center", opacity: a }}>
      <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 42, letterSpacing: 5, color: "#fff", textShadow: STROKE }}>PEOPLE PULLING</div>
      <div style={{ ...BIG, fontSize: 150, color: "#ffd23f" }}>{n}</div>
    </div>
  );
};

const Story: React.FC<{ t: number }> = ({ t }) => {
  const a = fade(t, YEAR - 0.1, METRES - 0.05);
  if (a <= 0) return null;
  return (
    <div style={{ position: "absolute", top: 260, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 14, opacity: a }}>
      <div style={{ ...pill("#ff3b3b", "#fff"), fontSize: 46 }}>REAL STORY · MAY 2023</div>
      <div style={{ ...BIG, fontSize: 82, color: "#fff", textAlign: "center", lineHeight: 1.05 }}>
        A PASSENGER
        <br />
        OPENED THE EXIT
      </div>
    </div>
  );
};

const Arrested: React.FC<{ t: number }> = ({ t }) => {
  const a = fade(t, ARRESTED - 0.05, S_GATE);
  if (a <= 0) return null;
  return (
    <div style={{ position: "absolute", top: 520, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: a, transform: `scale(${0.8 + 0.2 * a})` }}>
      <div style={{ ...pill("#1a3fbf", "#fff"), fontSize: 54 }}>12 HURT · HE WAS ARRESTED 🚓</div>
    </div>
  );
};

export const DoorOverlay: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill>
    <HookTag t={t} />
    <Moved t={t} />
    <Guess t={t} />
    <Diagram t={t} />
    <BigStat t={t} from={NINE - 0.15} to={SIX - 0.05} label="AIR JAMMING THE DOOR" value="9 TONNES" color="#ffd23f" top={250} size={150} />
    <BigStat t={t} from={SIX - 0.05} to={S_CROWD} label="9 TONNES =" value="6 CARS 🚗" color="#ffffff" top={250} size={150} />
    <Crowd t={t} />
    <Story t={t} />
    <BigStat t={t} from={METRES - 0.1} to={S_GATE} label="THE PLANE WAS ONLY" value="213 m UP" color="#3dff7a" top={250} size={150} />
    <Arrested t={t} />
    <LikePrompt t={t} from={S_WEE + 0.6} to={DUR} text={"♥ IF YOU KNOW\n'DOORS TO MANUAL'"} x0={540} y0={1700} top={190} />
    <VoCaptions t={t} vo={VO} top={1250} accent="#ffd23f" />
    <CutFlash t={t} cuts={CUTS} amt={0.2} />
  </AbsoluteFill>
);
export { S_LOW };
