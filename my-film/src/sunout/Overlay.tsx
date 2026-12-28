import { AbsoluteFill } from "remotion";
import { SANS, clamp01, smooth } from "../kit";
import { BigStat, CutFlash, HookTitle, LikePrompt, VoCaptions } from "../kit/v2";
import { CUTS, DUR, HUG, LIGHTS, NEVER, S_COLD, S_CREEPY, S_FLY, S_HUG, S_LIGHT, S_VENTS, S_SUNNY, VANISHED, VO, YEAR, lightLeft, shotAt } from "./timeline";

const STROKE = "0 4px 0 #000, 0 0 24px rgba(0,0,0,0.6)";

/** the countdown: how long the Sun's last light still has to fly */
const Timer: React.FC<{ t: number }> = ({ t }) => {
  const creepy = t >= VANISHED - 0.2;
  if (!creepy && (t < S_LIGHT + 0.35 || t >= LIGHTS + 0.6)) return null;
  const s = Math.ceil(lightLeft(t));
  const done = !creepy && t >= LIGHTS;
  const txt = creepy ? (Math.floor(t * 8) % 2 ? "?:??" : "0:00") : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  const a = smooth(clamp01((t - (creepy ? VANISHED - 0.2 : S_LIGHT + 0.35)) / 0.2));
  const red = done || creepy || s < 60;
  return (
    <div style={{ position: "absolute", top: 230, left: 0, right: 0, textAlign: "center", opacity: a }}>
      <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 40, letterSpacing: 6, color: "rgba(255,255,255,0.92)", textShadow: STROKE }}>{creepy ? "IS IT STILL THERE?" : done ? "LAST SUNLIGHT" : "LAST SUNLIGHT ARRIVES IN"}</div>
      <div style={{ fontFamily: SANS, fontWeight: 900, fontSize: 190, lineHeight: 1, color: red ? "#ff3b30" : "#ffd23f", WebkitTextStroke: "9px #000", paintOrder: "stroke fill", textShadow: STROKE, fontVariantNumeric: "tabular-nums", transform: `scale(${done ? 1 + 0.1 * Math.max(0, 1 - (t - LIGHTS) / 0.3) : 1})` }}>{txt}</div>
    </div>
  );
};

/** ice creeping in from the frame edges */
const IceEdges: React.FC<{ t: number }> = ({ t }) => {
  const { id, k } = shotAt(t);
  const amt = id === "frozen" ? 1 : id === "cold" ? clamp01(k * 1.3) : id === "hug" ? 1 - 0.5 * smooth(clamp01((t - HUG) / 0.8)) : 0;
  if (amt <= 0) return null;
  return <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 45%, rgba(200,230,255,0) ${lerpPct(62, 44, amt)}%, rgba(210,235,255,${0.55 * amt}) 100%)` }} />;
};
const lerpPct = (a: number, b: number, k: number) => a + (b - a) * k;

/** lights out: a hard black frame */
const Blackout: React.FC<{ t: number }> = ({ t }) => {
  const a = t - LIGHTS;
  if (a < 0 || a > 0.45) return null;
  return <AbsoluteFill style={{ background: "#000", opacity: a < 0.12 ? 1 : 1 - (a - 0.12) / 0.33 }} />;
};

export const SunoutOverlay: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill>
    <IceEdges t={t} />
    <HookTitle t={t} text="What if the Sun vanished right now?" to={S_LIGHT + 0.3} top={200} />
    <Timer t={t} />
    <BigStat t={t} from={NEVER - 0.15} to={S_FLY} label="THE MOON'S OWN LIGHT" value="0%" color="#cfd8ff" />
    <BigStat t={t} from={S_FLY + 0.35} to={S_COLD} label="EARTH STILL MOVING AT" value="107,000 km/h" color="#ffd23f" size={112} />
    <BigStat t={t} from={S_COLD + 0.2} to={YEAR} label="1 WEEK LATER" value="−18°C" color="#9fd4ff" size={170} />
    <BigStat t={t} from={YEAR} to={S_HUG} label="1 YEAR LATER" value="−73°C" color="#5fb4ff" size={170} />
    <BigStat t={t} from={S_VENTS + 0.5} to={S_CREEPY} label="DEEP-SEA LIFE" value="UNBOTHERED" color="#ff8a3a" size={120} />
    <LikePrompt t={t} from={HUG - 0.05} to={S_VENTS} text={"TAP ♥ TO KEEP\nTHEM WARM"} x0={540} y0={860} top={210} />
    <Blackout t={t} />
    <VoCaptions t={t} vo={VO} top={1250} accent="#ffd23f" />
    <CutFlash t={t} cuts={CUTS.filter((c) => c !== S_SUNNY)} amt={0.22} />
  </AbsoluteFill>
);
export { DUR };
