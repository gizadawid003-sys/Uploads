import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Character } from "../../characters/Character";
import { BO, DUMPLING, GUS, MIRA, PELL, PIP } from "../../characters/cast";
import { Scene } from "../../components/Scene";
import { Bubble, GenreLabel, PartCounter, Sfx } from "../../components/Overlays";
import { BoHouse, Fence, FishMailbox, Lamppost } from "../../sets/Props";
import { TownBG } from "../../sets/Town";

/** Look-development sheet: the cast on Bo's street. */
export const CastSheet: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Scene
        frame={f}
        world={
          <>
            <TownBG frame={f} camX={0} />
            <BoHouse x={-120} />
            <Fence x={1250} w={600} />
            <Lamppost x={1180} />
            <FishMailbox x={520} />
            <Character spec={BO} x={330} y={960} scale={1.1} frame={f} pose={{ armR: 120, mouth: 0.8 }} />
            <Character spec={GUS} x={700} y={960} scale={1.1} frame={f} pose={{ armL: 150, mouth: 1 }} />
            <Character spec={PELL} x={980} y={960} scale={1.1} frame={f} pose={{ browTilt: 10 }} />
            <Character spec={DUMPLING} x={1270} y={960} scale={1.1} frame={f} pose={{ mouth: 1, eyes: "happy" }} />
            <Character spec={PIP} x={1500} y={960} scale={1.1} frame={f} pose={{ mouthOpen: 0.5, browY: 8 }} />
            <Character spec={MIRA} x={1720} y={960} scale={1.1} frame={f} pose={{ mouthSkew: 6, mouth: 0.3, browTilt: -8 }} />
          </>
        }
        html={<Bubble frame={f} text="Nice weather today!" x={720} y={560} from={0} to={100} dx={60} />}
      >
        <Sfx frame={f} text="BZZT" x={1400} y={300} at={0} dur={100} />
        <GenreLabel frame={f} text="IN THIS TOWN" from={0} to={100} />
        <PartCounter frame={f} part={1} partStart={0} />
      </Scene>
    </AbsoluteFill>
  );
};
