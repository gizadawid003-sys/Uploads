"""Voiceover, music and SFX for "What if the Moon was as close as the ISS?" (V2 format).

Run: python3 scripts/make_moon_audio.py -> public/moon/*.wav and src/moon/vo.json
Numbers (Moon at 400 km altitude, i.e. 8,508 km from Earth's centre):
  angular size from below ~108 deg; orbit ~2 h 10 min; tidal force (384,400/8,508)^3 ~ 92,000x;
  tidal lift on you when overhead ~1.0 m/s^2 (~10%); rigid Roche limit ~9,500 km -> torn apart.
"""
import os

_d = os.path.dirname(os.path.abspath(__file__))
exec(open(os.path.join(_d, "audiokit.py")).read())
exec(open(os.path.join(_d, "v2voice.py")).read())
setup("moon", 7100, bpm=96)

LINES = [
    ("drop", "The Moon just dropped to 400 km above your head.", 0.18, 1.12,
     "The Moon just dropped to four hundred kilometres above your head."),
    ("sky", "That's as low as the Space Station. It fills half the sky.", 0.22),
    ("light", "When it's overhead, you weigh 10% less.", 0.3, 1.12, "When it's overhead, you weigh ten percent less."),
    ("lap", "It laps Earth every 2 hours, and blocks out the Sun every time.", 0.32, 1.12,
     "It laps Earth every two hours, and blocks out the Sun every time."),
    ("good", "But that's the good part.", 0.42, 1.0),
    ("tide", "Its pull on the ocean is 90,000× stronger,", 0.12, 1.12,
     "Its pull on the ocean is ninety thousand times stronger,"),
    ("wall", "so the sea stands up into a wall that chases the Moon around the planet.", 0.4),
    ("dies", "And the Moon doesn't survive either.", 0.25),
    ("rip", "Earth pulls its near side harder than its far side, until it rips apart.", 0.35),
    ("ring", "The pieces spread into rings like Saturn's, and the rest rains down on us.", 0.45),
    ("ask", "Giant Moon, or Saturn rings? Which sky would you pick?", 0.0, 1.08),
]
vo, META, TOTAL = voice("moon", LINES)
L = {m["id"]: m for m in META}
DUR = TOTAL + 0.9
music = np.zeros(int(DUR * SR))
print("total", round(TOTAL, 2), {k: (v["start"], v["end"]) for k, v in L.items()})

