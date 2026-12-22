# Project notes for Claude

## Video defaults (owner's standing instructions)

- **Brand / handle:** TikTok `@showupanyway` (shown as `@SHOWUPANYWAY` in the watermark and outro).
  "Show up anyway." is the sign-off line of every video.
- **Background sound:** never the oskr sound (`public/sound/default-sound.wav`; rule withdrawn 13 Dec 2026).
  Since 17 Dec 2026 (owner: "whatever you want" to the proposal) v4 videos may carry the ORIGINAL generated bed
  from `scripts/make_bed_v4.py`, and always ship in two versions: with that bed (`…MusicVertical`) and voice + SFX
  only (`…Vertical`, for adding a trending sound in the TikTok app). No other music unless asked.
  Cuts follow the narration (`"sync"` absent/false).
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
   consistency vs intensity: `ConsistencyVertical`; v2 no time to train: `Screen2Vertical`;
   v2 too tired: `TiredVertical`; v3 same 24 hours: `Same24Vertical`; v3 gym stare: `StareVertical`;
   v4 gym stare: `Stare4Vertical` / `Stare4MusicVertical`; v4 same 24 hours: `Same24v4Vertical` / `Same24v4MusicVertical`;
   v5 never feel ready: `Ready5Vertical` / `Ready5MusicVertical`; v5 time passes anyway: `Time5Vertical` / `Time5MusicVertical`;
   v5 school won't make you rich: `School5Vertical` / `School5MusicVertical`; v5 they planned your life: `Plan5Vertical` / `Plan5MusicVertical`;
   v6 they'll ask how you did it: `Laugh6Vertical` / `Laugh6MusicVertical`; v6 this is your sign: `Sign6Vertical` / `Sign6MusicVertical`; v6 paying to look rich: `Look6Vertical`; v6 I'll start Monday: `Monday6Vertical` (both voice + SFX only, owner asked for no music);
   v7 the time ceiling: `Hours7Vertical`; v7 go fail in public: `Fail7Vertical` (voice + SFX only);
   v8 would you take a hundred billion: `Trade8Vertical` (voice + SFX only);
   v8 the person beating you has your face: `Face8Vertical` (voice + SFX only).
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

## v2 standard (14 Dec 2026 review: use for every new video)

Built from studying outlier faceless shorts (white-on-black pawn-figure videos at 500K-1.4M views).
`src/glow/kit2.tsx` + `"words": true` in the script; see `src/glow/screen2/` and `src/glow/tired/`.

- **Frame 0 is a finished frame** (caption + character visible): it is the thumbnail and the scroll decision.
- **Word-synced captions** (`WordCaptions`): 1-3 word chunks, active word in yellow. No headline that
  repeats the voice, no pills that repeat it again.
- **Bait-then-twist script:** open with fake sympathy for the viewer's excuse in a calm voice
  (`af_heart`, speed ~1.0), then a twist line in a sharper voice (`af_bella`-heavy, speed ~1.2) with
  the `Invert` flip + slam. Per-line `{"speed", "mix", "pause"}` opts in the script JSON.
- **A character with a face and posture** (`Guy`: tired/yawn/shock/smug/determined) and an inner voice
  in lowercase speech bubbles (`Bubble`). Concrete props (couch, phone, desk, battery, calendar).
- **One continuous shot** (single scene), something new every ~1 s, a SFX on every event, tick on every
  caption chunk. Dead air under 1 s total.
- **End fast:** last command + "Show up anyway." then cut within ~0.5 s. No "follow for more" hold.
- Aim for 18-24 s: completion rate beats length.


## v3 standard (15 Dec 2026 review: supersedes v2 where they differ)

Problems found in v2: the character was a limbless pawn ~12% of screen height, the bottom third was
empty, one static wide shot, flat black background, dimmed "upcoming" caption words looked blurry.
`src/glow/kit3.tsx` fixes these; see `src/glow/same24/` and `src/glow/stare/`. Author directly in
1080x1920 world coords (no 16:9 stage).

- **Characters that act:** `Stick` = articulated stick figure (poses in `POSE`, `mixPose`, `poseAt`, `walk`,
  `rig()` for hand positions to attach props), face moods, `bulk`/`belly` builds. Figures ~25-30% of screen height.
- **Camera:** `camAt` keyframes (snap cuts with d=0, push-ins), `punch` zoom hits, `shake`. Framing changes every 1.5-2.5 s.
- **Depth:** `Backdrop3` (HUD rings, dust), `BgWord` (giant outline keyword per beat), `Floor` + `Reflect`
  (glossy floor), `Spot`, `Finish` (vignette + film grain from `public/grain.png`).
- **Captions3:** words appear as spoken, active word black on a yellow pill (red for pain words), heavy stroke.
- **Sound:** `sub.wav` on every cut, `click.wav` on labels, `swish.wav` on camera moves (`scripts/make_audio_v3.py`).
  Fill every pause > 0.35 s with a lead-in SFX (heartbeat, whoosh).
