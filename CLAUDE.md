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
- **Caption:** every finished video comes with a TikTok post caption (hook line + a question or "save this"
  + 3–5 hashtags), given in the reply and added to `my-film/captions.md`.
- Keep videos around 30 s so they fit the sound (31.4 s usable).
- **Format:** 9:16 vertical (1080x1920) is the default for TikTok. Scenes are authored on a
  1920x1080 stage; `SceneFrame`'s `header`/`focus` props reframe them for vertical.

## Pipeline (run from `my-film/`)

Each video has a script `scripts/videos/<video>.json` (scenes, tails, lines) and its own scene
components (`src/glow/scenes.tsx` = part1, `src/glow/<video>/` for later parts) wrapped in
`VideoShell` (`src/glow/shell.tsx`: beat punches, cut flashes, whooshes, sound bed, watermark).

1. `python scripts/make_voiceover.py <kokoro.onnx> <voices.bin> . female <video>`
   — writes `public/vo/<video>/*.wav` and `src/glow/timelines/<video>.json` (beat-snapped timing).
2. `python scripts/make_bed.py . <video>` — fits the default sound to the timeline, ducked
   → `public/bed/<video>.wav`.
3. Render the vertical composition, e.g. `npx remotion render Part2Vertical out/part2.mp4`
   (`…NoMusic` = voice + SFX only, for adding the sound in the TikTok app).
   Part 1: `GlowFitnessVertical`; part 2: `Part2Vertical`; "Stop waiting to feel motivated": `MotivationVertical`.
4. Check clarity: transcribe the render with a local Whisper model; fix any line it mishears.

Design new videos vertical-first: keep each scene's graphic in a compact ~700px-wide `focus`
region of the 1920x1080 stage so it fills the phone screen.

Voice-only videos (owner asked for no sound/beat sync): set `"sync": false` in the video script.
Scenes then end on voice + tail (no beat grid), skip `make_bed.py`, and pass `withMusic={false}` to
`VideoShell` (e.g. `src/glow/motivation/`).
