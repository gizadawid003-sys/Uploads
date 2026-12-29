"""We can hear the Sun now. Checked: if sound crossed space the Sun would be about 100 dB here (C. DeForest, Discover / Astronomy), quieter on the night side."""
import os

_d = os.path.dirname(os.path.abspath(__file__))
for f in ("audiokit.py", "v2voice.py", "v7kit.py", "v8kit.py", "v9kit.py", "v10kit.py"):
    exec(open(os.path.join(_d, f)).read())
PIP, NAN = "am_puck", "bf_emma"
NAME = "loud"
setup(NAME, 100, bpm=112)
LINES = [
    ("hook", "Space filled with air. Now we can hear the Sun.", 0.04, 1.14, None, PIP),
    ("db", "It's as loud as a rock concert.", 0.04, 1.12, None, PIP),
    ("off", "And it never stops.", 0.04, 1.06, None, PIP),
    ("nan", "My Nan's been shouting something since breakfast.", 0.04, 1.12, None, PIP),
    ("what", "What?", 0.04, 1.0, "What?!", PIP),
    ("mime", "So she tried acting it out.", 0.04, 1.12, None, PIP),
    ("fish", "You're... a fish?", 0.04, 1.05, None, PIP),
    ("whale", "A big fish?", 0.04, 1.05, None, PIP),
    ("night", "But at night, it goes quiet.", 0.04, 1.02, None, PIP),
    ("bath", "You left the bath running!", 0.04, 0.98, None, NAN),
    ("oh", "Oh.", 0.04, 0.95, "Oh.", PIP),
]
END = 21.8
START = {"hook": 0.05, "db": 2.42, "off": 3.85, "nan": 5.02, "what": 7.25, "mime": 8.3, "fish": 10.45, "whale": 12.0, "night": 13.4, "bath": 15.7, "oh": 18.0}
vo, META, TOTAL = voice(NAME, LINES, speed=1.1, lead=0.05, starts=START)
_f = os.path.join(_d, "..", "src", NAME, "vo.json")
_j = json.load(open(_f))
_j["dur"] = END
json.dump(_j, open(_f, "w"), indent=1)
L = {m["id"]: m for m in META}
print(NAME, "total", round(TOTAL, 2), {k: (round(v["start"], 2), round(v["end"], 2)) for k, v in L.items()})
if os.environ.get("VO_ONLY"):
    raise SystemExit

# ================================================================ music: a rock band and a very large soprano. Under the ear defenders it all goes to mush. At night: a music box
exec(open(os.path.join(_d, "v14kit.py")).read())
music = np.zeros(int((END + 3) * SR))
g_ = np.random.default_rng(100)
CROWD, NANS, WHAT, MIME, FISH, BIG, WHALE, PALM, SUNSET, BATH, OH, BURST, FLOOD, RISE = 2.4, 4.98, 7.2, 8.24, 10.32, 11.36, 11.94, 12.76, 13.34, 15.42, 17.24, 18.86, 19.36, 20.5
B = 60 / 138
UP = RISE + 0.36


def power(k, d, mute=False):
    """a power chord through a hot amp"""
    t = t_(d + 0.05)
    x = 0
    for n, g in ((k, 1.0), (k + 7, 0.8), (k + 12, 0.7)):
        for det in (0.997, 1.004):
            x = x + g * (2 * ((note(n) * det * t) % 1) - 1)
    x = np.tanh(x * 2.6)
    x = bp(x, 90, 1100 if mute else 3600)
    return soft(norm(x) * np.exp(-t * (16 if mute else 1.6)), 0.003, 0.05)


def kick():
    t = t_(0.22)
    return np.sin(glide(150 * np.exp(-t * 26) + 48)) * np.exp(-t * 13)


def snare():
    t = t_(0.2)
    return norm(bp(noise(0.21)[: len(t)], 900, 7500)) * np.exp(-t * 20) * 0.8 + np.sin(2 * np.pi * 190 * t) * np.exp(-t * 26) * 0.6


def hat_():
    t = t_(0.06)
    return norm(bp(noise(0.07)[: len(t)], 6500, 11000)) * np.exp(-t * 60)


