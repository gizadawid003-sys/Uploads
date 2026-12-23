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
