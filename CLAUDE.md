# Project notes for Claude

## Video defaults (owner's standing instructions)

- **Brand / handle:** TikTok `@showupanyway` (shown as `@SHOWUPANYWAY` in the watermark and outro).
  "Show up anyway." is the sign-off line of every video.
- **Background sound:** every video uses `my-film/public/sound/default-sound.wav`
  (the TikTok "Original Sound" by oskr., ~96 BPM, beat every 0.627 s, first beat at 0.29 s)
  unless the owner says otherwise. Duck it under the narrator; cut scenes on its beats.
- **Narrator:** female voice (Kokoro `af_heart` 60% + `af_bella` 40%), see
  `my-film/scripts/make_voiceover.py`.
- **Style:** fast-paced, hook in the first second, punchy direct lines to the viewer;
  glowing white-on-black stick-figure explainer look (`my-film/src/glow/`).
- Keep videos around 30 s so they fit the sound (31.4 s usable).
- **Format:** 9:16 vertical (1080x1920) is the default for TikTok. Scenes are authored on a
  1920x1080 stage; `SceneFrame`'s `header`/`focus` props reframe them for vertical.

## Pipeline (run from `my-film/`)

1. `python scripts/make_voiceover.py <kokoro.onnx> <voices.bin> . female`
   — writes `public/vo/*.wav` and `src/glow/voiceover.json` (beat-snapped scene timing).
2. `python scripts/make_bed.py .` — fits the default sound to the timeline, ducked → `public/bed.wav`.
3. `npx remotion render GlowFitnessVertical out/<name>.mp4`
   (`GlowFitnessVerticalNoMusic` = voice + SFX only, for adding the sound in the TikTok app;
   `GlowFitness` / `GlowFitnessNoMusic` are the 16:9 versions).
