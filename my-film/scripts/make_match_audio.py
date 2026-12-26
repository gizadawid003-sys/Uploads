"""The sun went out and everyone got one match. Pure story, no facts to check."""
import os

_d = os.path.dirname(os.path.abspath(__file__))
for f in ("audiokit.py", "v2voice.py", "v7kit.py", "v8kit.py", "v9kit.py", "v10kit.py"):
    exec(open(os.path.join(_d, f)).read())
PIP = "am_puck"

NAME = "match"
setup(NAME, 233, bpm=92)
LINES = [
    ("hook", "The sun went out. Everyone got one match.", 0.42, 1.06),
    ("plan", "Pip knew exactly what to do with his.", 0.5, 1.12),
    ("hid", "Everyone else hid theirs.", 0.6, 1.08),
    ("sun", "The sun...", 3.9, 0.95),
    ("kid", "or the kid.", 0.3, 0.95),
    ("one", "One was never enough.", 6.2, 0.95),
]
vo, META, TOTAL = voice(NAME, before(LINES, tail=11.8), speed=1.1, lead=0.06)
L = {m["id"]: m for m in META}
DUR = TOTAL
music = np.zeros(int(DUR * SR))
S = lambda k: L[k]["start"]
E = lambda k: L[k]["end"]
W = lambda k, i: L[k]["words"][i]["s"]
print(NAME, "total", round(TOTAL, 2), {k: (round(v["start"], 2), round(v["end"], 2)) for k, v in L.items()})
if os.environ.get("VO_ONLY"):
    raise SystemExit
