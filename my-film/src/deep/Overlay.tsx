import { AbsoluteFill } from "remotion";
import { SANS, clamp01, smooth, win } from "../kit";
import { fade, pill } from "../kit/hud";
import { ring, spring01 } from "../kit/motion";
import { Tag } from "../kit/quiz";
import { CutFlash, VoCaptions } from "../kit/v2";
import { A1, CUTS, DONT, FALL1, HELL, HOLE, MINE, PCT, PLATE, PUSH, ROCK, TUBE, VO, depthAt, tempAt } from "./timeline";

const nf = (n: number) => Math.round(n).toLocaleString("en-GB");
/** depth + temperature, always on: the number that keeps getting worse */
const Gauge: React.FC<{ t: number }> = ({ t }) => {
  if (t >= PCT && t < DONT) return null;
  const m = depthAt(t), c = tempAt(t);
  const hot = clamp01((c - 18) / 160);
  const j = Math.max(0, ring(t - MINE - 0.35, 4, 6), ring(t - HOLE - 0.9, 4, 6), ring(t - TUBE, 4, 6));
  const text = t > PUSH ? (t < HELL ? `${nf(m / 1000)} km` : "all the way") : `${nf(m)} m`;
  return (
    <div style={{ position: "absolute", top: 222, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 14, transform: `scale(${1 + 0.12 * j})` }}>
      <div style={{ ...pill("#14141c", "#fff"), fontSize: 124, padding: "4px 40px 12px", borderRadius: 30, fontVariantNumeric: "tabular-nums", lineHeight: 1.1 }}><span style={{ color: "#ff5a3c" }}>▼ </span>{text}</div>
      <div style={{ ...pill(hot < 0.1 ? "#4fc3ff" : hot < 0.5 ? "#ffb020" : "#ff3b28", hot >= 0.5 ? "#fff" : "#111"), fontSize: 62, padding: "6px 28px", fontVariantNumeric: "tabular-nums" }}>{t >= HELL ? "🔥🔥🔥" : `${nf(c)}°C`}</div>
    </div>
  );
};
export const DeepOverlay: React.FC<{ t: number }> = ({ t }) => {
  const z = 1 - Math.pow(1 - win(t, PCT, DONT), 2.6);
  const pin = smooth(win(z, 0.55, 0.85));
  return (
    <AbsoluteFill>
      <Gauge t={t} />
      <Tag t={t} from={TUBE + 0.35} to={A1} text="safe... ish" color="#7dff9a" size={92} top={520} />
      <Tag t={t} from={ROCK + 0.45} to={ROCK + 1.9} text="rock = frying pan" color="#ffd23f" size={86} top={520} />
      <Tag t={t} from={PLATE + 0.5} to={PCT} text="23 cm wide" color="#ffd23f" size={104} top={520} />
      {t >= PCT && t < DONT && (
        <AbsoluteFill style={{ opacity: fade(t, PCT + 0.05, DONT, 0.12) }}>
          <div style={{ position: "absolute", top: 215, left: 0, right: 0, textAlign: "center", fontFamily: SANS, fontWeight: 800, fontSize: 160, color: "#ff5a3c", WebkitTextStroke: "18px #000", paintOrder: "stroke fill", transform: `scale(${spring01(t - PCT - 0.1, 3, 0.5)})` }}>0.2%</div>
          <svg width="1080" height="1920" style={{ position: "absolute", inset: 0, opacity: pin }}>
            <path d="M548 410 V500" stroke="#000" strokeWidth="22" strokeLinecap="round" /><path d="M548 410 V500 M520 476 L548 506 L576 476" stroke="#fff" strokeWidth="11" strokeLinecap="round" fill="none" />
            <text x="600" y="465" fontFamily="Inter" fontWeight="800" fontSize="58" fill="#fff" stroke="#000" strokeWidth="12" paintOrder="stroke">you got here</text>
            <path d="M548 530 V1130" stroke="#fff" strokeWidth="9" strokeDasharray="20 18" />
            <text x="600" y="850" fontFamily="Inter" fontWeight="800" fontSize="58" fill="#ffd23f" stroke="#000" strokeWidth="12" paintOrder="stroke">6,371 km</text>
          </svg>
        </AbsoluteFill>
      )}
      <VoCaptions t={Math.max(t, 0.12)} vo={VO} top={1390} accent="#ffd23f" />
      <CutFlash t={t} cuts={CUTS} amt={0.1} />
      <AbsoluteFill style={{ background: "#ff8a3a", opacity: 0.85 * smooth(win(t, HELL - 0.35, HELL)) * (1 - win(t, HELL, HELL + 0.3)) }} />
      {void FALL1}
    </AbsoluteFill>
  );
};
