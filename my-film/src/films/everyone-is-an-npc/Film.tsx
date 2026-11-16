import React from "react";
import { AbsoluteFill, Sequence, useCurrentFrame } from "remotion";
import { EndCard } from "../../components/EndCard";
import { GenreLabel, PartCounter } from "../../components/Overlays";
import { SHOTS } from "./shots";

export const TITLE_LINES = ["EVERYONE IS AN NPC", "EXCEPT ME"];
export const TEASER = "Next time: Bo blinks twice.";
export const END_FRAMES = 240;

const starts: number[] = [];
SHOTS.reduce((acc, s) => {
  starts.push(acc);
  return acc + s.dur;
}, 0);
export const BODY_FRAMES = SHOTS.reduce((a, s) => a + s.dur, 0);
export const FILM_FRAMES = BODY_FRAMES + END_FRAMES;

const EndCardShot: React.FC = () => {
  const f = useCurrentFrame();
  return <EndCard frame={f} lines={TITLE_LINES} teaser={TEASER} />;
};

export const Film: React.FC = () => {
  const f = useCurrentFrame();
  let idx = 0;
  for (let i = 0; i < SHOTS.length; i++) if (f >= starts[i]) idx = i;
  const part = SHOTS[idx].part;
  const partStart = starts[SHOTS.findIndex((s) => s.part === part)];
  return (
    <AbsoluteFill style={{ backgroundColor: "#7CC8F5" }}>
      {SHOTS.map((s, i) => (
        <Sequence key={i} from={starts[i]} durationInFrames={s.dur} name={`Shot ${i + 1}`} premountFor={0}>
          <s.C />
        </Sequence>
      ))}
      <Sequence from={BODY_FRAMES} durationInFrames={END_FRAMES} name="End card">
        <EndCardShot />
      </Sequence>
      {f < BODY_FRAMES ? (
        <>
          <PartCounter frame={f} part={part} partStart={partStart} />
          <GenreLabel frame={f} text="IN THIS TOWN" from={3} to={180} />
        </>
      ) : null}
    </AbsoluteFill>
  );
};
