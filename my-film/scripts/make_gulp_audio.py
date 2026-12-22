"""Voiceover, music and SFX for "You just got swallowed by a whale" (PLAYBOOK v6: works on mute, loops).

Run: python3 scripts/make_gulp_audio.py -> public/gulp/*.wav and src/gulp/vo.json
Facts:
  A humpback's throat is about the size of a human fist and stretches to ~15 in / 38 cm (National Geographic).
  Humpbacks lunge-feed on small fish, then push the water out through their baleen.
  Feb 2025, Strait of Magellan, Chile: a humpback engulfed a kayaker for a few seconds and let him go, uninjured (AP, CBS).
  Sperm whales are the only whales with a throat big enough to swallow a person (National Geographic).
"""
import os

_d = os.path.dirname(os.path.abspath(__file__))
exec(open(os.path.join(_d, "audiokit.py")).read())
exec(open(os.path.join(_d, "v2voice.py")).read())
setup("gulp", 9021, bpm=124)

LEM = "bm_george"
LINES = [
    ("hook", "You just got swallowed by a whale.", 0.5, 1.12),
    ("fine", "Don't panic. You'll be fine.", 0.2, 1.12),
    ("fish", "It only wanted the fish.", 0.12, 1.22),
    ("squeeze", "So it squeezes out the water,", 0.08, 1.22),
    ("swallow", "and tries to swallow.", 0.35, 1.16),
    ("fist", "But its throat is as small as your fist.", 0.15, 1.2),
    ("fit", "You don't fit.", 0.25, 1.1),
    ("this", "So it does this.", 0.75, 1.12),
    ("real", "This really happened. Chile, 2025. A few seconds inside. Not a scratch.", 0.2, 1.2, "This really happened. Chile, twenty twenty-five. A few seconds inside. Not a scratch."),
    ("only", "But one whale can swallow you whole.", 0.15, 1.18),
    ("sperm", "The sperm whale.", 0.3, 1.02),
    ("nope", "Nope.", 0.75, 1.05, None, LEM),
]
vo, META, TOTAL = voice("gulp", LINES, speed=1.2)
L = {m["id"]: m for m in META}
DUR = TOTAL
music = np.zeros(int(DUR * SR))
S = lambda k: L[k]["start"]
E = lambda k: L[k]["end"]
print("total", round(TOTAL, 2), {k: (round(v["start"], 2), round(v["end"], 2)) for k, v in L.items()})
SLAM = E("hook") - 0.12
LAUNCH = E("this") + 0.05
FISH, FIST, REAL, ONLY, NOPE = S("fish"), S("fist"), S("real"), S("only"), S("nope")


def braam(f=55, dur=1.8):
    t = t_(dur)
    x = np.zeros_like(t)
    for det in (0.994, 1.0, 1.007):
        for h in range(1, 14):
            x += np.sin(2 * np.pi * f * det * h * t + h) / h ** 0.9
    x = lp(x, 1500) * np.minimum(1, t / 0.03) * np.exp(-t * 1.5)
    return np.tanh(x * 0.6)


def whale(dur=2.4, f0=180, f1=420):
    t = t_(dur)
    k = t / dur
    f = f0 + (f1 - f0) * np.sin(np.pi * k) ** 1.5 + 8 * np.sin(2 * np.pi * 5 * t)
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sin(ph) + 0.4 * np.sin(2 * ph) + 0.15 * np.sin(3 * ph)
    x *= np.sin(np.pi * k) ** 0.7
    out = np.concatenate([x, np.zeros(int(0.9 * SR))])
    for d, g in ((0.23, 0.45), (0.47, 0.3), (0.71, 0.18)):
        n = int(d * SR)
        out[n:] += g * np.concatenate([x, np.zeros(int(0.9 * SR))])[:-n]
    return lp(out, 1500)


# hook: two braams on the jaws, everything stops dead when they shut
place(music, braam(55, 1.2), 0.0, 0.7)
place(music, braam(58.3, 1.2), 0.9, 0.75)
place(music, strings([note(69), note(70), note(76)], SLAM, 3000), 0.0, 0.35)
gain(SLAM, SLAM + 0.02, 0.0)
music[int(SLAM * SR):] = 0
# in the dark: heartbeat only
for at in np.arange(SLAM + 0.75, FISH, 0.62):
    place(music, kick(), at, 0.5)
    place(music, kick(), at + 0.17, 0.35)
