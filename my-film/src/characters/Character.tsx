import React from "react";
import { Block, Shadow } from "../components/Block";
import { jitter } from "../lib/anim";
import { P, shade } from "../style/palettes";

export type CharSpec = {
  name: string;
  headW: number;
  headH: number;
  torsoW: number;
  torsoH: number;
  torsoR?: number;
  legW: number;
  legH: number;
  armW: number;
  armH: number;
  skin: string;
  top: string;
  sleeve?: string;
  bottom: string;
  shoe: string;
  hair?: "tuft" | "none";
  hairColor?: string;
  hat?: "straw" | "cap" | "chef" | "helmet" | "hood" | "none";
  hatColor?: string;
  extra?: "bolt" | "overalls" | "satchel" | "apron" | "raincoat" | "none";
  extraColor?: string;
  blinkSeed: number;
};

export type Pose = {
  walk?: number; // walk phase (radians); undefined = standing
  armL?: number; // degrees: 0 = down, 90 = out, 170 = up
  armR?: number;
  legL?: number;
  legR?: number;
  squash?: number; // whole-body squash (1 neutral)
  headSquash?: number;
  headTilt?: number;
  lean?: number;
  browY?: number; // raise (px)
  browTilt?: number; // + worried (inner up), - angry (inner down)
  mouth?: number; // -1 frown .. 1 smile
  mouthOpen?: number; // 0..1
  mouthW?: number;
  mouthSkew?: number;
  lookX?: number;
  lookY?: number;
  eyes?: "auto" | "open" | "closed" | "wide" | "flat" | "happy";
  glitch?: number;
  tears?: number; // 0..1
  sunglasses?: boolean;
  covered?: boolean; // mittens over mouth
  palm?: boolean; // facepalm mitten over eyes
  frame?: number;
};

const Arm: React.FC<{ spec: CharSpec; side: -1 | 1; angle: number; shoulderY: number; hold?: React.ReactNode }> = ({
  spec,
  side,
  angle,
  shoulderY,
  hold,
}) => {
  const px = side * (spec.torsoW / 2 + spec.armW * 0.15);
  const rot = side === 1 ? -angle : angle;
  const handH = spec.armW * 1.15;
  return (
    <g transform={`translate(${px},${shoulderY + 14}) rotate(${rot})`}>
      <Block x={-spec.armW / 2} y={-spec.armW / 2} w={spec.armW} h={spec.armH - handH * 0.5} r={spec.armW / 2} fill={spec.sleeve ?? spec.top} />
      <Block x={-spec.armW * 0.62} y={spec.armH - handH} w={spec.armW * 1.24} h={handH} r={spec.armW * 0.5} fill={spec.skin} />
      {hold ? <g transform={`translate(0,${spec.armH - handH * 0.4}) rotate(${-rot})`}>{hold}</g> : null}
    </g>
  );
};

