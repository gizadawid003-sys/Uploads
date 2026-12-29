"""The ground stopped working: no friction. Pip's normal voice. Checked: with no friction only pushing on something you throw away can move you (momentum); knots and screws hold by friction."""
import os

_d = os.path.dirname(os.path.abspath(__file__))
for f in ("audiokit.py", "v2voice.py", "v7kit.py", "v8kit.py", "v9kit.py", "v10kit.py"):
    exec(open(os.path.join(_d, f)).read())
PIP, LEM = "am_puck", "bm_george"
NAME = "slip"
setup(NAME, 717, bpm=126)
LINES = [
    ("hook", "The ground just stopped working.", 0.04, 1.12, None, PIP),
    ("fric", "No friction. Nothing grips.", 0.04, 1.1, None, PIP),
    ("lace", "Laces let go. So do screws.", 0.04, 1.12, None, PIP),
    ("truck", "And here comes a truck.", 0.04, 1.08, None, PIP),
    ("run", "You can't run. You can't crawl.", 0.04, 1.12, None, PIP),
    ("how", "So how do you move?", 0.04, 1.05, None, PIP),
    ("throw", "Throw something!", 0.04, 1.1, None, PIP),
    ("ways", "It goes one way, you go the other.", 0.04, 1.16, None, PIP),
    ("light", "Too light.", 0.04, 1.05, "Too light!", PIP),
    ("heavy", "Something heavier.", 0.04, 1.0, "Something... heavier.", PIP),
    ("no", "No.", 0.04, 1.0, "No!", LEM),
    ("sorry", "Sorry!", 0.04, 1.1, None, PIP),
    ("worked", "It worked!", 0.04, 1.05, None, PIP),
    ("stop", "Except now, you can't stop.", 0.04, 1.05, "Except now... you can't stop.", PIP),
]
END = 21.5
START = {"hook": 0.05, "fric": 1.5, "lace": 3.02, "truck": 5.15, "run": 6.56, "how": 8.42, "throw": 10.15, "ways": 11.12, "light": 12.78, "heavy": 13.5, "no": 14.72, "sorry": 15.5, "worked": 17.05, "stop": 18.95}
vo, META, TOTAL = voice(NAME, LINES, speed=1.1, lead=0.05, starts=START)
_f = os.path.join(_d, "..", "src", NAME, "vo.json")
_j = json.load(open(_f))
_j["dur"] = END
json.dump(_j, open(_f, "w"), indent=1)
L = {m["id"]: m for m in META}
print(NAME, "total", round(TOTAL, 2), {k: (round(v["start"], 2), round(v["end"], 2)) for k, v in L.items()})
if os.environ.get("VO_ONLY"):
    raise SystemExit

# ================================================================ music: a fast, daft surf tune that never quite stops, and an ice cream van on top of it
exec(open(os.path.join(_d, "v14kit.py")).read())
music = np.zeros(int((END + 3) * SR))
g_ = np.random.default_rng(717)
B = 60 / 126
TR = {"FRIC": 1.4, "FLOP": 2.5, "LACE": 3.0, "CHAIR": 4.0, "TRUCK": 4.75, "RUN": 6.5, "CRAWL": 7.28, "HOW": 8.3, "THROW": 10.1, "S1": 11.0, "S2": 11.55, "LIGHT": 12.7, "LEMON": 14.6, "SORRY": 15.45, "FLING": 15.9, "PASS": 16.35, "GARDEN": 16.85, "BONK": 18.1, "STOP": 18.55, "LOOP": 19.95}
globals().update(TR)
CH = ((45, (60, 64, 69)), (41, (60, 65, 69)), (48, (60, 64, 67)), (43, (59, 62, 67)))


