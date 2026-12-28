"""Voiceover, music and SFX for "What if you went into space with no suit?" (V2 format, PLAYBOOK v5).

Run: python3 scripts/make_vac_audio.py -> public/vac/*.wav and src/vac/vo.json
Facts (kept deliberately conservative):
  You don't explode: skin and blood vessels hold. Body tissue swells (ebullism) but stays intact.
  Holding your breath during rapid decompression can rupture the lungs - exhale.
  Water on the tongue/eyes boils at body temperature in vacuum (vapour pressure of water at 37 C ~ 6.3 kPa).
  Useful consciousness ~10-15 s. Animal studies: recovery possible if repressurised within ~90 s.
  NASA vacuum chamber accident (Jim LeBlanc, 1966): suit leaked, he passed out within ~15 s,
  chamber repressurised (Guinness: 87 s), he survived.
"""
import os

_d = os.path.dirname(os.path.abspath(__file__))
exec(open(os.path.join(_d, "audiokit.py")).read())
exec(open(os.path.join(_d, "v2voice.py")).read())
setup("vac", 4417, bpm=110)

LEM = "bm_george"
LINES = [
    ("hook", "No suit. Fifteen seconds. Here's what happens.", 0.2, 1.24),
    ("myth", "First: you don't explode. Movies lied.", 0.2, 1.24),
    ("breath", "Breathe out. Hold your breath and your lungs tear.", 0.15, 1.28),
    ("boil", "The spit on your tongue starts to boil.", 0.15, 1.24),
    ("swell", "Your body puffs up like a balloon.", 0.2, 1.26),
    ("black", "Fifteen seconds. Lights out.", 0.25, 1.16),
    ("lem", "Got you!", 0.2, 1.1, None, LEM),
    ("save", "Get back to air within about ninety seconds, and you can survive.", 0.2, 1.3),
    ("real", "Real story: a NASA tester's suit leaked in a vacuum chamber. Out cold in fifteen seconds. He lived.", 0.3, 1.3),
    ("end", "Next time, wear the suit.", 0.4, 1.12, None, LEM),
]
vo, META, TOTAL = voice("vac", LINES, speed=1.27)
L = {m["id"]: m for m in META}
DUR = TOTAL + 0.4
music = np.zeros(int(DUR * SR))
print("total", round(TOTAL, 2), {k: (round(v["start"], 2), round(v["end"], 2)) for k, v in L.items()})
S = lambda k: L[k]["start"]
MYTH, BREATH, BOIL, SWELL, BLACK, LEMN, SAVE, REAL, END = (S(k) for k in ["myth", "breath", "boil", "swell", "black", "lem", "save", "real", "end"])

# space = no sound: a heartbeat bed that speeds up, then cuts dead at the blackout
place(music, sfx_boom(1.6) * 0.5, 0.0, 0.5)
place(music, strings([note(45), note(52), note(57)], BLACK - 0.0, 900), 0.0, 0.22)
hb, at = 0.85, 0.15
while at < BLACK:
    k = (at / BLACK)
    place(music, kick(0.18) * 0.9, at, 0.55)
    place(music, kick(0.15) * 0.7, at + 0.22 - 0.06 * k, 0.45)
    at += hb - 0.38 * k
place(music, sfx_riser(BLACK - SWELL), SWELL, 0.25)
# rescue: drums kick in
groove(LEMN, REAL, [[57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 67], [52, 55, 59, 64]], gain=0.55, hats=True, kicks=True, swing=0.0)
place(music, sfx_stinger((262, 330, 392), 1.0), LEMN, 0.35)
# real story + end: warm pad, glock tag
place(music, strings([note(48), note(55), note(64)], DUR - REAL, 1400), REAL, 0.3)
for i, n in enumerate([72, 76, 79, 84]):
    place(music, glock(note(n), 0.9) * 0.5, END + 0.1 + i * BEAT / 2, 0.45)
duck_under(vo, depth=0.55)
finish(fade_at=DUR - 0.05)

write("hatch.wav", sfx_thud(0.5, 70) * 0.9 + bp(noise(0.5), 300, 3000) * np.exp(-t_(0.5) * 10) * 0.5)
write("hiss.wav", bp(noise(1.2), 2500, 9000) * np.exp(-t_(1.2) * 2.2) * 0.8)
write("exhale.wav", bp(noise(0.9), 300, 2500) * np.sin(np.pi * t_(0.9) / 0.9) * 0.9)
write("fizz.wav", bp(noise(1.0), 3000, 10000) * (0.6 + 0.4 * np.sin(2 * np.pi * 23 * t_(1.0))) * np.sin(np.pi * t_(1.0)) * 0.7)
write("stretch.wav", np.sin(2 * np.pi * (120 + 220 * t_(0.9)) * t_(0.9)) * np.sin(np.pi * t_(0.9) / 0.9) * 0.5)
write("heart.wav", kick(0.18) * 0.9)
write("whoosh.wav", sfx_whip(0.45))
write("zip.wav", sfx_whip(0.3))
write("gasp.wav", sfx_gasp(0.6))
write("ding.wav", glock(note(84), 1.0))
write("clunk.wav", sfx_thud(0.35, 120))
print("wrote", sorted(os.listdir(OUT)))
