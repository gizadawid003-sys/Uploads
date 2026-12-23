"""This lift only goes down. Hampstead 58.5 m (TfL); Mponeng about 4 km, rock 66 C; Kola 12,262 m, about 180 C, 23 cm wide; 12.262 / 6371 = 0.19 percent."""
import os

_d = os.path.dirname(os.path.abspath(__file__))
for f in ("audiokit.py", "v2voice.py", "v7kit.py", "v8kit.py", "v9kit.py"):
    exec(open(os.path.join(_d, f)).read())
LEM, PIP = "bm_george", "am_puck"

NAME = "deep"
setup(NAME, 102, bpm=128)
LINES = [
    ("hook", "This lift only goes down. And Lemon keeps pressing the button.", 0.1, 1.2),
    ("tube", "Fifty eight metres. London's deepest tube station.", 0.4, 1.2),
    ("again", "Again!", 0.15, 1.1, None, LEM),
    ("mine", "Four kilometres. The deepest mine on Earth. The rock here is sixty six degrees.", 0.4, 1.22),
    ("again2", "Again!", 0.15, 1.1, None, LEM),
    ("hole", "Twelve kilometres. The deepest hole we've ever dug.", 0.4, 1.22),
    ("wide", "It's a hundred and eighty degrees, and as wide as a dinner plate.", 0.18, 1.22),
    ("pct", "And you're nought point two percent of the way down.", 0.35, 1.18),
    ("dont", "Lemon. Don't.", 0.3, 1.0, None, PIP),
    ("up", "Going up?", 1.75, 0.95, None, "bm_fable"),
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
