import { AbsoluteFill, interpolate, useVideoConfig } from "remotion";
import { Bubbles, CLAMP, Captions, EndCard, Flash, MONO, SANS, SOFT, Shade, Vhs, project, smooth, win } from "../kit";
import { ageAt, camAt, worldAt } from "./scene";
import { CAPTIONS, CUTS, END_AT, LINES, LOOP_AT, SCRUB_FROM, SCRUB_TO, STAMPS, STUCK_TO, battery, inRewind, rewindCount, sceneClock } from "./timeline";

const ACCENT = "#ff5a6e";
const CYAN = "#5ff2ff";

const Hud: React.FC<{ t: number }> = ({ t }) => {
  if (t < 1.45 || t >= END_AT) return null;
  const scrub = t >= SCRUB_FROM;
  const n = rewindCount(t);
  const b = battery(t);
  const pop = interpolate(t - 1.45, [0, 0.12, 0.25], [1.4, 0.95, 1], CLAMP);
  const lowBlink = b <= 5 && Math.floor(t * 4) % 2 === 0;
  const err = scrub && Math.floor(t * 12) % 2 === 0;
  return (
    <div style={{ position: "absolute", top: 205, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
      <div style={{ transform: `scale(${pop})`, display: "flex", gap: 26, alignItems: "center", fontFamily: MONO, fontWeight: 800, fontSize: 38, color: "white", padding: "12px 30px", borderRadius: 18, background: "rgba(8,10,18,0.62)", border: `3px solid ${scrub ? ACCENT : CYAN}`, boxShadow: `0 0 24px ${scrub ? ACCENT : CYAN}55`, textShadow: SOFT }}>
        <span style={{ color: ACCENT }}>◀◀</span>
        <span>
          REWINDS <span style={{ color: CYAN }}>{scrub ? (err ? "ERR" : "∞") : String(n).padStart(3, "0")}</span>
        </span>
        <span style={{ opacity: lowBlink ? 0.35 : 1, color: b <= 5 ? ACCENT : "white" }}>🔋{b}%</span>
      </div>
    </div>
  );
};

const RewindFx: React.FC<{ t: number }> = ({ t }) => {
  if (!inRewind(t)) return null;
  const s = 1 + 0.08 * Math.sin(t * 40);
  return (
    <AbsoluteFill>
      <Vhs label="◀◀ -10s" />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
        <div style={{ fontSize: 260, color: "white", opacity: 0.85, transform: `scale(${s})`, textShadow: "6px 0 #ff2a6a, -6px 0 #2affea", fontFamily: SANS, fontWeight: 800 }}>◀◀</div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

const Score: React.FC<{ t: number }> = ({ t }) => {
  if (t < 13.3 || t >= 21) return null;
  const streak = [1, 3, 7, 15, 31, 47];
  const i = [14.8, 15.48, 16.16, 16.84, 17.52].filter((m) => t >= m + 0.1).length;
  const n = streak[i];
  const o = smooth(win(t, 13.3, 13.5)) * (1 - smooth(win(t, 20.7, 21)));
  return (
    <div style={{ position: "absolute", top: 300, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: o }}>
      <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 44, letterSpacing: "0.08em", color: "white", textShadow: SOFT, background: "rgba(0,0,0,0.35)", padding: "6px 26px", borderRadius: 14 }}>
        PIP <span style={{ color: "#ffb347", fontSize: 60 }}>{n}</span> – <span style={{ color: "#ffe066", fontSize: 60 }}>0</span> LEMON
      </div>
    </div>
  );
};

const Stamp: React.FC<{ t: number }> = ({ t }) => {
  const s = STAMPS.find((x) => t >= x.a && t < x.b);
  if (!s) return null;
  const l = t - (s.b - 0.25);
  if (l < 0) return null;
  const k = interpolate(l, [0, 0.07], [2.2, 1], CLAMP);
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      <div style={{ transform: `rotate(-12deg) scale(${k})`, border: `10px solid ${ACCENT}`, color: ACCENT, fontFamily: SANS, fontWeight: 800, fontSize: 70, padding: "10px 30px", borderRadius: 16, background: "rgba(255,255,255,0.12)", textAlign: "center", lineHeight: 1.0 }}>
        <div style={{ fontSize: 34, letterSpacing: "0.3em" }}>REWOUND</div>
        {s.text}
      </div>
    </AbsoluteFill>
  );
};

const AgeTag: React.FC<{ t: number }> = ({ t }) => {
  if (t < 37.85 || t >= SCRUB_FROM) return null;
  const c = sceneClock(t);
  const extra = Math.round(interpolate(t, [37.85, 39], [530, 9990], CLAMP));
  const hh = Math.floor(extra / 3600);
  const mm = Math.floor((extra % 3600) / 60);
  const o = smooth(win(t, 37.9, 38.1)) * (ageAt(c) > 0 ? 1 : 0);
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 1240, opacity: o, fontFamily: SANS, fontWeight: 800, color: "white", textAlign: "center", textShadow: SOFT }}>
      <div style={{ fontSize: 26, letterSpacing: "0.2em", opacity: 0.85 }}>EXTRA TIME LIVED</div>
      <div style={{ fontSize: 64, color: ACCENT }}>+{hh}h {String(mm).padStart(2, "0")}m</div>
    </div>
  );
};