const Face: React.FC<{ spec: CharSpec; cy: number; pose: Pose; frame: number }> = ({ spec, cy, pose, frame }) => {
  const { headW, headH } = spec;
  const lx = pose.lookX ?? 0;
  const ly = pose.lookY ?? 0;
  const ex = headW * 0.2;
  const ey = cy + ly;
  const r = Math.max(6.5, headW * 0.065);
  let eyes = pose.eyes ?? "auto";
  if (eyes === "auto") {
    const b = (frame + spec.blinkSeed * 37) % 110;
    eyes = b < 4 ? "closed" : "open";
  }
  const browBase = ey - r - 20 - (pose.browY ?? 0);
  const tilt = pose.browTilt ?? 0;
  const bw = headW * 0.15;
  const brow = (side: 1 | -1) => {
    const cx = side * ex + lx * 0.6;
    const inner = cx - side * bw;
    const outer = cx + side * bw;
    const innerY = browBase - tilt * 0.5;
    const outerY = browBase + tilt * 0.25;
    return (
      <path
        d={`M ${inner} ${innerY} Q ${cx} ${Math.min(innerY, outerY) - 9} ${outer} ${outerY}`}
        stroke={P.ink}
        strokeWidth={Math.max(6, headW * 0.055)}
        strokeLinecap="round"
        fill="none"
      />
    );
  };
  const eye = (side: 1 | -1) => {
    const x = side * ex + lx;
    if (eyes === "closed") return <path d={`M ${x - r} ${ey} Q ${x} ${ey + r * 0.7} ${x + r} ${ey}`} stroke={P.ink} strokeWidth={5} fill="none" strokeLinecap="round" />;
    if (eyes === "happy") return <path d={`M ${x - r} ${ey + 2} Q ${x} ${ey - r * 1.1} ${x + r} ${ey + 2}`} stroke={P.ink} strokeWidth={5} fill="none" strokeLinecap="round" />;
    const rr = eyes === "wide" ? r * 1.45 : r;
    return (
      <g>
        <circle cx={x} cy={ey} r={rr} fill={P.ink} />
        <circle cx={x + rr * 0.35} cy={ey - rr * 0.35} r={rr * 0.3} fill="#fff" />
        {eyes === "flat" ? (
          <>
            <rect x={x - rr - 2} y={ey - rr - 2} width={rr * 2 + 4} height={rr + 2} fill={spec.skin} />
            <line x1={x - rr - 2} x2={x + rr + 2} y1={ey} y2={ey} stroke={P.ink} strokeWidth={4} strokeLinecap="round" />
          </>
        ) : null}
      </g>
    );
  };
  const my = cy + headH * 0.24 + ly * 0.5;
  const mw = headW * 0.26 * (pose.mouthW ?? 1);
  const c = (pose.mouth ?? 0.4) * 16;
  const sk = pose.mouthSkew ?? 0;
  const open = pose.mouthOpen ?? 0;
  const mx = lx * 0.7;
  return (
    <g>
      {eye(-1)}
      {eye(1)}
      {pose.sunglasses ? (
        <g>
          <rect x={-ex - r * 2.4 + lx} y={ey - r * 1.6} width={r * 4.8} height={r * 3} rx={6} fill={P.ink} />
          <rect x={ex - r * 2.4 + lx} y={ey - r * 1.6} width={r * 4.8} height={r * 3} rx={6} fill={P.ink} />
          <rect x={-ex + lx} y={ey - r * 0.8} width={ex * 2} height={5} fill={P.ink} />
          <rect x={-ex - r * 1.8 + lx} y={ey - r * 1.2} width={r * 1.6} height={r * 0.6} rx={3} fill="#fff" opacity={0.5} />
        </g>
      ) : null}
      {brow(-1)}
      {brow(1)}
      {pose.tears ? (
        <g opacity={pose.tears}>
          <path d={`M ${-ex + lx} ${ey + r + 4} q -6 14 0 20 q 6 -6 0 -20`} fill="#7FD3FF" />
          <path d={`M ${ex + lx} ${ey + r + 4} q -6 14 0 20 q 6 -6 0 -20`} fill="#7FD3FF" />
        </g>
      ) : null}
      {open > 0.02 ? (
        <path
          d={`M ${mx - mw / 2} ${my + sk} Q ${mx} ${my + c * 0.6} ${mx + mw / 2} ${my - sk} Q ${mx} ${my + c * 0.6 + 10 + open * 44} ${mx - mw / 2} ${my + sk} Z`}
          fill="#6B2236"
          stroke={P.ink}
          strokeWidth={5}
          strokeLinejoin="round"
        />
      ) : (
        <path d={`M ${mx - mw / 2} ${my + sk} Q ${mx} ${my + c} ${mx + mw / 2} ${my - sk}`} stroke={P.ink} strokeWidth={6} fill="none" strokeLinecap="round" />
      )}
    </g>
  );
};

