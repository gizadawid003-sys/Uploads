import { SceneA } from "./sceneA";
import { SceneB } from "./sceneB";
import { MILL, RAIN } from "./timeline";
/* A: the comedy (3.17 to 26.55). B: the hook, the bench, the doorway and the town */
export const WordsScene: React.FC<{ t: number }> = ({ t }) => (t >= MILL && t < RAIN ? <SceneA t={t} /> : <SceneB t={t} />);