rock = np.zeros(len(music))
RIFF = [(0, 40, 0), (0.5, 40, 1), (0.75, 40, 1), (1, 43, 0), (1.5, 40, 1), (1.75, 40, 1), (2, 45, 0), (2.5, 40, 1), (3, 46, 0), (3.5, 45, 0), (4, 40, 0), (4.5, 40, 1), (4.75, 40, 1), (5, 43, 0), (5.5, 40, 1), (5.75, 40, 1), (6, 45, 0), (6.5, 43, 0), (7, 40, 0), (7.5, 40, 1)]


def band_(a, b, g=1.0):
    k = 0
    while True:
        for o, n, m in RIFF:
            at = a + (8 * k + o) * B
            if at > b - 0.06:
                return
            place(rock, power(n, 0.14 if m else 0.42, bool(m)), at, 0.34 * g)
        for q in range(16):
            at = a + (8 * k + q / 2) * B
            if at > b - 0.06:
                break
            place(rock, hat_(), at, 0.10 * g)
            if q % 4 == 0 or q % 16 in (3, 11):
                place(rock, kick(), at, 0.75 * g)
            if q % 4 == 2:
                place(rock, snare(), at, 0.42 * g)
        k += 1


band_(0.0, SUNSET + 0.55)
t0 = UP
band_(t0, END, 1.0)


def aria(a, b, notes, g):
    """the Sun, singing: one huge open vowel"""
    d = b - a
    t = t_(d)
    f = np.interp(t / d, [q[0] for q in notes], [q[1] for q in notes])
    fr = 440 * 2 ** ((f - 69) / 12)
    out = np.zeros(len(t))
    for tr, gg in ((0, 1.0), (-12, 0.9), (-24, 0.5), (7, 0.25)):
        vib = 1 + 0.018 * np.sin(2 * np.pi * (5.6 + 0.2 * tr / 12) * t + tr)
        out = out + gg * norm(vox(fr * 2 ** (tr / 12) * vib, [(800, 170, 1.0), (1180, 200, 0.8), (2850, 380, 0.4)], 0.75, 0.10, 7000)[: len(t)])
    out = out + 0.7 * norm(lp(noise(d + 0.01)[: len(t)], 160)) + 0.10 * norm(bp(noise(d + 0.01)[: len(t)], 500, 3500))
    place(rock, soft(np.tanh(norm(out) * 1.6), 0.012, 0.12), a, g)


aria(0.0, 2.42, [(0, 64), (0.45, 64), (0.5, 67), (0.75, 67), (0.8, 66), (1, 66)], 0.42)
aria(2.42, 5.0, [(0, 64), (0.3, 64), (0.33, 60), (0.66, 60), (0.70, 62), (1, 62)], 0.30)
aria(5.0, 8.3, [(0, 64), (0.4, 64), (0.43, 67), (0.8, 67), (0.84, 69), (1, 69)], 0.30)
aria(8.3, SUNSET, [(0, 60), (0.25, 60), (0.28, 64), (0.6, 64), (0.63, 67), (0.8, 67), (0.84, 62), (1, 62)], 0.28)
aria(SUNSET, SUNSET + 1.35, [(0, 67), (0.35, 64), (1, 40)], 0.30)
aria(UP, END + 0.01, [(0, 57), (0.12, 64), (1, 64)], 0.46)
# ear defenders: from the moment they snap on until he takes them off, everything is under water
n_ = len(rock)
tt = np.arange(n_) / SR
dull = lp(rock, 420) * 1.25
k = np.interp(tt, [4.18, 4.24, SUNSET + 1.35, SUNSET + 1.45], [0, 1, 1, 0])
rock = rock * (1 - k) + dull * k
fade = np.interp(tt, [SUNSET + 0.1, SUNSET + 1.3, UP - 0.01, UP], [1, 0, 0, 1])
music += rock * fade
# little tunes on top, so the talking bits have a comedy tune and not only a wall
for o, n in [(0, 57), (1, 60), (1.5, 57), (2, 62), (3, 60), (4, 57), (5, 64), (5.5, 63), (6, 62), (7, 60)]:
    pl(bassoon(note(n), 0.18), MIME + o * 0.26, 0.42)
for i, n in enumerate((57, 56, 55)):
    pl(bassoon(note(n - 3), 0.24), PALM + 0.02 + 0.18 * i, 0.5)
