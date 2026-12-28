import { AbsoluteFill } from "remotion";
import { SANS, clamp01, project, smooth } from "../kit";
import { fade, pill } from "../kit/hud";
import { ring, spring01 } from "../kit/motion";
import { Tag } from "../kit/quiz";
import { CutFlash, VoCaptions } from "../kit/v2";
import { replay, viewAt } from "./scene";
import { CUTS, END, GO, LAND, MUCH, PEAS, PLEAD, SQ, VO, WORSE, cm } from "./timeline";

const Height: React.FC<{ t: number }> = ({ t }) => {
  const at = Math.max(-9, ...[...SQ, WORSE, MUCH].filter((x) => t >= x));
  const o = fade(t, -1, PLEAD, 0.15);
  if (o <= 0) return null;
  const v = cm(t);
  return (
    <div style={{ position: "absolute", top: 232, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: o, transform: `scale(${1 + 0.13 * ring(t - at, 4, 6)})` }}>
      <div style={{ ...pill("#fff", v < 80 ? "#e5261f" : "#14141c"), display: "flex", alignItems: "center", gap: 22, fontSize: 118, padding: "8px 40px 12px", borderRadius: 34, fontVariantNumeric: "tabular-nums", lineHeight: 1.08 }}>
        <svg width="84" height="104" viewBox="0 0 84 104"><g fill="#dcefff" stroke="#000" strokeWidth="6"><circle cx="42" cy="74" r="26" /><circle cx="42" cy="36" r="18" /></g><rect x="24" y="8" width="36" height="13" rx="5" fill="#17a398" stroke="#000" strokeWidth="6" /><path d="M42 38 L60 43 L42 46Z" fill="#ff7a1c" /></svg>
        {v} cm
      </div>
    </div>
  );
};
export const HugOverlay: React.FC<{ t: number }> = ({ t }) => {
  const r = replay(t);
  let mark: React.ReactNode = null;
  if (r) {
    const v = viewAt(t);
    const a = project(v.tip, v.c, 1080, 1920), b = project(v.fz, v.c, 1080, 1920);
    const k = smooth(clamp01((r.a - 0.05) / 0.22));
    const dx = b.x - a.x, dy = b.y - a.y, len = Math.max(1, Math.hypot(dx, dy)), R = 150;
    const e = Math.max(0, len - R - 14) * k;
    const s = spring01(r.a - 0.16, 3.4, 0.5);
    mark = (
      <AbsoluteFill>
        <AbsoluteFill style={{ background: "rgba(18,24,60,0.2)" }} />
        <svg width="1080" height="1920" style={{ position: "absolute" }}>
          {[["#000", 30], ["#ffd23f", 16]].map(([c, w]) => <line key={c as string} x1={a.x} y1={a.y} x2={a.x + (dx / len) * e} y2={a.y + (dy / len) * e} stroke={c as string} strokeWidth={w as number} strokeLinecap="round" strokeDasharray={c === "#000" ? undefined : "34 30"} />)}
          {[["#000", 34], ["#ffd23f", 18]].map(([c, w]) => <circle key={c as string} cx={b.x} cy={b.y} r={R * s} fill="none" stroke={c as string} strokeWidth={(w as number) * Math.min(1, s)} />)}
        </svg>
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill>
      {mark}
      <Height t={t} />
      <Tag t={t} from={LAND + 0.12} to={GO + 0.02} text="THE FREEZER" color="#7fe3ff" size={128} top={262} />
      <Tag t={t} from={PEAS + 0.35} to={END + 0.1} text="STILL COOL" color="#7fe3ff" size={118} top={262} />
      <VoCaptions t={Math.max(t, 0.12)} vo={VO} top={1390} accent="#ffd23f" />
      <CutFlash t={t} cuts={CUTS} amt={0.1} />
    </AbsoluteFill>
  );
};
void SANS;
