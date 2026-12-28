/* V2 format kit: voiceover-driven captions, one big stat, hook title.
 * vo.json comes from scripts/v2voice.py (word timings estimated from the TTS audio). */
import React from "react";
import { AbsoluteFill, Audio, staticFile } from "remotion";
import { SANS, clamp01, smooth } from ".";

export type VoWord = { w: string; s: number; e: number };
export type VoLine = { id: string; text: string; start: number; end: number; words: VoWord[] };
export type VoTrack = { dur: number; lines: VoLine[] };

export const lineAt = (vo: VoTrack, id: string) => {
  const l = vo.lines.find((x) => x.id === id);
  if (!l) throw new Error(`no VO line ${id}`);
  return l;
};
/** time of the first word in line `id` matching `re` */
export const wordAt = (vo: VoTrack, id: string, re: RegExp) => {
  const w = lineAt(vo, id).words.find((x) => re.test(x.w));
  if (!w) throw new Error(`no word ${re} in ${id}`);
  return w.s;
};

const WEAK = /^(a|an|the|with|and|but|or|of|to|in|on|for|so|by|your|its|is|it|as|you)$/i;
type Chunk = { words: VoWord[]; from: number; to: number };
const chunkCache = new WeakMap<VoTrack, Chunk[]>();
export const chunks = (vo: VoTrack): Chunk[] => {
  const hit = chunkCache.get(vo);
  if (hit) return hit;
  const out: Chunk[] = [];
  for (const l of vo.lines) {
    let cur: VoWord[] = [];
    const flush = () => {
      if (cur.length) out.push({ words: cur, from: cur[0].s - 0.04, to: l.end + 0.2 });
      cur = [];
    };
    l.words.forEach((w, i) => {
      cur.push(w);
      const next = l.words[i + 1];
      const chars = cur.reduce((n, x) => n + x.w.length + 1, 0);
      if (cur.length >= 3 || /[.,?!;:]$/.test(w.w) || !next || next.s - w.e > 0.22 || chars + (next?.w.length ?? 0) > 16) flush();
    });
  }
  // never strand a small word at the end of a caption ("DAY ELEVEN WITH"): carry it to the next one
  for (let i = 0; i < out.length - 1; i++) {
    const c = out[i].words;
    const n = out[i + 1].words;
    if (c.length > 1 && n.length < 4 && WEAK.test(c[c.length - 1].w)) {
      n.unshift(c.pop()!);
      out[i + 1].from = n[0].s - 0.04;
    }
  }
  for (let i = 0; i < out.length - 1; i++) out[i].to = Math.min(out[i].to, out[i + 1].from);
  chunkCache.set(vo, out);
  return out;
};