# night: a music box, crickets do the rest
u = 0.30
for o, n in [(0, 76), (1, 79), (2, 84), (3, 83), (4, 79), (5, 76), (6, 77), (7, 81), (8, 84)]:
    pl(celesta(note(n), 0.6), SUNSET + 1.35 + o * u * 0.9, 0.26 if SUNSET + 1.35 + o * u * 0.9 < BATH + 0.1 else 0.0)
pl(held([48, 55, 64], 1.2, 900, 0.3, 0.3), SUNSET + 1.0, 0.24)
pl(held([45, 52], 1.0, 600, 0.05, 0.3), OH + 0.1, 0.18)
for i in range(3):
    pl(pizz(note((52, 51, 50)[i]), 0.2), 17.36 + 0.16 * i, 0.5)
t = t_(BURST - 18.36)
pl(soft(strings([note(50), note(51), note(57)], 0.7, 2200)[: len(t)] * np.linspace(0.05, 1, len(t)) ** 1.5, 0.02, 0.01), 18.36, 0.7)
# down the lane: a gallop
a, i = BURST + 0.05, 0
MEL = [76, 76, 79, 76, 81, 79, 76, 74, 72, 74, 76, 79]
while a < RISE + 0.05:
    pl(pizz(note((40, 47)[i % 2]), 0.2), a, 0.7)
    pl(brass(note(MEL[i % 12] - 12), 0.13), a, 0.36)
    pl(snare() * 0.6, a + 0.07, 0.18)
    a += 0.142
    i += 1
for n in (52, 59, 64, 68):
    pl(brass(note(n), 0.5), BURST, 0.4)
n0 = int((UP - RISE) * SR)
pl(airy([64, 71, 76], UP - RISE + 0.05, 5000, 0.3)[:n0] * np.linspace(0.1, 1, n0) ** 2, RISE, 0.5)
i = int(END * SR)
tail = music[i: i + int(0.6 * SR)].copy()
music = music[:i]
music[: len(tail)] += tail * np.linspace(1, 0, len(tail))
duck_under(vo, 0.34, 0.22)
pk = np.max(np.abs(music))
music = np.tanh(music / pk * 1.6) / np.tanh(1.6) * 0.85
write("music.wav", music)


# ================================================================ effects
def fx(name, x, a=0.003, r=0.05):
    write(name + ".wav", soft(norm(x, 0.9), a, r))


def swish(d, lo, hi):
    t = t_(d)
    x = noise(d + 0.01)[: len(t)]
    return norm(bp(x, lo, hi) * np.sin(np.pi * np.minimum(1, t / d)) ** 1.5)


def bits(d, n, fs, dec, seed=3):
    r = np.random.default_rng(seed)
    b = np.zeros(int(d * SR))
    for _ in range(n):
        at = d * r.uniform() ** 1.4 * 0.9
        f = fs[int(r.integers(len(fs)))] * r.uniform(0.85, 1.2)
        q = t_(0.12)
        place(b, soft(np.sin(2 * np.pi * f * q) * np.exp(-q * dec), 0.001, 0.02), at, r.uniform(0.3, 1))
    return norm(b)


fx("shock", np.tanh(mix(1.4, (norm(sfx_boom(1.2)), 0, 1.0), (swish(1.0, 150, 2600), 0, 0.6), (bits(1.3, 60, (700, 1100, 1700, 2600), 40), 0.03, 0.6)) * 1.4))
fx("rattle", bits(1.6, 80, (600, 950, 1500, 2300), 44, 5))
fx("muffs", mix(0.4, (norm(plop(150, 0.16)), 0.0, 1.0), (norm(plop(120, 0.16)), 0.05, 1.0), (swish(0.12, 900, 4000), 0.0, 0.3)))
fx("pop", norm(plop(340, 0.12)))


def babble(d, seed, muff):
    """Nan, as heard from under a pair of ear defenders"""
    r = np.random.default_rng(seed)
    out = np.zeros(int((d + 0.2) * SR))
    a = 0.0
    while a < d - 0.1:
        q = t_(float(r.uniform(0.12, 0.22)))
        k0 = r.uniform(56, 66)
        f1 = r.uniform(380, 820)
        place(out, soft(norm(vox(note(np.linspace(k0 + 2, k0 - 1, len(q))), [(f1, 130, 1.0), (f1 * 2.1, 200, 0.6)], 0.7, 0.06, 5000)), 0.02, 0.04), a, r.uniform(0.7, 1.0))
        a += len(q) / SR + r.uniform(0.0, 0.03)
    return lp(out, muff)


