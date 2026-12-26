"""Pip has ten words left. Pure story, no facts to check."""
import os

_d = os.path.dirname(os.path.abspath(__file__))
for f in ("audiokit.py", "v2voice.py", "v7kit.py", "v8kit.py", "v9kit.py", "v10kit.py"):
    exec(open(os.path.join(_d, f)).read())
PIP = "am_puck"

NAME = "words"
setup(NAME, 811, bpm=100)
LINES = [
    ("hook", "Pip has ten words left. Then he never speaks again.", 0.06, 1.1),
    ("mill", "Everyone starts with a million. He sang in the shower.", 0.4, 1.16),
    ("ow", "Ow!", 1.1, 1.0, None, PIP),
    ("ohno", "Oh no.", 0.75, 0.85, None, PIP),
    ("nan", "So he writes to Nan instead.", 1.0, 1.1),
    ("count", "Writing counts.", 1.4, 1.0),
    ("look", "Look out!", 2.1, 1.1, None, PIP),
    ("four", "Four left. He's saving those for Nan.", 2.0, 1.08),
    ("rain", "Everybody has words. Nobody stops.", 6.3, 1.02),
    ("you", "You.", 4.3, 0.85, None, PIP),
    ("are", "Are.", 0.5, 0.85, None, PIP),
    ("not", "Not.", 0.5, 0.85, None, PIP),
    ("alone", "Alone.", 0.5, 0.85, None, PIP),
    ("back", "Nobody knew you could give them back.", 8.7, 1.02),
    ("love", "I love you, Nan.", 1.5, 0.85, None, PIP),
]
vo, META, TOTAL = voice(NAME, before(LINES, tail=12.0), speed=1.1, lead=0.06)
L = {m["id"]: m for m in META}
DUR = TOTAL
music = np.zeros(int(DUR * SR))
S = lambda k: L[k]["start"]
E = lambda k: L[k]["end"]
W = lambda k, i: L[k]["words"][i]["s"]
print(NAME, "total", round(TOTAL, 2), {k: (round(v["start"], 2), round(v["end"], 2)) for k, v in L.items()})
if os.environ.get("VO_ONLY"):
    raise SystemExit