S = lambda k: L[k]["start"]
GOOD, TIDE, DIES, RING, ASK = S("good"), S("tide"), S("dies"), S("ring"), S("ask")
WONDER = [[57, 64, 69, 72], [53, 60, 65, 69], [48, 55, 60, 64], [55, 62, 67, 71]]  # Am F C G
# 0 -> good: wonder. A huge pad from frame 0 (no quiet intro), shimmering arp, soft pulse
place(music, strings([note(45), note(52), note(57), note(64)], 4.0, 1500), 0.0, 0.6)
place(music, sfx_boom(2.4) * 0.8, 0.0, 0.55)
place(music, strings([note(41), note(48), note(57), note(60)], 4.2, 1500), 3.9, 0.55)
place(music, strings([note(36), note(43), note(52), note(55)], GOOD - 8.0, 1600), 8.0, 0.5)
arp(0.3, GOOD, WONDER, step=BEAT / 2, octave=12, g=0.1, bright=0.9)
for i, at in enumerate(np.arange(1.25, GOOD, BEAT * 2)):
    place(music, sub(note(33 if (i // 2) % 2 == 0 else 29), BEAT * 1.8), at, 0.35)
# "but that's the good part": everything drops out, one low note
gain(GOOD - 0.05, TIDE, 0.0)
place(music, pizz(note(45), 0.6), GOOD + 0.15, 0.5)
place(music, pizz(note(44), 0.9), GOOD + 0.75, 0.5)
# tide -> dies: driving minor groove, toms building
DARK = [[45, 52, 57], [44, 52, 56], [41, 48, 53], [40, 47, 52]]
arp(TIDE, DIES, DARK, step=BEAT / 4, octave=12, g=0.09, bright=0.6)
for i, at in enumerate(np.arange(TIDE, DIES, BEAT)):
    place(music, sub(note(33 if i % 8 < 4 else 32), BEAT * 0.9), at, 0.45)
    place(music, tom(62, 0.4), at, 0.16 + 0.012 * i)
place(music, strings([note(33), note(40), note(45)], DIES - TIDE, 900), TIDE, 0.55)
place(music, sfx_riser(1.8, 150, 1800), DIES - 1.8, 0.45)
# dies -> ring: tension, then the break
place(music, strings([note(32), note(33), note(39), note(44)], RING - DIES, 2000), DIES, 0.6)
for i, at in enumerate(np.arange(DIES, RING, BEAT / 2)):
    place(music, tom(48 + i, 0.25), at, 0.1 + 0.015 * i)
place(music, sfx_riser(RING - DIES, 90, 2600), DIES, 0.4)
# ring: awe again, major, glittering, then the question
place(music, sfx_boom(3.0), RING - 0.1, 0.6)
place(music, strings([note(41), note(48), note(57), note(60), note(64)], ASK - RING + 0.5, 2000), RING, 0.6)
arp(RING, DUR, [[65, 69, 72, 76], [64, 67, 72, 76]], step=BEAT / 2, octave=12, g=0.08, bright=1.0)
for i, n in enumerate([76, 79, 84, 83, 79]):
    place(music, glock(note(n), 1.4), ASK + 0.1 + i * 0.3, 0.28)
place(music, strings([note(45), note(52), note(57), note(64)], DUR - ASK, 1500), ASK, 0.45)
duck_under(vo, depth=0.55)
finish(fade_at=DUR - 0.35)


# ---------------- sfx ----------------
def env(t, dur, a=0.05, r=0.3):
    return np.minimum(1, t / a) * np.clip((dur - t) / r, 0, 1)


write("whoosh.wav", sfx_whip(0.45))
# the Moon arriving: a deep doppler roar
d = 3.0
t = t_(d)
write("arrive.wav", (lp(noise(d), 900) * np.exp(-t * 1.5) + lp(noise(d), 300)) * env(t, d, 0.02, 1.6) * 0.8 + sfx_boom(d) * 0.6)
# float: airy rising whistle for the slow jump
d = 1.6
t = t_(d)
f = 500 * (2 ** (t / d))
write("float.wav", np.sin(2 * np.pi * np.cumsum(f) / SR) * env(t, d, 0.1, 0.6) * 0.3 + bp(noise(d), 2000, 6000) * env(t, d, 0.2, 0.6) * 0.06)
write("land.wav", sfx_thud(0.5, 80))
# eclipse: the world's sound sucked down
d = 2.2
t = t_(d)
write("eclipse.wav", (lp(noise(d), 2400) * np.exp(-t * 2.2) + lp(noise(d), 160) * (1 - np.exp(-t * 2.2))) * env(t, d, 0.05, 0.8) * 0.7 + sfx_riser(d, 900, 120) * 0.5)
# rumble of the tide wall: low and growing
d = 6.0
t = t_(d)
write("roar.wav", (lp(noise(d), 260) * 1.4 + bp(noise(d), 300, 1800) * 0.35 * (t / d)) * (t / d) ** 1.3 * np.clip((d - t) / 0.4, 0, 1))
# crack: the Moon breaking, a long shattering groan
d = 2.4
t = t_(d)
cr = lp(noise(d), 900) * np.exp(-t * 1.4) * 0.8
for i in range(26):
    place(cr, sfx_thud(0.25, rs.uniform(50, 140)), rs.uniform(0, 1.6), 0.5)
f = 70 * (0.6 ** (t / d))
cr += np.sin(2 * np.pi * np.cumsum(f) / SR) * env(t, d, 0.05, 0.8) * 0.6
write("crack.wav", cr)
# meteor: a short whistle-down and a far thump
d = 1.2
t = t_(d)
f = 2600 * (0.25 ** (t / d))
m = np.sin(2 * np.pi * np.cumsum(f) / SR) * env(t, d, 0.05, 0.3) * 0.18 + bp(noise(d), 1500, 5000) * env(t, d, 0.1, 0.4) * 0.12
place(m, sfx_thud(0.4, 60), 0.95, 0.6)
write("meteor.wav", m)
dg = glock(note(88), 1.2) * 0.6
place(dg, glock(note(95), 1.0), 0.0, 0.3)
write("ding.wav", dg)
write("waves.wav", lp(noise(8.0), 700) * (0.6 + 0.4 * np.sin(2 * np.pi * t_(8.0) / 4.0)) * 0.5)
print("wrote", sorted(os.listdir(OUT)))