const HatBack: React.FC<{ spec: CharSpec; top: number }> = ({ spec, top }) => {
  if (spec.hat !== "hood") return null;
  const c = spec.hatColor ?? spec.top;
  const w = spec.headW + 40;
  const h = spec.headH + 40;
  return (
    <g>
      <path d={`M ${-w * 0.2} ${top - 10} L ${w * 0.05} ${top - 70} L ${w * 0.3} ${top - 6} Z`} fill={shade(c, -0.08)} stroke={shade(c, -0.38)} strokeWidth={4} strokeLinejoin="round" />
      <Block x={-w / 2} y={top - 22} w={w} h={h} r={30} fill={c} />
    </g>
  );
};

const HatFront: React.FC<{ spec: CharSpec; top: number }> = ({ spec, top }) => {
  const { headW } = spec;
  const c = spec.hatColor ?? P.ink;
  switch (spec.hat) {
    case "straw":
      return (
        <g>
          <Block x={-headW * 0.38} y={top - 46} w={headW * 0.76} h={56} r={16} fill={c} />
          <rect x={-headW * 0.38} y={top - 6} width={headW * 0.76} height={12} fill={P.accent} />
          <Block x={-headW * 0.82} y={top + 4} w={headW * 1.64} h={20} r={10} fill={c} />
        </g>
      );
    case "cap":
      return (
        <g>
          <Block x={-headW * 0.52} y={top - 14} w={headW * 1.04} h={headW * 0.38} r={20} fill={c} />
          <Block x={headW * 0.1} y={top + headW * 0.2} w={headW * 0.62} h={16} r={8} fill={shade(c, -0.1)} />
          <circle cx={0} cy={top + 10} r={9} fill={P.accent2} />
        </g>
      );
    case "chef":
      return (
        <g>
          <circle cx={-headW * 0.24} cy={top - 44} r={36} fill="#fff" stroke="#d8d8e8" strokeWidth={4} />
          <circle cx={headW * 0.24} cy={top - 44} r={36} fill="#fff" stroke="#d8d8e8" strokeWidth={4} />
          <circle cx={0} cy={top - 66} r={40} fill="#fff" stroke="#d8d8e8" strokeWidth={4} />
          <Block x={-headW * 0.44} y={top - 34} w={headW * 0.88} h={44} r={10} fill="#ffffff" />
        </g>
      );
    case "helmet":
      return (
        <g>
          <path d={`M ${-headW * 0.56} ${top + 36} Q ${-headW * 0.56} ${top - 40} 0 ${top - 40} Q ${headW * 0.56} ${top - 40} ${headW * 0.56} ${top + 36} Z`} fill={c} stroke={shade(c, -0.38)} strokeWidth={4} />
          <rect x={-8} y={top - 38} width={16} height={72} fill="#fff" opacity={0.85} />
        </g>
      );
    case "hood":
      return <Block x={-headW * 0.56} y={top - 16} w={headW * 1.12} h={headW * 0.3} r={18} fill={spec.hatColor ?? spec.top} />;
    default:
      if (spec.hair === "tuft") {
        const hc = spec.hairColor ?? P.ink;
        return (
          <g>
            <Block x={-headW * 0.5} y={top - 6} w={headW} h={26} r={12} fill={hc} />
            <path
              d={`M ${-headW * 0.22} ${top + 2} L ${-headW * 0.12} ${top - 52} L ${-headW * 0.02} ${top - 8} L ${headW * 0.1} ${top - 64} L ${headW * 0.16} ${top - 4} L ${headW * 0.3} ${top - 38} L ${headW * 0.3} ${top + 4} Z`}
              fill={hc}
              stroke={shade(hc, -0.4)}
              strokeWidth={4}
              strokeLinejoin="round"
            />
          </g>
        );
      }
      return null;
  }
};

