import { AbsoluteFill } from "remotion";
import { SANS, clamp01, project, smooth } from "../kit";
import { BigStat, CutFlash, VoCaptions } from "../kit/v2";
import { KMC, spaceCam } from "./scene";
import { CUTS, DROP, DUR, GUESS, HAIR, HIT, LOOP, SPACE, THIS, VO, WIDE, YOU, KM } from "./timeline";

const fade = (t: number, a: number, b: number, f = 0.15) => smooth(clamp01((t - a) / f)) * (1 - smooth(clamp01((t - (b - f)) / f)));
const pill = (bg: string, fg: string): React.CSSProperties => ({ background: bg, color: fg, fontFamily: SANS, fontWeight: 800, padding: "12px 28px", borderRadius: 16, border: "5px solid #000", whiteSpace: "nowrap" });

const Counter: React.FC<{ t: number }> = ({ t }) => {
  const a = fade(t, -1, YOU - 0.35);
  if (a <= 0) return null;
  const n = Math.min(8200000000, 8199998400 + Math.floor(t * 1290));
  return (
    <div style={{ position: "absolute", top: 235, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: a }}>
      <div style={{ ...pill("#fff", "#111"), fontSize: 62, fontVariantNumeric: "tabular-nums" }}>{n.toLocaleString("en-US")}</div>
    </div>
  );
};
const You: React.FC<{ t: number }> = ({ t }) => {
  const a = fade(t, YOU, KM + 0.1, 0.1);
  if (a <= 0) return null;
  const y = 14 * Math.abs(Math.sin(t * 6));
  return (
    <div style={{ position: "absolute", top: 380 - y, left: 330, opacity: a, display: "flex", flexDirection: "column", alignItems: "center", width: 220 }}>
      <div style={{ ...pill("#ff3b3b", "#fff"), fontSize: 66 }}>YOU</div>
      <div style={{ width: 0, height: 0, borderLeft: "26px solid transparent", borderRight: "26px solid transparent", borderTop: "34px solid #ff3b3b" }} />
    </div>
  );
};
/** a real measurement drawn across the real 1,000 m */
const Kilometre: React.FC<{ t: number }> = ({ t }) => {
  const a = fade(t, WIDE + 0.1, DROP);
  if (a <= 0) return null;
  const l = project([-500, 455, 0], KMC, 1080, 1920);
  const r = project([500, 455, 0], KMC, 1080, 1920);
  const k = smooth(clamp01((t - WIDE - 0.1) / 0.35));
  const y = 330;
  const mid = (l.x + r.x) / 2;
  const h = ((r.x - l.x) / 2) * k;
  const tw = project([640, 850, 120], KMC, 1080, 1920);
  return (
    <AbsoluteFill style={{ opacity: a }}>
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        {[[16, "#000"], [8, "#fff"]].map(([w, c]) => (
          <path key={c} d={`M${mid - h} ${y - 28}V${y + 28}M${mid - h} ${y}H${mid + h}M${mid + h} ${y - 28}V${y + 28}`} stroke={c as string} strokeWidth={w} fill="none" strokeLinecap="round" />
        ))}
      </svg>
      <div style={{ position: "absolute", top: y - 105, left: mid - 200, width: 400, display: "flex", justifyContent: "center" }}>
        <div style={{ ...pill("#ffd23f", "#111"), fontSize: 60 }}>1 KM</div>
      </div>
      <div style={{ position: "absolute", top: tw.y - 120, right: 14, opacity: clamp01((t - WIDE - 0.35) / 0.15), textAlign: "center" }}>
        <div style={{ ...pill("#fff", "#111"), fontSize: 30, padding: "6px 14px", border: "4px solid #000", lineHeight: 1.1 }}>
          TALLEST
          <br />
          BUILDING
        </div>
      </div>
    </AbsoluteFill>
  );
};
const Guess: React.FC<{ t: number }> = ({ t }) => {
  const a = fade(t, GUESS + 0.15, HIT + 0.05, 0.12);
  if (a <= 0) return null;
  return (
    <div style={{ position: "absolute", top: 240, left: 0, right: 0, display: "flex", justifyContent: "center", gap: 18, opacity: a }}>
      {["1 METRE", "10 CM", "1 MM"].map((x, i) => {
        const k = smooth(clamp01((t - GUESS - 0.15 - i * 0.2) / 0.14));
        return (
          <div key={x} style={{ ...pill(["#ff5a4e", "#ffd23f", "#4fd1ff"][i], "#111"), fontSize: 52, transform: `scale(${k})` }}>
            {x}
          </div>
        );
      })}
    </div>
  );
};
const Dot: React.FC<{ t: number }> = ({ t }) => {
  const a = fade(t, SPACE + 0.25, LOOP - 0.05);
  if (a <= 0) return null;
  const p = project([0, 0.35, 6.02], spaceCam(t), 1080, 1920);
  return (
    <AbsoluteFill style={{ opacity: a }}>
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        <circle cx={p.x} cy={p.y} r={44 + 6 * Math.sin(t * 9)} fill="none" stroke="#fff" strokeWidth={7} />
        <path d={`M${p.x} ${p.y - 52}V${p.y - 190}`} stroke="#fff" strokeWidth={7} />
      </svg>
      <div style={{ position: "absolute", left: p.x - 300, width: 600, top: p.y - 280, display: "flex", justifyContent: "center" }}>
        <div style={{ ...pill("#fff", "#111"), fontSize: 56 }}>EVERYONE</div>
      </div>
    </AbsoluteFill>
  );
};

export const CrowdOverlay: React.FC<{ t: number }> = ({ t }) => {
  const white = Math.max(1 - Math.abs(t - LOOP - 0.1) / 0.17, 1 - Math.abs(t - SPACE) / 0.16, 0);
  return (
    <AbsoluteFill>
      <Counter t={t >= LOOP + 0.1 ? t - DUR : t} />
      <You t={t} />
      <Kilometre t={t} />
      <Guess t={t} />
      <BigStat t={t} from={THIS + 0.35} to={HAIR - 0.1} label="SEA LEVEL RISE" value="0.0014 mm" color="#6ff2ff" top={270} size={150} />
      <BigStat t={t} from={HAIR + 0.55} to={HAIR + 1.75} label="A HUMAN HAIR" value="0.07 mm" color="#ffb27a" top={270} size={150} />
      <Dot t={t} />
      <VoCaptions t={Math.max(t, 0.12)} vo={VO} top={1290} accent="#ffd23f" />
      <CutFlash t={t} cuts={[...CUTS, HIT]} amt={0.25} />
      <AbsoluteFill style={{ background: "#fff", opacity: smooth(clamp01(white * 1.4)) }} />
    </AbsoluteFill>
  );
};
