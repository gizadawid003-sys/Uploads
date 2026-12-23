/* The picture itself blinks: two peel-coloured eyelids with lashes close over the screen. k = 0 open, 1 shut. */
import { AbsoluteFill } from "remotion";
import { clamp01 } from ".";
export const lidAt = (t: number, list: [number, number][], shut = 0.075, open = 0.13) => Math.max(0, ...list.map(([m, held]) => (t < m - held / 2 ? clamp01(1 - (m - held / 2 - t) / shut) : t < m + held / 2 ? 1 : 1 - clamp01((t - m - held / 2) / open))));
export const Lids: React.FC<{ k: number }> = ({ k }) => {
  if (k <= 0.001) return null;
  const e = k * k * (3 - 2 * k);
  const y = -260 + 1400 * e, y2 = 2100 - 1010 * e;
  const lash = (x: number) => y + 230 * (1 - ((x - 540) / 620) ** 2);
  return (
    <AbsoluteFill>
      <svg width="1080" height="1920" viewBox="0 0 1080 1920">
        <defs><linearGradient id="lidg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ff8a1f" /><stop offset="0.75" stopColor="#ef6a08" /><stop offset="1" stopColor="#b94a04" /></linearGradient><linearGradient id="lidh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#c65206" /><stop offset="0.5" stopColor="#ef6a08" /></linearGradient></defs>
        <path d={`M-40 1960 V${y2} Q540 ${y2 + 170} 1120 ${y2} V1960 Z`} fill="url(#lidh)" />
        <path d={`M-40 -40 V${y} Q540 ${y + 460} 1120 ${y} V-40 Z`} fill="url(#lidg)" />
        <path d={`M-40 ${y} Q540 ${y + 460} 1120 ${y}`} stroke="#2a1006" strokeWidth="26" fill="none" />
        {Array.from({ length: 13 }).map((_, i) => { const x = 60 + i * 80, yy = lash(x); return <path key={i} d={`M${x} ${yy} q${(x - 540) * 0.05} 70 ${(x - 540) * 0.16} 118`} stroke="#2a1006" strokeWidth="17" strokeLinecap="round" fill="none" />; })}
      </svg>
    </AbsoluteFill>
  );
};
