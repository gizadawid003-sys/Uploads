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
