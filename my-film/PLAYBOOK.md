# Pip What-If — production playbook (read before every new video)

**Voice (standing rule, the user's choice, 28 Dec 2026):** Pip always uses the normal, older, less squeaky voice: Kokoro `am_puck` at its natural pitch (`say(text, PIP, speed)` with `PIP = "am_puck"`), as in the videos up to The Match. Never pitch Pip up. The acted vidIQ voice at pitch 1.17 (list, drag, ball) is retired for him. Use speed, pauses and short lines for the acting. Side characters keep their own voices.

Rules learned from real numbers. Update the scoreboard after every post.

## Scoreboard (checked 15 Dec 2026)

| Video | Format | YouTube | TikTok |
|---|---|---|---|
| Hole through Earth | V2 (voice, 35 s) | 938 views in ~10 h, breakout score 187 (channel record) | 242 views, 5 likes, 0 comments, 0 shares |
| Moon at ISS height | V2 (voice, 35 s) | 467 views in its first hour (channel record speed) | 341 views, 7 likes, 2 comments, 0 shares |
| Old V1 average | silent, 60 s | ~1.2K over several days for the good ones, ~10 for the duds | 100–600 |

**Read:** the V2 format works on YouTube, so keep it. TikTok stalled at the first test pool: about 2% likes, zero shares, almost no comments. That points to a weak first 2 seconds and nothing worth sharing, not a bad topic.

## Why the V2 videos stalled on TikTok (frame-by-frame review)

1. **The hook has no stakes and no motion.**
   - Moon: after 0.5 s the Moon is a grey ceiling and Pip stands still, back to camera, for 2.5 s.
   - Hole: a top-down view of the top of Pip's head.
   - In both, there's no face, no emotion and no danger.
2. **The first line is neutral.** "The Moon just dropped to 400 km" and "You jump into a hole" are statements. Winners open with a consequence: "You'd have 2 hours to live."
3. **The best moment comes too late.** The Moon ripping apart happens at 26 s and the core at 11 s. TikTok decides at 1–3 s.
4. **Three texts say the same thing at once.** The hook title box, the big captions and the voice all repeat the line. That's clutter, not emphasis.
5. **The voice sounds like AI.** It's calm, flat and the same pitch throughout, and TikTok viewers spot TTS.
6. **Pip is a passive tourist.** Pip watches things happen and has no goal and no reactions. The only character people have commented on was the elephant, so personality gets comments.
7. **There's nothing to share.** A share needs a "send this to your friend who…" moment, such as an absurd image or a fact that sounds fake. Ours are informative, not shareable.
8. **The ending question is low stakes.** "A or B" and "yes or no" are lazy. Comments come from disagreement or correction.
9. **There were bugs a viewer can see:**
   - Captions merging ("GOESSTRAIGHT"): **fixed**, the word gap is now 44 px.
   - The ISS label running off the left edge ("SS (same height)").

## Rules for the next video (non-negotiable)

**Hook (0–2 s)**
- [ ] **Frame 0 shows the most extreme image in the whole video,** used as a flash-forward. "Here's how we get here" comes after it.
- [ ] **Pip's face is visible and reacting** (terror or shock) in the first second. Never show the back of Pip's head in the hook.
- [ ] **The camera is already moving on frame 0,** with a fast push or a whip. Never a static wide shot.
- [ ] **The first spoken line is a consequence or a threat,** at most 8 words. "Premise: X" is banned; "You'd be dead in 2 hours" is the style.
- [ ] **The hook text box says something the voice doesn't.** Use a 2–5 word stakes line (e.g. "2 HOURS TO LIVE") or drop the box. Never repeat the voiceover.

**Body**
- [ ] **One "wait, WHAT?" fact every 5–7 s,** each with a picture.
- [ ] **Pip has a goal and an obstacle** (e.g. trying to catch the train, protect Lemon or win a bet). Pip reacts on screen at least every 6 s.
- [ ] **At least one recurring side character.** Bring back Lemon, or a new elephant-style favourite.
- [ ] **One share moment,** a "no way that's real" fact plus an absurd visual, between 10 s and 20 s.
- [ ] **One big number on screen at a time** (this is working, keep it).
- [ ] **25–32 s total.** Cut to the bone; 35 s was still loose.

**Voice**
- [ ] **Best: the creator records the lines.** It takes 5 minutes on a phone, in a quiet room, held 15 cm from the mouth. Drop the file in and the pipeline times the captions to it.
- [ ] **If TTS:** speed 1.2+, a different voice for Pip's own lines, and pitch and energy changes between lines. Never 35 s of one calm narrator.

**Ending**
- [ ] **End with a spicy or correctable claim, not "A or B".** Two formats:
  - "Most people get this wrong: you'd actually …"
  - A ranking ("Rank these 3 deaths").
- [ ] **The last frame cuts straight into frame 0,** so the loop is invisible and people rewatch.

**Before rendering (QA)**
- [ ] Contact sheet at 0, 0.5, 1, 1.5, 2 and 3 s, judged as a stranger scrolling: would I stop?
- [ ] No text off-screen, no merged caption words, no caption covering Pip's face.
- [ ] Full render checked for lighting differences from the stills. Outdoor sky lighting leaks into later shots unless it's cleared (see `NoEnv` in `src/tunnel/scene.tsx`).
- [ ] Audio: no clipping; loudness −14 LUFS ±0.5.

## Posting

- **Post the same video on YouTube and TikTok**, with captions that are a stakes line plus a question that invites correction.
- **Seed a comment in the first 10 minutes** and reply to every comment within the first hour.
- **Track TikTok average watch time and % watched in full** in TikTok Studio, and "viewed vs swiped away" in YouTube Studio.
  - If more than 35% swipe away in the first 2 s, the hook failed.
  - If most viewers leave around the 50% point, the middle failed.

## v3: the like-rate problem (added 16 Dec 2026)

**Data:** one video got about 4,000 views and 60 likes, a 1.5% like rate. Good Shorts and TikToks sit at 4–8%.

**Diagnosis:** people watched but had no moment that made them feel something, so they had no reason to tap. A like is an emotional reflex (laugh, "aww", "no way") or a vote. Our videos gave information and then looped.

**Rules (non-negotiable from now on):**
- [ ] **One emotional payoff beat at 65–90% of the runtime.** It must be a laugh or an "aww", not a fact. Examples:
  - Lemon wakes up with a drawn-on moustache.
  - Pip and Lemon hug to stay warm.
- [ ] **A like prompt that's part of the story, shown during that beat.** Use `LikePrompt` in `kit/v2.tsx`: a big pulsing heart, a reason, and hearts floating up from the characters.
  - The reason must tie into the story or be a vote. Good: "TAP ♥ TO KEEP THEM WARM", "♥ IF YOU'D STILL SNAP".
  - Never use a bare "like and subscribe".
- [ ] **A live counter on screen** (countdown, clock or depth) through the first half. A number that's moving is a reason to keep watching.
- [ ] **The last line is a loop line** that makes the first line hit again. Example: "It could have vanished five minutes ago" loops into "The Sun just vanished".
- [ ] **The hook shows a payoff image from later in the video.**
  - Frozen world: Pip iced over.
  - Frozen sneeze: hanging between Pip's terrified face and Lemon.
- [ ] **Reuse Pip's `fear` face in the hook.** Fear now reads with the sound off.
- [ ] **Shot changes about every 1.5–2.5 s.** In-shot camera moves count, but a static wide shot over 3 s is banned.

**Track:** like rate = likes ÷ views, per video. The target is 4% or more. If the like prompt raises likes but cuts average watch time, move the prompt later.

## v4: attention audit (added 19 Dec 2026)

**Self-review of the last batch (Sun, Stop-time, Infinite-IQ):** the ideas were fine; attention leaked in small ways.

**What went wrong:**
- **Cluttered first frame.** A big white title box plus a scorebug buried the subject. The eye had three things to read before it saw Pip.
- **Too many overlays at once.** Up to four labels on screen in the explainer beats.
- **Shots with no face.** The basketball speed shot was from behind.
- **Explainer sag.** About 12 s of "how it works" with no new image or number change: this is the retention dip.
- **Jargon.** Formulas and physics words make the viewer feel like they're in class. Scroll.
- **Comment bait only at the end.** By then most viewers have gone.
- **Too long.** About 27 s.

**Rules (non-negotiable from now on):**
- [ ] **Frame 0 = motion + face + claim.** A sound hit on frame 0. The hook tag is one compact line (a pill, not a box).
- [ ] **One focal point at a time.** No more than two text elements plus captions on screen.
- [ ] **A face in every shot.** If the subject is an object (phone, coin), a reaction face cuts in within 2 s.
- [ ] **A mini-payoff every ~3 s.** This can be a number jump, a reveal, a joke or a new place.
- [ ] **Second person and the viewer's own stuff.** Use "your phone", "your money", not "an object".
- [ ] **Vote or guess prompt at 2–5 s.** Examples: "COMMENT: CASE or PENNY", "WHY? GUESS IN THE COMMENTS".
- [ ] **No formulas on screen.** Say it in pub words: "hits as hard as the 20th floor".
- [ ] **A real-world receipt near the end.** One true story or number the viewer can check. It earns the share.
- [ ] **Target length 22–26 s.**

## v5: competitor teardown + self-diagnostic (added 21 Dec 2026)

**Who we're up against.** Zack D. Films (3D "what happens if", reportedly ~24M subs; biggest short ~31 s, 250M+ views) and the 2026 wave of AI "What would happen if" shorts (skeleton/3D-body style, broad topics like "$1M every minute").

**What they do better than us**
- **One continuous scenario.** The viewer stays inside one situation that escalates stage by stage. We kept cutting away to diagrams, maps and metaphors, and every cutaway is a chance to scroll.
- **Body-visceral, universal topics.** "What happens to YOUR body" beats physics trivia. Anyone with a body is the audience.
- **Constant motion.** The camera never sits still and the character is always doing something.
- **Minimal text.** Usually just captions plus one number.

**What we do better (keep it)**
- Recurring characters (Pip + Lemon) are a brand. Faceless AI channels have none.
- Real-story receipts make the video shareable and believable.
- Live counters give the eye a reason to stay.
- Comment and like prompts written for the topic, not generic.

**Rules added**
- [ ] **One continuous scenario, staged escalation.** No cutaway diagrams. Explain through what happens to the character.
- [ ] **Max one overlay + captions.** The HUD counter counts as the one; drop it when a story card is up.
- [ ] **Broad + visceral topic.** It should apply to anyone: sleep, breath, hunger, cold, falling, the body.
- [ ] **The counter IS the hook.** Big on frame 0, then it shrinks to a pill.
- [ ] **Myth-bust beat early.** "You don't explode." The viewer's wrong belief is the retention hook.
- [ ] **Callback ending.** Lemon closes the loop with a joke line that rewards the watch.

## v6: the mute test (added 22 Dec 2026)

**What went wrong with NoSleep and NoSuit.** They were delivered without a dense frame check. Watched back at 2 fps:
- The voice told the story while the picture stood still: the same ball facing camera, talking-head style. Nothing worked on mute.
- NoSleep: ~4 s of a near-black motionless bed, a dark brown hook where nothing happens for 2.3 s, a joke that never reads.
- NoSuit: ~5.5 s (23%) of two characters smiling while the voice describes a man passing out. The danger was never shown.
- Captions covered mouths, and the HUD sat under TikTok's top tabs.

**Hook research (mostly creator blogs, so treat as advice, not proof).** They agree on: start mid-action, show the problem or payoff in frame 0, put the hook on screen for muted viewers, move from the first frame, open a question the viewer wants closed.

**Rules added**
- [ ] **Mute test.** With no sound and no captions, can a stranger say what is happening in every shot?
- [ ] **Frame 0 is the poster.** The biggest image of the video is already on screen and already moving. No build-up.
- [ ] **A physical event in every shot.** Something hits, falls, swallows, bursts or arrives. Nobody just stands there.
- [ ] **No pose held longer than ~1.5 s.** If the line is long, change the angle or the action.
- [ ] **Face the emotion.** If the voice says danger, the face shows danger.
- [ ] **No dead frames.** The character (or the thing being explained) is lit and in frame, always.
- [ ] **Loop it.** The last frame leads into the first, so a rewatch starts by itself.
- [ ] **Keep out of the way.** Captions below the mouth; nothing important in the top ~230 px.
- [ ] **Dense review before delivery.** Draft every 14th frame, fix, then check the final at 2 fps. Never deliver from a handful of stills.
- [ ] **Show the calculation as a calculation.** Numbers we worked out ourselves go in the pinned comment with the working.

**Tools:** `src/kit/sea.tsx` (ocean, sky, spray), `src/crowd/world.tsx` `Heads` (thousands of fruit people), `src/gulp/whale.tsx`.

## v7: the clock and the promise (added 22 Dec 2026)

**What the channel numbers say.** Nearly every normal Short finishes between about 850 and 1,460 views, whatever the topic (penny 938, basketball 1,056, Moon 1,250, core 1,237, giant animals 1,460). When the topic changes and the result doesn't, the topic isn't the limit. The likely limits are the first two seconds (swipe-aways) and how few people react: 4–18 likes and almost no comments per video. Whale had the fastest start so far (825 views in about 2 h).

**Honest limit of that read.** vidIQ doesn't show viewed-vs-swiped or retention. Only YouTube Studio does. Check both there before trusting any theory.

**What was wrong with whale and human ball**
- Compositions held for 1–3 s with nothing new in them.
- Washed-out skies and pale grading.
- The middle sagged because there was no visible goal to wait for.
- The ending wasn't promised at the start, so there was no reason to stay for it.

**New rules**
- [ ] **Promise the ending in the first 3 seconds, then show progress towards it** (`kit/hud.tsx` Readout: live number, bar, goal label).
- [ ] **Something changes on a clock the viewer can predict** (doubles every second, each one 1.5x bigger, floors running out). Small channels with breakout Shorts mostly use this shape.
- [ ] **One hook type per video, and write down which**, so results can be compared.
- [ ] **No composition held past ~2 s** without a cut, a new object or a gag.
- [ ] **Show the action, not where it's going.** The chase camera must keep the moving thing in frame.
- [ ] **On-screen numbers must agree with each other** (lift display vs signs on the wall).
- [ ] **HUD, captions and faces never overlap.** Check at the moment of the joke, not just at the cut.
- [ ] **Captions need a colour that isn't in the shot** (yellow over pink gum, not pink).

**Hook test running now**

| Video | Hook type | First line | Result after 48 h |
|---|---|---|---|
| Gum | Clock with a promise | This bubble doubles every second. | |
| Domino | Impossible claim + tension | This domino's smaller than a pea, and Pip's about to sneeze. | |
| Lift | Choice under threat | Your lift just snapped. Do you jump? | |
| Gravity | Survival clock | Gravity doubles every second. How long do you last? | |

**Reading the test:** wait 48 h and at least 1,000 views each. Compare viewed-vs-swiped first, then average percentage viewed. Make the next batch in the style of the winner.

**Posting:** one a day, spaced out. On 14 Dec three went up within 3 minutes and finished between 4 and 1,460 views.

**New kit:** `kit/land.tsx` (Air, Land with real curvature, Deck, makeTown/Town that can be crushed per building), `kit/hud.tsx` (Readout, pill, fade), `scripts/v7kit.py` (sound design), `v2voice.voice(starts=…)` for lines that must land on a clock.

**Render speed:** one render does all its 3D on a single processor thread, whatever `--concurrency` says. To use the machine properly, run up to three videos at once as separate `remotion render` commands with `--concurrency=2` each, not one after another with 4.
**Audio renders** need `--browser-executable` too, or they try to download a browser and fail.
**Mix check:** the voice should sit at least 8 dB above music and effects on every line. `Sounds` has a `duck` prop for this.

## v8: survival choices (added 22 Dec 2026)

**What was wrong with the v7 batch**
- Cameras eased to a stop at every cut, so each shot died before the next one started.
- Characters slid instead of running, and hands floated near things instead of holding them.
- Domino held one side angle from 4 to 12 s; the lift brake was filmed from an angle where nobody could tell what it was; gravity had 2 s with no new information.
- Four unrelated ideas: nothing told a viewer why they should come back.

**Format: "your gut gets it wrong"**
1. Frame 0 is the danger, already happening, with "you" or "your" in the first line.
2. Ask a two-way choice by 1.5 s (`Vote`). Lemon confidently picks the wrong one.
3. Show why it's wrong, with one number that surprises.
4. Give the right answer in three steps or fewer. It has to be real advice from an official source.
5. One true story or fact nobody expects.
6. Lemon's callback joke, then `NextUp` names the next danger. That is the reason to follow, so post them in order.

**New rules**
- [ ] **No camera stops at a cut.** Use `glide`, never a plain ease that lands before the cut.
- [ ] **Every pose change has a wind-up and a wobble** (`windup`, `spring01`, `ring`).
- [ ] **Running uses `run` + `stride`; holding uses `handL`/`handR`.**
- [ ] **Portrait is narrow:** two characters need the camera at 3.3 m or further, about 0.45 to 0.6 either side of centre.
- [ ] **Check the hook with the sound off at 0, 0.3 and 0.9 s.** The first tsunami draft had the sea already gone, so nothing vanished.
- [ ] **Smoke and flashes never hide the characters for more than half a second.**
- [ ] **No more than 3 flashes in any second** (photosensitive viewers, platform limits). Lightning gets one clean fade, never a flicker. Measure the final video, not the draft.
- [ ] **Real tragedies:** keep the joke on Lemon, never on the event or the people in it.
- [ ] **Safety advice is checked against an official source before the voice is recorded.**

**Hook test**

| Video | Hook type | First line | Result after 48 h |
|---|---|---|---|
| Car | Choice under threat | Your car's sinking. Do you open the door? | |
| Bear | Choice under threat | A bear's charging at you. Do you run? | |
| Lightning | Body sign | Your hair just stood up. Lightning's picked you. | |
| Sea | Something's missing | The sea just vanished. You've got minutes. | |
| Pan | Choice at home | Your pan's on fire. Do you grab the water? | |

**New kit:** `kit/motion.ts`, `kit/beast.ts` (animals with real fur), `kit/nature.tsx` (grass, woods, mountains), `kit/fx.tsx` (lightning, rain, fire, RoomLight), `kit/auto.tsx` (a car you can sit in), `kit/quiz.tsx` (Vote, Tag, NextUp), `tide/world.tsx` Bore (a tsunami front), `car/world.tsx` Lake (water in section).

---

# v9: one weird rule that keeps getting worse (23 December 2026)

The survival quizzes felt samey. This batch drops the quiz. Each video is one rule, stated in the first line, and every few seconds that rule costs more.

**Format: "the rule"**
1. Say the rule in one short sentence, and show it happen within the first second or two.
2. First cost is tiny and funny (breakfast). Second hurts (your birthday). Third is absurd (600 days).
3. One real number in the middle, so the joke is also worth sharing.
4. The clever way out fails, and it fails because of the rule.
5. The last line lands on the viewer: "you've blinked five times since this started", "check yours", "first thought, go".

**New rules**
- [ ] **No recap, no "comment below" speech.** The last line is a question or an accusation, then cut.
- [ ] **Something on screen counts:** clock, depth, timer, money, you/it bar. A moving number is a reason to stay.
- [ ] **Captions sit at 72% of the height.** Mouths and eyes stay above that. Aim the camera lower to lift the faces.
- [ ] **Ten of anything has to fit.** Check both edges of the frame, then stack in rows.
- [ ] **Props stay between shots.** The hard hats vanished for one shot in the first lift draft.
- [ ] **Send new videos on their own.** Old re-uploads go in a separate message.
- [ ] **Measure flashes with the flash script on the final file,** not on the draft.
- [ ] **Render finals in parts** so a restart costs minutes, not the whole video.

**Hook test**

| Video | Hook type | First line | Result after 48 h |
|---|---|---|---|
| Blink | Impossible rule | Every time you blink, you skip an hour. | |
| Lift down | Trapped | This lift only goes down. | |
| Shadow | Something's wrong | Your shadow just moved without you. | |
| Thoughts | Embarrassment | For sixty seconds, everyone can hear your thoughts. | |
| Ten doors | Greed vs risk | Ten doors. Nine have cash. One eats you. | |

**New kit:** `kit/room.tsx` (a room that can age and rot), `kit/lids.tsx` (full-screen eyelids), `kit/think.tsx` (thought clouds), `scripts/v9kit.py` (ticks, creaks, coins, chomps), `doors/world.tsx` (Door, Monster, CashBurst, Pile), `deep/world.tsx` (lift, shaft, mine), `bear/bear.tsx` polar bear, `Pip` `ink` (living shadow).

**Whose channel it is (from the owner, 23 December 2026):** it's Pip's channel. Lemon is a small side character, not a co-star.
- [ ] Pip is in the first frame, drives the story and gets the last beat.
- [ ] Lemon gets one or two short gags per video, and only when they make Pip's problem worse.
- [ ] Never call it "Pip and Lemon" in captions, titles or prompts.

## v10: what the numbers said on 23 December 2026

**Posting:** the 4th or later Short on the same day got 1–14 views, 7 times out of 7 (12, 13, 14 and 22 Dec). No other listed Short finished under 100. It's a pattern, not a proven cause, but post 2 a day at most.

**Best:** the snapped lift on TikTok (1.5K views; the other nine have a median of 236). **Worst:** human ball (1,525 views, 5 likes, 0.33%). The average like rate on the 22 Shorts above 800 views is 0.83%.

**Mistakes to design out**
- [ ] Pip leaves the screen: human ball 0:06–0:12, lift 0:12–0:16. Keep him in every shot.
- [ ] The story stops for a fact. Facts have to happen to Pip or go.
- [ ] Endings land on a fact, not a feeling: 2 shares in total across the last 10 TikToks.
- [ ] Pip wants one thing, and his own actions cause each step that makes it worse.

**Pip stories built from v10 (23 December 2026)**

| Video | One want | Clue in frame one | Turn | Result after 48 h |
|---|---|---|---|---|
| The Last Hug | Save his friend | The snowman's arm points at the freezer | "He was never waving." | |
| The Rope | Win a tug of war | The rope is tied to his own waist | "And it's tied to him." | |

- [ ] **Hide the twist in plain sight.** Put the clue in the first frame and in every shot after it, so the reveal can replay it and people rewatch to check.
- [ ] **If Pip has to leave the frame, he's back inside half a second,** and he comes back funnier than he left.
- [ ] **Keep running damage on him** (spines, cactus hat). The state carries the joke between shots.
- [ ] **End on the mistake starting again,** so the last frame runs into the first.

**New kit:** `rope/world.tsx` (tiny planet, `ropePath` round it, `Belt`, `bodyW` for where a point on Pip is), `hug/world.tsx` (snowman that melts, freezer, garden, kitchen).

## v11: making people press like (24 Dec 2026)

**The numbers.** Retention is fine (whale 93.7%, human ball 107.6%, gravity 79.1%). Likes are not: most Shorts sit at 0.2-1.5% likes per view. Best: core gets cold 1.46%, hoops 1.23%, canyon 1.15%, flat Earth 1.10%, thoughts 1.05%, giant animals 1.03%. Worst: rope 0.23%, human ball 0.35%, ants 0.37%. On the thoughts Short, 50% swiped away before it started.

**What that says.** People finish the video and feel nothing they want to thank. The worst three are pure spectacle or pure gag. Small animated channels that reach 5-15% nearly all show the same thing: a kindness that was hidden until the end.

**Rules**
1. Weird-rule or danger hook stays (it earns the watch). The payoff is kindness, never just a twist.
2. Frame 0 is a big moving face with the problem readable on mute.
3. No narrator and no captions over the emotional peak. Music, faces, movement, 2-4 s.
4. Hold the last feeling 1.5-2 s before the loop. An instant loop leaves no moment to press like.
5. 24-30 s, 50-75 words.
6. Every video in a batch is a different genre (creepy, comedy, awe, sad, action).
7. Finish pass: `src/kit/look.tsx` (bloom, contact shadow, focus blur) as the last child of Stage. About 40% more render time.
8. Max 2 Shorts a day. The 4th on one day has died 8 times out of 8.
9. My own scores were wrong on The Rope (8.5 given, 2 likes earned). Score "would I thank them for this?" separately from "is it funny?".

**Batch built on these rules:** under (monster under the bed), mayfly (one-day friend), cloud (rain cloud), whale52 (52 hertz whale), float (gravity off for Pip only, tests a story-linked like prompt).

**What the first swarm taught us (24 Dec 2026)**
- Changing which effects `<Look>` uses mid-render (for example `ao` from above 0 to 0) froze the picture in one build. Keep the set the same through a video where you can, and run freezedetect with d=0.12.
- Build one video in isolation with its own entry file (`src/entries/<name>.tsx`), bundle and public folder. Five can then run at once without touching each other.
- Read every sign and counter on the full-size frame. Both late fixes were text that was cropped or overlapping.
- To measure: after 48 h compare likes per view on these five against the old 0.83% average. Float's "Your turn" ending is the only like prompt.

**Christmas one-off (25 Dec 2026): santa**
- "Santa has never stopped at Pip's house." Pip tries a sign, lights, a runway, then hides as the tree. The sack is empty because his house is last, and Pip had a present for Santa all along. The empty stocking and the empty sack let out the same moth.
- Glow on a white beard burns out fast: keep `Gift` glow under 0.15 when it sits next to white.
- Two characters under one blanket need `tuck: 1`, or the shoes poke through.
- Hands that cross a face ruin the shot. Hold props from the near side.

**Living crayon (25 Dec 2026): draw**
- "Everything Pip draws comes to life. He can't draw." The fifth leg is red so people can follow it. The dog hides it, Pip snaps the eraser and draws himself a blue one.
- `src/draw/crayon.tsx` is reusable: `wax()` for the scribbled fill, `ink()` for the outline that redraws 8 times a second, `lump()`/`cut()` for shapes baked at real size, `Word` for handwriting, `Burst` for the pop lines. Clean Pip next to scribbly things is the strongest look so far.
- Pop things off paper by scaling z from 0.03 to 1 with a spring. Going back is the same in reverse.
- Never name a constant `OUT` in an audio script: audiokit uses it for the folder.
- Aim the camera low so feet sit above the captions. The legs were the joke and the words covered them at first.
- Say "eraser", not "rubber": in the US it means something else.

**The Moon just hatched (25 Dec 2026): hatch, one video made by a swarm**
- How the swarm worked: three critics picked the idea from eight, one director fixed the beat times and wrote the shots, three builders made the creature, the sets and the sound against a written interface, then two critics tore up the draft. Splitting one video by craft gave a much better look than one builder doing everything.
- The critics' best catches: a blanket seen edge-on reads as a plaster (tilt it to the camera), one set-up held for five seconds is a jump cut, a character vanishing between shots, and the emotional beat being the shortest one.
- `src/hatch/creature.tsx` (fur, Moon, Baby, Paw, FluffCape) and `src/hatch/world.tsx` (Roof, Street with flood, Room with a roof that lifts, Above) are reusable.
- Speed: these sets cost about 3.5 s a frame. Turning off contact shading and focus blur in `<Look>` brought that to 2.3 s with no visible loss, because haze and fur already do that job.
- `Blanket` `drape` is a radius: 0 means flat, but small values curl it into a ball. Ease it from big to small, never up from 0.

## v12: what the numbers said on 25 December 2026

**The ceiling moved.** The Last Hug ("He was never waving") reached 2,780 views in about 24 hours, the channel record. Before it, only human ball had passed 1,460 (it is now on 2,083). Santa had 911 views and 9 likes (0.99%) after 6 hours. Both are stories with a kindness hidden in them. The Rope, a pure gag, has 4 likes from 1,161 views (0.34%).
**Still weak:** The Last Hug's like rate is only 0.68%. A sad ending got it watched, not liked. Kindness that costs something and then comes back is the next thing to test (hatch, draw).

**Hooks, measured for the first time** (engaged views as a share of all views, older videos only)
- Best: teaspoon 69%, Moon close 61%, core goes cold 59%, giant animals 58%, silence illegal 57%, flat Earth 55%.
- Worst: the penny choice 29%, basketball 34%, swallowed by a whale 39%, engines out 40%, Sun vanished 42%.
- Reading: something impossible already happening to the world keeps people. A choice, a sport or a real-life situation loses them in the first seconds. Small sample, and the older videos were longer, so treat it as a lean, not a law.
- No figures yet for anything posted from 23 December on. Check again from 28 December.

**The reusable prompt is in `PROMPT.md`.**

**Everyone turned to stone (25 Dec 2026): stone, the first video made with PROMPT.md**
- Eight ideas, three critics. "The world pauses" won two votes but repeated the stopping-time Short, so its best part (nine years to save a duckling, then the duckling pays it back) moved into a new premise. Turned to stone also fixes the critics' worry that a frozen world looks like a still photo: weather, seasons and falling things still move.
- What the fresh critics caught in the draft: the bell and the duck were never in one picture, so nobody knew why he pushed; closed eyes while straining look like sleep; a two-frame flash of colour reads as a glitch (give it 0.5 s); the old duck needed the same scarf to be recognised; two shut pairs of eyes for two seconds is a dead frame.
- Time tags ("YEAR 1, 3, 5, 9", then "YEAR 18") explain a jump in time faster than any line.
- `src/stone/petrify.tsx`: wrap anything in `<Petrify>` and it turns to carved stone or back as a wave passes. Works on every standard material.
- `src/stone/cast.tsx` (Duck of any age, PipBeard, seven townspeople, Pigeon) and `src/stone/world.tsx` (Square in six seasons, golden Bell, Shock, Dust, Chips) are reusable. About 1.7 s a frame.

**Pip fell through the floor, so did his fish (25 Dec 2026): fall, built to be as busy as possible**
- One continuous 15-second fall through 15 rooms, a floor breaking on the beat (128 bpm), rooms getting shorter: 5 beats down to half a beat. Then a hard stop into quiet sky. The quiet only works because of the noise before it.
- A tiny goal keeps a busy video readable: "Got it / Lost it" three times. Without the fishbowl it is only wallpaper.
- Busy means things cover his face. Rules that fixed it: camera stays above each floor until it has gone, front chunks fly sideways within two frames, dust rings are only drawn behind him, glass bowls need a strongly coloured fish.
- **Fast room changes flash.** Bright and dark rooms back to back gave 8 brightness swings a second (limit 6). Keep neighbouring rooms at a similar brightness and change the colour instead. Measure the fast parts small before the full render (`--scale=0.2`, then the flash check): one minute instead of thirty.
- Old characters hidden in the rooms are the reason to rewatch and the pinned-comment question.
- `src/fall/shaft.tsx` (floors that break, Burst, Ring, Streaks), `src/fall/rooms.tsx` (19 rooms), `src/fall/fish.tsx` (Fish, Bowl, Bed) are reusable.

## v13: what big animated accounts do, and three videos built on it (26 and 27 Dec 2026)

**From our own numbers:** only 40 to 60% of views count as engaged on most videos (The Last Hug 47%, best teaspoon 69%). The first second is the leak, not the length. The two newest stories had the best like rates yet: whale 1.6%, rain cloud 1.2%, against about 0.7% before.
**From competitors** (vidIQ breakdowns, one full script): the whole premise as one sentence on frame 0; someone to lose; a countdown you can see; one object planted early that pays off; looks bad, turns sweet; many big TikTok stories run 1 to 3 minutes.

**words: "Pip has 10 words left." (62 s, the first over a minute, for TikTok's reward rules)**
- He says exactly ten words, and the counter lets people count along. The last four go to a stranger, who kept them.
- Shared by two directors, split at a cut, with one director owning both the opening and the ending so the loop matches.
**tall: "Every time Pip helps someone, he shrinks." (33 s)**
- The growing rule has to be shown before it is needed (the pear tidies his leaf at 3.6 s and he pops up a hair).
**match: "The sun went out. Everyone got one match." (31.5 s)**
- The ending causes the opening: the moth blows, and frame 0 is the sun going out.

**Lessons**
- Three critics with different jobs (bored scroller, editor, "would I like it?") on the script before anything is built was the best-value step so far. They found a broken loop and a plot hole for almost nothing.
- Eleven builders at once used up a whole 5-hour usage limit. Next time: critics, then at most 3 or 4 builders.
- Pip's orange turns red under blue light. Lean his peel toward yellow at night (`dusk()` in `src/match/hero.tsx`, `color` on `Fruit`).
- Captions land on his mouth in close-ups: check every close-up with the caption on.
- `final_lin.sh` style mastering (one fixed gain and a limiter) keeps quiet scenes quiet; loudnorm flattens them.
- Reusable: `src/words/cast.tsx` (Counter, WordBead, Comets, Blueberry, Nan, 8 Folk), `src/words/world.tsx` (town, porch, rain street with reflections, piano), `src/tall/world.tsx` (night funfair, drop with refraction, coaster), `src/tall/cast.tsx` (ant, ladybug, snail, pear, kid), `src/match/world.tsx` (Sun, Country with rivers of light), `src/match/cast.tsx` (Moth, Flame, Match, Crowd).

## v14: a story told by Pip himself, with acted voices (27 Dec 2026)

**list: "My Nan's to-do list comes true." (68.6 s)**
- Inspired by the shape of a big first-person animated short (rule, daily gags, he gets control, misuses it, twist), never by its story, look or characters.
- Pip talks to us like a mate instead of a narrator talking about him. Short lines, jokes said flat, and pauses for the picture.
- The hook takes place after the ending. Clive the penguin already has a moustache in second 1 and nobody explains it until second 66. The last line ("She SO knows") runs into the first ("My Nan doesn't know this").
- The line that matters (SOMEONE TO LOOK AFTER) is on the board, faint, in every board shot from Monday on.

**Voices**
- vidIQ `dialogue` gives acted turns with tags such as [whispering] or [voice breaking]: 1 credit per 100 characters, so the whole script cost 9 of the free daily credits. The download needs assets.vidiq.com in the allowed hosts.
- `scripts/make_list_audio.py` cuts one take phrase by phrase on to fixed times and turns the same voice into a kid (pitch 1.17), a giant (0.56) and a snail (1.30). Reusable for any script.

**Lessons**
- Place the phrases first, write timeline.ts from them, then build. Nothing had to move afterwards.
- Look at the directors' first rough sheet at once: a glove that looked like a pair of legs, an upside-down snail and a camera inside a tree were cheap to fix on day one of the shot.
- Three builders, then two directors and a composer still reached the 5-hour limit. Finish the last fixes yourself instead of restarting the agents.
- A hand that follows every pen stroke in a close-up flickers (16 swings a second). Average the pen path for the hand and let only the ink follow the strokes. Make dust the colour of what broke, not white. `flt.sh`-style tests of a few seconds at quarter size find this in a minute.
- Never hide the emotional moment behind the hand that causes it: cut to the face.
- Reusable: `src/list/kitchen.tsx` (kitchen, board that writes, wipes and smears, cloth, bath), `src/list/outside.tsx` (lane, shoe march, iceberg, sea of cats, clouds), `src/list/cast.tsx` (Clive, NanL with arms that reach, SnailPip, Tache, Tie, GiantHand, Kitten).

## v15: two tall tales with a clue in plain sight (28 Dec 2026)

**What was doing well in animated story shorts (vidIQ, 28 Dec)**
- YouTube: "If I touch that man, he dies." 8.4M views from a 5.1K-subscriber channel, 45 s, about 110 words. A first-person rule with stakes in line one, one object that keeps coming back, and the enemy turns out to be a friend. Kindness stories ("She Broke Her Piggy Bank to Save Him") 2 to 5M.
- TikTok: "In this town, size is all that matters" 2.6M (304 times the channel's usual). One odd rule about a whole place, said as if it were normal.
- Our channel: stories under 26 s keep 80 to 106% of the video watched, 50 s and longer explainers about 50%. Best is "He was never waving" (2,919 views, 20 likes). Comments and shares are close to zero, so every new video needs a question worth answering.

**The four ideas:** my dragon is a chicken 9.5 (built), town on 99 balloons and a hedgehog 9 (built), "If I stop running, the Earth stops" 8, "Every time I hit snooze, everyone's day restarts" 7.

**drag: "This is my dragon. He's a chicken." (41.4 s)**
- The gas can's needle falls to EMPTY on Tuesday, at the front of the picture, and nobody mentions it. The chicken breathes fire on Wednesday anyway. The replay with a red circle is for the people who missed it, and a reason to watch again.
**ball: "My town is held up by ninety-nine balloons. And a hedgehog just moved in." (41.4 s)**
- The danger is clear in line two and nobody has to explain it. A counter on screen makes every pop matter: 99, 98, 31, 400, 1.
- What he was thrown out for is what saves them. He pops the balloons to the tune that has been playing since second 0.
- The last line has the same shape as the second: "And a mole just moved in."

**Lessons**
- Portrait framing: half the width you can see = distance x tan(fov / 2) x 0.5625. Work it out before placing two characters. Guessing cost a full round of fixes in both videos.
- Give the counter its own strip of the picture. Signs and beams behind it make both unreadable: `sign={false}` in close shots.
- A thing that grows in front of a face hides the acting. Keep it at mouth size and let it grow after it leaves.
- In a crowd of 400 balloons the hero has to be on top of the pile with sky behind, never inside it.
- If something sinks, the ground needs a real hole (`holeG` in `src/ball/town.tsx`).
- Reusable: `scripts/v14voice.py` and `scripts/v14kit.py` (voice cutter, instruments), `src/drag/lib.tsx` (shots, curves), `src/drag/cast.tsx` (Keith, Dragon, GasCan), `src/ball/town.tsx` (floating town, sky from noon to space, meadow, 400 balloons), `src/ball/cast.tsx` (Norman, Mole, Bal, Burst, corks).

## v16: two "the ___ just..." disasters, built from the Studio numbers (29 Dec 2026)

**YouTube Studio, 8 to 28 Dec, 39 videos:** 37,163 views, 18,417 engaged (50%), 78% watched on average, 287 likes (0.8 per 100 views), 13 comments, 2 shares, 41 subs (1 per 900 views).
- Most people staying past the swipe: Teaspoon 69%, Moon 61%, Core 59%. Fewest: 1p 29%, Basketball 34%, Whale 39%. The good ones show the disaster in the first frame; the bad ones need reading.
- Length: under 25 s keeps 92% of the video watched, 30 s and longer 60%. Over 100% (people rewatching): engines 107, ball 106, space 104, blink 102.
- **Targets:** 60% engaged, 95% watched, 1.5 likes per 100 views, 1 sub per 400 views.

**slip: "The ground just stopped working." (21.5 s)** and **loud: "Space filled with air. Now we can hear the Sun." (21.8 s)**
- The disaster is already happening in frame one, the first line is short, and both run back into their first shot with no end card.
- One clock on screen: metres to the truck, decibels from the Sun. It says what matters with the sound off.
- One open question early, answered at the end: how do you move with no friction, what is Nan shouting.
- The loud one hides its ending in plain sight: the bath fills up in the window behind Pip in every shot.
- Science checked: throw something and you slide the other way; about 100 dB at Earth is a scientist's estimate, quieter on the night side.

**Lessons**
- Work out the camera from the numbers first. A face behind a hedge or a caption is the most common fault: lift the character, not only the camera.
- An arm drawn across a face means left and right are swapped. Check it on the first still.
- A shader with `toneMapped: false` that writes screen colours comes out pale: raise them to the power 1.9 before `colorspace_fragment`.
- Type-check before the final render starts, not during it: with all four cores busy it took over 100 seconds.
- Reusable: `src/slip/cast.tsx` (ice cream truck, sliding cottages, sheep, chairs, laces that undo), `src/loud/cast.tsx` (singing Sun, day to night moods, house with a filling window, bath, flood, ear defenders), `Lane` props `wide`, `m`, `lit`, `bunt`.
- A striped or panelled thing wiping past the camera counts as flashing (7 swings a second with the truck, limit 6). Cut away about 0.25 s earlier: 3 swings.
- A bundle cut off by a time limit still looks like a folder but renders nothing. Do not put a short limit on bundling while a final is running.

## v17: the stars and Venus videos, thrown away and made again (31 Dec 2026)

**What went wrong the first time (the user: "very sloppy, it lacks animation and it's boring"):** Pip stood still in the old street with one arm up while a counter ran. Six shots, one camera, facts read out loud. The science was wrong too: "a day longer than its year" over a counter of 117 days (the year is 225; the day that is longer is the 243-day spin), and a black sky under "you're still seeing them".
**The rule from now on:** a fact is not a story. Before building, answer three things: what does Pip DO that causes this, what goes wrong because of it, and what physical thing happens in every single shot. If a shot is "Pip talks", cut it. 12 or 13 shots in 22 seconds, and no reused street unless the story needs it.

**stars: "I just switched off every star." (22.6 s)** He yanks a cord hanging from the sky and nothing happens. The light is still commuting, with suitcases. Four years later the stars pop off one by one, each on its own bell. Everyone has a beard. "It was the penguin." The happy jump at the end grabs the cord again and is frame 0.
**venus: "I said I'd tidy up tomorrow. So I moved to Venus." (23 s)** Tomorrow is 117 days away. Sunglasses, lead soldiers and the chair melt, the air squashes him flat, and Nan arrives behind him with a hoover because the Sun rises in the west. The hoover bursts and blows him back into frame 0.

**Checked:** NASA: 117 Earth days from sunrise to sunrise, about 465 C (melts lead), about 90 times our air pressure, sunrise in the west. Light: Alpha Centauri 4.4 years, Sirius 8.6; Deneb roughly 2,600.

**Lessons**
- Look at the whole draft, not only chosen stills: puffs of cloud blinked over Pip's face on every other frame and no single still showed it.
- Paint kinds in `outside.tsx`: 13 is grass, 5 and 14 are brick. Use 0 for rock.
- Additive beams add up: six of them at 0.4 bleach the picture. 0.2 at the lamp, almost nothing at the far end.
- Two people in portrait: a person behind has to move sideways as they come closer (x grows with distance) or the one in front hides them.
- Reusable: `src/stars/cast.tsx` (hilltop town at night, `StarSky` where 30 stars have their own switch, cords, beards, torches, light couriers, dead star), `src/venus/cast.tsx` (Venus day and night, 14 pieces of mess that can melt or be crushed, sunglasses that melt, sheet parachute eaten by acid, hoover, space bowl).
