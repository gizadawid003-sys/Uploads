import { AbsoluteFill } from "remotion";
import { SANS } from "../kit";
import { spring01 } from "../kit/motion";
import { NextUp, Tag } from "../kit/quiz";
import { BigStat, CutFlash, VoCaptions } from "../kit/v2";
import { fade, pill } from "../kit/hud";
import { CAR, CUTS, DUR, HITS, HOT, LAST, LIE, LIVED, METAL, REAL, SEVEN, SLAM, STRIKES, VO, Z1, Z5, Z6, Z8, hits } from "./timeline";

const Score: React.FC<{ t: number }> = ({ t }) => {
  const o = Math.max(fade(t, Z1, CAR, 0.12), fade(t, LAST, DUR + 1, 0.12));
  if (o <= 0) return null;
  const n = hits(t);
  const last = Math.max(...[...HITS, Z8].filter((h) => h <= t));
  const p = 1 + 0.45 * Math.max(0, 1 - spring01(t - last, 3, 0.5));
  return (
    <div style={{ position: "absolute", top: 240, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: o }}>
      <div style={{ ...pill("#ffd23f", "#111"), fontSize: 58, display: "flex", gap: 20, alignItems: "center" }}>
        LEMON <span style={{ fontSize: 96, lineHeight: 0.9, display: "inline-block", transform: `scale(${p})`, color: "#d3160c" }}>{n}</span> {n === 1 ? "HIT" : "HITS"}
      </div>
    </div>
  );
};
export const ZapOverlay: React.FC<{ t: number }> = ({ t }) => {
  const seven = SEVEN.filter((x) => t >= x).length;
  return (
    <AbsoluteFill>
      <Score t={t} />
      <Tag t={t} from={LIE + 0.1} to={Z1 - 0.05} text="GOOD IDEA?" color="#fff" size={92} />
      {t >= HOT && t < CAR && (
        <div style={{ position: "absolute", top: 400, left: 0, right: 0, display: "flex", justifyContent: "center", gap: 60, opacity: fade(t, Z5, CAR, 0.12), fontFamily: SANS, fontWeight: 800, color: "#fff", textAlign: "center", WebkitTextStroke: "10px #000", paintOrder: "stroke fill" }}>
          <div style={{ transform: `scale(${spring01(t - Z5, 3, 0.5)})` }}><div style={{ fontSize: 40 }}>LIGHTNING</div><div style={{ fontSize: 84, color: "#8fd0ff" }}>30,000°C</div></div>
          <div style={{ transform: `scale(${spring01(t - Z6 + 0.1, 3, 0.5)})` }}><div style={{ fontSize: 40 }}>THE SUN</div><div style={{ fontSize: 84, color: "#ffb02e" }}>5,500°C</div></div>
        </div>
      )}
      <Tag t={t} from={SLAM} to={METAL + 1.55} text="SAFE" color="#7dff9a" size={130} />
      <BigStat t={t} from={REAL + 0.05} to={LAST} label="ROY SULLIVAN, 1942–77" value={t >= LIVED ? "LIVED" : seven ? `${seven} ${seven === 1 ? "HIT" : "HITS"}` : "RANGER"} color={t < LIVED ? "#ffd23f" : "#7dff9a"} top={250} size={150} />
      <NextUp t={t} from={Z8 + 0.2} to={DUR} text="the sea disappears" top={420} />
      <VoCaptions t={Math.max(t, 0.12)} vo={VO} top={1370} accent="#ffd23f" />
      <CutFlash t={t} cuts={CUTS} amt={0.12} />
      <AbsoluteFill style={{ background: "#dbe8ff", opacity: 0.42 * Math.max(0, ...STRIKES.map((s) => (t >= s ? 1 - (t - s) / 0.16 : 0))) }} />
    </AbsoluteFill>
  );
};
