import { continueRender, delayRender, staticFile } from "remotion";

export const FONT = "'Comic Neue', 'Comic Sans MS', sans-serif";

const load = async () => {
  const faces = [
    new FontFace("Comic Neue", `url(${staticFile("fonts/comic-neue-latin-400-normal.woff2")}) format('woff2')`, { weight: "400" }),
    new FontFace("Comic Neue", `url(${staticFile("fonts/comic-neue-latin-700-normal.woff2")}) format('woff2')`, { weight: "700" }),
  ];
  await Promise.all(faces.map((f) => f.load()));
  faces.forEach((f) => document.fonts.add(f));
};

if (typeof document !== "undefined") {
  const handle = delayRender("Loading Comic Neue");
  load()
    .then(() => continueRender(handle))
    .catch((err) => {
      console.error(err);
      continueRender(handle);
    });
}
