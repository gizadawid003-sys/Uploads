"""Voiceover, music and SFX for "What if a basketballer had infinite IQ?" (V2 format, PLAYBOOK v3).

Run: python3 scripts/make_hoops_audio.py -> public/hoops/*.wav and src/hoops/vo.json
Physics (25 m shot, release 2.6 m, rim 3.05 m, ball 0.62 kg, r 0.12 m, Cd 0.47, 3 rev/s backspin; simulated):
  no drag: 45 deg is the cheapest angle (~15.8 m/s).
  with drag: cheapest angle drops to ~38-40 deg at ~19 m/s (68 km/h), flight ~2.4 s,
  and drag makes it come down steeper: entry ~50 deg (a 24 cm ball needs > ~32 deg to fit a 45 cm rim).
  Backspin: NC State free-throw study (Tran & Silverberg, 2008) - about 3 rev/s, so rim contacts kill speed.
  Rules: a shot released before the buzzer counts even though it lands after.
"""
import os

_d = os.path.dirname(os.path.abspath(__file__))
exec(open(os.path.join(_d, "audiokit.py")).read())
exec(open(os.path.join(_d, "v2voice.py")).read())
setup("hoops", 2817, bpm=124)

LEM = "bm_george"
LINES = [
    ("hook", "Down by two. Point eight seconds. Full court.", 0.2, 1.15),
    ("iq", "But he has infinite IQ.", 0.15, 1.1),
    ("mate", "No chance, mate.", 0.3, 1.05, None, LEM),
    ("slow", "His brain's so fast, time basically stops.", 0.2, 1.2),
    ("dist", "Twenty-five metres to the hoop.", 0.15, 1.2),
    ("angle", "Everyone says forty-five degrees. Wrong. With air drag, it's forty.", 0.2, 1.2),
    ("speed", "Nineteen metres per second.", 0.15, 1.2),
    ("spin", "Plus backspin, so if it clips the rim, it drops in.", 0.3, 1.2),
    ("release", "Release.", 0.35, 1.05),
    ("buzzer", "Buzzer. Ball's still in the air. Still counts.", 0.15, 1.2),
    ("notin", "That's not going in.", 0.5, 1.05, None, LEM),
    ("swish", "Swish.", 0.8, 1.0),
    ("how", "How?!", 0.5, 1.0, None, LEM),
    ("rematch", "Rematch.", 0.0, 1.0, None, LEM),
]
vo, META, TOTAL = voice("hoops", LINES, speed=1.2)
L = {m["id"]: m for m in META}
DUR = TOTAL + 0.5
music = np.zeros(int(DUR * SR))
print("total", round(TOTAL, 2), {k: (v["start"], v["end"]) for k, v in L.items()})
S = lambda k: L[k]["start"]
IQ, MATE, SLOW, DIST, ANGLE, SPEED, SPIN, REL, BUZ, NOTIN, SWISH, HOW, REM = (S(k) for k in ["iq", "mate", "slow", "dist", "angle", "speed", "spin", "release", "buzzer", "notin", "swish", "how", "rematch"])

# hook + setup: tense arena pulse
for i, at in enumerate(np.arange(0.0, SLOW, BEAT / 2)):
    place(music, kick(0.3) if i % 2 == 0 else tom(110, 0.2), at, 0.4 if i % 2 == 0 else 0.15)
    place(music, sub(note(26), BEAT * 0.45), at, 0.35)
place(music, sfx_stinger((147, 185, 220), 1.4), IQ, 0.35)
# time stops: glassy thinking arp, no drums
arp(SLOW, REL, [[62, 69, 74], [60, 67, 72], [65, 69, 76], [64, 67, 71]], step=BEAT / 4, octave=12, g=0.08, bright=1.2)
place(music, strings([note(38), note(45), note(50)], REL - SLOW, 1300), SLOW, 0.4)
# heartbeat underneath the maths
for at in np.arange(SLOW, REL, 0.75):
    place(music, sfx_thud(0.22, 55), at, 0.45)
place(music, sfx_riser(REL - SPIN, 200, 2400) * 0.6, SPIN, 0.35)
# release -> the ball flies: big drums, rising
for i, at in enumerate(np.arange(REL, SWISH, BEAT / 2)):
    place(music, kick(0.35) if i % 2 == 0 else tom(90 + i * 3, 0.25), at, 0.45 if i % 2 == 0 else 0.2)
place(music, sfx_riser(SWISH - REL, 150, 3000) * 0.7, REL, 0.4)
gain(SWISH - 0.45, SWISH, 0.0)  # held breath before the swish
# swish: celebration groove
place(music, sfx_boom(2.0) * 0.5, SWISH, 0.5)
for i, at in enumerate(np.arange(SWISH, DUR, BEAT / 2)):
    if i % 2 == 0:
        place(music, kick(0.3), at, 0.45)
    else:
        place(music, tom(170, 0.15), at, 0.15)
    place(music, pizz(note([67, 71, 74, 79, 74, 71, 72, 76][i % 8])), at, 0.25)
arp(SWISH, DUR, [[67, 71, 74], [64, 67, 72], [60, 64, 67], [62, 67, 71]], step=BEAT / 4, octave=12, g=0.07, bright=1.2)
duck_under(vo, depth=0.55)
finish(fade_at=DUR - 0.05)


def env(t, dur, a=0.05, r=0.3):
    return np.minimum(1, t / a) * np.clip((dur - t) / r, 0, 1)


write("whoosh.wav", sfx_whip(0.45))
# arena buzzer: harsh square wave
d = 1.1
t = t_(d)
write("buzzer.wav", np.sign(np.sin(2 * np.pi * 220 * t)) * 0.35 + np.sign(np.sin(2 * np.pi * 330 * t)) * 0.15 * env(t, d, 0.01, 0.1))
# crowd roar: filtered noise swells
d = 4.0
t = t_(d)
write("crowd.wav", (bp(noise(d), 300, 2500) * 0.9 + bp(noise(d), 800, 4000) * 0.4) * env(t, d, 0.15, 1.5) * (0.8 + 0.2 * np.sin(2 * np.pi * 1.7 * t)))
# crowd murmur bed
d = 6.0
t = t_(d)
write("murmur.wav", bp(noise(d), 200, 1200) * 0.35 * env(t, d, 0.5, 1.0))
# swish of the net
d = 0.45
t = t_(d)
write("swish.wav", bp(noise(d), 2000, 7000) * np.exp(-t * 9) * 1.3)
# dribble / bounce
write("bounce.wav", sfx_thud(0.3, 95) + bp(noise(0.3), 400, 2000) * np.exp(-t_(0.3) * 30) * 0.4)
# sneaker squeak
d = 0.25
t = t_(d)
f = 1800 + 900 * t / d
write("squeak.wav", np.sin(2 * np.pi * np.cumsum(f) / SR) * env(t, d, 0.01, 0.05) * 0.25)
# time-stop: reverse swell + glassy ping
d = 1.2
t = t_(d)
sw = np.flip(bp(noise(d), 400, 4000) * np.exp(-t * 3)) * 0.6
write("timestop.wav", sw)
write("ding.wav", glock(note(88), 1.2))
# chalk scribble for the equations
d = 0.7
t = t_(d)
write("scribble.wav", bp(noise(d), 1500, 6000) * (0.5 + 0.5 * np.abs(np.sin(2 * np.pi * 9 * t))) * env(t, d, 0.02, 0.1) * 0.5)
write("gasp.wav", sfx_gasp(0.6))
print("wrote", sorted(os.listdir(OUT)))
