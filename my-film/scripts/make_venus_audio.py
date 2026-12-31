"""Venus: 117 Earth days from sunrise to sunrise, hot enough to melt lead, about 90 times our air pressure, the Sun rises in the west (NASA)."""
import os

_d = os.path.dirname(os.path.abspath(__file__))
for f in ("audiokit.py", "v2voice.py", "v7kit.py", "v8kit.py", "v9kit.py", "v10kit.py"):
    exec(open(os.path.join(_d, f)).read())
PIP, NAN = "am_puck", "bf_emma"
NAME = "venus"
setup(NAME, 300, bpm=120)
LINES = [
    ("hook", "I said I'd tidy up tomorrow.", 0.04, 1.12, None, PIP),
    ("moved", "So I moved to Venus.", 0.04, 1.1, None, PIP),
    ("day", "One day here lasts a hundred and seventeen of ours.", 0.04, 1.12, None, PIP),
    ("prob", "Slight problem.", 0.04, 1.0, None, PIP),
    ("hot", "It's hot enough to melt lead.", 0.04, 1.1, None, PIP),
    ("crush", "And the air is trying to crush me.", 0.04, 1.1, None, PIP),
    ("still", "Still better than hoovering.", 0.04, 1.0, None, PIP),
    ("back", "But Venus spins backwards.", 0.04, 1.1, None, PIP),
    ("sneak", "So morning sneaks up on you.", 0.04, 1.05, None, PIP),
    ("nan", "It's tomorrow!", 0.04, 0.98, None, NAN),
]
END = 23.0
START = {'hook': 0.05, 'moved': 1.65, 'day': 3.45, 'prob': 6.45, 'hot': 7.5, 'crush': 9.95, 'still': 13.0, 'back': 16.9, 'sneak': 18.35, 'nan': 20.25}
vo, META, TOTAL = voice(NAME, LINES, speed=1.1, lead=0.05, starts=START)
_f = os.path.join(_d, "..", "src", NAME, "vo.json")
_j = json.load(open(_f))
_j["dur"] = END
json.dump(_j, open(_f, "w"), indent=1)
L = {m["id"]: m for m in META}
print(NAME, "total", round(TOTAL, 2), {k: (round(v["start"], 2), round(v["end"], 2)) for k, v in L.items()})
if os.environ.get("VO_ONLY"):
    raise SystemExit

# ================================================================ music: a lazy beach tune that keeps getting ruined. It melts, gets squashed, speeds up, and is hoovered
exec(open(os.path.join(_d, "v14kit.py")).read())
music = np.zeros(int((END + 3) * SR))
OUT_, THUMP, SMUG, PROB, MELT, CRUSH, SQ1, SQ2, SQ3, STILL, LAPSE, EAST, RISE, NANS, SUCK, BLOW = 1.75, 2.72, 3.35, 6.3, 7.35, 9.75, 10.55, 11.15, 11.85, 12.75, 14.4, 16.8, 17.9, 20.05, 21.15, 22.25


def gallop(a, b, u=0.125, g=1.0, tr=0, up=0):
    M = [76, 76, 79, 76, 81, 79, 76, 74, 72, 74, 76, 79, 81, 83, 84, 83]
    i = 0
    while a + i * u < b - 0.03:
        at, s = a + i * u, up * i
        pl(pizz(note((40, 47, 52, 47)[i % 4] + tr + s), 0.2), at, 0.62 * g)
        pl(brass(note(M[i % 16] - 12 + tr + s), 0.12), at, 0.30 * g)
        pl(fife(note(M[i % 16] + tr + s), 0.1), at, 0.13 * g)
        if i % 2:
            pl(soft(bp(noise(0.08), 1800, 7000) * np.exp(-t_(0.08) * 40), 0.001, 0.02), at, 0.18 * g)
        i += 1


CH = [(48, (64, 67, 71)), (45, (64, 67, 72)), (50, (65, 69, 72)), (43, (65, 67, 71))]


