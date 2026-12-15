"""Voiceover, music and SFX for "What if you had a teaspoon of neutron star?" (V2 format, PLAYBOOK rules).

Run: python3 scripts/make_spoon_audio.py -> public/spoon/*.wav and src/spoon/vo.json
Physics:
  teaspoon 5 mL x neutron-star density ~4e17 kg/m^3 ~ 2e12 kg = 2 billion tonnes.
  every human: 8.1e9 x ~62 kg ~ 5e11 kg = 0.5 billion tonnes, so the spoon is ~4x heavier.
  Out of the star nothing holds it at nuclear density: it decompresses at once, releasing roughly
  10 MeV per nucleon x 1.2e39 nucleons ~ 1e27-1e28 J; the Chicxulub impact was ~4e23 J (thousands of times less).
  The popular claim "it would sink to the centre of the Earth" ignores that.
"""
import os

_d = os.path.dirname(os.path.abspath(__file__))
exec(open(os.path.join(_d, "audiokit.py")).read())
exec(open(os.path.join(_d, "v2voice.py")).read())
setup("spoon", 4417, bpm=112)

LEM = "bm_george"
LINES = [
    ("hook", "Don't drop this teaspoon.", 0.25, 1.15),
    ("what", "It's made of a dead star.", 0.15, 1.2),
    ("weigh", "And it weighs more than every human on Earth. Combined.", 0.3, 1.2),
    ("bet", "Bet you can't lift it.", 0.55, 1.1, None, LEM),
    ("nobody", "Nobody can. It slices through the table, the floor, the rock...", 0.1, 1.2),
    ("sink", "and sinks all the way to the centre of the Earth.", 0.35, 1.2),
    ("wrong", "That's what most people think. They're wrong.", 0.35, 1.15),
    ("boom", "Out of the star, nothing squeezes it. So it explodes.", 0.8, 1.2),
    ("dino", "Thousands of times bigger than the asteroid that killed the dinosaurs.", 0.45, 1.2),
    ("double", "Double or nothing?", 0.3, 1.05, None, LEM),
    ("catch", "Here. Catch.", 0.0, 1.1, None, LEM),
]
vo, META, TOTAL = voice("spoon", LINES, speed=1.2)
L = {m["id"]: m for m in META}
DUR = TOTAL + 0.5
music = np.zeros(int(DUR * SR))
print("total", round(TOTAL, 2), {k: (v["start"], v["end"]) for k, v in L.items()})
S = lambda k: L[k]["start"]
WHAT, WEIGH, BET, NOBODY, SINK, WRONG, BOOM, DINO, DOUBLE, CATCH = (S(k) for k in ["what", "weigh", "bet", "nobody", "sink", "wrong", "boom", "dino", "double", "catch"])
SLICE = [w["s"] for w in L["nobody"]["words"] if w["w"].lower().startswith("slices")][0]
EXPL = [w["s"] for w in L["boom"]["words"] if w["w"].lower().startswith("explodes")][0]

# hook: impact from frame 0 + tense low pulse
place(music, sfx_boom(2.2) * 0.7, 0.0, 0.55)
place(music, strings([note(38), note(45), note(50), note(53)], WEIGH, 1400), 0.0, 0.5)
# the star: a cold shimmering arp
arp(WHAT, BET, [[62, 65, 69], [60, 65, 69], [58, 62, 65], [57, 61, 64]], step=BEAT / 4, octave=12, g=0.09, bright=0.9)
for i, at in enumerate(np.arange(WEIGH, BET, BEAT)):
    place(music, kick(0.35), at, 0.35)
    place(music, sub(note(26), BEAT * 0.9), at, 0.4)
place(music, sfx_stinger((147, 175, 220), 1.4), WEIGH + 1.5, 0.35)
# Lemon's dare: cheeky pizzicato
for i, n in enumerate([62, 65, 69, 65, 62, 69]):
    place(music, pizz(note(n)), BET + i * BEAT / 2, 0.3)