def surf(a, b, g=1.0, start=0, tr=0, u=B / 2):
    """galloping bass, chopped uke on the off beat"""
    n = 0
    while a + n * u < b - 0.03:
        r_, ch = CH[(start + n // 8) % 4]
        at = a + n * u
        if n % 2 == 0:
            pl(pizz(note(r_ + tr - (5 if n % 8 == 4 else 0)), 0.3), at, 0.66 * g)
        else:
            for k, q in enumerate(ch):
                pl(uke(note(q + tr), 0.16), at + 0.006 * k, 0.25 * g)
        if n % 4 == 2:
            pl(soft(bp(noise(0.09), 1800, 7000) * np.exp(-t_(0.09) * 40), 0.001, 0.02), at, 0.16 * g)
        n += 1


LEAD = [(0, 69), (1, 72), (1.5, 74), (2, 76), (3, 76), (3.5, 74), (4, 72), (5, 69), (6, 65), (7, 69), (7.5, 72), (8, 76), (9, 79), (10, 76), (11, 74), (12, 74), (13, 71), (14, 67), (15, 71)]


def lead(a, b, fn, g=0.3, tr=0, u=B / 2):
    k = 0
    while True:
        for o, n in LEAD:
            at = a + (16 * k + o) * u
            if at >= b - 0.05:
                return
            pl(fn(note(n + tr), 0.2), at, g)
        k += 1


ped = lambda f, d: marimba(f, max(0.25, d))
fif = lambda f, d: fife(f, 0.14)
# the tune starts in the last shot and runs through frame 0, so the loop never drops a beat
start0 = LOOP - DUR if False else -(END - LOOP)
surf(0.0, FLOP + 0.1, 1.0)
lead(0.0, FLOP + 0.1, ped, 0.50)
lead(0.0, FLOP + 0.1, fif, 0.15, 12)
pl(held([45, 57, 60, 64], 1.3, 2200, 0.02, 0.3), 0.0, 0.40)
pl(timp(65, 0.7), FLOP + 0.18, 0.9)
pl(tuba(note(33), 0.4), FLOP + 0.18, 0.7)
# laces: tiptoe
for i in range(8):
    pl(pizz(note((57, 60, 64, 60, 57, 60, 65, 64)[i]), 0.2), LACE + 0.02 + 0.125 * i, 0.42)
for i in range(6):
    pl(celesta(note(88 - 2 * i), 0.2), LACE + 0.1 + 0.11 * i, 0.16)
for k in (0, 1):
    pl(brass(note((60, 56)[k]), 0.12), CHAIR - 0.02 + 0.26 * k, 0.35)
# the van: a dreadful chime far away, coming closer. Greensleeves is old and free (16th century)
GREEN = [(0, 69, 1), (1, 72, 2), (3, 74, 1), (4, 76, 1.5), (5.5, 77, 0.5), (6, 76, 1), (7, 74, 2), (9, 71, 1), (10, 67, 1.5), (11.5, 69, 0.5), (12, 71, 1), (13, 72, 2), (15, 69, 1), (16, 69, 1.5), (17.5, 68, 0.5), (18, 69, 1), (19, 71, 2), (21, 68, 1), (22, 64, 2), (24, 69, 1), (25, 72, 2), (27, 74, 1), (28, 76, 1.5), (29.5, 77, 0.5), (30, 76, 1), (31, 74, 2), (33, 71, 1), (34, 67, 1.5), (35.5, 69, 0.5), (36, 71, 1), (37, 72, 1.5), (38.5, 71, 0.5), (39, 69, 1), (40, 68, 1.5), (41.5, 66, 0.5), (42, 68, 1), (43, 69, 2)]


def chime(f, d):
    t = t_(d + 0.5)
    return soft((np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * 2.76 * f * t) * np.exp(-t * 9) + 0.25 * np.sin(2 * np.pi * 5.4 * f * t) * np.exp(-t * 18)) * np.exp(-t * 3.2), 0.002, 0.1) * 0.6


u = 0.262
van = np.zeros(int(13 * SR))
for o, n, d in GREEN:
    place(van, chime(note(n + 12), d * u), o * u, 0.6)
van = norm(np.tanh(bp(van, 500, 5200) * 1.8))  # a cheap tin horn
# doppler: a touch sharp as it comes, a sinking whine as it goes by
n_ = int(12.4 * SR)
tt = np.arange(n_) / SR + 4.75
pitch = np.interp(tt, [4.75, 15.4, 16.25, 16.55, 17.15], [1.0, 1.05, 1.07, 0.80, 0.72])
van = warp(van, pitch)[:n_]
tt = tt[: len(van)]
gain = np.interp(tt, [4.75, 5.0, 6.4, 8.3, 12.7, 14.6, 15.9, 16.35, 16.7, 17.1], [0, 0.26, 0.30, 0.13, 0.28, 0.42, 0.62, 0.95, 0.5, 0.0])
van = verb(van * gain, 0.8, 0.22)
pl(van, 4.75, 0.62)
# tension under the jingle: a pulse that tightens
a, k = RUN, 0
while a < HOW - 0.05:
    pl(pizz(note((45, 45, 48, 45)[k % 4]), 0.16), a, 0.6)
    pl(ped(note((69, 72, 76, 72)[k % 4]), 0.2), a, 0.30)
    a += 0.117
    k += 1
pl(timp(65, 0.5), CRAWL + 0.06, 0.6)
a, k = HOW + 0.1, 0
while a < THROW - 0.05:
    pl(tock(1500 if k % 2 else 1900, 0.06), a, 0.34)
    a += 0.30
    k += 1
pl(held([33, 45, 52], 1.9, 500, 0.4, 0.05), HOW, 0.42)
pl(ding(1760, 0.8), THROW - 0.02, 0.35)
surf(THROW, LIGHT, 0.75, 0, 2, 0.21)
lead(THROW, LIGHT, ped, 0.34, 2, 0.21)
pl(slide(0.5, (0, 70), (1, 55)), LIGHT + 0.05, 0.10)
for i in range(6):
    pl(bassoon(note((45, 48, 50, 51, 52, 55)[i]), 0.22), 13.5 + 0.18 * i, 0.55)
t = t_(1.35)
pl(soft(strings([note(45), note(57), note(58)], 1.6, 2000)[: len(t)] * (0.6 + 0.4 * np.sin(2 * np.pi * 11 * t)) * np.linspace(0.12, 1, len(t)) ** 1.4, 0.03, 0.01), LEMON - 0.05, 0.85)
for i in range(11):
    pl(timp(55 + 2 * i, 0.25), LEMON + 0.1 + 0.11 * i, 0.16 + 0.04 * i)
for n in (57, 60, 64, 69):
    pl(brass(note(n), 0.7), FLING, 0.46)
pl(timp(55, 0.9), FLING, 0.9)
# it worked!
surf(GARDEN + 0.05, BONK, 1.0, 2, 0, B / 2)
lead(GARDEN + 0.05, BONK, lambda f, d: brass(f, 0.13), 0.34, 0)
pl(tuba(note(33), 0.4), BONK, 0.8)
for i in range(7):
    pl(pizz(note((57, 56, 55, 54, 53, 52, 51)[i]), 0.2), STOP + 0.05 + 0.2 * i, 0.5)
surf(LOOP, END, 1.0, 2)
lead(LOOP, END, ped, 0.45, 0)
n0 = int((END - LOOP) * SR)
swell = np.linspace(0.05, 1, n0) ** 1.8
pl(strings([note(45), note(52), note(57), note(64)], END - LOOP + 0.1, 2400)[:n0] * swell, LOOP, 0.6)
# let the tail ring over the seam
i = int(END * SR)
tail = music[i: i + int(1.2 * SR)].copy()
music = music[:i]
music[: len(tail)] += tail * np.linspace(1, 0, len(tail))
duck_under(vo, 0.45, 0.25)
pk = np.max(np.abs(music))
music = np.tanh(music / pk * 1.5) / np.tanh(1.5) * 0.85
write("music.wav", music)


# ================================================================ effects
def fx(name, x, a=0.003, r=0.05):
    write(name + ".wav", soft(norm(x, 0.9), a, r))


def swish(d, lo, hi):
    t = t_(d)
    n = len(t)
    x = noise(d + 0.01)[:n]
    return norm(bp(x, lo, hi) * np.sin(np.pi * np.minimum(1, t / d)) ** 1.5)


def bits(d, n, fs, dec, seed=3):
    r = np.random.default_rng(seed)
    b = np.zeros(int(d * SR))
    for _ in range(n):
        at = d * r.uniform() ** 1.6 * 0.9
        f = fs[int(r.integers(len(fs)))] * r.uniform(0.85, 1.2)
        q = t_(0.12)
        place(b, soft(np.sin(2 * np.pi * f * q) * np.exp(-q * dec), 0.001, 0.02), at, r.uniform(0.3, 1))
    return norm(b)


def rub(d, f0, f1):
    """shoe rubber that cannot find anything to hold"""
    t = t_(d)
    ph = glide(np.linspace(f0, f1, len(t)) * (1 + 0.03 * np.sin(2 * np.pi * 23 * t)))
    return norm((np.sign(np.sin(ph)) * 0.4 + np.sin(2 * ph)) * np.sin(np.pi * t / d) ** 0.5)


def ice(d, lo=250, hi=2600):
    """something heavy sliding on nothing: a smooth hiss with a low hum"""
    t = t_(d)
    return norm(bp(noise(d + 0.01)[: len(t)], lo, hi)) * 0.7 + 0.35 * norm(lp(noise(d + 0.01)[: len(t)], 130))


L_ = 1.75
t = t_(L_ + 1.2)
prox = 1 / (0.35 + np.abs(t - (L_ + 0.55)) * 1.6)
fx("house", np.tanh(mix(L_ + 1.2, (ice(L_ + 1.2, 90, 1800) * norm(prox) ** 1.2, 0, 1.0), (norm(creak(1.2, 60, 120)) * 0.6, L_ - 0.3, 0.7), (bits(1.0, 30, (900, 1400, 2100), 34), L_ + 0.1, 0.35)) * 1.4), 0.2, 0.3)
t = t_(1.3)
prox = 1 / (0.35 + np.abs(t - 0.55) * 1.6)
fx("house0", np.tanh(mix(1.3, (ice(1.3, 90, 1800) * norm(prox) ** 1.2, 0, 1.0), (norm(creak(0.9, 60, 120)), 0.05, 0.5), (bits(0.9, 30, (900, 1400, 2100), 34), 0.3, 0.35)) * 1.4), 0.002, 0.3)
fx("yell", mix(0.9, (norm(soft(vox(note(ramp_(0.75, (0, 67), (0.2, 72), (1, 64))) * (1 + 0.03 * np.sin(2 * np.pi * 7 * t_(0.75))), [(780, 160, 1.0), (1250, 200, 0.7), (2900, 400, 0.25)], 0.8, 0.05, 8000), 0.03, 0.2)), 0, 0.8)))
bell = lambda f, d: chime(f, d)
fx("doorbell", mix(1.0, (bell(1318, 0.3), 0, 0.7), (bell(1046, 0.4), 0.28, 0.7)))
fx("scrab", mix(0.95, *[(rub(0.07, 700 + 160 * (i % 3), 980 + 90 * (i % 2)), 0.082 * i, 0.5) for i in range(11)], *[(swish(0.07, 1500, 6000), 0.082 * i + 0.03, 0.3) for i in range(11)]))
fx("flop", np.tanh(mix(0.7, (norm(sfx_thud(0.4, 80)), 0, 1.0), (norm(plop(170, 0.2)), 0.02, 0.6), (rub(0.16, 420, 300), 0.12, 0.25)) * 1.3))
fx("slipby", swish(1.4, 200, 1700), 0.1, 0.2)
fx("untie", mix(0.9, (swish(0.7, 1200, 5000), 0, 0.5), *[(norm(plop(420 - 40 * i, 0.08)), 0.14 * i + 0.05, 0.35) for i in range(5)]))
fx("screws", mix(0.8, *[(ding(2400 + 310 * (i % 4), 0.12), 0.045 * i, 0.4) for i in range(8)], (bits(0.7, 16, (3100, 4300, 5600), 40), 0.2, 0.6)))
fx("planks", np.tanh(mix(0.9, *[(tock(420 + 90 * (i % 4), 0.1), 0.05 * i + 0.02 * (i % 3), 0.8) for i in range(9)], (norm(sfx_thud(0.35, 95)), 0.24, 1.0)) * 1.2))
fx("zoom", swish(0.7, 300, 3000))
fx("swimp", swish(0.22, 400, 2400))
fx("bell", ding(1760, 0.7))
fx("shoeoff", mix(0.3, (norm(plop(300, 0.14)), 0, 0.8), (rub(0.1, 500, 800), 0, 0.3)))
fx("throw", mix(0.5, (swish(0.32, 600, 4200), 0, 1.0)))
fx("clonk", mix(0.5, (norm(sfx_thud(0.2, 200)), 0, 0.7), (tock(900, 0.08), 0.0, 0.6), (tock(700, 0.06), 0.13, 0.35)))
fx("glide", ice(1.2, 500, 3000), 0.3, 0.4)
fx("gulp", mix(0.3, (norm(plop(230, 0.12)), 0, 0.8), (norm(plop(330, 0.1)), 0.12, 0.6)))
fx("engine", np.tanh(mix(3.0, (norm(lp(noise(3.0), 120)), 0, 0.8), (norm(ice(3.0, 200, 1500)) * np.linspace(0.05, 1, int(3.0 * SR)) ** 2, 0, 0.9)) * 1.2), 0.3, 0.1)
fx("fling", np.tanh(mix(0.8, (swish(0.5, 300, 4500), 0, 1.0), (norm(sfx_thud(0.3, 110)), 0, 0.7)) * 1.3))
fx("lemfly", mix(0.9, (norm(soft(vox(note(ramp_(0.8, (0, 62), (0.15, 67), (1, 52))), [(620, 150, 1.0), (1100, 200, 0.6), (2600, 400, 0.2)], 0.85, 0.05, 7000), 0.02, 0.35)) * np.linspace(1, 0.15, int(0.8 * SR)), 0, 0.8)))
fx("pass", np.tanh(mix(1.3, (swish(1.2, 80, 900), 0, 1.0), (swish(0.8, 700, 5000), 0.15, 0.7), (norm(sfx_boom(1.1)), 0.25, 0.7)) * 1.5), 0.02, 0.3)
fx("yay", verb(mix(0.8, (norm(soft(vox(note(ramp_(0.5, (0, 64), (0.25, 71), (1, 67))), [(850, 160, 1.0), (1500, 200, 0.6), (3000, 400, 0.25)], 0.8, 0.05, 8000), 0.03, 0.15)), 0, 0.5)), 0.4, 0.15))
q = t_(0.7)
fx("boing", mix(0.9, (norm(np.sin(glide(190 * (1 + 0.45 * np.sin(2 * np.pi * 9 * q) * np.exp(-q * 4)))) * np.exp(-q * 4.5)), 0.02, 0.9), (norm(sfx_thud(0.3, 90)), 0, 1.0)))
bird = np.zeros(int(3.0 * SR))
for i in range(7):
    f = rs.uniform(2600, 4200)
    for j in range(int(rs.integers(2, 5))):
        q = t_(0.07)
        place(bird, soft(np.sin(glide(f * (1 + 0.12 * np.sin(np.pi * q / 0.07)))), 0.01, 0.02), 0.4 * i + 0.09 * j, 0.25)
fx("birds", bird, 0.05, 0.2)
q = t_(0.6)
baa = lambda k: norm(soft(vox(note(k) * (1 + 0.07 * np.sin(2 * np.pi * 8.5 * q)), [(700, 200, 1.0), (1500, 250, 0.8), (2500, 400, 0.4)], 0.6, 0.08, 7000), 0.04, 0.12))
fx("baa", mix(0.8, (baa(57), 0, 0.8)))
fx("baa2", mix(0.8, (baa(62), 0, 0.8)))
fx("grump", mix(0.4, (norm(soft(vox(note(ramp_(0.3, (0, 48), (1, 44))), [(400, 120, 1.0), (900, 200, 0.4)], 1.0, 0.05, 4000), 0.03, 0.08)), 0, 0.8)))
print("effects written", len([f for f in os.listdir(OUT) if f.endswith(".wav")]))
