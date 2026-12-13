# Project notes for Claude

## Video defaults (owner's standing instructions)

- **Brand / handle:** TikTok `@showupanyway` (shown as `@SHOWUPANYWAY` in the watermark and outro).
  "Show up anyway." is the sign-off line of every video.
- **Background sound: none.** The owner withdrew the "use the oskr sound on every video" rule
  (13 Dec 2026): do NOT use `public/sound/default-sound.wav` or any music bed unless asked.
  Videos are voice + sound effects only, and cuts follow the narration (`"sync"` absent/false).
- **Narrator:** female voice (Kokoro `af_heart` 60% + `af_bella` 40%), see
  `my-film/scripts/make_voiceover.py`.
- **Style:** fast-paced, hook in the first second, punchy direct lines to the viewer;
  glowing white-on-black stick-figure explainer look (`my-film/src/glow/`).
- **Caption:** every finished video comes with a TikTok post caption (hook line + a question or "save this"
  + 3–5 hashtags), given in the reply and added to `my-film/captions.md`.
- Keep videos around 25–30 s.
- **Format:** 9:16 vertical (1080x1920) is the default for TikTok. Scenes are authored on a
  1920x1080 stage; `SceneFrame`'s `header`/`focus` props reframe them for vertical.

## Pipeline (run from `my-film/`)

Each video has a script `scripts/videos/<video>.json` (scenes, tails, lines) and its own scene
components (`src/glow/scenes.tsx` = part1, `src/glow/<video>/` for later parts) wrapped in
`VideoShell` (`src/glow/shell.tsx`: beat punches, cut flashes, whooshes, sound bed, watermark).

1. `python scripts/make_voiceover.py <kokoro.onnx> <voices.bin> . female <video>`
   — writes `public/vo/<video>/*.wav` and `src/glow/timelines/<video>.json` (scene timing).
2. (Only for the old beat-synced videos, `"sync": true`: `python scripts/make_bed.py . <video>`.)
3. Render the vertical composition, e.g. `npx remotion render Part2Vertical out/part2.mp4`
   (`…NoMusic` = voice + SFX only, for adding the sound in the TikTok app).
   Part 1: `GlowFitnessVertical`; part 2: `Part2Vertical`; "Stop waiting to feel motivated": `MotivationVertical`;
   comfort zone: `CageVertical`; hard now/easy later: `PathsVertical`; discipline vs regret: `ScaleVertical`;
   private shows in public: `PrivateVertical`; 1% better: `CompoundVertical`;
   you in 6 months: `SixMonthsVertical`; nobody is coming: `NobodyVertical`; screen time: `ScreenVertical`;
   consistency vs intensity: `ConsistencyVertical`.
4. Check clarity: transcribe the render with a local Whisper model; fix any line it mishears.

New videos can use `src/glow/kit.tsx` (`makeVideo`, `makeOutro`, `shake`, `Flash`, `Dark`, `beatsOf`)
to skip the boilerplate: a scenes file exporting `DATA` + `SCENES` is a whole video.

Design new videos vertical-first: keep each scene's graphic in a compact ~700px-wide `focus`
region of the 1920x1080 stage so it fills the phone screen.

New videos: render with `withMusic={false}` (no bed). SFX live in `public/` (whoosh, pop, tick,
impact, drop, heartbeat, riser, slam; `scripts/make_audio.py`).

## Quality bar (owner's definition of "high quality")

High quality = the viewer is hooked for the whole video and leaves feeling motivated. Every video:

- **Hook in the first second:** a striking visual landing with a direct "you" line, then an open
  question the video only answers later (curiosity gap).
- **Something changes every 1–2 s:** new object, label, slam, zoom or headline. No static holds.
- **Escalate:** stakes and visuals grow scene by scene toward one peak moment (~70% through),
  marked with sound design (riser into a slam, screen shake).
- **Emotional arc:** tension/pain → realisation → empowerment. End on a motivating command, then
  "Show up anyway."
- **Concrete and relatable:** specific everyday examples (5am alarm, sore legs), not abstractions.
- Check clarity with Whisper and fix any misheard line before delivering.