# the lift + the fall: driving, rising
for i, at in enumerate(np.arange(NOBODY, WRONG, BEAT / 2)):
    place(music, kick(0.35) if i % 2 == 0 else tom(90 + i * 4, 0.25), at, 0.35 if i % 2 == 0 else 0.18)
    place(music, sub(note(26 if (i // 8) % 2 == 0 else 24), BEAT * 0.45), at, 0.35)
arp(NOBODY, WRONG, [[50, 53, 57], [48, 52, 55], [46, 50, 53], [45, 49, 52]], step=BEAT / 4, octave=12, g=0.1, bright=0.8)
place(music, sfx_riser(WRONG - SINK, 150, 2400) * 0.7, SINK, 0.35)
# record scratch: the music stops dead on "They're wrong"
gain(WRONG, BOOM, 0.0)
# out of the star: held breath, ticking, then the blast
place(music, strings([note(37), note(44), note(49)], EXPL - BOOM, 900), BOOM, 0.45)
for i, at in enumerate(np.arange(BOOM, EXPL, BEAT / 2)):
    place(music, sfx_tick(), at, 0.25)
place(music, sfx_boom(3.5), EXPL, 1.0)
place(music, strings([note(38), note(45), note(50), note(53), note(57)], DOUBLE - DINO + 0.4, 2200), DINO - 0.3, 0.6)
for i, at in enumerate(np.arange(DINO, DOUBLE, BEAT)):
    place(music, kick(0.35), at, 0.45)
    place(music, tom(70, 0.5), at + BEAT / 2, 0.2)
# aftermath: deflated tuba-ish slide, then the loop pulse
for i, n in enumerate([50, 49, 48, 43]):
    place(music, sub(note(n), 0.32), DOUBLE + 0.25 + i * 0.3, 0.5)
for i, at in enumerate(np.arange(CATCH, DUR, BEAT / 2)):
    place(music, sub(note(26), BEAT * 0.45), at, 0.3)
place(music, sfx_riser(DUR - CATCH, 200, 1800) * 0.6, CATCH, 0.3)
duck_under(vo, depth=0.55)
finish(fade_at=DUR - 0.05)


# ---------------- sfx ----------------
def env(t, dur, a=0.05, r=0.3):
    return np.minimum(1, t / a) * np.clip((dur - t) / r, 0, 1)


write("whoosh.wav", sfx_whip(0.45))
# crack: wood splintering (dense clicks + a thud)
d = 0.9
t = t_(d)
cr = np.zeros(int(d * SR))
for i in range(60):
    a = rs.uniform(0, 0.35) ** 1.5
    c = bp(noise(0.03), rs.uniform(1500, 5000), 9000) * np.exp(-t_(0.03) * 120)
    place(cr, c, a, rs.uniform(0.3, 1.0))
place(cr, sfx_thud(0.6, 55), 0.02, 1.0)
write("crack.wav", cr)
# hum of the glowing spoon (eerie, beating)
d = 3.0
t = t_(d)
hm = (np.sin(2 * np.pi * 110 * t) + 0.6 * np.sin(2 * np.pi * 111.7 * t) + 0.3 * np.sin(2 * np.pi * 330.5 * t)) * env(t, d, 0.4, 0.8) * 0.25
write("hum.wav", hm)
# strain: a creaking groan for the lift
d = 1.6
t = t_(d)
f = 70 + 25 * np.sin(2 * np.pi * 1.3 * t)
write("creak.wav", bp(np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.3 + noise(d) * 0.1, 200, 1800) * env(t, d, 0.1, 0.4))
# record scratch
d = 0.5
t = t_(d)
f = 1800 * np.exp(-t * 6) + 150
write("scratch.wav", bp(noise(d) * np.sin(2 * np.pi * np.cumsum(f) / SR), 300, 5000) * env(t, d, 0.01, 0.15) * 1.4)
# the blast: long rolling rumble
d = 4.0
t = t_(d)
bl = lp(noise(d), 120) * 2.2 * np.exp(-t * 0.8) + bp(noise(d), 300, 3000) * np.exp(-t * 2.2) * 0.8
place(bl, sfx_boom(3.5), 0, 0.9)
write("blast.wav", bl)
write("ding.wav", glock(note(88), 1.2))
write("plop.wav", sfx_thud(0.4, 120))
write("gasp.wav", sfx_gasp(0.6))
write("cough.wav", bp(noise(0.25), 300, 2000) * np.exp(-t_(0.25) * 14) * 0.8)
print("wrote", sorted(os.listdir(OUT)))
