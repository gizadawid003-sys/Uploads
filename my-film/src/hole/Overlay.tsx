import { AbsoluteFill, interpolate, spring } from "remotion";
import { Bubbles, CLAMP, Captions, EndCard, MONO, SANS, SOFT, bump, project, smooth, win, type V3 } from "../kit";
import { LEMON, pipCam, pipWorld, stretchAt, teleCam, teleFull, wideCam } from "./scene";
import {
  CAPTIONS, COUNT_AT, CRASH_AT, CROSS_AT, END_AT, FREEZE_AT, HORIZON_AT, LINES, MERGE_AT, NOODLE, PHOTON_AT, SING_AT, SPAG_AT, SPLIT_AT, TELE_AT, TRIP_END,
  fmtClock, isSplit, lemonAge, lemonClock, pipClock, redAt,
} from "./timeline";

const ORANGE = "#ffa43a";
const YELLOW = "#ffe14d";
const CYAN = "#7fe3ff";
const box: React.CSSProperties = { background: "rgba(6,8,18,0.72)", border: "2px solid rgba(255,255,255,0.16)", borderRadius: 22, boxShadow: "0 8px 30px rgba(0,0,0,0.45)" };

const Clock: React.FC<{ top: number; label: string; value: string; color: string; o: number; sub?: string; spinning?: boolean }> = ({ top, label, value, color, o, sub, spinning }) => (
  <div style={{ position: "absolute", top, left: 36, opacity: o, ...box, padding: "14px 24px 16px", minWidth: 300 }}>
    <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 24, letterSpacing: "0.16em", color: "rgba(255,255,255,0.78)" }}>{label}</div>
    <div style={{ fontFamily: MONO, fontWeight: 900, fontSize: 64, lineHeight: 1.05, color, textShadow: `0 0 18px ${color}88`, display: "flex", alignItems: "center", gap: 14 }}>
      {spinning && <span style={{ fontSize: 44 }}>⏩</span>}
      {value}
    </div>
    {sub && <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 22, letterSpacing: "0.1em", color: "rgba(255,255,255,0.7)", marginTop: 4 }}>{sub}</div>}
  </div>
);

const Tag: React.FC<{ top: number; left?: number; right?: number; o: number; color?: string; children: React.ReactNode; big?: boolean }> = ({ top, left, right, o, color = "white", children, big }) =>
  o <= 0.01 ? null : (
    <div style={{ position: "absolute", top, left, right, opacity: o, ...box, padding: big ? "14px 26px" : "10px 20px", fontFamily: SANS, fontWeight: 800, fontSize: big ? 34 : 26, letterSpacing: "0.12em", color, textShadow: SOFT }}>{children}</div>
  );

const Reticle: React.FC<{ cx: number; cy: number; r: number; o: number; red: number }> = ({ cx, cy, r, o, red }) => (
  <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, opacity: o }}>
    <circle cx={cx} cy={cy} r={r} fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth={2} />
    <circle cx={cx} cy={cy} r={r * 0.18} fill="none" stroke={red > 0.5 ? "rgba(255,90,70,0.8)" : "rgba(255,255,255,0.5)"} strokeWidth={2} strokeDasharray="10 8" />
    {[0, 90, 180, 270].map((a) => {
      const c = Math.cos((a * Math.PI) / 180);
      const s = Math.sin((a * Math.PI) / 180);
      return <line key={a} x1={cx + c * r * 0.82} y1={cy + s * r * 0.82} x2={cx + c * r * 1.06} y2={cy + s * r * 1.06} stroke="rgba(255,255,255,0.55)" strokeWidth={3} />;
    })}
  </svg>
);

const Crash: React.FC<{ t: number }> = ({ t }) => {
  const o = bump(t, CRASH_AT, TRIP_END - 0.2, 0.08, 0.15);
  if (o <= 0) return null;
  const pop = spring({ frame: (t - CRASH_AT) * 30, fps: 30, config: { damping: 12, stiffness: 260 } });
  const dup = Math.min(4, Math.floor((t - CRASH_AT) / 0.35));
  return (
    <>
      {Array.from({ length: dup + 1 }, (_, i) => (
        <div
          key={i}
          style={{ position: "absolute", left: 150 + i * 34, top: 1180 + i * 40, width: 700, opacity: o, transform: `scale(${0.85 + 0.15 * pop})`, background: "#d9d9d9", border: "3px solid #fff", boxShadow: "6px 6px 0 rgba(0,0,0,0.6)", fontFamily: SANS }}
        >
          <div style={{ background: "linear-gradient(90deg,#1b2a8f,#4f6ad8)", color: "white", fontWeight: 800, fontSize: 28, padding: "8px 14px", display: "flex", justifyContent: "space-between" }}>
            <span>physics.exe</span>
            <span>✕</span>
          </div>
          <div style={{ padding: "22px 24px", fontSize: 32, color: "#111", fontWeight: 700, display: "flex", gap: 18, alignItems: "center" }}>
            <span style={{ fontSize: 56 }}>⛔</span>
            <span>Physics has stopped responding.</span>
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 16, padding: "0 24px 20px" }}>
            {["Wait", "End task"].map((b) => (
              <div key={b} style={{ border: "2px solid #444", padding: "6px 22px", fontSize: 26, fontWeight: 700, color: "#111", background: "#eee" }}>{b}</div>
            ))}
          </div>
        </div>
      ))}
    </>
  );
};