const STROKE = "0 0 2px #000, 0 6px 0 rgba(0,0,0,0.55), 0 10px 24px rgba(0,0,0,0.45)";
/** Big 1-3 word captions synced to the voice; the word being spoken is highlighted. */
export const VoCaptions: React.FC<{ t: number; vo: VoTrack; accent?: string; top?: number; hide?: (t: number) => boolean }> = ({ t, vo, accent = "#ffd23f", top = 1180, hide }) => {
  if (hide?.(t)) return null;
  const c = chunks(vo).find((x) => t >= x.from && t < x.to);
  if (!c) return null;
  const k = clamp01((t - c.from) / 0.1);
  const sc = 0.78 + 0.22 * smooth(k) + 0.05 * Math.sin(Math.PI * k);
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", top, left: 60, right: 60, display: "flex", justifyContent: "center", flexWrap: "wrap", gap: "0 44px", transform: `scale(${sc})`, transformOrigin: "50% 50%" }}>
        {c.words.map((w, i) => {
          const on = t >= w.s - 0.03 && (t < w.e || i === c.words.length - 1);
          const num = /\d/.test(w.w);
          const clean = w.w.replace(/[,.;:]+$/, "");
          return (
            <span
              key={i}
              style={{
                fontFamily: SANS,
                fontWeight: 800,
                fontSize: num ? 124 : 108,
                lineHeight: 1.05,
                letterSpacing: -1,
                textTransform: "uppercase",
                color: on || num ? accent : "#ffffff",
                WebkitTextStroke: "9px #000",
                paintOrder: "stroke fill",
                textShadow: STROKE,
                transform: on ? "translateY(-4px) scale(1.06)" : "none",
                display: "inline-block",
              }}
            >
              {clean}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

/** The single on-screen number. value is a function of t so it can count. */
export const BigStat: React.FC<{ t: number; from: number; to: number; label: string; value: string; color?: string; top?: number; size?: number }> = ({ t, from, to, label, value, color = "#ffffff", top = 250, size = 150 }) => {
  if (t < from || t >= to) return null;
  const a = smooth(clamp01((t - from) / 0.18)) * (1 - smooth(clamp01((t - (to - 0.15)) / 0.15)));
  return (
    <div style={{ position: "absolute", top, left: 0, right: 0, textAlign: "center", opacity: a, transform: `translateY(${(1 - a) * -30}px) scale(${0.9 + 0.1 * a})` }}>
      <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 54, letterSpacing: 3, color: "#fff", WebkitTextStroke: "10px #000", paintOrder: "stroke fill" }}>{label}</div>
      <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: size, lineHeight: 1.0, color, WebkitTextStroke: "8px #000", paintOrder: "stroke fill", textShadow: STROKE, fontVariantNumeric: "tabular-nums" }}>{value}</div>
    </div>
  );
};

/** Hook text for the first seconds: white box, black text — the premise in words. */
export const HookTitle: React.FC<{ t: number; text: string; to: number; top?: number }> = ({ t, text, to, top = 200 }) => {
  if (t >= to) return null;
  const a = 1 - smooth(clamp01((t - (to - 0.2)) / 0.2));
  return (
    <div style={{ position: "absolute", top, left: 70, right: 70, display: "flex", justifyContent: "center", opacity: a }}>
      <div style={{ background: "#fff", color: "#111", fontFamily: SANS, fontWeight: 800, fontSize: 64, lineHeight: 1.12, textAlign: "center", padding: "18px 30px", borderRadius: 18, boxShadow: "0 10px 30px rgba(0,0,0,0.35)" }}>{text}</div>
    </div>
  );
};

export const Voice: React.FC<{ src: string; vol?: number }> = ({ src, vol = 1 }) => <Audio src={staticFile(src)} volume={vol} />;

/** quick white flash on hard cuts (sells the edit) */
export const CutFlash: React.FC<{ t: number; cuts: number[]; amt?: number }> = ({ t, cuts, amt = 0.35 }) => {
  const d = cuts.map((c) => t - c).filter((x) => x >= 0 && x < 0.12)[0];
  if (d === undefined) return null;
  return <AbsoluteFill style={{ background: "#fff", opacity: amt * (1 - d / 0.12) }} />;
};

/** The like moment (PLAYBOOK v3): a big heart pops and pulses with a reason to tap it,
 *  while little hearts float up from the story beat it belongs to (x0, y0 in px). */
export const LikePrompt: React.FC<{ t: number; from: number; to: number; text: string; x0?: number; y0?: number; top?: number }> = ({ t, from, to, text, x0 = 540, y0 = 900, top = 330 }) => {
  if (t < from || t >= to) return null;
  const a = t - from;
  const out = 1 - smooth(clamp01((t - (to - 0.2)) / 0.2));
  const pop = a < 0.25 ? 0.4 + 0.9 * Math.sin((a / 0.25) * Math.PI * 0.75) : 1 + 0.08 * Math.sin(a * 9);
  const hearts = Array.from({ length: 14 }).map((_, i) => {
    const life = (a * 0.7 + i / 14) % 1;
    const born = a * 0.7 + i / 14 >= 1 || i / 14 <= a * 0.7;
    return { i, life, born, x: x0 + Math.sin(i * 2.4 + life * 5) * (40 + 60 * life), y: y0 - life * 520, s: 0.6 + 0.5 * ((i * 37) % 10) / 10 };
  });
  return (
    <AbsoluteFill style={{ pointerEvents: "none", opacity: out }}>
      {hearts.map((h) =>
        h.born ? (
          <div key={h.i} style={{ position: "absolute", left: h.x, top: h.y, transform: `translate(-50%,-50%) scale(${h.s})`, opacity: 1 - h.life, fontSize: 80, color: "#ff2d55", textShadow: "0 0 18px rgba(255,45,85,0.7)" }}>
            ♥
          </div>
        ) : null,
      )}
      <div style={{ position: "absolute", top, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", transform: `scale(${pop})` }}>
        <div style={{ fontSize: 210, lineHeight: 1, color: "#ff2d55", WebkitTextStroke: "8px #000", paintOrder: "stroke fill", filter: "drop-shadow(0 0 30px rgba(255,45,85,0.8))" }}>♥</div>
        <div style={{ marginTop: 6, background: "#fff", color: "#111", fontFamily: SANS, fontWeight: 900, fontSize: 56, padding: "10px 28px", borderRadius: 16, border: "5px solid #000", textAlign: "center", whiteSpace: "pre" }}>{text}</div>
      </div>
    </AbsoluteFill>
  );
};
