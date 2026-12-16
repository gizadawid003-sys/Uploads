import { AbsoluteFill } from "remotion";
import { SANS, clamp01, smooth } from "../kit";
import { BigStat, CutFlash, HookTitle, LikePrompt, VoCaptions } from "../kit/v2";
import { CUTS, DUR, S_AIR, S_BACK, S_BLIND, S_BREATHE, S_BUT, S_FIRST, S_MOST, S_SNAP, S_TACHE, SNAP, TOTAL, UNSNAP, VO, YOUD, freezeAt, shotAt } from "./timeline";

const STROKE = "0 4px 0 #000, 0 0 24px rgba(0,0,0,0.6)";

/** the world clock: ticks, stops dead at the snap, restarts on the snap back */
const Clock: React.FC<{ t: number }> = ({ t }) => {
  const on = (t >= S_SNAP && t < S_BUT) || (t >= S_BACK && t < S_TACHE);
  if (!on) return null;
  const tf = freezeAt(0.2);
  const w = t < tf ? t : t < UNSNAP ? tf : tf + (t - UNSNAP);
  const stopped = t >= tf && t < UNSNAP;
  const secs = 14 * 3600 + 22 * 60 + 7 + w;
  const hh = Math.floor(secs / 3600);
  const mm = Math.floor(secs / 60) % 60;
  const ss = Math.floor(secs) % 60;
  const cs = Math.floor((secs % 1) * 100);
  const p = (n: number) => String(n).padStart(2, "0");
  return (
    <div style={{ position: "absolute", top: 230, left: 0, right: 0, textAlign: "center" }}>
      <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 40, letterSpacing: 6, color: "rgba(255,255,255,0.92)", textShadow: STROKE }}>{stopped ? "TIME STOPPED" : "TIME"}</div>
      <div style={{ fontFamily: SANS, fontWeight: 900, fontSize: 118, lineHeight: 1, color: stopped ? "#7fe0ff" : "#ffffff", WebkitTextStroke: "8px #000", paintOrder: "stroke fill", textShadow: STROKE, fontVariantNumeric: "tabular-nums" }}>
        {p(hh)}:{p(mm)}:{p(ss)}.{p(cs)}
      </div>
    </div>
  );
};

/** frozen time: a cold, desaturated tint */
const FrozenTint: React.FC<{ t: number }> = ({ t }) => {
  const { id } = shotAt(t);
  const inKitchen = id === "hook" || id === "snap" || id === "first" || id === "but" || (id === "back" && t < UNSNAP + 0.1);
  if (!inKitchen) return null;
  const a = id === "snap" ? smooth(clamp01((t - SNAP - 0.1) / 0.5)) : 1;
  return <AbsoluteFill style={{ background: `rgba(70,170,230,${0.12 * a})`, backdropFilter: `saturate(${1 - 0.45 * a})` }} />;
};

/** darkness closing in */
const Dark: React.FC<{ t: number }> = ({ t }) => {
  let a = 0;
  if (t < S_SNAP) a = smooth(clamp01((t - 1.4) / 0.6));
  else if (t >= S_BLIND && t < S_AIR) a = smooth(clamp01((t - TOTAL + 0.6) / 0.6));
  if (a <= 0) return null;
  return <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 42%, rgba(0,0,0,${0.5 * a}) ${Math.round(40 - 30 * a)}%, rgba(0,0,0,${0.97 * a}) 75%)` }} />;
};

export const FreezeOverlay: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill>
    <FrozenTint t={t} />
    <Dark t={t} />
    <HookTitle t={t} text="What if you stopped time?" to={S_SNAP + 0.2} top={200} />
    <Clock t={t} />
    <BigStat t={t} from={S_BLIND + 0.1} to={S_AIR} label="LIGHT REACHING YOUR EYES" value="0%" color="#ffd23f" />
    <BigStat t={t} from={S_AIR + 0.3} to={S_BREATHE} label="THE AIR AROUND YOU" value="SOLID" color="#7fe0ff" />
    <BigStat t={t} from={S_BREATHE + 0.1} to={S_MOST} label="AIR IN YOUR LUNGS" value="0 L" color="#ff6a5a" />
    <BigStat t={t} from={S_MOST + 0.2} to={YOUD - 0.05} label="WHAT YOU THINK" value="GOD MODE" color="#ffd23f" size={130} />
    <BigStat t={t} from={YOUD - 0.05} to={S_BACK} label="WHAT YOU GET" value="STATUE" color="#c8c6c0" size={150} />
    <LikePrompt t={t} from={S_TACHE + 0.7} to={DUR} text={"♥ IF YOU'D\nSTILL SNAP"} x0={420} y0={900} top={210} />
    <VoCaptions t={t} vo={VO} top={1250} accent="#7fe0ff" />
    <CutFlash t={t} cuts={CUTS.filter((c) => c !== S_FIRST)} amt={0.22} />
  </AbsoluteFill>
);
export { DUR };
