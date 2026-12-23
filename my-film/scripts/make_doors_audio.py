"""Ten doors, one monster, money doubles from 1,000. Chance alive after k doors = (10-k)/10. Expected value 1000*2^(k-1)*(10-k)/10 peaks at door 8 (25,600), level with door 9."""
import os

_d = os.path.dirname(os.path.abspath(__file__))
for f in ("audiokit.py", "v2voice.py", "v7kit.py", "v8kit.py", "v9kit.py"):
    exec(open(os.path.join(_d, f)).read())
LEM, PIP = "bm_george", "am_puck"

NAME = "doors"
setup(NAME, 105, bpm=130)
LINES = [
    ("hook", "Ten doors. Nine have cash. One eats you.", 0.1, 1.15),
    ("rule", "The money doubles every time. When do you stop?", 0.22, 1.2),
    ("one", "Door one. A thousand.", 0.3, 1.2),
    ("four", "Door four. Eight thousand.", 0.35, 1.22),
    ("half", "By door five, half of you have been eaten.", 0.35, 1.18),
    ("math", "But the maths says keep going. To door eight.", 0.3, 1.18),
    ("why", "That pays the most on average. It also kills eight in ten.", 0.25, 1.22),
    ("out", "I'm out!", 0.25, 1.05, None, PIP),
    ("lem", "Ooh, what's in here?", 0.4, 1.0, None, LEM),
    ("ask", "So, what number do you stop at?", 1.5, 1.12),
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

RULE, ONE, HALF, MATH, WHY, OUT, LEMN, ASK = S("rule") - 0.12, S("one") - 0.12, S("half") - 0.14, S("math") - 0.14, S("why") - 0.1, S("out") - 0.12, S("lem") - 0.14, S("ask") - 0.12
KILLS, CREAK = W("why", 7), E("lem") + 0.12
CHOMP = CREAK + 0.52
chase(0, RULE, 40, 0.95)
place(music, braam(41.2, 1.4), 0, 0.8)
place(music, braam(38.9, 1.4), W("hook", 5), 0.8)
sneak(RULE, ONE, 1.1)
clock(RULE, ONE, 0.36, 0.5)
comedy(ONE, HALF, g=1.1)
chase(HALF, MATH, 41, 0.9)
mystery(MATH, KILLS, step=0.115, g=1.1)
place(music, sfx_riser(KILLS - MATH, 250, 1800), MATH, 0.25)
chase(KILLS, LEMN, 43, 1.0)
sneak(LEMN, CREAK, 1.0)
heart(CREAK - 0.1, CHOMP, 110, 170, 1.0)
comedy(CHOMP + 0.42, ASK)
chase(ASK, DUR, 40, 0.85)
duck_under(vo, depth=0.5)
finish(fade_at=DUR - 0.05)
write("thump.wav", sfx_thud(0.4, 62) * 1.3 + bp(noise(0.4), 200, 1500) * np.exp(-t_(0.4) * 26) * 0.6)
write("growl.wav", growl(1.3, 58, 0.3))
write("coin.wav", coin())
write("slam.wav", sfx_thud(0.6, 60) * 1.4 + bp(noise(0.6), 200, 2400) * np.exp(-t_(0.6) * 16))
write("gulp.wav", np.sin(2 * np.pi * np.cumsum(420 * np.exp(-t_(0.2) * 7) + 90) / SR) * np.exp(-t_(0.2) * 12))
write("door.wav", creak(0.3, 260, 480) * 0.7 + np.pad(sfx_thud(0.2, 120), (0, int(0.3 * SR) - int(0.2 * SR))) * 0.6)
write("cash.wav", sum(np.pad(coin(0.35), (int(o * SR), int((0.9 - o) * SR)))[: int(1.25 * SR)] for o in (0, 0.09, 0.2, 0.27, 0.41, 0.56)) * 0.6 + hp(noise(1.25), 2500) * np.exp(-t_(1.25) * 3.5) * 0.25)
write("cheer.wav", bp(noise(0.9), 500, 3000) * np.sin(np.pi * t_(0.9) / 0.9) * 0.6)
write("chomp.wav", chomp())
write("ding.wav", ding(1568, 1.0))
write("step.wav", sfx_step())
write("creak.wav", creak(0.75, 150, 380) * 1.3)
write("shoe.wav", sfx_thud(0.2, 170))
write("burp.wav", burp())
write("whoosh.wav", sfx_whip(0.45))
