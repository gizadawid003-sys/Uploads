import { AbsoluteFill } from "remotion";
import { SANS, clamp01, smooth } from "../kit";
import { NextUp, Vote, Tag } from "../kit/quiz";
import { BigStat, CutFlash, VoCaptions } from "../kit/v2";
import { fade } from "../kit/hud";
import { ASK, BLACK, BOLT, CUTS, DUR, FRONT, FRUIT, GRIZ, HUMP, RUN, SIDE, TRICK, VO } from "./timeline";

const Speeds: React.FC<{ t: number }> = ({ t }) => {
  const a = fade(t, SIDE + 0.1, BLACK, 0.12);
  if (a <= 0) return null;
  const rows: [string, number, string, number][] = [["BEAR", 35, "#ff5a3c", SIDE + 0.2], ["USAIN BOLT", 27, "#ffd23f", BOLT + 0.05]];
  return (
    <div style={{ position: "absolute", top: 240, left: 110, right: 110, opacity: a }}>
      {rows.map(([n, v, c, at]) => {
        const k = smooth(clamp01((t - at) / 0.9));
        return t < at ? null : (
          <div key={n} style={{ marginBottom: 18 }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontFamily: SANS, fontWeight: 800, color: "#fff", WebkitTextStroke: "8px #000", paintOrder: "stroke fill", fontSize: 50, lineHeight: 1.1 }}>
              <span>{n}</span>
              <span style={{ color: c, fontSize: 64, fontVariantNumeric: "tabular-nums" }}>{Math.round(v * k)} mph</span>
            </div>
            <div style={{ height: 34, borderRadius: 18, background: "rgba(0,0,0,0.5)", border: "5px solid #000" }}>
              <div style={{ height: "100%", width: `${(100 * v * k) / 36}%`, borderRadius: 12, background: c }} />
            </div>
          </div>
        );
      })}
    </div>
  );
};
export const BearOverlay: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill>
    <Vote top={205} t={t} from={ASK} to={RUN} a="RUN" b="STAY PUT" />
    <Speeds t={t} />
    <Tag t={t} from={BLACK + 0.1} to={GRIZ} text="FIGHT BACK" color="#ffd23f" />
    <Tag t={t} from={GRIZ + 0.55} to={TRICK} text="PLAY DEAD" color="#7dff9a" />
    <Tag t={t} from={TRICK + 0.35} to={HUMP - 0.55} text="WHICH ONE?" color="#fff" />
    <BigStat t={t} from={HUMP + 0.05} to={FRONT} label="HUMP =" value="GRIZZLY" color="#ffd23f" top={250} size={150} />
    <NextUp t={t} from={FRUIT + 0.1} to={DUR} text="lightning picks you" />
    <VoCaptions t={Math.max(t, 0.12)} vo={VO} top={1370} accent="#ffd23f" />
    <CutFlash t={t} cuts={CUTS} amt={0.16} />
  </AbsoluteFill>
);
