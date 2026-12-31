"""We can see the stars because their light is old. Some of them are already gone."""
import os

_d = os.path.dirname(os.path.abspath(__file__))
for f in ("audiokit.py", "v2voice.py", "v7kit.py", "v8kit.py", "v9kit.py", "v10kit.py"):
    exec(open(os.path.join(_d, f)).read())
PIP, NAN = "am_puck", "bf_emma"
NAME = "stars"
setup(NAME, 200, bpm=104)
LINES = [
    ("hook", "The stars just went out.", 0.04, 1.08, None, PIP),
    ("dark", "Every single one.", 0.04, 1.06, None, PIP),
    ("look", "I can't even see my hand.", 0.04, 1.08, None, PIP),
    ("fact", "Their light takes years to get here.", 0.04, 1.06, None, PIP),
    ("prox", "The nearest one? Four years.", 0.04, 1.06, None, PIP),
    ("dead", "So some of them are already dead.", 0.04, 1.06, None, PIP),
    ("seen", "And you're still seeing them.", 0.04, 1.02, None, PIP),
]
END = 21.6
START = {"hook": 0.05, "dark": 2.0, "look": 3.3, "fact": 6.2, "prox": 9.2, "dead": 11.9, "seen": 16.0}
vo, META, TOTAL = voice(NAME, LINES, speed=1.1, lead=0.05, starts=START)
_f = os.path.join(_d, "..", "src", NAME, "vo.json")
_j = json.load(open(_f))
_j["dur"] = END
json.dump(_j, open(_f, "w"), indent=1)
L = {m["id"]: m for m in META}
print(NAME, "total", round(TOTAL, 2), {k: (round(v["start"], 2), round(v["end"], 2)) for k, v in L.items()})
if os.environ.get("VO_ONLY"):
    raise SystemExit

# ================================================================ music: a cold, slow pad that the dark swallows, then a few notes when the light arrives
exec(open(os.path.join(_d, "v14kit.py")).read())
DEAD, SEEN = 11.9, 16.0
music = np.zeros(int((END + 3) * SR))
pl(strings([note(45), note(52), note(57)], END, 1200), 0.0, 0.34)
for i in range(16):
    pl(tock(1200 + 40 * (i % 3), 0.05), 2.0 + 0.45 * i, 0.12 if i < 12 else 0.0)
pl(timp(48, 1.0), DEAD, 0.8)
for i, n in enumerate((76, 79, 84, 88)):
    pl(celesta(note(n), 0.5), 16.1 + 0.35 * i, 0.35)
pl(airy([64, 71, 76], 4.0, 4000, 0.2)[: int(4.0 * SR)], SEEN + 0.3, 0.25)
duck_under(vo, 0.42, 0.22)
pk = np.max(np.abs(music))
music = np.tanh(music / pk * 1.5) / np.tanh(1.5) * 0.8
write("music.wav", music)


def fx(name, x, a=0.003, r=0.05):
    write(name + ".wav", soft(norm(x, 0.9), a, r))


fx("tick", tock(1800, 0.05), 0.001, 0.02)
fx("pop", norm(plop(260, 0.14)))
fx("hum", norm(lp(noise(1.4)[: int(1.4 * SR)], 180)) * np.sin(np.pi * np.linspace(0, 1, int(1.4 * SR))) ** 0.7, 0.1, 0.2)
fx("boom", norm(sfx_boom(1.2)))
fx("shimmer", verb(mix(0.6, (ding(2400, 1.0), 0, 0.7)), 0.5, 0.25))
print("stars effects written")
