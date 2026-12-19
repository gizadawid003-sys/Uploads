import { AbsoluteFill } from "remotion";
import { SANS, clamp01, smooth } from "../kit";
import { BigStat, CutFlash, LikePrompt, VoCaptions } from "../kit/v2";
import { altAt } from "./scene";
import { CHUTE, CUTS, DUR, EIGHTY, FASTER, S_AIR, S_BUSH, S_DEAD, S_FLOOR, S_REAL, S_ROAD, S_UP, S_WHY, TWOH, VO, WORKED, YEAR } from "./timeline";

const STROKE = "0 4px 0 #000, 0 0 24px rgba(0,0,0,0.6)";
const BIG: React.CSSProperties = { fontFamily: SANS, fontWeight: 900, WebkitTextStroke: "8px #000", paintOrder: "stroke fill", textShadow: STROKE, fontVariantNumeric: "tabular-nums" };
const fade = (t: number, a: number, b: number, f = 0.18) => smooth(clamp01((t - a) / f)) * (1 - smooth(clamp01((t - (b - f)) / f)));
const pill = (bg: string, fg: string): React.CSSProperties => ({ background: bg, color: fg, fontFamily: SANS, fontWeight: 900, padding: "10px 26px", borderRadius: 16, border: "5px solid #000" });

const HookTag: React.FC<{ t: number }> = ({ t }) => {
  const a = fade(t, 0, S_UP, 0.15);
  if (a <= 0) return null;
  return (
    <div style={{ position: "absolute", top: 230, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: a }}>
      <div style={{ ...pill("#000", "#ffd23f"), fontSize: 58, border: "4px solid #ffd23f" }}>YOUR PHONE vs 4,000 m</div>
    </div>
  );
};

/** a live altimeter while you fall */
const Altimeter: React.FC<{ t: number }> = ({ t }) => {
  const a = fade(t, 0, S_BUSH, 0.15) * (t >= S_AIR && t < S_DEAD ? 0 : 1);
  if (a <= 0) return null;
  return (
    <div style={{ position: "absolute", top: 120, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: a }}>
      <div style={{ background: "rgba(0,0,0,0.6)", borderRadius: 14, padding: "6px 22px", fontFamily: SANS, fontWeight: 900, fontSize: 44, color: "#fff", fontVariantNumeric: "tabular-nums" }}>
        ALT <span style={{ color: "#7fe0ff" }}>{Math.round(altAt(t)).toLocaleString("en-GB")} m</span>
      </div>
    </div>
  );
};

const Guess: React.FC<{ t: number }> = ({ t }) => {
  const a = fade(t, S_UP + 0.9, S_WHY + 0.05);
  if (a <= 0) return null;
  return (
    <div style={{ position: "absolute", top: 330, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: a, transform: `scale(${1 + 0.04 * Math.sin(t * 10)})` }}>
      <div style={{ ...pill("#fff", "#111"), fontSize: 54 }}>WHY? GUESS IN THE COMMENTS</div>
    </div>
  );
};

/** you vs your phone */
const Speeds: React.FC<{ t: number }> = ({ t }) => {
  const a = Math.max(fade(t, TWOH - 0.1, S_AIR), fade(t, CHUTE + 0.3, S_BUSH));
  if (a <= 0) return null;
  const slow = t >= CHUTE + 0.3;
  const card = (label: string, val: string, col: string, on: number) => (
    <div style={{ width: 420, textAlign: "center", opacity: on, transform: `scale(${0.8 + 0.2 * on})` }}>
      <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 40, letterSpacing: 4, color: "#fff", textShadow: STROKE }}>{label}</div>
      <div style={{ ...BIG, fontSize: 104, color: col }}>{val}</div>
    </div>
  );
  return (
    <div style={{ position: "absolute", top: 300, left: 0, right: 0, display: "flex", justifyContent: "center", gap: 20, opacity: a }}>
      {card("YOU", slow ? "20 km/h" : "200 km/h", "#ff4b4b", slow ? 1 : smooth(clamp01((t - TWOH + 0.1) / 0.2)))}
      {card("PHONE", "80 km/h", "#ffd23f", slow ? 1 : smooth(clamp01((t - EIGHTY + 0.1) / 0.2)))}
    </div>
  );
};

/** the phone's speedometer: climbs, then locks */
const Gauge: React.FC<{ t: number }> = ({ t }) => {
  const a = fade(t, S_AIR, S_FLOOR, 0.12);
  if (a <= 0) return null;
  const v = 80 * smooth(clamp01((t - S_AIR) / (FASTER - S_AIR)));
  const lock = t >= FASTER;
  const pop = lock ? 1 + 0.2 * Math.max(0, 1 - (t - FASTER) / 0.3) : 1;
  return (
    <div style={{ position: "absolute", top: 260, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", opacity: a }}>
      <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 40, letterSpacing: 4, color: "#fff", textShadow: STROKE }}>PHONE SPEED</div>
      <div style={{ ...BIG, fontSize: 150, color: lock ? "#ffd23f" : "#fff", transform: `scale(${pop})` }}>{Math.round(v)} km/h</div>
      <div style={{ marginTop: 8, width: 700, height: 36, background: "rgba(0,0,0,0.55)", border: "4px solid #000", borderRadius: 12, overflow: "hidden" }}>
        <div style={{ width: `${(v / 80) * 100}%`, height: "100%", background: lock ? "#ffd23f" : "#7fe0ff" }} />
      </div>
      {lock && <div style={{ ...pill("#ffd23f", "#111"), fontSize: 46, marginTop: 16 }}>TOP SPEED · AIR WINS</div>}
    </div>
  );
};

const Story: React.FC<{ t: number }> = ({ t }) => {
  const a = fade(t, YEAR - 0.1, S_ROAD);
  if (a <= 0) return null;
  return (
    <div style={{ position: "absolute", top: 260, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 14, opacity: a }}>
      <div style={{ ...pill("#ff3b3b", "#fff"), fontSize: 46 }}>REAL STORY · JAN 2024</div>
      <div style={{ ...BIG, fontSize: 84, color: "#fff", textAlign: "center", lineHeight: 1.05 }}>
        FELL 4.9 km
        <br />
        FROM A PLANE
      </div>
    </div>
  );
};

export const DropOverlay: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill>
    <HookTag t={t} />
    <Altimeter t={t} />
    <Guess t={t} />
    <Speeds t={t} />
    <Gauge t={t} />
    <BigStat t={t} from={S_FLOOR + 0.2} to={S_DEAD} label="4 km DROP HITS LIKE" value="20 FLOORS" color="#ffd23f" top={280} size={140} />
    <Story t={t} />
    <BigStat t={t} from={WORKED - 0.1} to={S_ROAD + 1.4} label="FOUND IN A BUSH" value="STILL WORKED ✓" color="#3dff7a" top={280} size={110} />
    <LikePrompt t={t} from={WORKED + 1.0} to={DUR} text={"♥ IF YOUR PHONE'S\nSURVIVED A DROP"} x0={540} y0={1750} top={190} />
    <VoCaptions t={t} vo={VO} top={1250} accent="#7fe0ff" />
    <CutFlash t={t} cuts={CUTS} amt={0.2} />
  </AbsoluteFill>
);
export { DUR, S_REAL };
