# Pip What-If — production playbook (read before every new video)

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
