import { AbsoluteFill } from "remotion";
import { SANS, clamp01, smooth } from "../kit";
import { fade, pill } from "../kit/hud";
import { CutFlash, VoCaptions } from "../kit/v2";
import { CUTS, OFF, SLAM, T0, THIN, VO, beat, gOf, sec } from "./timeline";

const G = (g: number) => (g < 9.95 ? (g < 1.05 ? "1" : g.toFixed(1)) : Math.round(g).toLocaleString("en-US"));
const kg = (g: number) => {
  const m = 70 * g;
  if (m < 1000) return `${Math.round(m / 5) * 5} kg`;
  if (m < 1e4) return `${(m / 1000).toFixed(1)} tonnes`;
  return `${Math.round(m / 1000).toLocaleString("en-US")} tonnes`;
};
const Dial: React.FC<{ t: number }> = ({ t }) => {
  const a = fade(t, -1, THIN, 0.1);
  if (a <= 0) return null;
  const g = gOf(t);
  const s = sec(t);
  const hot = clamp01(s / 8);
  const col = `hsl(${Math.round(52 - 52 * hot)}, 100%, ${Math.round(60 - 4 * hot)}%)`;
  return (
    <div style={{ position: "absolute", top: 226, left: 0, right: 0, textAlign: "center", opacity: a, fontFamily: SANS, fontWeight: 800 }}>
      <div style={{ fontSize: 38, letterSpacing: 5, color: "#fff", WebkitTextStroke: "7px #000", paintOrder: "stroke fill" }}>{t < T0 ? "GRAVITY" : t > OFF ? "GRAVITY" : `SECOND ${Math.floor(s)}`}</div>
      <div style={{ fontSize: 158, lineHeight: 1, color: col, WebkitTextStroke: "12px #000", paintOrder: "stroke fill", fontVariantNumeric: "tabular-nums", transform: `scale(${1 + 0.13 * beat(t)})` }}>{G(g)} G</div>
      <div style={{ display: "flex", justifyContent: "center", marginTop: 8 }}>
        <div style={{ ...pill("#fff", "#111"), fontSize: 44, padding: "8px 24px", fontVariantNumeric: "tabular-nums" }}>YOU WEIGH {kg(g)}</div>
      </div>
    </div>
  );
};
export const GravOverlay: React.FC<{ t: number }> = ({ t }) => {
  // tunnel vision: what a pilot sees just before the lights go out
  const s = sec(t);
  const tun = smooth(clamp01((s - 2.7) / 0.8)) * (1 - smooth(clamp01((s - 4.6) / 0.6)));
  const flash = Math.max(0, 1 - Math.abs(t - OFF - 0.03) / 0.12) * 0.9 + Math.max(0, 1 - Math.abs(t - SLAM) / 0.06) * 0.5;
  return (
    <AbsoluteFill>
      {tun > 0 && <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 56%, rgba(0,0,0,0) ${lerpPct(70, 20, tun)}%, rgba(0,0,0,${0.94 * tun}) ${lerpPct(110, 56, tun)}%)` }} />}
      <Dial t={t} />
      <VoCaptions t={Math.max(t, 0.12)} vo={VO} top={1370} accent="#ffd23f" />
      <CutFlash t={t} cuts={CUTS} amt={0.25} />
      <AbsoluteFill style={{ background: "#eaf6ff", opacity: flash }} />
    </AbsoluteFill>
  );
};
const lerpPct = (a: number, b: number, k: number) => (a + (b - a) * k).toFixed(1);
