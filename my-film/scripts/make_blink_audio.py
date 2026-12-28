"""Every time you blink, you skip an hour. 15 blinks a minute is the usual average; 15 x 60 x 16 waking hours = 14,400 blinks = 14,400 hours = 600 days."""
import os

_d = os.path.dirname(os.path.abspath(__file__))
for f in ("audiokit.py", "v2voice.py", "v7kit.py", "v8kit.py", "v9kit.py"):
    exec(open(os.path.join(_d, f)).read())
LEM, PIP = "bm_george", "am_puck"

NAME = "blink"
setup(NAME, 101, bpm=118)
LINES = [
    ("hook", "Every time you blink, you skip an hour.", 0.1, 1.15),
    ("one", "There goes breakfast.", 0.5, 1.2),
    ("two", "There goes your birthday.", 0.5, 1.2),
    ("rate", "You blink fifteen times a minute. So one minute costs you fifteen hours.", 0.3, 1.22),
    ("fine", "Fine. I just won't blink.", 0.25, 1.1, None, PIP),
    ("day", "Smart. One normal day of blinking would cost you six hundred days.", 0.3, 1.22),
    ("pep", "Then Lemon finds the pepper.", 0.35, 1.12),
    ("late", "You missed a bit.", 2.35, 1.0, None, LEM),
    ("you", "And you've blinked five times since this started.", 0.45, 1.15),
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

RATE, FINE, DAY, PEP = S("rate") - 0.08, S("fine") - 0.12, S("day") - 0.12, S("pep") - 0.14
CHOO = E("pep") + 0.83
mystery(0, RATE, step=0.254, g=1.1)
clock(0, RATE, 0.5, 0.5)
chase(RATE, FINE, 45, 0.85)
place(music, sfx_riser(FINE - RATE, 200, 1800), RATE, 0.35)
comedy(FINE, DAY)
pad([57, 60, 64, 71], DAY, PEP, 1500, 0.5)
mystery(DAY, PEP, step=0.127, g=0.9)
heart(PEP, CHOO, 90, 190, 1.0)
place(music, sfx_riser(CHOO - PEP, 200, 3000), PEP, 0.5)
pad([50, 57, 62], CHOO + 0.5, S("late"), 900, 0.5)
mystery(S("late"), DUR, step=0.254, g=1.1)
clock(S("late"), DUR, 0.5, 0.5)
duck_under(vo, depth=0.5)
finish(fade_at=DUR - 0.05)
write("lid.wav", lid())
write("tock.wav", tock(1500, 0.12))
write("pop.wav", pop())
write("munch.wav", sum(np.pad(bp(noise(0.09), 500, 4200) * np.exp(-t_(0.09) * 40), (int(i * 0.19 * SR), int((0.95 - i * 0.19) * SR)))[: int(1.0 * SR)] for i in range(5)))
write("cheer.wav", bp(noise(1.1), 500, 3000) * np.sin(np.pi * t_(1.1) / 1.1) * 0.5 + np.pad(sfx_stinger((523, 659, 784), 1.1), (0, 0))[: int(1.1 * SR)] * 0.5)
write("deflate.wav", bp(np.sign(np.sin(2 * np.pi * np.cumsum(520 * np.exp(-t_(0.9) * 1.6) + 40 * np.sin(2 * np.pi * 19 * t_(0.9))) / SR)), 300, 3500) * np.exp(-t_(0.9) * 2.2) * 0.5)
write("tape.wav", hp(noise(0.28), 1800) * (0.5 + 0.5 * np.sin(2 * np.pi * 55 * t_(0.28))) * np.sin(np.pi * t_(0.28) / 0.28))
write("pages.wav", sum(np.pad(hp(noise(0.06), 1500) * np.sin(np.pi * t_(0.06) / 0.06) * 0.7, (int(i * 0.075 * SR), int((1.25 - i * 0.075) * SR)))[: int(1.25 * SR)] for i in range(16)))
write("grind.wav", bp(noise(0.55), 900, 5000) * (0.4 + 0.6 * np.abs(np.sin(2 * np.pi * 9 * t_(0.55)))) * np.sin(np.pi * t_(0.55) / 0.55))
write("inhale.wav", bp(noise(1.0), 900, 4200) * (t_(1.0) / 1.0) ** 1.4 * (0.75 + 0.25 * np.sin(2 * np.pi * 8 * t_(1.0))))
write("sneeze.wav", sneeze_noise())
write("achoo.wav", say("Ah, choo!", PIP, 1.15))
write("creak.wav", creak())
write("crow.wav", sum(np.pad(bp(np.tanh(4 * np.sin(2 * np.pi * 620 * t_(0.22))) * (0.6 + 0.4 * np.sin(2 * np.pi * 70 * t_(0.22))), 500, 3500) * np.sin(np.pi * t_(0.22) / 0.22), (int(i * 0.32 * SR), int((0.7 - i * 0.32) * SR)))[: int(0.9 * SR)] for i in range(2)) * 0.5)
write("boom.wav", sfx_boom(1.6))
write("whoosh.wav", sfx_whip(0.45))
