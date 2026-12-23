import { AbsoluteFill } from "remotion";
import { SANS } from "../kit";
import { fade, pill } from "../kit/hud";
import { ring, spring01 } from "../kit/motion";
import { Tag } from "../kit/quiz";
import { CutFlash, VoCaptions } from "../kit/v2";
import { ASK, BURP, CASH, CUTS, DUR, EATEN, EATS, EIGHT, FOUR, HALF, KILLS, MATH, ONE, OPEN1, OPEN4, OUT, RULE, VO, WHEN, WHY, alive, prize } from "./timeline";

const gbp = (n: number) => `£${n.toLocaleString("en-GB")}`;
const Money: React.FC<{ v: number; pop: number; sub?: string; bad?: boolean }> = ({ v, pop, sub, bad }) => (
  <div style={{ position: "absolute", top: 220, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 14, transform: `scale(${1 + 0.16 * pop})` }}>
    <div style={{ ...pill("#103d22", "#8dff9e"), fontSize: 150, padding: "2px 46px 14px", borderRadius: 34, lineHeight: 1.1, fontVariantNumeric: "tabular-nums" }}>{gbp(v)}</div>
    {sub && <div style={{ ...pill(bad ? "#ff3b28" : "#fff", bad ? "#fff" : "#111"), fontSize: 52, padding: "6px 26px" }}>{sub}</div>}
  </div>
);
export const DoorsOverlay: React.FC<{ t: number }> = ({ t }) => {
  const st = Math.min(3, Math.max(0, Math.floor((t - RULE) / 0.36)));
  const bites = (at: number, n: number, gap: number) => Math.min(n, Math.max(0, Math.floor((t - at) / gap) + 1));
  const half = bites(EATEN, 5, 0.12), kill = bites(KILLS + 0.35, 8, 0.085);
  return (
    <AbsoluteFill>
      <Tag t={t} from={CASH + 0.08} to={EATS} text="9 = CASH" color="#8dff9e" size={130} top={235} />
      <Tag t={t} from={EATS + 0.06} to={RULE} text="1 = LUNCH" color="#ff5a3c" size={130} top={235} />
      {t >= RULE && t < WHEN + 0.02 && <Money v={prize(st + 1)} pop={ring(t - RULE - st * 0.36, 5, 6)} sub={`door ${st + 1}`} />}
      <Tag t={t} from={WHEN + 0.05} to={ONE} text="1 to 10?" color="#ffd23f" size={150} top={235} />
      {t >= OPEN1 + 0.08 && t < FOUR && <Money v={prize(1)} pop={ring(t - OPEN1 - 0.08, 4, 5)} sub="90% still alive" />}
      {t >= OPEN4 + 0.08 && t < HALF && <Money v={prize(4)} pop={ring(t - OPEN4 - 0.08, 4, 5)} sub="60% still alive" />}
      {t >= HALF && t < MATH && <div style={{ position: "absolute", top: 225, left: 0, right: 0, display: "flex", justifyContent: "center" }}><div style={{ ...pill("#ff3b28", "#fff"), fontSize: 110, padding: "6px 40px 12px", transform: `scale(${1 + 0.1 * ring(t - EATEN - Math.max(0, half - 1) * 0.12, 7, 8)})` }}>{10 - half}/10 left</div></div>}
      {t >= MATH && t < KILLS && (
        <div style={{ position: "absolute", top: 232, left: 0, right: 0, textAlign: "center", opacity: fade(t, MATH, KILLS, 0.1), fontFamily: SANS, fontWeight: 800, WebkitTextStroke: "14px #000", paintOrder: "stroke fill" }}>
          <div style={{ fontSize: 54, color: "#fff" }}>average winnings if you stop at…</div>
          {t > EIGHT && <div style={{ fontSize: 142, lineHeight: 1.1, color: "#ffd23f", transform: `scale(${spring01(t - EIGHT, 3, 0.45)})` }}>8 = {gbp(25600)}</div>}
        </div>
      )}
      {t >= KILLS && t < OUT && <div style={{ position: "absolute", top: 225, left: 0, right: 0, display: "flex", justifyContent: "center" }}><div style={{ ...pill("#ff3b28", "#fff"), fontSize: 110, padding: "6px 40px 12px", transform: `scale(${1 + 0.1 * ring(t - KILLS - 0.35 - Math.max(0, kill - 1) * 0.085, 7, 8)})` }}>{10 - kill}/10 left</div></div>}
      <Tag t={t} from={BURP + 0.05} to={ASK - 0.05} text="*burp*" color="#c9ff9a" size={150} top={240} />
      <Tag t={t} from={ASK + 0.15} to={DUR + 1} text="comment 1 – 10" color="#ffd23f" size={122} top={225} />
      <VoCaptions t={Math.max(t, 0.12)} vo={VO} top={1390} accent="#ffd23f" />
      <CutFlash t={t} cuts={CUTS} amt={0.1} />
      {void WHY}{void alive}
    </AbsoluteFill>
  );
};