fx("nan1", babble(2.0, 4, 900))
fx("nan2", babble(0.6, 9, 1100))
fx("swim", mix(0.8, *[(swish(0.24, 400, 2200), 0.24 * i, 0.8) for i in range(3)]))
fx("tap", mix(0.7, *[(creak(0.12, 500, 900), 0.17 * i, 0.6) for i in range(4)]))
fx("smack", mix(0.3, (norm(sfx_thud(0.14, 240)), 0, 0.7), (swish(0.06, 1500, 6000), 0, 0.5)))
fx("what", mix(0.3, (swish(0.2, 600, 3000), 0, 0.8)))
fx("duck", mix(0.5, (squeak(0.13, 900, 1500), 0, 0.8), (squeak(0.12, 1400, 1000), 0.13, 0.6)))


def crick(d):
    b = np.zeros(int(d * SR))
    r = np.random.default_rng(8)
    for v, f in ((0, 4300), (1, 4750), (2, 3900)):
        a = 0.1 * v
        while a < d - 0.3:
            for j in range(3):
                q = t_(0.035)
                place(b, soft(np.sin(2 * np.pi * f * q), 0.006, 0.012), a + 0.05 * j, 0.5 - 0.1 * v)
            a += r.uniform(0.38, 0.6)
    return b


fx("crickets", crick(4.4), 0.4, 0.3)
fx("owl", verb(mix(1.2, *[(soft(np.sin(glide(np.full(len(t_(d_)), 420.0) * (1 + 0.02 * np.sin(2 * np.pi * 6 * t_(d_))))), 0.04, 0.1), a_, 0.6) for a_, d_ in ((0, 0.16), (0.28, 0.4))]), 0.8, 0.3))
fx("inhale", swish(0.3, 700, 4500))
e = np.zeros(int(2.2 * SR))
v_ = vo[int(15.68 * SR): int(17.2 * SR)]
for j, (dl, g) in enumerate(((0.26, 0.5), (0.52, 0.28), (0.78, 0.15))):
    place(e, bp(v_, 300, 2600), dl, g)
fx("echo", e)
fx("trickle", norm(bits(1.6, 70, (700, 950, 1300, 1800), 50, 12)) * 0.7 + 0.12 * norm(bp(noise(1.61)[: int(1.6 * SR)], 1200, 5000)), 0.2, 0.2)
fx("spurt", mix(0.8, (swish(0.7, 1500, 7000), 0, 0.8), (creak(0.6, 90, 190), 0.0, 0.7)))
fx("groan", norm(creak(0.8, 50, 130)))
q = t_(1.6)
wash = norm(bp(noise(1.61)[: len(q)], 120, 3800)) * np.exp(-q * 1.3)
fx("burst", np.tanh(mix(1.8, (norm(sfx_boom(1.4)), 0, 1.0), (wash, 0.0, 1.0), (tock(240, 0.2), 0, 0.8), (bits(1.0, 26, (420, 640, 900), 30), 0.02, 0.5)) * 1.6))
fx("wave", norm(bp(noise(1.71)[: int(1.7 * SR)], 160, 2600) * np.sin(np.pi * np.linspace(0, 1, int(1.7 * SR))) ** 0.8), 0.1, 0.2)
fx("whee", mix(0.9, (norm(soft(vox(note(ramp_(0.75, (0, 60), (0.3, 70), (1, 66))), [(760, 160, 1.0), (1300, 200, 0.7), (2900, 400, 0.3)], 0.8, 0.05, 8000), 0.03, 0.2)), 0, 0.8)))
fx("splosh", mix(0.8, (norm(plop(110, 0.3)), 0, 0.9), (swish(0.6, 500, 5000), 0, 0.8)))
fx("cock", verb(mix(0.5, (ding(1568, 0.4), 0, 0.4)), 0.4, 0.2))
print("effects written", len([f for f in os.listdir(OUT) if f.endswith(".wav")]))
