import { AbsoluteFill } from "remotion";
import { SANS, clamp01, smooth } from "../kit";
import { HookTitle, VoCaptions, VoLine } from "../kit/v2";
import { spring01 } from "../kit/motion";
import { VO, left } from "./timeline";
/* the whole premise is readable on frame 0; captions take over after it. Nothing is written over the quiet parts except the words themselves */
const NARR = new Set(["hook", "mill", "nan", "count", "four", "rain", "back"]);
const HIS = VO.lines.filter((l) => !NARR.has(l.id));
const cutLine = (l: VoLine, at: number[]): VoLine[] => [...at, l.words.length].map((e, i) => { const w = l.words.slice(i ? at[i - 1] : 0, e), n = l.words[e]; return { ...l, id: l.id + i, words: w, start: w[0].s, end: n ? Math.min(n.s, w[w.length - 1].e) : l.end }; });
const REST = { ...VO, lines: VO.lines.filter((l) => l.id !== "hook" && NARR.has(l.id)).flatMap((l) => (l.id === "back" ? cutLine(l, [2, 4, 6]) : [l])) };
/** what Pip says costs him something: his words are bigger, and burn in the colour of his number */
const tint = (n: number, love: boolean): [string, string, string] => (love ? ["#fff0b0", "#ffc531", "#ff8a12"] : n >= 7 ? ["#fff0a8", "#ffc531", "#ff8a12"] : n >= 4 ? ["#ffe08a", "#ff9d1f", "#ff5a0c"] : ["#ffc27a", "#ff5a24", "#e01212"]);
const His: React.FC<{ t: number; l: VoLine; until: number }> = ({ t, l, until }) => {
  const love = l.id === "love", [a, b, c] = tint(left(l.start + 0.1), love), size = love ? 118 : l.words.length > 1 ? 142 : 172, out = 1 - smooth(clamp01((t - until + 0.16) / 0.16));
  return (
    <div style={{ position: "absolute", top: 1376, left: 40, right: 40, display: "flex", justifyContent: "center", alignItems: "baseline", gap: "0 34px", opacity: out }}>
      {l.words.map((w, i) => { const q = t - w.s + 0.05; if (q < 0) return <span key={i} style={{ fontFamily: SANS, fontWeight: 800, fontSize: size, opacity: 0 }}>{w.w}</span>; const k = spring01(q + 0.03, 3.6, 0.5); return (
        <span key={i} style={{ position: "relative", display: "inline-block", fontFamily: SANS, fontWeight: 800, fontSize: size, lineHeight: 1.05, letterSpacing: -2, transform: `translateY(${(1 - k) * 46}px) scale(${0.55 + 0.45 * k}) rotate(${(i % 2 ? 1 : -1) * 2 * (1 - k) - 1}deg)`, filter: `drop-shadow(0 8px 0 rgba(40,8,0,0.6)) drop-shadow(0 0 26px ${b}88)` }}>
          <span style={{ position: "absolute", left: 0, top: 0, color: "#2a0d06", WebkitTextStroke: "20px #2a0d06", paintOrder: "stroke fill", strokeLinejoin: "round" }}>{w.w.replace(/[.,]$/, "")}</span>
          <span style={{ position: "relative", background: `linear-gradient(180deg, ${a} 8%, ${b} 48%, ${c} 92%)`, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }}>{w.w.replace(/[.,]$/, "")}</span>
        </span>); })}
    </div>
  );
};
export const WordsOverlay: React.FC<{ t: number }> = ({ t }) => {
  const i = HIS.findIndex((l, k) => t >= l.start - 0.05 && t < Math.min(l.end + 0.32, HIS[k + 1] ? HIS[k + 1].start - 0.05 : 99));
  return (
    <AbsoluteFill>
      <HookTitle t={t} text="Pip has 10 words left." to={2.95} top={188} />
      <VoCaptions t={t} vo={REST} top={1390} accent="#ffd23f" />
      {i >= 0 && <His t={t} l={HIS[i]} until={Math.min(HIS[i].end + 0.32, HIS[i + 1] ? HIS[i + 1].start - 0.05 : 99)} />}
    </AbsoluteFill>
  );
};