# inside: sneaky pizzicato + groove
sneak(FISH, FIST - 0.3, 0.75)
groove(FISH, FIST - 0.35, [[45, 48, 52], [43, 47, 50]], gain=0.45, hats=True, kicks=True, bass_on=False)
place(music, sfx_riser(1.0), FIST - 1.1, 0.3)
for i, at in enumerate(np.arange(FIST, S("this"), BEAT)):
    place(music, pizz(note(45 - (i % 4))), at, 0.6)
place(music, sfx_riser(LAUNCH - S("this"), 180, 2200), S("this"), 0.7)
# launch: big bright drop
place(music, braam(65.4, 1.4), LAUNCH, 0.55)
groove(LAUNCH, ONLY - 0.1, [[60, 64, 67, 71], [57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 65]], gain=0.8, hats=True, kicks=True)
arp(LAUNCH, ONLY - 0.1, [[72, 76, 79], [69, 72, 76], [65, 69, 72], [67, 71, 74]], step=BEAT / 4, g=0.10)
# the turn: low semitone pulse that speeds up into the loop
place(music, strings([note(38), note(39)], DUR - ONLY, 500), ONLY, 0.6)
at, step = ONLY, 0.5
while at < DUR - 0.02:
    place(music, bass(note(33), 0.22), at, 0.9)
    place(music, bass(note(34), 0.2), at + step / 2, 0.8)
    at += step
    step = max(0.16, step * 0.86)
gain(NOPE - 0.03, min(DUR, E("nope") + 0.03), 0.12)
duck_under(vo, depth=0.5)
finish(fade_at=DUR - 0.01)

write("slam.wav", sfx_boom(2.2) + np.pad(sfx_thud(0.5, 60), (0, int(2.2 * SR) - int(0.5 * SR))) * 0.8)
d = 2.0
t = t_(d)
write("rush.wav", lp(bp(noise(d), 150, 3500), 3000) * np.minimum(1, t / 0.15) * np.minimum(1, (d - t) / 0.7))
write("whale.wav", whale())
write("whale2.wav", whale(1.6, 90, 170))
d = 0.5
t = t_(d)
f = 260 + 700 * (t / d) ** 2
write("squelch.wav", bp(noise(d), 300, 1800) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 27 * t))) * np.exp(-t * 5) * 0.8 + np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 9) * 0.3)
t = t_(0.18)
write("pop.wav", np.sin(2 * np.pi * np.cumsum(300 + 1500 * t / 0.18) / SR) * np.exp(-t * 14))
d = 1.6
t = t_(d)
write("splash.wav", (bp(noise(d), 300, 7000) * np.exp(-t * 2.8) + lp(noise(d), 300) * np.exp(-t * 6) * 1.3) * np.minimum(1, t / 0.01))
d = 1.0
t = t_(d)
write("drain.wav", bp(noise(d), 200, 2200) * (0.6 + 0.4 * np.sin(2 * np.pi * (9 + 14 * t) * t)) * np.sin(np.pi * t / d))
write("slap.wav", bp(noise(0.12), 900, 5000) * np.exp(-t_(0.12) * 45) + sfx_thud(0.12, 160) * 0.5)
write("click.wav", sfx_tick() * 1.4)
write("blink.wav", glock(note(96), 0.25) * 0.5)
write("whoosh.wav", sfx_whip(0.45))
write("scream.wav", sfx_scream(1.0, 520))
write("gulp.wav", sfx_thud(0.35, 95) + np.pad(np.sin(2 * np.pi * np.cumsum(420 - 280 * t_(0.2) / 0.2) / SR) * np.exp(-t_(0.2) * 8), (int(0.1 * SR), int(0.35 * SR) - int(0.1 * SR) - int(0.2 * SR))) * 0.6)
d = 0.9
t = t_(d)
write("paddle.wav", sum(np.pad(bp(noise(0.16), 400, 4000) * np.exp(-t_(0.16) * 18), (int(k * 0.17 * SR), int(d * SR) - int(k * 0.17 * SR) - int(0.16 * SR))) for k in range(4)))
print("wrote", sorted(os.listdir(OUT)))
