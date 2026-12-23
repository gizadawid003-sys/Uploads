import { AbsoluteFill } from "remotion";
import { SANS } from "../kit";
import { fade, pill } from "../kit/hud";
import { Lids, lidAt } from "../kit/lids";
import { ring, spring01 } from "../kit/motion";
import { Tag } from "../kit/quiz";
import { BigStat, CutFlash, VoCaptions } from "../kit/v2";
import { B1, B2, B3, CHOO, CUTS, DAY, DUR, FINE, FIVE, LIDS, N, PEP, RATE, SIX, VO, WAKE, YOU, nthBlink } from "./timeline";

const hhmm = (h: number) => `${String(Math.floor(h % 24)).padStart(2, "0")}:00`;
const Digital: React.FC<{ v: string; pop: number; sub?: string; color?: string }> = ({ v, pop, sub, color = "#ffffff" }) => (
  <div style={{ position: "absolute", top: 225, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 14, transform: `scale(${pop})` }}>
    <div style={{ ...pill("#14141c", color), fontSize: 150, padding: "6px 44px 14px", borderRadius: 34, letterSpacing: "0.02em", fontVariantNumeric: "tabular-nums", lineHeight: 1.08 }}>{v}</div>
    {sub && <div style={{ ...pill("#ff3b30", "#fff"), fontSize: 50, padding: "8px 26px" }}>{sub}</div>}
  </div>
);
export const BlinkOverlay: React.FC<{ t: number }> = ({ t }) => {
  const n = Array.from({ length: N }).filter((_, i) => t > nthBlink(i + 1)).length;
  const at = t < B1 ? -9 : t < B2 ? B1 : t < B3 ? B2 : B3;
  const pop = 1 + 0.16 * ring(t - at, 4, 6);
  const s6 = spring01(t - SIX, 3, 0.5);
  const five = Math.min(5, 1 + Math.floor(((t - FIVE + 0.62) / 0.62) * 1));
  return (
    <AbsoluteFill>
      {t < RATE && <Digital v={t < B1 ? "08:00" : t < B2 ? "09:00" : t < B3 ? "19:00" : "20:00"} pop={pop} sub={t > at + 0.12 && t < at + 0.95 ? (at === B2 ? "BLINKED A LOT" : "+1 HOUR") : undefined} />}
      {t >= RATE && t < FINE && (
        <>
          <Digital v={hhmm(20 + n)} pop={1 + 0.06 * ring(t - (n ? nthBlink(n) : RATE - 1), 6, 9)} color={n > 9 ? "#ff6a5a" : "#fff"} />
          <div style={{ position: "absolute", top: 478, left: 0, right: 0, textAlign: "center", fontFamily: SANS, fontWeight: 800, fontSize: 86, color: "#ffd23f", WebkitTextStroke: "12px #000", paintOrder: "stroke fill" }}>{n} blink{n === 1 ? "" : "s"} = {n} hour{n === 1 ? "" : "s"}</div>
        </>
      )}
      <BigStat t={t} from={DAY + 0.1} to={SIX} label="ONE NORMAL DAY" value="14,400 blinks" color="#fff" top={250} size={122} />
      {t >= SIX && t < PEP && <div style={{ position: "absolute", top: 235, left: 0, right: 0, textAlign: "center", opacity: fade(t, SIX - 0.1, PEP, 0.08), transform: `scale(${s6})`, fontFamily: SANS, fontWeight: 800, color: "#ff5a3c", fontSize: 196, lineHeight: 1, WebkitTextStroke: "18px #000", paintOrder: "stroke fill" }}>600 DAYS</div>}
      <Tag t={t} from={CHOO - 0.62} to={CHOO} text="don't..." color="#fff" size={120} />
      <Tag t={t} from={WAKE + 0.12} to={YOU - 0.05} text="1 SNEEZE LATER" color="#ffd23f" size={104} />
      {t >= YOU + 0.05 && <div style={{ position: "absolute", top: 262, left: 0, right: 0, display: "flex", justifyContent: "center", gap: 20 }}>{[1, 2, 3, 4, 5].map((i) => { const on = t > FIVE - 0.5 + (i - 1) * 0.11; return <svg key={i} width="140" height="92" viewBox="0 0 140 92" style={{ transform: `scale(${on ? spring01(t - (FIVE - 0.5 + (i - 1) * 0.11), 3.4, 0.45) : 0.0001})` }}><path d="M10 34 Q70 104 130 34" fill="none" stroke="#000" strokeWidth="22" strokeLinecap="round" /><path d="M10 34 Q70 104 130 34 M34 58 L22 76 M70 70 V88 M106 58 L118 76" fill="none" stroke="#ffd23f" strokeWidth="11" strokeLinecap="round" /></svg>; })}</div>}
      <VoCaptions t={Math.max(t, 0.12)} vo={VO} top={1390} accent="#ffd23f" />
      <CutFlash t={t} cuts={CUTS} amt={0.1} />
      <Lids k={lidAt(t, LIDS)} />
      {void five}{void DUR}
    </AbsoluteFill>
  );
};