const Extra: React.FC<{ spec: CharSpec; top: number }> = ({ spec, top }) => {
  const { torsoW, torsoH } = spec;
  switch (spec.extra) {
    case "bolt":
      return (
        <path
          d={`M ${4} ${top + 18} L ${-18} ${top + 54} L ${-2} ${top + 54} L ${-10} ${top + 86} L ${18} ${top + 44} L ${2} ${top + 44} L ${12} ${top + 18} Z`}
          fill="#fff"
          stroke={P.ink}
          strokeWidth={3.5}
          strokeLinejoin="round"
        />
      );
    case "overalls": {
      const c = spec.extraColor ?? "#4FA66A";
      return (
        <g>
          <Block x={-torsoW * 0.34} y={top + torsoH * 0.3} w={torsoW * 0.68} h={torsoH * 0.72} r={10} fill={c} />
          <rect x={-torsoW * 0.36} y={top} width={14} height={torsoH * 0.36} fill={c} />
          <rect x={torsoW * 0.36 - 14} y={top} width={14} height={torsoH * 0.36} fill={c} />
          <circle cx={-torsoW * 0.28} cy={top + torsoH * 0.38} r={7} fill={P.accent2} />
          <circle cx={torsoW * 0.28} cy={top + torsoH * 0.38} r={7} fill={P.accent2} />
          <Block x={-22} y={top + torsoH * 0.48} w={44} h={30} r={6} fill={shade(c, -0.08)} />
        </g>
      );
    }
    case "satchel": {
      const c = spec.extraColor ?? "#A0623A";
      return (
        <g>
          <line x1={-torsoW * 0.4} y1={top + 6} x2={torsoW * 0.42} y2={top + torsoH * 0.82} stroke={shade(c, -0.2)} strokeWidth={12} strokeLinecap="round" />
          <Block x={torsoW * 0.14} y={top + torsoH * 0.7} w={70} h={58} r={10} fill={c} />
          <rect x={torsoW * 0.14 + 4} y={top + torsoH * 0.7 + 18} width={62} height={6} fill={shade(c, -0.25)} />
        </g>
      );
    }
    case "apron":
      return (
        <g>
          <Block x={-torsoW * 0.32} y={top + torsoH * 0.22} w={torsoW * 0.64} h={torsoH * 0.82} r={18} fill="#ffffff" light={0} dark={0.06} />
          <Block x={-28} y={top + torsoH * 0.55} w={56} h={34} r={8} fill={P.houses[5]} />
        </g>
      );
    case "raincoat":
      return (
        <g>
          <rect x={-3} y={top + 10} width={6} height={torsoH - 20} fill={shade(spec.top, -0.25)} />
          {[0.22, 0.46, 0.7].map((k) => (
            <circle key={k} cx={14} cy={top + torsoH * k} r={7} fill={P.accent2} stroke={P.ink} strokeWidth={2} />
          ))}
        </g>
      );
    default:
      return null;
  }
};

