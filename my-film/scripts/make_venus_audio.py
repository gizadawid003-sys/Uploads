"""A day on Venus lasts longer than its year. And the sun comes up in the west."""
import os

_d = os.path.dirname(os.path.abspath(__file__))
for f in ("audiokit.py", "v2voice.py", "v7kit.py", "v8kit.py", "v9kit.py", "v10kit.py"):
    exec(open(os.path.join(_d, f)).read())
PIP, NAN, LEM = "am_puck", "bf_emma", "bm_george"
NAME = "venus"
setup(NAME, 300, bpm=96)
LINES = [
    ("hook", "One day on Venus lasts a hundred and seventeen Earth days.", 0.04, 1.06, None, PIP),
    ("wait", "So far, it's still morning.", 0.04, 1.08, None, PIP),
    ("bed", "Is it bedtime yet?", 0.04, 1.02, None, LEM),
    ("spin", "Venus spins backwards.", 0.04, 1.08, None, PIP),
    ("west", "So the sun comes up in the west.", 0.04, 1.06, None, PIP),
    ("oh", "Oh. Wait for it.", 0.04, 1.02, None, NAN),
]
END = 21.5
START = {"hook": 0.05, "wait": 5.2, "bed": 7.9, "spin": 11.6, "west": 13.9, "oh": 17.8}
vo, META, TOTAL = voice(NAME, LINES, speed=1.1, lead=0.05, starts=START)
_f = os.path.join(_d, "..", "src", NAME, "vo.json")
_j = json.load(open(_f))
_j["dur"] = END
json.dump(_j, open(_f, "w"), indent=1)
L = {m["id"]: m for m in META}
print(NAME, "total", round(TOTAL, 2), {k: (round(v["start"], 2), round(v["end"], 2)) for k, v in L.items()})
if os.environ.get("VO_ONLY"):
    raise SystemExit

# ================================================================ music: a clock ticking over a slow marimba, a whistle at sunset, and a rising tune for the sun in the west
exec(open(os.path.join(_d, "v14kit.py")).read())
SET0, SET1, NIGHT1, RISE1 = 7.9, 11.6, 13.9, 17.8
music = np.zeros(int((END + 3) * SR))
for i in range(24):
    pl(marimba(note(57 if i % 4 else 64), 0.25), 0.5 * i, 0.22)
for i in range(22):
    pl(tock(1500 if i % 2 else 1900, 0.05), 0.5 * i + 0.25, 0.18)
pl(slide(1.0, (0, 70), (1, 55)), SET0, 0.3)
pl(strings([note(45), note(50)], 4.0, 1000), SET1, 0.25)
for i, n in enumerate((60, 64, 67, 72, 76)):
    pl(celesta(note(n), 0.4), NIGHT1 + 0.3 * i, 0.32)
pl(ding(1568, 0.9), RISE1, 0.45)
duck_under(vo, 0.42, 0.22)
pk = np.max(np.abs(music))
music = np.tanh(music / pk * 1.5) / np.tanh(1.5) * 0.8
write("music.wav", music)


def fx(name, x, a=0.003, r=0.05):
    write(name + ".wav", soft(norm(x, 0.9), a, r))


fx("tick", tock(1700, 0.05), 0.001, 0.02)
fx("whistle", norm(glide(np.linspace(900, 300, int(1.0 * SR)))) * np.sin(np.pi * np.linspace(0, 1, int(1.0 * SR))) ** 0.8, 0.05, 0.3)
fx("rise", verb(mix(1.0, *[(ding(1568 * 2 ** (k / 12), 0.6), 0.12 * k, 0.6) for k in (0, 4, 7, 12)]), 0.5, 0.3))
fx("ding", verb(mix(0.6, (ding(1568, 1.0), 0, 0.7)), 0.4, 0.2))
print("venus effects written")
