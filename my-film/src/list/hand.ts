import { loadFont } from "@remotion/fonts";
import { staticFile } from "remotion";
/** Nan's handwriting (Patrick Hand, OFL). Import this file wherever a canvas texture writes with it */
export const HAND = "Patrick Hand, Inter, sans-serif";
loadFont({ family: "Patrick Hand", url: staticFile("fonts/patrick-hand-latin-400-normal.woff2") });