def beach(a, b, u=0.21, g=1.0, start=0, tr=0, lead=True):
    """a deckchair bossa: bass, uke off the beat, a sleepy marimba"""
    M = [76, 0, 79, 76, 0, 72, 74, 0, 77, 0, 76, 74, 71, 0, 67, 0]
    i = 0
    while a + i * u < b - 0.04:
        at = a + i * u
        r_, c_ = CH[((start + i) // 4) % 4]
        if i % 4 in (0, 3):
            pl(pizz(note(r_ + tr + (7 if i % 4 == 3 else 0)), 0.4), at, 0.6 * g)
        if i % 4 in (1, 2):
            for j, q in enumerate(c_):
                pl(uke(note(q + tr), 0.22), at + 0.012 * j, 0.22 * g)
        n = M[(start + i) % 16]
        if lead and n:
            pl(marimba(note(n + tr), 0.35), at, 0.36 * g)
        pl(tock(2600, 0.03), at, 0.06 * g)
        i += 1


gallop(0.0, THUMP - 0.05)
pl(slide(0.95, (0, 88), (1, 52)), OUT_, 0.22)
for n in (36, 43, 48):
    pl(brass(note(n), 0.5), THUMP, 0.35)
pl(timp(50, 0.9), THUMP, 0.9)
beach(SMUG, PROB + 0.05)
# it melts: the same tune, going flat
sn = np.zeros(int(1.3 * SR))
for i, q in enumerate((76, 79, 76, 72, 74)):
    place(sn, marimba(note(q), 0.4), 0.21 * i, 0.6)
    place(sn, uke(note(q - 12), 0.4), 0.21 * i + 0.1, 0.4)
sn = warp(sn, np.linspace(1.0, 0.45, len(sn)))[: int(1.25 * SR)]
pl(soft(sn, 0.005, 0.2), PROB + 0.1, 0.8)
# a tiny funeral for three soldiers
for i, (o, q) in enumerate([(0, 60), (0.24, 60), (0.38, 60), (0.52, 60), (0.80, 63), (1.02, 62), (1.14, 62), (1.30, 60)]):
    pl(bassoon(note(q - 12), 0.22), MELT + 0.05 + o, 0.48)
    pl(mute(note(q), 0.2) if False else pizz(note(q), 0.2), MELT + 0.05 + o, 0.25)
pl(slide(0.55, (0, 62), (1, 45)), 8.95, 0.14)
# the air
n0 = int((SQ1 - CRUSH) * SR)
pl(strings([note(45), note(46), note(52)], 0.9, 1900)[:n0] * np.linspace(0.05, 1, n0) ** 1.5, CRUSH, 0.6)
for i, a in enumerate((SQ1, SQ2, SQ3)):
    pl(tuba(note(38 - 3 * i), 0.4), a, 0.95)
    pl(brass(note(50 - 3 * i), 0.18), a, 0.45)
    pl(timp(60 - 5 * i, 0.6), a, 0.8)
beach(STILL + 0.15, LAPSE, 0.23, 0.6, 0, -12)
gallop(LAPSE + 0.1, EAST - 0.05, 0.108, 0.8, -4, 0.10)
# tiptoe. She is behind you
for i in range(15):
    pl(pizz(note((45, 52, 48, 52, 44, 51, 48, 51)[i % 8]), 0.2), EAST + 0.1 + 0.205 * i, 0.5)
    if i % 2:
        pl(bassoon(note((57, 60, 56, 59)[(i // 2) % 4]), 0.15), EAST + 0.1 + 0.205 * i, 0.28)
n0 = int(2.0 * SR)
pl(airy([57, 64, 69, 73], 2.1, 4000, 0.4)[:n0] * np.linspace(0.05, 1, n0) ** 1.6, RISE, 0.5)
for n in (44, 51, 56, 62, 63):
    pl(brass(note(n), 0.75), NANS, 0.36)
pl(timp(45, 1.0), NANS, 0.9)
n0 = int((BLOW - SUCK) * SR)
pl(strings([note(45), note(51), note(57), note(63)], 1.2, 2600)[:n0] * np.linspace(0.1, 1, n0) ** 1.4, SUCK, 0.6)
gallop(SUCK, BLOW - 0.04, 0.11, 0.7, 0, 0.35)
for n in (40, 52, 59, 64, 68):
    pl(brass(note(n), 0.5), BLOW, 0.34)
gallop(BLOW + 0.0, END, 0.125, 1.0)
i = int(END * SR)
tail = music[i: i + int(0.6 * SR)].copy()
music = music[:i]
music[: len(tail)] += tail * np.linspace(1, 0, len(tail))
duck_under(vo, 0.42, 0.25)
pk = np.max(np.abs(music))
music = np.tanh(music / pk * 1.5) / np.tanh(1.5) * 0.85
write("music.wav", music)


def fx(name, x, a=0.003, r=0.05):
    write(name + ".wav", soft(norm(x, 0.9), a, r))


def swish(d, lo, hi):
    t = t_(d)
    return norm(bp(noise(d + 0.01)[: len(t)], lo, hi) * np.sin(np.pi * np.minimum(1, t / d)) ** 1.5)


def bits(d, n, fs, dec, seed=3):
    r = np.random.default_rng(seed)
    b = np.zeros(int(d * SR))
    for _ in range(n):
        q = t_(0.12)
        place(b, soft(np.sin(2 * np.pi * fs[int(r.integers(len(fs)))] * r.uniform(0.85, 1.2) * q) * np.exp(-q * dec), 0.001, 0.02), d * r.uniform() ** 1.3 * 0.9, r.uniform(0.3, 1))
    return norm(b)


AH, OH = [(780, 160, 1.0), (1250, 200, 0.7), (2900, 400, 0.25)], [(480, 130, 1.0), (880, 180, 0.6), (2500, 400, 0.15)]
yelp = lambda d, *k, f=AH: norm(soft(vox(note(ramp_(d, *k)) * (1 + 0.03 * np.sin(2 * np.pi * 7 * t_(d))), f, 0.8, 0.06, 8000), 0.03, min(0.2, d / 3)))
q = t_(1.8)
fx("wind", norm(bp(noise(1.81)[: len(q)], 250, 2400) * (0.75 + 0.25 * np.sin(2 * np.pi * 5 * q))), 0.003, 0.25)
fx("sizzle", norm(bp(noise(1.51)[: len(t_(1.5))], 4200, 9500) * (0.6 + 0.4 * np.abs(np.sin(2 * np.pi * 17 * t_(1.5)))) + 0.4 * bits(1.5, 60, (5200, 6800), 90)[: len(t_(1.5))]), 0.02, 0.3)
fx("whistle", norm(np.sin(glide(np.linspace(1500, 420, int(0.95 * SR))))) * np.linspace(0.3, 1, int(0.95 * SR)), 0.05, 0.03)
fx("thump", np.tanh(mix(1.4, (norm(sfx_boom(1.2)), 0, 1.0), (norm(sfx_thud(0.4, 60)), 0, 0.9), (bits(1.2, 40, (420, 700, 1100, 1700), 34), 0.05, 0.5)) * 1.5))
fx("clatter", mix(1.0, (bits(0.95, 34, (520, 800, 1300, 2100), 30, 7), 0, 0.9), *[(norm(sfx_thud(0.15, 150 + 20 * i)), 0.10 * i, 0.4) for i in range(7)]))
fx("shades", mix(0.25, (tock(2100, 0.05), 0, 0.7), (ding(2637, 0.3), 0.03, 0.25)))
fx("goo", mix(0.9, *[(norm(plop(240 - 18 * i, 0.16)), 0.14 * i, 0.7) for i in range(5)]))
fx("squelch", mix(0.5, (norm(plop(130, 0.3)), 0, 1.0), (swish(0.25, 300, 1500), 0.04, 0.4)))
fx("can", mix(0.3, (norm(bp(noise(0.12), 1500, 7000)) * np.exp(-t_(0.12)[: int(0.12 * SR)] * 30), 0, 0.9), (tock(1900, 0.06), 0, 0.7), (tock(1250, 0.06), 0.05, 0.6)))
fx("implode", np.tanh(mix(0.8, (swish(0.14, 500, 5000), 0, 0.5), (norm(sfx_boom(0.6)), 0.1, 1.0), (bits(0.6, 40, (2600, 3700, 5200), 42), 0.1, 0.7)) * 1.4))
fx("squash", np.tanh(mix(0.6, (norm(sfx_thud(0.35, 75)), 0, 1.0), (norm(np.sin(glide(np.linspace(520, 190, int(0.28 * SR))))) * np.linspace(1, 0, int(0.28 * SR)), 0.02, 0.5), (norm(plop(170, 0.2)), 0, 0.6)) * 1.4))
fx("oof", yelp(0.2, (0, 60), (1, 53), f=OH))
fx("unpop", mix(0.5, (norm(np.sin(glide(np.linspace(180, 640, int(0.16 * SR))))), 0, 0.6), (norm(plop(520, 0.12)), 0.13, 1.0)))
fx("hop", mix(0.3, (swish(0.16, 600, 3200), 0, 0.7), (norm(plop(380, 0.09)), 0.1, 0.6)))
fx("step", mix(0.3, (norm(sfx_thud(0.16, 120)), 0, 0.8), (norm(bp(noise(0.1), 900, 5000)) * 0.4, 0.01, 0.5)))
fx("gulp", mix(0.3, (norm(plop(230, 0.12)), 0, 0.8), (norm(plop(330, 0.1)), 0.12, 0.6)))
q = t_(1.35)
mot = np.sign(np.sin(glide(np.interp(q, [0, 0.35, 1.2, 1.35], [60, 175, 215, 260])))) * 0.4
fx("vroom", np.tanh(norm(norm(lp(mot, 1500)) * 0.7 + 0.7 * norm(bp(noise(1.36)[: len(q)], 300, 4200)) * np.minimum(1, q / 0.4)) * 1.3), 0.03, 0.05)
fx("slurp", mix(0.5, (norm(np.sin(glide(np.linspace(260, 1300, int(0.32 * SR))))) * np.linspace(0.2, 1, int(0.32 * SR)), 0, 0.5), (swish(0.36, 700, 4200), 0, 0.7), (norm(plop(200, 0.14)), 0.32, 1.0)))
fx("yelp", yelp(0.5, (0, 64), (0.3, 72), (1, 69)))
fx("bang", np.tanh(mix(1.2, (norm(sfx_boom(1.0)), 0, 1.0), (tock(260, 0.2), 0, 0.8), (bits(0.7, 26, (420, 640, 900), 30), 0.02, 0.5), (swish(0.7, 200, 3600), 0, 0.7)) * 1.6))
fx("wahey", yelp(0.62, (0, 62), (0.4, 74), (1, 76)))
print("effects written", len([f for f in os.listdir(OUT) if f.endswith(".wav")]))
