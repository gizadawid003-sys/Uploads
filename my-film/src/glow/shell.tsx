import type React from "react";
import { Audio } from "@remotion/media";
import {
  AbsoluteFill,
  Sequence,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { fontFamily } from "./primitives";
import type { TimelineData } from "./timeline";

export const HANDLE = "@SHOWUPANYWAY";

export const Sfx: React.FC<{ at: number; src: string; volume?: number }> = ({
  at,
  src,
  volume = 0.6,
}) => (
  <Sequence from={Math.round(at)} layout="none">
    <Audio src={staticFile(src)} volume={volume} />
  </Sequence>
);

/** Narrator lines of one scene, placed at their timeline frames. */
export const Voice: React.FC<{ data: TimelineData; scene: string }> = ({
  data,
  scene,
}) => (
  <>
    {data.lines
      .filter((l) => l.scene === scene)
      .map((l) => (
        <Sequence
          key={l.file}
          name={l.text}
          from={l.from}
          durationInFrames={l.durationInFrames}
          layout="none"
        >
          <Audio src={staticFile(l.file)} volume={1} />
        </Sequence>
      ))}
  </>
);

/** Small zoom punch on every beat, bigger on every 4th. */
const BeatPunch: React.FC<{ beats: number[]; children: React.ReactNode }> = ({
  beats,
  children,
}) => {
  const frame = useCurrentFrame();
  let idx = -1;
  for (let i = 0; i < beats.length && beats[i] <= frame; i++) idx = i;
  const since = idx < 0 ? 999 : frame - beats[idx];
  const amp = idx % 4 === 0 ? 0.03 : 0.014;
  return (
    <AbsoluteFill style={{ scale: 1 + amp * Math.exp(-since / 3.2) }}>
      {children}
    </AbsoluteFill>
  );
};

/** White flash right on each scene cut. */
const CutFlash: React.FC<{ cuts: number[] }> = ({ cuts }) => {
  const frame = useCurrentFrame();
  const since = Math.min(...cuts.map((c) => (frame >= c ? frame - c : 999)));
  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#fff",
        opacity: since < 10 ? 0.3 * Math.exp(-since / 2.5) : 0,
        pointerEvents: "none",
      }}
    />
  );
};

/** Handle watermark: bottom-right on 16:9; top-centre on 9:16 (clear of TikTok's buttons). */
const Watermark: React.FC = () => {
  const { width, height } = useVideoConfig();
  const vertical = height > width;
  return (
    <div
      style={{
        position: "absolute",
        ...(vertical
          ? { top: 236, left: 0, right: 0, textAlign: "center" as const }
          : { right: 60, bottom: 44 }),
        fontFamily,
        fontWeight: 700,
        fontSize: vertical ? 22 : 18,
        letterSpacing: "0.2em",
        color: "rgba(255,255,255,0.4)",
      }}
    >
      {HANDLE}
    </div>
  );
};

/**
 * Everything every video shares: beat punches, cut flashes + whooshes,
 * the ducked default sound (public/bed/<video>.wav) and the watermark.
 */
export const VideoShell: React.FC<{
  data: TimelineData;
  bed: string;
  withMusic: boolean;
  children: React.ReactNode;
}> = ({ data, bed, withMusic, children }) => {
  const cuts = data.sceneOrder.slice(1).map((s) => data.sceneStarts[s]);
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <BeatPunch beats={data.beats}>{children}</BeatPunch>
      <CutFlash cuts={cuts} />
      {cuts.map((c) => (
        <Sequence key={c} name="Cut whoosh" from={c - 9} layout="none">
          <Audio src={staticFile("whoosh.wav")} volume={0.3} />
        </Sequence>
      ))}
      {withMusic ? (
        <Audio
          name="Sound"
          src={staticFile(bed)}
          volume={0.85}
          durationInFrames={data.totalFrames}
        />
      ) : null}
      <Watermark />
    </AbsoluteFill>
  );
};
