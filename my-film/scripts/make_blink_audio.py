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
