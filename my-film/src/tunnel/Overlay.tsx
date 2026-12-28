import { AbsoluteFill } from "remotion";
import { SANS, clamp01, smooth, win } from "../kit";
import { BigStat, CutFlash, HookTitle, VoCaptions, wordAt } from "../kit/v2";
import { CUTS, DUR, GRAV0, POP, S_ASK, S_CENTRE, S_CUT1, S_HOT, S_LOOP, S_SLOW, S_SPEED, S_WIDE, VO, X35 } from "./timeline";

const X36 = wordAt(VO, "speed", /36/);
const X38 = wordAt(VO, "out", /38/);
const UK = wordAt(VO, "out", /UK/);
const YES = wordAt(VO, "ask", /Yes/);
const NO = wordAt(VO, "ask", /no/);

/** big YES / NO buttons for the closing question */
const Choice: React.FC<{ t: number }> = ({ t }) => {
  if (t < S_ASK) return null;
  const pop = (at: number) => {
    const k = clamp01((t - at) / 0.18);
    return 0.6 + 0.4 * smooth(k) + 0.12 * Math.sin(Math.PI * k);
  };
  const btn = (label: string, bg: string, at: number) => (
    <div style={{ transform: `scale(${t >= at ? pop(at) : 0})`, background: bg, color: "#fff", fontFamily: SANS, fontWeight: 800, fontSize: 96, padding: "18px 64px", borderRadius: 28, border: "8px solid #000", boxShadow: "0 12px 0 #000" }}>{label}</div>
  );
  return (
    <div style={{ position: "absolute", top: 1240, left: 0, right: 0, display: "flex", justifyContent: "center", gap: 60 }}>
      {btn("YES", "#2fbf5a", YES - 0.05)}
      {btn("NO", "#e0412f", NO - 0.05)}
    </div>
  );
};

export const TunnelOverlay: React.FC<{ t: number }> = ({ t }) => {
  const mins = (from: number, to: number, a: number, b: number) => Math.round(from + (to - from) * smooth(win(t, a, b)));
  const trips = 1 + Math.floor(Math.max(0, t - S_LOOP) * 9.5 / Math.PI);
  return (
    <AbsoluteFill>
      <HookTitle t={t} text="What if you jumped into a hole through the Earth?" to={S_SPEED - 2.4} top={210} />
      <BigStat t={t} from={X36 - 0.1} to={S_CUT1} label="EVERY SECOND YOU GO" value="+36 km/h" color="#ffd23f" />
      <BigStat t={t} from={S_CUT1 + 0.05} to={S_HOT} label="TIME FALLING" value={`${mins(0, 13, S_CUT1 + 0.1, S_HOT - 0.4)} min`} />
      <BigStat t={t} from={S_HOT + 0.05} to={S_CENTRE} label="THE CORE" value="5,200°C" color="#ff7a2a" />
      <BigStat t={t} from={X35 - 0.1} to={GRAV0 - 0.05} label="TOP SPEED" value="35,000 km/h" color="#ffd23f" />
      <BigStat t={t} from={GRAV0 - 0.05} to={S_SLOW} label="GRAVITY" value="ZERO" color="#7fe0ff" />
      <BigStat t={t} from={X38 - 0.1} to={POP - 0.3} label="TIME FALLING" value={`${mins(19, 38, S_SLOW, X38)} min`} />
      <BigStat t={t} from={UK - 0.1} to={S_WIDE + 3} label="JUMP IN THE UK → OUT NEAR" value="NEW ZEALAND" color="#7fe0ff" />
      <BigStat t={t} from={S_LOOP + 0.05} to={S_ASK} label="TRIPS" value={trips > 3 ? "∞" : `${trips}`} color="#ffd23f" />
      <VoCaptions t={t} vo={VO} top={1060} hide={(x) => x >= S_ASK} />
      <HookTitle t={t >= S_ASK ? t - S_ASK : 99} text="Would you jump?" to={DUR - S_ASK + 1} top={210} />
      <Choice t={t} />
      <CutFlash t={t} cuts={CUTS.filter((c) => c !== S_CENTRE)} amt={0.25} />
    </AbsoluteFill>
  );
};
