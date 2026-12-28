import { useCurrentFrame, AbsoluteFill } from "remotion";
import { Stage } from "../kit";
import { Exposure } from "../core/rig";
import { Look } from "../kit/look";
import { Rig } from "../drag/lib";
import { Town } from "./town";
import { Bal, Mole, Norman } from "./cast";
export const Zoo: React.FC = () => {
  const n = Math.floor(useCurrentFrame() / 60) % 8, t = [0.1, 0.1, 0.1, 22.3, 24, 34, 34, 0.1][n];
  const c = [[5, 7 + 9, 34, 0, 5 + 9, 0, 42], [0.2, 0.55 + 9, 3.3, 0, 0.42 + 9, 5, 42], [0.2, 0.75 + 9, 8.2, 0, 0.5 + 9, 5.6, 42], [6, 5 + 20, 40, 0, 7 + 20, 0, 50], [2, 1.6 + 50, 11, 0, 1.4 + 50, 0, 50], [5, 2.0, 21, 0, 3.5, 0, 50], [0.8, 0.8, 9.6, 0, 0.5, 6.5, 44], [0, 1.2 + 9, 3.5, 0, 1.3 + 9, -3, 60]][n];
  const Y = [9, 9, 9, 20, 50, 0, 0, 9][n];
  return <AbsoluteFill><Stage filter="contrast(1.06) saturate(1.16) brightness(1.02)">
    <Town key={n} t={t} Y={Y} ground={n === 5 || n === 6} dark={[0, 0, 0, 0.15, 1, 0, 0, 0][n]} size={[1, 2, 7].includes(n) ? 4 : 13} at={[0, 1, [1, 2].includes(n) ? 5 : 1]}>
      {n === 6 ? <><Norman t={t} at={[-0.3, 0, 6.6]} corks={1} smile={0.8} handL={[-0.4, 0.75, 0.3]} mitts /><Mole t={t} at={[0.6, -0.12, 7.4]} wave={1} /></> : <Norman t={t} at={[0, 0.03, 5]} r={[0, n === 2 ? 0 : Math.PI, 0]} case corks={n === 2 ? 0.5 : 0} look={[0.1, 0.1]} open={n === 2 ? 0.5 : 0} smile={0.8} />}
      <Bal t={t} at={[0.7, 1.1, 5.2]} hand={[0.9, 0.5, 5.6]} s={0.2} />
    </Town><Rig s={{ c, body: null }} /><Exposure value={1} /><Look bloom={0.5} threshold={1} ao={0} /></Stage></AbsoluteFill>;
};
