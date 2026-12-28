"""Everyone can hear your thoughts. White bear study: Wegner et al. 1987, the thought came back more than once a minute on average."""
import os

_d = os.path.dirname(os.path.abspath(__file__))
for f in ("audiokit.py", "v2voice.py", "v7kit.py", "v8kit.py", "v9kit.py"):
    exec(open(os.path.join(_d, f)).read())
LEM, PIP = "bm_george", "am_puck"

NAME = "think"
setup(NAME, 104, bpm=122)
LINES = [
    ("hook", "For sixty seconds, everyone can hear your thoughts.", 0.1, 1.2),
    ("hat", "Don't think about the hat. Don't think about the hat.", 0.25, 1.25, None, PIP),
    ("pig", "It looks like a dead pigeon.", 0.2, 1.1, None, PIP),
    ("lem", "Excuse me?", 0.35, 1.0, None, LEM),
    ("key", "Think of nothing. Nothing. My key's under the mat.", 0.3, 1.2, None, PIP),
    ("hard", "The harder you try, the worse it gets.", 0.5, 1.22),
    ("bear", "Tell people not to think of a white bear, and they think of it more than once a minute.", 0.22, 1.22),
    ("count", "Three. Two. One.", 0.55, 1.05),
    ("phew", "Phew. He never found out it was me who sat on it.", 0.35, 1.2, None, PIP),
    ("coo", "It is a pigeon.", 0.6, 1.0, None, LEM),
    ("you", "Your turn. First thought. Go.", 0.45, 1.15),
]
vo, META, TOTAL = voice(NAME, before(LINES), speed=1.2, lead=0.1)
L = {m["id"]: m for m in META}
DUR = TOTAL
music = np.zeros(int(DUR * SR))
S = lambda k: L[k]["start"]
E = lambda k: L[k]["end"]
W = lambda k, i: L[k]["words"][i]["s"]
print(NAME, "total", round(TOTAL, 2), {k: (round(v["start"], 2), round(v["end"], 2)) for k, v in L.items()})
if os.environ.get("VO_ONLY"):
    raise SystemExit

HAT, LEMN, NIL, KEY, HARD, BEAR, COUNT, PHEW, COO, YOU = S("hat") - 0.12, S("lem") - 0.14, S("key") - 0.12, W("key", 4), S("hard") - 0.12, S("bear") - 0.08, S("count") - 0.14, S("phew") - 0.12, S("coo") - 0.26, S("you") - 0.14
# painfully polite lift music that keeps getting interrupted
comedy(0, HAT, g=0.9)
sneak(HAT, LEMN, 1.0)
sneak(NIL, HARD, 1.0)
chase(HARD, BEAR, 45, 0.9)
place(music, sfx_riser(BEAR - HARD, 200, 2600), HARD, 0.45)
pad([48, 55, 60, 64], BEAR + 0.4, COUNT, 1500, 0.5)
comedy(BEAR + 0.5, COUNT, g=0.8)
heart(COUNT, E("count") + 0.1, 100, 160, 1.0)
comedy(PHEW, W("phew", 10), g=1.0)
comedy(COO + 0.3, YOU, g=1.0)
clock(YOU, DUR, 0.35, 0.6)
mystery(YOU, DUR, step=0.246, g=0.9)
duck_under(vo, depth=0.5)
finish(fade_at=DUR - 0.05)
write("thought.wav", pop(260, 900, 0.16) + bp(noise(0.16), 400, 2500) * np.sin(np.pi * t_(0.16) / 0.16) * 0.25)
write("hum.wav", (np.sin(2 * np.pi * 60 * t_(2.4)) + 0.5 * np.sin(2 * np.pi * 120 * t_(2.4))) * np.sin(np.pi * t_(2.4) / 2.4) * 0.4)
write("ding.wav", ding(1175, 1.0))
write("gulp.wav", np.sin(2 * np.pi * np.cumsum(420 * np.exp(-t_(0.2) * 7) + 90) / SR) * np.exp(-t_(0.2) * 12))
coo = lambda d, f: np.sin(2 * np.pi * np.cumsum(f + 40 * np.sin(np.pi * t_(d) / d) + 14 * np.sin(2 * np.pi * 26 * t_(d))) / SR) * np.sin(np.pi * t_(d) / d)
write("coo.wav", np.concatenate([coo(0.22, 430), np.zeros(int(0.05 * SR)), coo(0.5, 470), np.zeros(int(0.05 * SR)), coo(0.24, 410)]) * 0.8)
write("creak.wav", creak(0.5, 220, 330))
write("eyes.wav", pop(700, 1500, 0.12))
write("step.wav", sfx_step())
write("strain.wav", stretch(1.7, 110, 520))
write("growl.wav", growl(1.5, 66, 0.2))
write("boom.wav", sfx_thud(0.9, 48) * 1.4 + sfx_boom(0.9) * 0.6)
write("tock.wav", tock(1400, 0.14))
write("sigh.wav", bp(noise(0.8), 500, 2600) * np.sin(np.pi * (t_(0.8) / 0.8) ** 0.6) * 0.8)
write("scratch.wav", bp(noise(0.55), 600, 5000) * np.abs(np.sin(2 * np.pi * np.cumsum(14 * np.exp(-t_(0.55) * 5)) / SR * 3)) * np.exp(-t_(0.55) * 3) * 1.2)
write("flap.wav", sum(np.pad(bp(noise(0.08), 300, 2400) * np.sin(np.pi * t_(0.08) / 0.08), (int(i * 0.09 * SR), int((0.72 - i * 0.09) * SR)))[: int(0.78 * SR)] for i in range(7)))
write("whoosh.wav", sfx_whip(0.45))
