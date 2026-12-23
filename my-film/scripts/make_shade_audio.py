"""Your shadow just moved without you. Pure story, no facts to check."""
import os

_d = os.path.dirname(os.path.abspath(__file__))
for f in ("audiokit.py", "v2voice.py", "v7kit.py", "v8kit.py", "v9kit.py"):
    exec(open(os.path.join(_d, f)).read())
LEM, PIP = "bm_george", "am_puck"

NAME = "shade"
setup(NAME, 103, bpm=112)
LINES = [
    ("hook", "Your shadow just moved without you.", 0.1, 1.12),
    ("up", "Then it stands up.", 0.7, 1.12),
    ("life", "It takes your chair. It tells your jokes.", 0.5, 1.18),
    ("lem", "You're so much funnier today!", 0.2, 1.1, None, LEM),
    ("worse", "And nobody notices.", 0.35, 1.1),
    ("idea", "But a shadow needs light. So you switch it off.", 0.35, 1.18),
    ("dark", "Bad idea. In the dark, it's all shadow.", 0.95, 1.08),
    ("now", "And in the morning, you do what it does.", 1.35, 1.1),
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
