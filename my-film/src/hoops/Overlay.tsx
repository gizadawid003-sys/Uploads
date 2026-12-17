import { AbsoluteFill } from "remotion";
import { SANS, SERIF, clamp01, smooth } from "../kit";
import { BigStat, CutFlash, HookTitle, LikePrompt, VoCaptions, wordAt } from "../kit/v2";
import { BUZZ, CUTS, DUR, FORTY, INFINITE, REL, S_ANGLE, S_DIST, S_HOW, S_IQ, S_MATE, S_NOTIN, S_REL, S_SLOW, S_SPEED, S_SPIN, STOPS, SWISH, VO, WRONG, shotClock } from "./timeline";

const STROKE = "0 4px 0 #000, 0 0 24px rgba(0,0,0,0.6)";
const COUNTS = wordAt(VO, "buzzer", /^Still/);
const CLIPS = wordAt(VO, "spin", /^clips/);

/** TV scorebug with the shot clock: frozen while he thinks, red and flashing at 0.0 */
const Scorebug: React.FC<{ t: number }> = ({ t }) => {
  const won = t >= SWISH + 0.08;
  const pop = won ? 1 + 0.35 * Math.max(0, 1 - (t - SWISH - 0.08) / 0.35) : 1;
  const clock = shotClock(t);
  const dead = clock <= 0;
  const frozen = t >= S_SLOW + 0.4 && t < S_REL;
  const clockCol = dead ? (Math.floor(t * 6) % 2 ? "#ff3b3b" : "#ffffff") : frozen ? "#7fe0ff" : "#ffd23f";
  const box = (bg: string, w: number): React.CSSProperties => ({ background: bg, height: 96, minWidth: w, display: "flex", alignItems: "center", justifyContent: "center", padding: "0 18px" });
  const txt: React.CSSProperties = { fontFamily: SANS, fontWeight: 900, fontSize: 54, color: "#fff", fontVariantNumeric: "tabular-nums" };
  return (
    <div style={{ position: "absolute", top: 96, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
      <div style={{ display: "flex", borderRadius: 14, overflow: "hidden", border: "4px solid #000", boxShadow: "0 8px 24px rgba(0,0,0,0.5)" }}>
        <div style={box("#15161b", 210)}>
          <span style={{ ...txt, fontSize: 40, opacity: 0.9, marginRight: 14, color: "#ffc93c" }}>PIP</span>
          <span style={{ ...txt, display: "inline-block", transform: `scale(${pop})`, color: won ? "#ffd23f" : "#fff" }}>{won ? 101 : 98}</span>
        </div>
        <div style={box("#1d4ed8", 210)}>
          <span style={txt}>100</span>
          <span style={{ ...txt, fontSize: 40, opacity: 0.9, marginLeft: 14 }}>LEM</span>
        </div>
        <div style={box("#0d0f14", 200)}>
          <span style={{ ...txt, fontSize: won ? 42 : 60, color: won ? "#ffd23f" : clockCol }}>{won ? "FINAL" : clock.toFixed(1)}</span>
        </div>
      </div>
    </div>
  );
};

/** a glowing formula, handwritten in a beat */
const Formula: React.FC<{ t: number; from: number; to: number; label: string; children: React.ReactNode; top?: number }> = ({ t, from, to, label, children, top = 300 }) => {
  if (t < from || t >= to) return null;
  const a = smooth(clamp01((t - from) / 0.2)) * (1 - smooth(clamp01((t - (to - 0.15)) / 0.15)));
  const wipe = clamp01((t - from) / 0.45);
  return (
    <div style={{ position: "absolute", top, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", opacity: a }}>
      <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 34, letterSpacing: 6, color: "#7fe0ff", textShadow: STROKE }}>{label}</div>
      <div
        style={{
          marginTop: 8,
          fontFamily: SERIF,
          fontStyle: "italic",
          fontSize: 74,
          color: "#e8fbff",
          padding: "14px 30px",
          borderRadius: 18,
          background: "rgba(4,20,36,0.72)",
          border: "3px solid rgba(98,231,255,0.85)",
          boxShadow: "0 0 34px rgba(98,231,255,0.55), inset 0 0 20px rgba(98,231,255,0.25)",
          textShadow: "0 0 16px rgba(98,231,255,0.9)",
          clipPath: `inset(0 ${(1 - wipe) * 100}% 0 0)`,
          whiteSpace: "nowrap",
        }}
      >
        {children}
      </div>
    </div>
  );
};
const Frac: React.FC<{ n: React.ReactNode; d: React.ReactNode }> = ({ n, d }) => (
  <span style={{ display: "inline-flex", flexDirection: "column", alignItems: "center", verticalAlign: "middle", fontSize: 58, lineHeight: 1.05, margin: "0 8px" }}>
    <span style={{ borderBottom: "4px solid #e8fbff", padding: "0 6px" }}>{n}</span>
    <span>{d}</span>
  </span>
);

/** stopped time: cold tint and scan lines while his brain runs */
const Think: React.FC<{ t: number }> = ({ t }) => {
  const a = smooth(clamp01((t - S_SLOW - 0.2) / 0.4)) * (1 - smooth(clamp01((t - S_REL + 0.25) / 0.25)));
  if (a <= 0) return null;
  return (
    <AbsoluteFill style={{ background: `rgba(40,140,220,${0.14 * a})`, backdropFilter: `saturate(${1 - 0.5 * a})` }}>
      <AbsoluteFill style={{ opacity: 0.12 * a, background: "repeating-linear-gradient(0deg, rgba(160,235,255,0.6) 0 2px, transparent 2px 7px)" }} />
    </AbsoluteFill>
  );
};

/** the buzzer: a red pulse round the edge */
const Buzzer: React.FC<{ t: number }> = ({ t }) => {
  const a = t >= BUZZ ? Math.max(0, 1 - (t - BUZZ) / 0.9) : 0;
  if (a <= 0) return null;
  return <AbsoluteFill style={{ boxShadow: `inset 0 0 ${160 * a}px ${40 * a}px rgba(255,30,30,${0.85 * a})` }} />;
};

export const HoopsOverlay: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill>
    <Think t={t} />
    <Buzzer t={t} />
    <Scorebug t={t} />
    <HookTitle t={t} text="What if a baller had INFINITE IQ?" to={INFINITE - 0.05} top={250} />
    <BigStat t={t} from={INFINITE} to={S_MATE} label="IQ" value="∞" color="#62e7ff" top={270} size={190} />
    <Formula t={t} from={STOPS - 0.6} to={S_DIST} label="PROJECTILE MOTION">
      y = x tanθ − <Frac n={<>g x²</>} d={<>2v² cos²θ</>} />
    </Formula>
    <BigStat t={t} from={S_DIST + 0.6} to={S_ANGLE} label="TO THE RIM" value="25 m" color="#62e7ff" top={300} />
    <Formula t={t} from={S_ANGLE + 0.1} to={WRONG - 0.05} label="EVERYONE SAYS">
      θ = 45°
    </Formula>
    <Formula t={t} from={WRONG - 0.05} to={S_SPEED} label="AIR DRAG CHANGES IT" top={300}>
      F = ½ρC<sub>d</sub>Av²
    </Formula>
    <BigStat t={t} from={FORTY - 0.2} to={S_SPEED} label="BEST ANGLE" value="40°" color="#3dff7a" top={1450} size={140} />
    <BigStat t={t} from={S_SPEED + 0.1} to={S_SPIN} label="LAUNCH SPEED · 68 km/h" value="19 m/s" color="#ffd23f" top={300} />
    <Formula t={t} from={S_SPIN + 0.1} to={CLIPS - 0.1} label="BACKSPIN · MAGNUS LIFT">
      3 spins / sec
    </Formula>
    <BigStat t={t} from={CLIPS - 0.1} to={S_REL} label="CLIPS THE RIM?" value="DROPS IN" color="#3dff7a" top={300} size={130} />
    <BigStat t={t} from={COUNTS - 0.1} to={S_NOTIN} label="RELEASED BEFORE THE BUZZER" value="COUNTS ✓" color="#3dff7a" top={300} size={130} />
    <LikePrompt t={t} from={S_HOW + 0.35} to={DUR} text={"TAP ♥ TO GIVE\nLEMON 1 IQ POINT"} x0={540} y0={1750} top={215} />
    <VoCaptions t={t} vo={VO} top={1250} accent="#62e7ff" hide={(x) => x >= REL - 0.1 && x < REL + 0.5} />
    <CutFlash t={t} cuts={[...CUTS, 0.96, WRONG - 0.05]} amt={0.22} />
  </AbsoluteFill>
);
export { DUR, S_IQ };