- **Formats that work:** split-screen "same X, two choices" (5M-view reference) and imagined-vs-reality.

## v4 standard (17 Dec 2026 review: "still looks artificial"; supersedes v3 where they differ)

The owner's reference uploads (@cryothum, @sq.mindset, @dlf.visuals, @cluberich) were measured: they are RESTRAINED.
Thin lines, calm camera, lots of black, one accent colour, one big moment. v3's constant punches/shakes/flashes,
CapCut-style yellow karaoke pills and thick blob figures read as auto-generated. Use `src/glow/kit4.tsx`; see `src/glow/stare4/`.

- **Voice (`scripts/make_voiceover_v4.py`, script format `scripts/videos/stare4.json`):** one Kokoro take per
  paragraph (not per line), `af_heart` 0.5 + `af_sarah` 0.5 (≈30% more pitch movement than heart+bella),
  +4 dB stress on each line's `em` word, varied paragraph gaps, small-room reverb, -58 dBFS room tone (never digital
  silence), one mastering chain to -15 LUFS. Play the single `voice.wav` at volume 0.85 (SFX headroom).
  Run: `python scripts/make_voiceover_v4.py <kokoro.onnx> <voices.bin> . <video>`.
- **Figures:** `Stick4`: thin line, animated ON TWOS (`twos(frame)` for every pose input), slight line boil.
- **Captions:** `Captions4`: whole sentence on screen, unspoken words grey, spoken white, the stressed word in
  italic Instrument Serif yellow; chapter pill above (THE FEAR / REALITY / THE TRUTH / YOUR MOVE from each line's `tag`).
- **Stake counter:** `Stake` top-left (label + number that counts, e.g. TIMES YOU WENT HOME 2→3, PEOPLE WATCHING YOU 3→0).
- **Camera:** slow push-ins and clean cuts per beat, no shakes, no punch zooms except ONE hit at the twist.
- **Sound:** quieter SFX (0.15-0.3), no tick per caption chunk; heartbeat under the fear section, sub at the twist.
- Bubbles/labels: `Bubble4` (outlined), `Label4` (small caps + hairline underline). No solid pills except the chapter pill.
- **Framing:** keep the floor at screen y ≈1490-1500 (`K(..., fy)` camera helper) and labels just under the feet:
  anything below ~1600 sits under TikTok's username/caption overlay.
- **Music bed:** `python scripts/make_bed_v4.py . <video>` → `public/bed/<video>.wav` (A-minor pads, dark before the twist,
  drops out 0.45 s before it, then pulse + plucks; ducked from the real voice; -25 LUFS ≈ 9 dB under the voice).
  The twist is the first line tagged REALITY or THE TWIST. Play with `<Bed4 src=... />` behind a `music` prop.
- **Encoding:** grain + line boil make Remotion's default render ~110 MB; re-encode samples with
  `ffmpeg -c:v libx264 -crf 20 -preset slow -c:a copy -movflags +faststart` (GitHub's limit is 100 MB).
- **Whisper:** base.en can loop/hallucinate on a long chunk; if a transcript looks garbled, transcribe 4-7 s segments.

## v5 standard (17 Dec 2026 review: v4 "looks horrible… artificial… make it more basic, the stick man looks bad"; supersedes v4 visuals)

Looked at the reference figures at full resolution: sq.mindset / dlf.visuals figures have NO FACE. The cartoon faces
(eyes, angry brows, mouths) were the main thing making ours look cheap; the on-twos line boil looked glitchy.
Use `src/glow/kit5.tsx`; see `src/glow/ready5/` and `src/glow/time5/`. Voice and music bed stay as in v4.

- **Figure `Fig`:** ring head (black fill, no face), thin glowing white lines, long legs (`rig5`), small on screen
  (~20% of height, `s` ≈ 1.05-1.2), SMOOTH motion (no twos, no boil). Emotion through posture only (`P5`: stand, wait,
  slump, think, sit, rack, press, point; `walk5`). Props drawn as line art (`Bar5`, a bench as 3 lines).
- **Stage:** `Backdrop5` (black, soft grey glow behind the action, faint twinkling stars), `FloorLine`, `Vignette`.
  No grain, no HUD rings, no giant background words, no spotlights.
- **Captions `Cap5`:** the whole sentence in plain bold white caps; unspoken words dark grey (#474747); the key word
  (`em`) gets a white underline as it is said. White chapter pill above. No serif, no yellow, no karaoke pills.
- **Graphics:** small outlined `Pill` labels, `Dash` connectors that draw themselves, `Meter` (labelled progress bar
  with %), `Clock` (tick ring + hand). One simple graphic per beat. Monochrome: no accent colour.
- **Camera:** still; at most a slow push-in per section and clean cuts. No shakes, no zoom kicks.
- New ideas come from the 500-idea list (`ideas.txt`, also the shared doc): pick ones not made yet.

## v6 additions (19 Dec 2026: "make them more consumerist… people who want to be rich but have no direction… hook them so they like and follow")

Keeps the v5 look; fixes v5 frames that were mostly empty and a frame 0 of grey text. `src/glow/kit6.tsx`; see `src/glow/laugh6/`, `src/glow/sign6/`.

- **Frame 0 = `HookTitle`:** the first line as a giant all-white 92px title (em word underlined); `Cap5` starts from line 2.
- **Bigger, lower stage:** `FLOOR6` 1450, figures `S6` 1.4; labels at y≈1510.
- **Numbers on screen:** money/day/screen-time counters that count up (`Counter6`, `money()`), a top-left stake that flips at the twist
  (PEOPLE LAUGHING 5 → PEOPLE ASKING HOW 3).
- **Relatable props:** phone feed of other people's rich lives, message cards (`Notif`), inner-voice `Bubble6`, bed/desk/laptop line art.
- **Audience = wants to be rich, no direction:** call them out in their exact moment (1 a.m. in bed, laughed at for the dream), no how-to; twist voice
  per paragraph (`"voice": {"af_bella": 0.6, "af_sarah": 0.4}` in the script, now supported by `make_voiceover_v4.py`).
- **Follow trigger:** `Follow6` pill under "Show up anyway." ("FOLLOW IF THIS WAS YOUR SIGN"), text only, no extra voice time.

## v7 style (20 Dec 2026: owner sent two references, a money-mindset "solo ceiling" infographic and a cluberich "start now" short)

`src/glow/kit7.tsx`; see `src/glow/hours7/` (graph format) and `src/glow/fail7/` (simple-shapes format). Voice-only renders (no bed).

- **No stick men:** a person ICON (`Glyph`: head + shoulders), in a segmented ring (`Person7`, `lit` = fraction of segments on)
  or tiny on a floor line. Helpers as small dashed-ring nodes (`Node7`) orbiting the ring.
- **One graphic that grows all video:** ring + money line chart with a white price tag at its head (`Chart7`, `Tag7`, ceiling line);
  or cards that get crossed (`Card7`), a loop, blocks that turn into stairs. Groups shrink/move to make room for a comparison.
- **Captions `Cap7`:** small sentence-case words appear one by one with a blur-in; `big` words huge caps, `it` words thin italic serif
  (script fields `"big": [...]`, `"it": [...]` per line, copied into the timeline by `make_voiceover_v4.py`). First line fully shown at frame 0.
- **Labels:** tiny tracked caps (`Label7`), no outlined pills. Big numbers via `Big7`. End pill `End7`.
- SVG gotcha: a glow `filter` on a perfectly horizontal `<line>` makes it disappear (zero-height bbox): use a thin `<rect>`.

## v8 standard (22 Dec 2026 diagnostic of v7: "alright, could be better"; keeps the v7 look, fixes its retention problems)

Measured against the 70K-like reference: v7 changed 8-24x less of the screen, its first 3 s were almost frozen, graphics were
small, and captions drifted 0.15 s on average (0.46 s worst) from the voice. `src/glow/kit8.tsx`; see `src/glow/trade8/`.

- **Hook = a question the viewer answers in their head** (an offer, then a catch), and the script uses their answer against them.
  Frame 0 is the finished thumbnail and the camera is already moving. The last frame matches the first so it loops.
- **Camera never stops:** `Cam8` (one world, whips/push-ins/pull-outs, drift, `hits` on key words). No hold over ~0.5 s.
- **Things break, burn, fly:** `Ring8` (life in years / day in hours), `Burst`, `Shock`, `Money8`, `Notes`, `Phone8`, a scale, a 365-day grid.
  Every key word has its own visible event and SFX (`scripts/make_audio_v8.py`: shatter, rewind, suck, thud, coin).
- **Real word timings:** after the voiceover run `python scripts/align_words.py <sherpa-onnx-zipformer-small-en dir> . <video> --write`
  (model: k2-fsa/sherpa-onnx releases, asr-models, `sherpa-onnx-zipformer-small-en-2023-06-26`).
- **Captions `Cap8`:** 60px, big words ~117px, fixed layout. Keep graphics below y ≈ 680 when captions run 4 lines.
- **Check before delivering:** `python scripts/motion_check.py - out/<video>.mp4`: aim for >5% changed px/step, first 3 s >8%, static 0%.
- **Second v8 format (`src/glow/face8/`): you vs the you who started.** Two rings, a coin-flip reveal, a side-scrolling flat year that
  takes off, a fork with a roulette. `Cap8 hook={1.22}` enlarges the first line. Give the payoff line ~20 frames of gap after it.
