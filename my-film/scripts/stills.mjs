// Render a contact sheet of stills: node scripts/stills.mjs <out.png> <frame> <frame> ...
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import { execFileSync } from "child_process";
import fs from "fs";
import path from "path";

const [out, ...frames] = process.argv.slice(2);
const comp = process.env.COMP ?? "EveryoneIsAnNpc";
const browserExecutable = fs.existsSync("/opt/pw-browsers/chromium") ? "/opt/pw-browsers/chromium" : undefined;
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts") });
const composition = await selectComposition({ serveUrl, id: comp, browserExecutable });
const tmp = fs.mkdtempSync("/tmp/stills-");
const files = [];
for (const fr of frames) {
  const file = path.join(tmp, `f${String(fr).padStart(5, "0")}.png`);
  await renderStill({ serveUrl, composition, frame: Number(fr), output: file, scale: 0.4, browserExecutable });
  files.push(file);
}
execFileSync("montage", [...files.flatMap((f) => ["-label", path.basename(f, ".png"), f]), "-tile", "3x", "-geometry", "+6+6", "-pointsize", "18", out]);
console.log("wrote", out);
