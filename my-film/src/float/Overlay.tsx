import { AbsoluteFill } from "remotion";
import { SANS, lerp } from "../kit";
import { fade } from "../kit/hud";
import { ring } from "../kit/motion";
import { CutFlash, VoCaptions } from "../kit/v2";
import { COUNT, heightAt } from "./scene";
import { C1, C2, C3, CATCH, CUTS, G1, LETGO, RISE, SLIP, TOWN, VO } from "./timeline";

const big: React.CSSProperties = { fontFamily: SANS, fontWeight: 800, color: "#fff", WebkitTextStroke: "12px #000", paintOrder: "stroke fill", fontVariantNumeric: "tabular-nums", lineHeight: 1 };
const AT = 6 + 5.6 * (CATCH - RISE);
const metres = (t: number) => (t < SLIP ? 5 : t < RISE ? 5 + 3 * (t - SLIP) : t < CATCH ? 6 + 5.6 * (t - RISE) : t < G1 ? AT + 1.4 * Math.max(0, t - CATCH - 0.35) ** 1.5 : t < TOWN ? lerp(AT + 2.4, 30, (t - G1) / (TOWN - G1)) : heightAt(t));
/** one number: how high he is. Under it, how many people are on the end */
const Hud: React.FC<{ t: number }> = ({ t }) => {
  const o = fade(t, RISE + 0.55, LETGO + 0.05, 0.1);
  if (o <= 0) return null;
  const n = t < CATCH ? 0 : t < C1 ? 1 : t < C2 ? 2 : t < C3 ? 3 : t < TOWN ? 4 : Math.max(5, Math.min(COUNT, Math.floor(heightAt(t) / 1.32)));
  const last = Math.max(-9, ...[CATCH, C1, C2, C3].filter((x) => t >= x));
  return (
    <div style={{ position: "absolute", top: 228, left: 0, right: 0, display: "flex", flexDirection: "column", gap: 14, alignItems: "center", opacity: o }}>
      <div style={{ ...big, fontSize: 96, color: "#ffd23f" }}>{Math.round(metres(t)).toLocaleString("en-US")} m</div>
      {n > 0 && <div style={{ ...big, fontSize: 60, WebkitTextStroke: "9px #000", transform: `scale(${1 + 0.22 * ring(t - last, 4, 6)})` }}>{n} holding on</div>}
    </div>
  );
};
export const FloatOverlay: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill>
    <Hud t={t} />
    <VoCaptions t={Math.max(t, 0.12)} vo={VO} top={1390} accent="#ffd23f" />
    <CutFlash t={t} cuts={CUTS} amt={0.08} />
  </AbsoluteFill>
);
