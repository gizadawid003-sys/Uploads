"""Every time Pip helps someone, he shrinks. Pure story, no facts to check."""
import os

_d = os.path.dirname(os.path.abspath(__file__))
for f in ("audiokit.py", "v2voice.py", "v7kit.py", "v8kit.py", "v9kit.py", "v10kit.py"):
    exec(open(os.path.join(_d, f)).read())
PIP = "am_puck"

NAME = "tall"
setup(NAME, 419, bpm=132)
LINES = [
    ("hook", "Every time Pip helps someone, he shrinks.", 0.06, 1.12),
    ("tall", "And tonight, he has to be this tall.", 0.55, 1.12),
    ("nobody", "So tonight, he helps nobody.", 0.35, 1.08),
    ("nobody2", "Nobody.", 1.95, 0.95),
    ("nobody3", "Nobody!", 0.85, 1.0),
    ("then", "So everybody helped Pip.", 9.6, 0.96),
]
vo, META, TOTAL = voice(NAME, before(LINES, tail=11.2), speed=1.1, lead=0.06)
L = {m["id"]: m for m in META}
DUR = TOTAL
music = np.zeros(int(DUR * SR))
S = lambda k: L[k]["start"]
E = lambda k: L[k]["end"]
W = lambda k, i: L[k]["words"][i]["s"]
print(NAME, "total", round(TOTAL, 2), {k: (round(v["start"], 2), round(v["end"], 2)) for k, v in L.items()})
if os.environ.get("VO_ONLY"):
    raise SystemExit