const Body: React.FC<{ spec: CharSpec; pose: Pose; holdR?: React.ReactNode; holdL?: React.ReactNode; frame: number }> = ({
  spec,
  pose,
  holdR,
  holdL,
  frame,
}) => {
  const { legH, torsoH, torsoW, legW, headW, headH } = spec;
  const walking = pose.walk !== undefined;
  const ph = pose.walk ?? 0;
  const bob = walking ? -Math.abs(Math.sin(ph)) * 8 : Math.sin(frame * 0.1 + spec.blinkSeed) * 1.6;
  const legSwing = walking ? Math.sin(ph) * 28 : 0;
  const armSwing = walking ? Math.sin(ph) * 30 : 0;
  const hipY = -legH;
  const shoulderY = hipY - torsoH;
  const headBottom = shoulderY + 10;
  const headTop = headBottom - headH;
  const headCY = headBottom - headH / 2;
  const hs = pose.headSquash ?? 1;
  const gx = pose.glitch ? jitter(frame, spec.name + "g", 14 * pose.glitch) : 0;
  const leg = (side: -1 | 1, ang: number) => (
    <g transform={`translate(${side * torsoW * 0.22},${hipY}) rotate(${ang})`}>
      <Block x={-legW / 2} y={-6} w={legW} h={legH + 6} r={8} fill={spec.bottom} />
      <Block x={-legW * 0.6} y={legH - 18} w={legW * 1.55} h={24} r={10} fill={spec.shoe} />
    </g>
  );
  return (
    <g transform={`translate(${gx},0)`}>
      <g transform={`translate(0,${bob})`}>
        {leg(-1, (pose.legL ?? 0) + legSwing)}
        {leg(1, (pose.legR ?? 0) - legSwing)}
        <g transform={`rotate(${pose.lean ?? 0} 0 ${hipY})`}>
          <Arm spec={spec} side={-1} angle={(pose.armL ?? 6) + armSwing} shoulderY={shoulderY} hold={holdL} />
          <Block x={-torsoW / 2} y={shoulderY} w={torsoW} h={torsoH + 6} r={spec.torsoR ?? 18} fill={spec.top} />
          <Extra spec={spec} top={shoulderY} />
          <g transform={`rotate(${pose.headTilt ?? 0} 0 ${headBottom}) translate(0,${headBottom}) scale(${1 / Math.sqrt(hs)},${hs}) translate(0,${-headBottom})`}>
            <HatBack spec={spec} top={headTop} />
            <Block x={-headW / 2} y={headTop} w={headW} h={headH} r={22} fill={spec.skin} light={0.18} dark={0.1} />
            <Face spec={spec} cy={headCY + 4} pose={pose} frame={frame} />
            <HatFront spec={spec} top={headTop} />
          </g>
          <Arm spec={spec} side={1} angle={(pose.armR ?? 6) - armSwing} shoulderY={shoulderY} hold={holdR} />
          {pose.palm ? <Block x={-headW * 0.42} y={headCY - headH * 0.22} w={headW * 0.84} h={headH * 0.36} r={20} fill={spec.skin} /> : null}
          {pose.covered ? (
            <g>
              <Block x={-36} y={headCY + headH * 0.12} w={40} h={36} r={14} fill={spec.skin} />
              <Block x={-4} y={headCY + headH * 0.12} w={40} h={36} r={14} fill={spec.skin} />
            </g>
          ) : null}
        </g>
      </g>
    </g>
  );
};

/** A blocky character standing with feet at (x, y). */
export const Character: React.FC<{
  spec: CharSpec;
  x: number;
  y: number;
  scale?: number;
  facing?: 1 | -1;
  pose?: Pose;
  holdR?: React.ReactNode;
  holdL?: React.ReactNode;
  frame: number;
  shadow?: boolean;
  rot?: number;
}> = ({ spec, x, y, scale = 1, facing = 1, pose = {}, holdR, holdL, frame, shadow = true, rot = 0 }) => {
  const sq = pose.squash ?? 1;
  const glitch = pose.glitch ?? 0;
  return (
    <g transform={`translate(${x},${y}) rotate(${rot}) scale(${scale},${scale})`}>
      {shadow ? <Shadow x={0} y={2} rx={spec.torsoW * 0.75 * (1 / sq)} ry={16} /> : null}
      {glitch > 0 ? (
        <>
          <g transform={`scale(${facing / sq},${sq}) translate(${-16 * glitch},0)`} filter="url(#tintRed)" opacity={0.6}>
            <Body spec={spec} pose={pose} frame={frame} />
          </g>
          <g transform={`scale(${facing / sq},${sq}) translate(${16 * glitch},0)`} filter="url(#tintCyan)" opacity={0.6}>
            <Body spec={spec} pose={pose} frame={frame} />
          </g>
        </>
      ) : null}
      <g transform={`scale(${facing / sq},${sq})`}>
        <Body spec={spec} pose={pose} holdR={holdR} holdL={holdL} frame={frame} />
      </g>
    </g>
  );
};