const Noodle: React.FC<{ t: number; x: number; y: number }> = ({ t, x, y }) => {
  const o = bump(t, NOODLE.a, NOODLE.b, 0.12, 0.2);
  if (o <= 0) return null;
  const sy = 1 + 1.6 * smooth(win(t, NOODLE.a, NOODLE.b - 0.4));
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%, -100%)`, opacity: o }}>
      <div style={{ background: "white", borderRadius: 34, padding: "18px 30px", borderBottom: `6px solid ${ORANGE}`, boxShadow: "0 8px 30px rgba(0,0,0,0.35)" }}>
        <div style={{ fontFamily: SANS, fontWeight: 900, fontSize: 52, color: "#14161d", transform: `scaleY(${sy}) scaleX(${1 / Math.sqrt(sy)})`, transformOrigin: "50% 100%", whiteSpace: "nowrap", lineHeight: 1 }}>{NOODLE.text}</div>
      </div>
    </div>
  );
};

export const HoleOverlay: React.FC<{ t: number }> = ({ t: tt }) => {
  const t = tt;
  const split = isSplit(t);
  const red = redAt(t);
  const so = interpolate(t, [SPLIT_AT, SPLIT_AT + 0.35, MERGE_AT - 0.3, MERGE_AT], [0, 1, 1, 0], CLAMP);
  const lc = lemonClock(t);
  const pc = pipClock(t);
  const forever = t >= 41.5;
  // bubble anchors
  const anchor = (tq: number, who: string) => {
    if (who === "pip") {
      const p = pipWorld(tq);
      const q = project([p[0], p[1] + 0.75, p[2]], wideCam(tq), 1080, 1920);
      return { x: q.x, y: q.y };
    }
    if (who === "pipB") {
      const s = tq >= SPAG_AT ? stretchAt(tq) : 1;
      const head: V3 = [0, 0.82 + 0.78 * s, 0];
      const q = project(head, pipCam(tq), 1080, 960);
      return { x: q.x, y: Math.max(1290, q.y + 960) };
    }
    if (who === "lemon") return { x: 1080 - 36 - 150, y: 560 };
    if (who === "lemonW") {
      const q = project([LEMON[0], LEMON[1] + 1.25, LEMON[2]], wideCam(tq), 1080, 1920);
      return { x: q.x, y: q.y };
    }
    return null;
  };
  const tele = split || (t >= TELE_AT && t < COUNT_AT);
  const zoom = Math.round(34 / (split ? teleCam(t).fov : teleFull(t).fov));
  const noodle = project([0, 0.82 + 0.78 * stretchAt(t), 0], pipCam(t), 1080, 960);
  return (
    <AbsoluteFill>
      {/* the split */}
      {split && (
        <>
          <div style={{ position: "absolute", left: 0, right: 0, top: 957, height: 6, opacity: so, background: "linear-gradient(90deg, rgba(255,225,77,0), #ffe14d 20%, #fff 50%, #ffa43a 80%, rgba(255,164,58,0))", boxShadow: "0 0 24px rgba(255,200,120,0.8)" }} />
          <Reticle cx={540} cy={480} r={300} o={so * (t < MERGE_AT ? 0.9 : 0)} red={red} />
          <Clock top={150} label="🍋 LEMON'S CLOCK" value={forever ? "∞" : fmtClock(lc)} color={YELLOW} o={so} spinning={t > 9 && !forever} sub={t > FREEZE_AT ? (forever ? "STILL WAITING" : "WAITING…") : "OUTSIDE"} />
          <Tag top={168} right={36} o={so} color="rgba(255,255,255,0.9)">
            🔭 ZOOM ×{zoom.toLocaleString("en-US")}
          </Tag>
          {red > 0.05 && (
            <Tag top={250} right={36} o={so * Math.min(1, red * 3)} color="#ff7a66">
              REDSHIFT {"▮".repeat(1 + Math.round(red * 5))}
            </Tag>
          )}
          <Tag top={330} right={36} o={so * smooth(win(t, FREEZE_AT, FREEZE_AT + 0.4))} color="#ff7a66">
            ❄ FROZEN
          </Tag>
          {/* Lemon face-cam */}
          <div style={{ position: "absolute", right: 36, top: 560, width: 300, height: 300, borderRadius: "50%", border: `5px solid ${YELLOW}`, boxShadow: "0 0 30px rgba(255,225,77,0.45)", opacity: so }} />
          <div style={{ position: "absolute", right: 36, top: 822, width: 300, textAlign: "center", opacity: so }}>
            <span style={{ ...box, padding: "6px 16px", fontFamily: SANS, fontWeight: 800, fontSize: 24, letterSpacing: "0.1em", color: YELLOW }}>LEMON · AGE {Math.min(109, lemonAge(t))}</span>
          </div>
          {t < TRIP_END ? (
            <Clock top={1075} label="🍊 PIP'S CLOCK" value={fmtClock(pc)} color={ORANGE} o={so} sub="FALLING IN" />
          ) : (
            <div style={{ position: "absolute", left: 0, right: 0, top: 1080, textAlign: "center", opacity: so * smooth(win(t, TRIP_END, TRIP_END + 0.4)), color: "white", textShadow: SOFT }}>
              <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 30, letterSpacing: "0.18em", color: "rgba(255,255,255,0.75)" }}>🍊 PIP'S CLOCK STOPPED AT</div>
              <div style={{ fontFamily: MONO, fontWeight: 900, fontSize: 170, color: ORANGE, textShadow: `0 0 40px ${ORANGE}88` }}>{fmtClock(pc)}</div>
              <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 30, letterSpacing: "0.18em", color: "rgba(255,255,255,0.75)", marginTop: 10, opacity: smooth(win(t, 41.5, 42)) }}>🍋 LEMON'S CLOCK</div>
              <div style={{ fontFamily: MONO, fontWeight: 900, fontSize: 170, color: YELLOW, textShadow: `0 0 40px ${YELLOW}88`, opacity: smooth(win(t, 41.5, 42)) }}>∞</div>
            </div>
          )}
          <Tag top={1090} right={36} o={so * bump(t, PHOTON_AT + 0.2, HORIZON_AT - 0.1, 0.2, 0.2)} color={CYAN}>
            📸 PHOTON SPHERE
          </Tag>
          <Tag top={1090} right={36} o={so * bump(t, HORIZON_AT + 0.2, CROSS_AT, 0.2, 0.1)} color={CYAN}>
            EVENT HORIZON ▼ {Math.max(0, Math.round((CROSS_AT - t) * 1300)).toLocaleString("en-US")} km
          </Tag>
          <Tag top={1090} right={36} o={so * bump(t, CROSS_AT, SPAG_AT, 0.1, 0.2)} color="#8dff9e">
            CROSSED ✓ · FELT: NOTHING
          </Tag>
          <Tag top={1090} right={36} o={so * bump(t, SPAG_AT + 0.8, SING_AT + 0.3, 0.2, 0.2)} color="#ff9ad5">
            🍝 STRETCH ×{Math.round(stretchAt(t) ** 3.2).toLocaleString("en-US")}
          </Tag>
          <Tag top={1090} right={36} o={so * bump(t, SING_AT + 0.3, TRIP_END, 0.2, 0.1)} color="#ff6b6b">
            ⚠ SINGULARITY
          </Tag>
          <Noodle t={t} x={Math.min(760, Math.max(330, noodle.x + 220))} y={Math.max(1330, noodle.y + 960)} />
          <Crash t={t} />
          {/* the flash as Pip crosses */}
          <div style={{ position: "absolute", left: 0, right: 0, top: 960, height: 960, background: CYAN, opacity: 0.55 * Math.max(0, 1 - Math.abs(t - CROSS_AT - 0.1) / 0.18) }} />
        </>
      )}
      {/* final telescope */}
      {!split && tele && <Reticle cx={540} cy={960} r={420} o={smooth(win(t, TELE_AT, TELE_AT + 0.3))} red={1} />}
      {!split && tele && (
        <Tag top={190} right={36} o={1} color="rgba(255,255,255,0.9)">
          🔭 ZOOM ×{zoom.toLocaleString("en-US")}
        </Tag>
      )}
      {!split && t >= MERGE_AT && t < END_AT && (
        <Tag top={190} left={36} o={smooth(win(t, MERGE_AT, MERGE_AT + 0.4))} color={YELLOW}>
          🍋 LEMON · AGE 109
        </Tag>
      )}
      <Bubbles t={t} lines={LINES} anchor={anchor} tint={{ pip: ORANGE, pipB: ORANGE, lemon: YELLOW, lemonW: YELLOW }} />
      <Captions t={t} list={CAPTIONS} accent={t >= SPLIT_AT && t < MERGE_AT ? YELLOW : ORANGE} />
      <EndCard
        t={t}
        at={END_AT}
        kicker="COUNT THE RED DOTS ON THE EDGE AT 0:01 🔴"
        title={
          <>
            Would <i style={{ color: ORANGE }}>you</i> jump in?
          </>
        }
        cta="COMMENT ↓ · WATCH AGAIN ↻"
        accent={ORANGE}
      />
    </AbsoluteFill>
  );
};