const Scrub: React.FC<{ t: number }> = ({ t }) => {
  if (t < SCRUB_FROM || t >= STUCK_TO) return null;
  const stuck = t >= SCRUB_TO;
  const c = sceneClock(t);
  const ss = Math.floor(c);
  const speed = Math.round(Math.pow(2, 2 + 4 * smooth(win(t, SCRUB_FROM, SCRUB_FROM + 2.5))));
  const shakeX = Math.sin(t * 61) * 6;
  return (
    <AbsoluteFill>
      <Vhs strength={stuck ? 1 : 0.9} />
      {!stuck && (
        <>
          <div style={{ position: "absolute", top: 330, left: 0, right: 0, textAlign: "center", fontFamily: MONO, fontWeight: 800, fontSize: 150, color: "white", textShadow: "5px 0 #ff2a6a, -5px 0 #2affea", transform: `translateX(${shakeX}px)` }}>
            0:{String(ss).padStart(2, "0")}
          </div>
          <div style={{ position: "absolute", top: 500, left: 0, right: 0, textAlign: "center", fontFamily: SANS, fontWeight: 800, fontSize: 54, letterSpacing: "0.12em", color: ACCENT, textShadow: SOFT }}>◀◀◀ ×{speed} · CAN'T STOP</div>
        </>
      )}
      {stuck && (
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", background: "rgba(0,0,0,0.25)" }}>
          <div style={{ fontFamily: MONO, fontWeight: 800, fontSize: 150, color: ACCENT, textShadow: "5px 0 #2affea", transform: `translateX(${shakeX}px)` }}>STUCK</div>
          <div style={{ fontFamily: MONO, fontWeight: 800, fontSize: 64, color: "white", marginTop: 10 }}>▮▮ 0:00</div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

const TINT = { pip: "#ff7a1a", lemon: "#d9a800", loop: "#7a4a2a" };
export const RewindOverlay: React.FC<{ t: number }> = ({ t }) => {
  const { width, height } = useVideoConfig();
  const looping = t >= LOOP_AT;
  const tt = looping ? 0 : t;
  const quiet = inRewind(t) || (t >= SCRUB_FROM && t < STUCK_TO);
  const anchor = (tq: number, who: string) => {
    const h = worldAt(sceneClock(tq), tq).heads[who];
    if (!h) return null;
    return project(h, camAt(tq), width, height);
  };
  return (
    <AbsoluteFill>
      <Shade />
      {!quiet && !looping && <Bubbles t={t} lines={LINES} anchor={anchor} tint={TINT} ghost={(w) => w === "loop"} />}
      <Score t={t} />
      <AgeTag t={t} />
      <Stamp t={t} />
      <Hud t={t} />
      <RewindFx t={t} />
      <Scrub t={t} />
      {!quiet && <Captions t={tt} list={CAPTIONS} accent={ACCENT} />}
      {!looping && (
        <EndCard
          t={t}
          at={END_AT}
          kicker="DID YOU SPOT HIM AT 0:01? 👀"
          title={
            <>
              What would <span style={{ fontStyle: "italic", color: ACCENT }}>you</span> rewind?
            </>
          }
          cta="COMMENT ↓ · WATCH AGAIN ↺"
          accent={ACCENT}
        />
      )}
      {t >= LOOP_AT - 0.3 && t < LOOP_AT && <Vhs label="◀◀" />}
      <Flash t={t} cuts={CUTS} />
    </AbsoluteFill>
  );
};
