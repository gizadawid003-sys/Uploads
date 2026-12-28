"""Voiceover, music and SFX for "Both engines die at 35,000 ft. How far can you glide?" (V2 format, PLAYBOOK v4).

Run: python3 scripts/make_glide_audio.py -> public/glide/*.wav and src/glide/vo.json
Numbers:
  airliner engines-out glide ratio ~17:1 (A320/737 class, clean config at best glide speed).
  35,000 ft = 10.7 km -> 10.7 x 17 ~ 180 km of glide.
  with both engines out a ram air turbine (RAT) drops from the belly to power the flight controls.
Reference: Air Transat 236, 24 Aug 2001 - both engines flamed out over the Atlantic (fuel leak);
  glided ~120 km (65 nmi) in ~19 min to Lajes, Azores; all 306 on board (293 pax + 13 crew) survived.
"""
import os

_d = os.path.dirname(os.path.abspath(__file__))
exec(open(os.path.join(_d, "audiokit.py")).read())
exec(open(os.path.join(_d, "v2voice.py")).read())
setup("glide", 5233, bpm=124)

LEM = "bm_george"
LINES = [
    ("hook", "Both engines just died. Thirty-five thousand feet.", 0.2, 1.22),
    ("guess", "How far can you glide? Guess in kilometres.", 0.25, 1.28),
    ("lem", "We're gonna drop like a rock!", 0.2, 1.2, None, LEM),
    ("no", "Nope. You're a glider now.", 0.25, 1.2),
    ("ratio", "Every kilometre down, seventeen forward.", 0.25, 1.2, "Every kilometre down... seventeen forward."),
    ("rat", "And a tiny propeller pops out for power.", 0.25, 1.28),
    ("dist", "From up here? About a hundred and eighty kilometres.", 0.35, 1.28),
    ("real", "Real story: 2001. Out of fuel over the Atlantic.", 0.2, 1.28, "Real story. Two thousand and one. Out of fuel, over the Atlantic."),
    ("glide", "It glided a hundred and twenty kilometres. Everyone survived.", 0.35, 1.28),
    ("land", "Touchdown.", 0.25, 1.1),
    ("clap", "Yesss! Woo!", 0.25, 1.15, None, LEM),
    ("end", "And Lemon clapped.", 0.4, 1.1),
]
vo, META, TOTAL = voice("glide", LINES, speed=1.27)
L = {m["id"]: m for m in META}
DUR = TOTAL + 0.5
music = np.zeros(int(DUR * SR))
print("total", round(TOTAL, 2), {k: (round(v["start"], 2), round(v["end"], 2)) for k, v in L.items()})
S = lambda k: L[k]["start"]
GUESS, LEMN, NO, RATIO, RAT, DIST, REAL, GLIDE, LAND, CLAP, END = (S(k) for k in ["guess", "lem", "no", "ratio", "rat", "dist", "real", "glide", "land", "clap", "end"])

# 0 s: hit + tense pulse, which DIES with the engines -> eerie quiet
place(music, sfx_boom(1.6) * 0.55, 0.0, 0.5)
for i, at in enumerate(np.arange(0.0, 1.2, BEAT / 2)):
    place(music, kick(0.3) if i % 2 == 0 else tom(110, 0.18), at, 0.4)
place(music, sfx_riser(2.0, 900, 120) * 0.5, 0.3, 0.35)  # spool-down sweep
# quiet glide: low drone + heartbeat
place(music, strings([note(38), note(45)], RATIO - 1.2, 500), 1.2, 0.3)
for at in np.arange(1.6, NO, 0.82):
    place(music, kick(0.25), at, 0.3)
    place(music, kick(0.2), at + 0.22, 0.18)
# "you're a glider": calm, floaty arp
arp(NO, REAL, [[62, 66, 69], [59, 62, 66], [55, 59, 62], [57, 61, 64]], step=BEAT / 2, octave=12, g=0.07, bright=0.9)
place(music, strings([note(50), note(57), note(62)], REAL - NO, 1400), NO, 0.25)
# the true story: pulse then a lift on "survived"
for at in np.arange(REAL, GLIDE + 1.6, BEAT):
    place(music, pizz(note(50)), at, 0.2)
place(music, strings([note(50), note(57), note(66), note(69)], LAND - GLIDE + 0.5, 1800), GLIDE, 0.35)
place(music, sfx_stinger((294, 370, 440), 1.6), L["glide"]["end"] - 0.9, 0.3)
# landing + the clap gag
place(music, sfx_stinger((262, 330, 392), 0.9), END + 0.55, 0.32)
duck_under(vo, depth=0.55)
finish(fade_at=DUR - 0.05)


def env(t, dur, a=0.05, r=0.3):
    return np.minimum(1, t / a) * np.clip((dur - t) / r, 0, 1)


# engine spool-down: a whining tone falling, plus rumble fading
d = 2.6
t = t_(d)
f = 2400 * np.exp(-t * 1.4) + 90
whine = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.25 * np.exp(-t * 0.9)
write("spool.wav", (whine + bp(noise(d), 40, 400) * 0.9 * np.exp(-t * 1.6)) * env(t, d, 0.01, 0.4))
# master caution: repeating triple chime
d = 2.0
c = np.zeros(int(d * SR))
for k in range(3):
    place(c, glock(1046, 0.4) * 0.6 + glock(1318, 0.4) * 0.4, k * 0.55, 1.0)
write("caution.wav", c)
# cockpit wind hiss (engines gone, only air)
d = 6.0
t = t_(d)
write("hiss.wav", (bp(noise(d), 600, 4000) * 0.35 + bp(noise(d), 80, 300) * 0.4) * env(t, d, 0.6, 1.2))
# RAT: little propeller whirr coming up to speed
d = 1.8
t = t_(d)
fr = 30 + 70 * (1 - np.exp(-t * 3))
write("rat.wav", (np.sign(np.sin(2 * np.pi * np.cumsum(fr) / SR)) * 0.06 + bp(noise(d), 300, 2000) * 0.25) * env(t, d, 0.05, 0.3) + sfx_thud(d, 90) * 0.0)
write("clunk.wav", sfx_thud(0.4, 110) * 0.9)
# touchdown: tyre chirp + thump
d = 0.8
t = t_(d)
write("touch.wav", bp(noise(d), 1500, 5000) * np.exp(-t * 9) * 0.8 + sfx_thud(d, 55) * 0.9)
# cabin applause: many random claps
d = 3.0
a = np.zeros(int(d * SR))
rng = np.random.default_rng(7)
for at in rng.uniform(0, d - 0.1, 140):
    place(a, bp(noise(0.03), 900, 4000) * np.exp(-t_(0.03) * 120) * rng.uniform(0.4, 1.0), at, 0.5)
write("applause.wav", a * env(t_(d), d, 0.3, 0.8))
write("whoosh.wav", sfx_whip(0.45))
write("ding.wav", glock(note(84), 1.0))
write("gasp.wav", sfx_gasp(0.6))
write("thud.wav", sfx_thud(0.5, 60))
print("wrote", sorted(os.listdir(OUT)))
