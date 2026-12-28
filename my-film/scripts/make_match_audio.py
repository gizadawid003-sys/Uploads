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

# ---- the same beats as src/match/timeline.ts ----
DUR = round(TOTAL * 60) / 60
GUST, TICK, DROPS, GRAB, PLAN, GO, HID, HID2, HID3, TOP, STRIKE, TOUCH, PATCH, SNIFF = 0.05, 0.45, 1.05, 1.95, 2.6, 4.6, 5.15, 5.75, 6.4, 7.35, 7.95, 8.6, 8.8, 10.15
KID, CHOOSE, DOWN, LIGHT, BURNT, GLOW, OFFER, WIDE, MAN, WINDOWS, RIVER, UPALL, FIRE = 11.42, 12.3, 12.75, 14.95, 15.55, 15.7, 17.0, 18.4, 20.55, 21.55, 22.4, 24.35, 24.95
DAY, LATE, CAKE, INHALE, PUFF = 26.7, 27.35, 28.5, 28.95, 30.75
FULL = 30.58  # the cheeks are full: everything stops until the puff
from scipy.signal import fftconvolve

music = np.zeros(int((DUR + 1.5) * SR))  # 1.5 s of room: the tail is wrapped onto the start so it loops


# ---- helpers ----
def soft(x, a=0.004, r=0.02):
    x = np.array(x, dtype=np.float64)
    i, j = max(1, int(a * SR)), max(1, int(r * SR))
    x[:i] *= np.linspace(0, 1, i)
    x[-j:] *= np.linspace(1, 0, j)
    return x


def mix(dur, *parts):
    """parts: (sound, at, gain) summed into one buffer"""
    buf = np.zeros(int(dur * SR))
    for x, at, g in parts:
        place(buf, soft(x, 0.001, 0.006), at, g)
    return buf


def cut(a, fn, ramp=0.012):
    """run fn(), then stop whatever it added dead at time a (tails included)"""
    global music
    keep = music
    music = np.zeros_like(keep)
    fn()
    i, r = int(a * SR), int(ramp * SR)
    music[i - r:i] *= np.linspace(1, 0, r)
    music[i:] = 0
    music += keep


def warp(x, rate):
    """play x at a changing speed (rate = number or one value per output sample)"""
    if np.isscalar(rate):
        return np.interp(np.arange(0, len(x) - 1, rate), np.arange(len(x)), x)
    pos = np.cumsum(rate)
    return np.interp(pos[pos < len(x) - 1], np.arange(len(x)), x)


def verb(x, d=1.0, wet=0.3, lo=250, hi=4500, seed=5):
    g = np.random.default_rng(seed)
    t = t_(d)
    ir = bp(g.standard_normal(len(t)), lo, hi) * np.exp(-t * 5.5 / d) * np.minimum(1, t / 0.012)
    ir /= np.sqrt(np.sum(ir ** 2))
    w = fftconvolve(x, ir)
    return np.pad(x, (0, len(w) - len(x))) * (1 - wet) + w * wet


def curve(d, *pts):
    """a control curve through (second, value) points"""
    return np.interp(t_(d), [p[0] for p in pts], [p[1] for p in pts])


def old(v, n):
    """a ready-made voice or effect from an earlier video"""
    with wave.open(os.path.join(_here, "..", "public", v, n + ".wav")) as w:
        return np.frombuffer(w.readframes(w.getnframes()), np.int16).reshape(-1, w.getnchannels())[:, 0] / 32767.0


burst = lambda d, lo, hi, k: bp(noise(d), lo, hi) * np.exp(-t_(d) * k)
swell = lambda d, lo, hi, p=1.4: bp(noise(d), lo, hi) * np.sin(np.pi * t_(d) / d) ** p
knock = lambda d, f, k=18: np.sin(2 * np.pi * np.cumsum(f * (1 + 0.5 * np.exp(-t_(d) * 40))) / SR) * np.exp(-t_(d) * k)


# ---- instruments ----
def mbox(n, d=1.0):
    """a music-box tooth"""
    t = t_(d)
    f = note(n)
    return (np.sin(2 * np.pi * f * t) * np.exp(-t * 4) + 0.22 * np.sin(2 * np.pi * f * 3.01 * t) * np.exp(-t * 10) + 0.08 * np.sin(2 * np.pi * f * 6.2 * t) * np.exp(-t * 26)) * np.minimum(1, t / 0.002) * np.clip((d - t) / 0.05, 0, 1)


def cel(n, d=1.6):
    """a celesta, alone in a big dark room"""
    t = t_(d)
    f = note(n)
    x = (np.sin(2 * np.pi * f * t) * np.exp(-t * 3) + 0.3 * np.sin(2 * np.pi * f * 4 * t) * np.exp(-t * 9) + 0.1 * np.sin(2 * np.pi * f * 2 * t) * np.exp(-t * 4)) * np.minimum(1, t / 0.003)
    return verb(x * np.clip((d - t) / 0.1, 0, 1), 1.4, 0.35, 300, 4000)


def uke(ns, d=0.5, up=False):
    """a strum on a small guitar: the sound of a sunny day"""
    x = np.zeros(int((d + 0.08) * SR))
    for i, n in enumerate(reversed(ns) if up else ns):
        t = t_(d)
        f = note(n)
        s = sum(np.sin(2 * np.pi * f * k * t) / k ** 1.1 * np.exp(-t * (5 + 2.5 * k)) for k in range(1, 8))
        place(x, s * np.minimum(1, t / 0.002) * np.clip((d - t) / 0.05, 0, 1), i * 0.012, 0.5)
    return x


def choir(ns, d, ah=0.8, a=0.12, r=0.25, seed=2):
    """voices: four singers to a note, each a little late and a little off"""
    g = np.random.default_rng(seed)
    t = t_(d)
    s = np.zeros_like(t)
    for n in ns:
        for _ in range(4):
            f = note(n + g.normal(0, 0.09)) * (1 + 0.007 * np.sin(2 * np.pi * g.uniform(4.6, 6.2) * t + g.uniform(0, 6)))
            ph = 2 * np.pi * np.cumsum(f) / SR + g.uniform(0, 6)
            s += sum(np.sin(k * ph) / k ** 0.9 for k in range(1, 15) if note(n) * k < 5200)
    s += 1.2 * noise(d)
    o = bp(s, 280, 560) * 1.3 + bp(s, 700, 1000) * 0.35
    b = bp(s, 560, 980) * 1.2 + bp(s, 1050, 1500) * 0.7 + bp(s, 2500, 3300) * 0.35
    return (o * (1 - ah) + b * ah + o * 0.3) / (3 * len(ns)) * np.minimum(1, t / a) * np.clip((d - t) / r, 0, 1)


def brass(ns, d, bright=2200):
    t = t_(d + 0.06)
    x = np.zeros_like(t)
    for n in ns:
        ph = 2 * np.pi * np.cumsum(note(n) * (1 - 0.02 * np.exp(-t * 30)) * (1 + 0.004 * np.sin(2 * np.pi * 5.4 * t + n))) / SR
        x += sum(np.sin(k * ph + 0.2 * k) / k ** 0.75 for k in range(1, 11))
    return lp(x, bright) / (2.4 * len(ns)) * np.minimum(1, t / 0.03) * np.clip((d + 0.06 - t) / 0.06, 0, 1)


def low(n, d):
    """bass with enough overtones for a phone"""
    t = t_(d + 0.05)
    ph = 2 * np.pi * note(n) * t
    return lp(sum(np.sin(k * ph) / k ** 0.7 for k in range(1, 9)), 1000) * np.minimum(1, t / 0.015) * np.exp(-t * 1.6) * np.clip((d + 0.05 - t) / 0.06, 0, 1) * 0.6


def bow(ns, d, br=2200, a=0.05, r=0.08):
    """strings that speak at once (the kit's need half a second)"""
    return soft(strings([note(n) for n in ns], d + 1.2, br)[int(0.52 * SR):][: int(d * SR)], a, r) * 2


def drum(f=150, d=0.6):
    return mix(d, (knock(d, f, 7), 0, 1.0), (knock(d * 0.6, f * 1.9, 14), 0, 0.5), (burst(0.08, 400, 2500, 50), 0, 0.5))


def sunhum(d, g=1.0):
    """the sun is happy when it is lit, and it hums"""
    t = t_(d)
    x = np.zeros_like(t)
    for n, a in ((50, 0.8), (57, 0.9), (62, 1.0), (66, 0.35)):
        ph = 2 * np.pi * np.cumsum(note(n) * (1 + 0.006 * np.sin(2 * np.pi * 4.7 * t + n))) / SR
        x += a * (np.sin(ph) + 0.5 * np.sin(2 * ph) + 0.3 * np.sin(3 * ph) + 0.12 * np.sin(4 * ph))
    return x * (0.75 + 0.25 * np.sin(2 * np.pi * 1.1 * t)) * (0.85 + 0.15 * np.sin(2 * np.pi * 21 * t)) * g


# ---- the tune: strike, strike, FLARE. Two short notes and a long high one, and every time the flame is one step higher.
# It is cut off or let go every time until the sun catches. (unit, midi, length), D major
TH = [(0, 74, 1), (1, 76, 1), (2, 81, 4), (6, 78, 2),
      (8, 74, 1), (9, 76, 1), (10, 83, 4), (14, 81, 2),
      (16, 78, 1), (17, 81, 1), (18, 86, 4), (22, 85, 1), (23, 83, 1),
      (24, 81, 1), (25, 79, 1), (26, 78, 2), (28, 76, 2), (30, 74, 5)]
CH = [(2, 8, (50, 57, 62, 66)), (10, 8, (43, 55, 59, 62)), (18, 4, (47, 54, 62, 66)), (22, 4, (45, 57, 61, 64)), (26, 2, (50, 57, 62, 66)), (28, 2, (45, 55, 61, 64)), (30, 6, (50, 57, 62, 66))]


def line(at, u, a, b, *leads, skip=()):
    """units a..b of the tune, unit a at time `at`. leads: (instrument(n, dur), octave shift, gain)"""
    for on, n, d in TH:
        if a <= on < b and on not in skip:
            for fn, o, g in leads:
                place(music, fn(n + o, d * u), max(0, at + (on - a) * u), g)


def under(at, u, a, b, fn, g):
    for on, d, ch in CH:
        if a <= on < b:
            place(music, fn(ch, d * u), max(0, at + (on - a) * u), g)


pz = lambda n, d: pizz(note(n), 0.32)
gl = lambda n, d: glock(note(n), 0.7 + d)
bx = lambda n, d: mbox(n, 1.0 + d)


# 0 to TICK: a sunny day. TICK pulls the plug: the whole band runs down like a record
def sunny(d, u=0.11, g=1.0):
    """the day version, from its first long note"""
    x = np.zeros(int(d * SR))
    k = 0
    for on, dd, ch in CH * 2:
        off = 36 * (k >= len(CH))
        k += 1
        for q in range(int(dd)):
            if q % 2 == 0 or q % 4 == 3:
                place(x, uke([ch[1], ch[2], ch[3], ch[2] + 12], 0.35, q % 4 == 3), (on - 2 + off + q) * u, 0.55 if q % 4 == 0 else 0.35)
        place(x, low(ch[0], dd * u * 0.8), (on - 2 + off) * u, 0.6)
    for off in (0, 36):
        for on, n, dd in TH:
            if on + off >= 2:
                place(x, glock(note(n), 0.5 + dd * u), (on - 2 + off) * u, 0.4)
                place(x, pluck(note(n), 0.3 + dd * u), (on - 2 + off) * u, 0.45)
    return (x + sunhum(d, 0.10)) * g


t = t_(1.2)
stop = np.interp(t, [0, TICK, TICK + 0.6, 1.2], [1, 1, 0.0, 0.0])
stop = np.where(t > TICK, np.clip(1 - (t - TICK) / 0.62, 0, 1) ** 1.25, 1)
x = warp(sunny(2.0), stop)
x = np.pad(x, (0, max(0, len(t) - len(x))))[: len(t)] * np.interp(t, [0, TICK, 0.95, 1.05, 1.2], [1, 1, 0.6, 0, 0])
place(music, x, 0, 1.0)

# night: a lonely celesta. One note for every parachute
for x, n in ((1.12, 90), (1.4, 86), (1.68, 85), (1.96, 78)):
    place(music, cel(n), x, 0.5)


# the plan: the tune on tiptoe
def plan():
    u = (GO - PLAN) / 16
    line(PLAN, u, 0, 16, (pz, 0, 0.6), (pz, -12, 0.5), (lambda n, d: marimba(note(n), 0.3), 0, 0.3))
    for q in range(16):
        if q % 2 == 0:
            place(music, low((50, 57, 45, 57, 43, 50, 45, 49)[q // 2], u * 1.1), PLAN + q * u, 0.6)
        else:
            place(music, tock(1300 if q % 4 == 1 else 1700, 0.05), PLAN + q * u, 0.3)


cut(GO, plan, 0.02)


def go():
    for q, n in enumerate((69, 71, 73, 74, 76, 78, 79, 81)):
        place(music, marimba(note(n), 0.25), GO + q * (HID - GO) / 8, 0.6)
        place(music, pizz(note(n - 12), 0.2), GO + q * (HID - GO) / 8, 0.5)


cut(HID, go)


# three hiding places, three grumpy little fanfares, each a half step higher
def hid(at, end, n, tail):
    def f():
        place(music, brass([n - 24, n - 12], 0.12, 1300), at, 0.9)
        place(music, pizz(note(n), 0.3), at, 0.7)
        for x, m in tail:
            place(music, pizz(note(m), 0.25), at + x, 0.55)
            place(music, marimba(note(m + 12), 0.25), at + x, 0.3)
    cut(end, f)


hid(HID, HID2, 74, ((0.27, 78), (0.4, 81)))
hid(HID2, HID3, 75, ((0.3, 79), (0.43, 82)))
hid(HID3, TOP, 76, tuple((0.24 + 0.055 * i, (80, 83)[i % 2]) for i in range(8)))


# TOP: a dead sun as big as the sky. Two little notes, strike, strike
def top():
    d = STRIKE - TOP
    place(music, soft(choir((47, 54, 59), d, 0.1, 0.2, 0.1), 0.1, 0.05), TOP, 0.9)
    place(music, bow((47, 54, 66), d, 1100, 0.15, 0.05), TOP, 0.4)


cut(STRIKE, top, 0.02)
U = (PATCH - STRIKE) / 8
line(STRIKE - 2 * U, U, 0, 2, (cel, 0, 0.45), (pz, 0, 0.4))


# the flame, the patch, higher and higher, and cut off by a very small sound
def hope():
    line(STRIKE, U, 2, 24, (gl, 0, 0.4), (lambda n, d: bow([n], d + 0.03, 3000), 0, 0.5))
    line(PATCH, U, 10, 24, (lambda n, d: bow([n, n + 12], d + 0.03, 3600), 0, 0.4), (gl, 12, 0.2))
    under(STRIKE, U, 2, 24, lambda ch, d: bow(ch[1:], d + 0.05, 1800), 0.5)
    under(PATCH, U, 10, 24, lambda ch, d: choir(ch[1:], d + 0.1, 0.5, 0.1, 0.1), 1.0)
    under(PATCH, U, 10, 24, lambda ch, d: low(ch[0], d), 0.5)
    k, x = 0, STRIKE  # the match is burning down: a clock that hurries
    while x < SNIFF - 0.03:
        place(music, tock(2100 if k % 2 else 1700, 0.05), x, 0.25 + 0.03 * k)
        if x >= PATCH:
            place(music, pizz(note((62, 66, 69, 74)[k % 4]), 0.2), x, 0.35)
        x += U * (2 if x < PATCH else 1)
        k += 1


g_ = np.interp(np.arange(len(music)) / SR, [0, STRIKE, PATCH, SNIFF], [1, 0.75, 0.9, 1.5])
keep = music
music = np.zeros_like(keep)
cut(SNIFF, hope, 0.01)
music = keep + music * g_

# "The sun...": one warm low chord. "or the kid.": two notes of a music box
place(music, bow((50, 57, 62), 1.0, 900, 0.3, 0.35), 10.42, 0.7)
for x, n in ((KID + 0.03, 93), (KID + 0.3, 90)):
    place(music, verb(mbox(n, 1.2), 1.0, 0.3), x, 0.5)
# three looks: sun, match, kid
place(music, brass((50, 57), 0.12, 900), CHOOSE + 0.02, 0.5)
place(music, pizz(note(69), 0.25), CHOOSE + 0.17, 0.6)
place(music, mbox(93, 0.8), CHOOSE + 0.32, 0.45)


# DOWN to WIDE: the slow music box. LIGHT and the third line land exactly on the picture; the last line never comes
def lull():
    u = (LIGHT - DOWN) / 10
    line(DOWN, u, 0, 26, (bx, 12, 0.5), (lambda n, d: mbox(n, 1.4), 0, 0.22))
    for on, d, ch in CH[:4]:
        x = DOWN + on * u
        for q, m in enumerate((ch[1], ch[2], ch[3], ch[2])[: max(2, int(d // 2))]):
            place(music, mbox(m + 12, 1.4), x + q * 2 * u, 0.2)
        if on >= 10:  # warmth arrives with the candle
            place(music, bow(ch[1:], d * u + 0.2, 1200 if on == 10 else 1700, 0.35, 0.25), x + 0.02, 0.45 if on == 10 else 0.7)
    place(music, choir((57, 62, 66), OFFER - GLOW + 0.2, 0.05, 0.5, 0.4), GLOW, 0.8)
    # one speck on the sun: a high fifth that gives up
    t = t_(1.0)
    f = note(93) * 2 ** (-2.5 * np.clip((t - 0.35) / 0.6, 0, 1) ** 1.5 / 12)
    place(music, soft(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 2) * (0.7 + 0.3 * np.sin(2 * np.pi * 9 * t)), 0.02, 0.1), OFFER + 0.42, 0.22)


cut(WIDE, lull, 0.05)

# WIDE: one note, as far away as the light
place(music, verb(mbox(93, 1.8), 1.8, 0.45, 400, 5000), WIDE + 0.04, 0.6)
d = MAN - WIDE
place(music, bow((81,), d, 1700, 0.5, 0.5) * (0.8 + 0.2 * np.sin(2 * np.pi * 0.9 * t_(d))), WIDE, 0.22)

# MAN: hm? Then the two little notes again
place(music, pizz(note(62), 0.3), MAN + 0.12, 0.6)
place(music, pizz(note(66), 0.3), MAN + 0.27, 0.6)
V = (RIVER - WINDOWS) / 8
place(music, pizz(note(69), 0.3), MAN + 0.62, 0.45)
line(WINDOWS - 2 * V, V, 0, 2, (bx, 0, 0.5), (pz, 0, 0.5))


# WINDOWS: one light, one instrument. Three lights, three more. Thirty, the strings
def windows():
    line(WINDOWS, V, 2, 10, (bx, 0, 0.6), (gl, 0, 0.2))
    a, b = WINDOWS + 2 * V + 0.04, WINDOWS + 4 * V + 0.06
    for q in range(int((RIVER - a) / V + 0.5)):
        place(music, pizz(note((62, 66, 69, 74, 69, 66)[q % 6]), 0.3), a + q * V, 0.45)
        place(music, marimba(note((74, 78, 81, 86, 81, 78)[q % 6]), 0.25), a + q * V, 0.25)
    place(music, bow((62, 66, 69, 74, 78), RIVER - b + 0.02, 2400, 0.1, 0.02), b, 0.8)
    line(b, V, 8, 10, (lambda n, d: bow([n], d + 0.03, 3000), 0, 0.5))


cut(RIVER, windows, 0.03)


# RIVER: the choir, and the flame climbs: B, then C sharp
def river():
    w = (UPALL - RIVER) / 16
    for i, (ch, top_, pk) in enumerate((((43, 55, 59, 62, 67), 83, (76, 81)), ((45, 57, 61, 64, 69), 85, None))):
        x = RIVER + i * 8 * w
        g = 0.8 + 0.35 * i
        place(music, choir(ch[1:] + (ch[1] + 12, top_), 8 * w + 0.08, 0.5 + 0.35 * i, 0.15, 0.1), x, 2.4 * g)
        place(music, bow(ch[1:] + (top_,), 8 * w + 0.03, 2600 + 900 * i, 0.06, 0.05), x, 0.9 * g)
        place(music, low(ch[0], 4 * w), x, 0.9 * g)
        place(music, low(ch[0], 4 * w), x + 4 * w, 0.8 * g)
        for n, on, d in ((top_, 0, 4), (top_ - 2 if i == 0 else 88, 4, 2)) + (((76, 6, 1), (81, 7, 1)) if i == 0 else ((85, 6, 1), (83, 7, 1))):
            place(music, glock(note(n), 0.8), x + on * w, 0.45 * g)
            place(music, brass([n - 12], d * w, 1800 + 600 * i), x + on * w, 0.35 * g)
        for q in range(8):
            place(music, pizz(note(ch[1 + q % 4] + 12), 0.25), x + q * w, 0.4 * g)
            place(music, drum(170 if q % 4 == 0 else 220, 0.3), x + q * w, (0.8 if q % 4 == 0 else 0.35) * g)
            place(music, hat(), x + (q + 0.5) * w, 0.3 * g)
    for j, x in enumerate(np.arange(RIVER + 9 * w, UPALL - 0.03, w / 3)):
        place(music, burst(0.09, 1200, 6000, 32) + knock(0.09, 230, 40) * 0.5, x, 0.12 + 0.03 * j)


cut(UPALL, river, 0.02)


# UPALL: everybody holds their breath
def breath():
    d = FIRE - 0.07 - UPALL
    t = t_(d)
    place(music, bow((69, 81, 88), d, 2600, 0.05, 0.02) * (0.6 + 0.4 * np.sin(2 * np.pi * 12 * t)) * (0.5 + 0.5 * t / d), UPALL, 0.5)
    place(music, mbox(78, 0.6), UPALL + 0.06, 0.6)
    place(music, mbox(81, 0.6), UPALL + 0.33, 0.7)


cut(FIRE - 0.05, breath, 0.02)


# FIRE: everything there is, and at last the end of the tune
def fire_():
    w = (DAY - FIRE) / 12
    parts = ((18, 4, (38, 50, 57, 62, 66, 69, 74)), (22, 4, (45, 57, 61, 64, 69, 76)), (26, 2, (50, 57, 62, 66, 69, 74)), (28, 2, (45, 55, 61, 64, 69, 73)), (30, 5.2, (38, 50, 57, 62, 66, 69, 74)))
    for on, dd, ch in parts:
        x, d = FIRE + (on - 18) * w, dd * w
        g = 1.25 if on == 18 else 1.0
        place(music, choir(ch[2:] + (ch[-1] + 5 if on == 22 else ch[-1] + 12,), d + 0.12, 1.0, 0.03, 0.12, on), x, 2.6 * g)
        place(music, bow(ch[1:], d + 0.04, 3800, 0.012, 0.05), x, 1.1 * g)
        place(music, brass(ch[1:5], d, 2600), x, 0.9 * g)
        place(music, low(ch[0] + (12 if ch[0] < 43 else 0), d), x, 1.1 * g)
        place(music, drum(150, 0.7), x, 1.1 * g)
        for q in range(int(dd * 2)):
            place(music, glock(note(ch[-1 - (q % 3)] + 12), 0.5), x + q * w / 2, 0.16)
    lead = lambda n, d: bow([n, n + 12], d + 0.03, 4400, 0.01, 0.04)
    line(FIRE, w, 18, 36, (lead, 0, 1.1), (gl, 12, 0.3), (gl, 0, 0.35), (lambda n, d: brass([n, n - 12], d, 3000), 0, 0.6), (lambda n, d: choir([n], d + 0.08, 1.0, 0.02, 0.06), 0, 1.4))
    for a, g in ((FIRE, 0.4), (FIRE + 8 * w, 0.14), (DAY, 0.22)):
        place(music, crash(1.8), a, g)
    for q in range(12):
        place(music, drum(200, 0.25), FIRE + q * w, 0.4)
    for i, n in enumerate((74, 78, 81, 86, 90, 93, 98)):
        place(music, glock(note(n), 1.0), FIRE + 0.02 + i * 0.045, 0.3)


cut(LATE, fire_, 0.02)
place(music, sunny(LATE - DAY)[: int((LATE - DAY) * SR)], DAY, 0.7)


# LATE: Lemon. A very small, very late fanfare
def late():
    for x, n, d in ((0.42, 74, 0.11), (0.55, 76, 0.11)):
        place(music, brass([n - 12], d, 1500), LATE + x, 0.6)
    d = 0.42
    t = t_(d)
    f = note(80 - 12) * 2 ** (-3.2 * (t / d) ** 1.5 / 12) * (1 + 0.02 * np.sin(2 * np.pi * 6.5 * t))
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = sum(np.sin(k * ph) / k ** 0.8 for k in range(1, 12))
    wah = lp(x, 700) * (1 - np.sin(np.pi * t / d)) + lp(x, 2400) * np.sin(np.pi * t / d)
    place(music, soft(wah, 0.02, 0.08), LATE + 0.68, 0.5)


cut(CAKE, late, 0.03)

# CAKE to the end: the day goes on, until the moth breathes in. The tune is sucked away with everything else
d = FULL - CAKE
t = t_(d)
q = np.clip((t - (INHALE - CAKE)) / (FULL - INHALE), 0, 1)
x = warp(sunny(6.0), 1 + 2.6 * q ** 1.7)
x = np.pad(x, (0, max(0, len(t) - len(x))))[: len(t)]
hollow = bp(x, 700, 2600) * 1.5
x = (x * (1 - q ** 0.6) + hollow * q ** 0.6) * (1 - q) ** 0.8 * (1 - 0.45 * q * (np.sin(2 * np.pi * np.cumsum(7 + 16 * q) / SR) > 0))
place(music, soft(x, 0.02, 0.03), CAKE, 1.0)
# strike, strike, and the flare is frame 0
for x, n in ((DUR - 0.22, 74), (DUR - 0.11, 76)):
    place(music, glock(note(n), 0.4), x, 0.4)
    place(music, pluck(note(n), 0.3), x, 0.45)
    place(music, uke((57, 61, 64, 69), 0.25), x, 0.3)

# ---- loudness of every section, measured above 200 Hz, because that is what a phone plays ----
n1 = int(DUR * SR)
music[: len(music) - n1] += music[n1:]
music = music[:n1]
LEVELS = [(0, -20), (1.08, -20), (PLAN, -18), (GO, -18), (HID, -17.5), (TOP, -22.5), (STRIKE - 0.02, -18), (PATCH, -15), (SNIFF, None), (10.4, -22), (KID, -22), (CHOOSE, -25), (DOWN, -25.5), (LIGHT, -24.5), (GLOW, -24), (OFFER, -24.5),
          (WIDE, -23), (19.8, -27.5), (MAN, -25), (WINDOWS, -23.5), (WINDOWS + 0.25, -21.5), (WINDOWS + 0.49, -20), (RIVER, -18.5), (RIVER + 0.975, -14.5), (UPALL, -23), (FIRE - 0.04, -5.5), (DAY, -13), (LATE, -21),
          (CAKE, -19.5), (FULL, None), (DUR - 0.23, -17), (DUR, None)]


def levels(table):
    global music
    music = hp(music, 75)
    ear = hp(music, 200)
    g = np.zeros_like(music)
    for (a, lv), (b, _) in zip(table, table[1:]):
        i, j = int(a * SR), int(b * SR)
        r = np.sqrt(np.mean(ear[i:j] ** 2))
        g[i:j] = 0 if lv is None or r < 1e-5 else 10 ** ((lv - 7.8) / 20) / r
    r = int(0.012 * SR)
    music *= np.convolve(np.pad(g, r, mode="edge"), np.ones(r) / r, mode="same")[r:-r]
    over = np.abs(music) > 0.7
    music[over] = np.sign(music[over]) * (0.7 + 0.3 * np.tanh((np.abs(music[over]) - 0.7) / 0.3))


def pocket(x, g=1.0, dip=0.5):
    """under every spoken line: a little softer, and a hollow where the voice lives. Tuba and sparkle stay"""
    from scipy.signal import sosfiltfilt
    t = np.arange(len(x)) / SR
    m = np.zeros(len(x))
    for ln in META:
        m = np.maximum(m, np.clip(np.minimum((t - ln["start"] + 0.12) / 0.1, (ln["end"] + 0.16 - t) / 0.16), 0, 1))
    mid = sosfiltfilt(butter(1, [420, 3400], "band", fs=SR, output="sos"), x)
    return x * (1 - m) + (x - dip * mid) * g * m


levels(LEVELS)
music = pocket(music)
print("music max before finish %.2f" % np.max(np.abs(music)))
# finish() without its normalising step, so the levels above stay true and nothing is crushed
music[-200:] *= np.linspace(1, 0, 200)
music = 0.97 * np.tanh(music * 2.5) / np.tanh(2.5)
# wide in headphones, unchanged in mono: a short room added to one side and taken from the other
side = verb(music, 0.6, 1.0, 400, 6000, 9)[: len(music)] * 0.32
side *= np.minimum(1, np.convolve(np.abs(music), np.ones(2000) / 2000, "same") * 40)  # stops stay dead


def limit(x, thr, win=0.004):
    """hold the peaks at thr without bending the waveform, so the full organ can be loud and still clean"""
    n = int(win * SR)
    e = np.abs(x).max(axis=1)
    e = np.lib.stride_tricks.sliding_window_view(np.pad(e, n, mode="edge"), 2 * n + 1).max(axis=1)
    g = np.minimum(1, thr / np.maximum(e, 1e-6))
    g = np.convolve(np.pad(g, n, mode="edge"), np.hanning(2 * n + 1) / np.hanning(2 * n + 1).sum(), mode="valid")
    return x * g[:, None]


stereo = limit(np.stack([music + side, music - side], axis=1), 0.49)
print("music peak after limiting %.2f" % np.max(np.abs(stereo)))
write("music.wav", stereo)
# the player fades the music in over 0.2 s; this puts the missing part of the first beat back
pk = np.max(np.abs(stereo))
head = stereo.mean(axis=1)[: int(0.2 * SR)] * (1 - t_(0.2)[: int(0.2 * SR)] / 0.2)
write("m0.wav", soft(head, 0.001, 0.002))
print("m0 volume in sfx.ts: %.2f" % (2 * np.max(np.abs(head)) / pk))


# ---- effects ----
def fx(name, x, a=0.002, r=0.03):
    write(f"{name}.wav", soft(x, a, r))


def pan(x, a, b):
    """mono to stereo, moving from a to b (-1 left, 1 right)"""
    p = np.linspace(a, b, len(x))
    return np.stack([x * np.sqrt((1 - p) / 2), x * np.sqrt((1 + p) / 2)], axis=1) * 1.41


def vox(d, pts, vowel=(0.2, 0.8), fs=1.0, trem=0.0, rate=6.0, breath=0.06, env=None):
    """a creature's voice: pitch through (fraction, Hz) points, mouth from 'oo' 0 to 'ah' 1, fs = how small the head is"""
    t = t_(d)
    k = t / d
    f = np.interp(k, [p[0] for p in pts], [p[1] for p in pts])
    f = f * (1 + 0.012 * np.sin(2 * np.pi * 5.5 * t) + trem * np.sin(2 * np.pi * rate * t))
    ph = 2 * np.pi * np.cumsum(f) / SR
    s = sum(np.sin(h * ph) / h ** 1.1 for h in range(1, 14)) + breath * 6 * noise(d)
    b = lambda lo, hi: bp(s, lo * fs, min(hi * fs, 15000))
    oo = b(230, 480) * 1.3 + b(650, 950) * 0.5 + b(2100, 2800) * 0.12
    ah = b(600, 1050) * 1.2 + b(1150, 1700) * 0.7 + b(2500, 3300) * 0.2
    m = np.interp(k, np.linspace(0, 1, len(vowel)), vowel)
    e = np.sin(np.pi * k ** 0.75) ** 0.6 if env is None else env(k)
    return (oo * (1 - m) + ah * m + np.sin(ph) * 0.2) * e * (1 + 2 * trem * np.sin(2 * np.pi * rate * t + 1.3))


def slidew(d, pts, air=0.12, vib=0.02):
    """a slide whistle through (fraction, Hz) points"""
    t = t_(d)
    f = np.exp(np.interp(t / d, [p[0] for p in pts], [np.log(p[1]) for p in pts])) * (1 + vib * np.sin(2 * np.pi * 11 * t))
    ph = 2 * np.pi * np.cumsum(f) / SR
    return (np.sin(ph) + 0.18 * np.sin(2 * ph) + 0.1 * np.sin(3 * ph) + air * bp(noise(d), 900, 6000)) * np.minimum(1, t / 0.015) * np.clip((d - t) / 0.05, 0, 1)


def patter(d, step, f):
    s = mix(0.13, (knock(0.1, f, 42), 0, 0.8), (burst(0.08, 900, 5000, 70), 0, 0.6), (burst(0.06, 1500, 6000, 80), 0.045, 0.25))
    return mix(d, *[(warp(s, 1.35 if i % 2 else 1.25), i * step, 0.8 + 0.2 * (i % 2)) for i in range(int((d - 0.08) / step))])


wood = lambda f=520, d=0.14: mix(d, (knock(d, f, 34), 0, 1.0), (tock(f * 2.1, 0.06), 0, 0.5), (burst(0.04, 900, 5000, 90), 0, 0.4))
metal = lambda f, d=0.3: sum(np.sin(2 * np.pi * f * m * t_(d)) * np.exp(-t_(d) * k) * a for m, k, a in ((1, 14, 0.6), (2.32, 18, 0.5), (3.87, 24, 0.35), (5.1, 32, 0.2)))

# ---- frame 0: birds, the last of the puff, and somebody pulls the plug ----
chirp = lambda f, d: np.sin(2 * np.pi * np.cumsum(f + 1300 * np.sin(np.pi * t_(d) / d)) / SR) * np.sin(np.pi * t_(d) / d) ** 2
t = t_(0.5)
last = np.sin(2 * np.pi * np.cumsum(3300 * np.where(t < 0.1, 1 + 0.25 * np.sin(2 * np.pi * 26 * t), np.exp(-(t - 0.1) * 5.5))) / SR) * np.where(t < 0.1, 1, np.exp(-(t - 0.1) * 6))
fx("birds0", mix(1.0, *[(chirp(f, 0.075), a, 0.7) for a, f in ((0.0, 2700), (0.09, 3100), (0.17, 2900), (0.25, 3400), (0.31, 2600), (0.37, 3200))], (soft(last), TICK - 0.05, 0.8)))


def blow(d, env, flap=0.5, seed=3):
    """a puff of breath with confetti in it"""
    t = t_(d)
    e = np.interp(t, *zip(*env))
    x = bp(noise(d), 300, 1600) * 1.0 + bp(noise(d), 1400, 5200) * 0.55 * e
    g = np.random.default_rng(seed)
    for _ in range(int(d * 34)):
        a = g.uniform(0, d - 0.05)
        place(x, burst(0.035, 1800, 7500, 90), a, flap * g.uniform(0.2, 0.7))
    return x * e


fx("gust", blow(0.62, ((0, 1.0), (0.1, 1.0), (0.3, 0.6), (0.62, 0))), 0.001, 0.1)
fx("switch", np.tanh(3 * mix(0.16, (tock(1250, 0.05), 0, 0.9), (burst(0.02, 1200, 8000, 200), 0, 1.0), (knock(0.07, 520, 60), 0, 0.7), (tock(900, 0.06), 0.045, 0.8), (burst(0.02, 900, 6000, 220), 0.045, 0.7))), 0.0005, 0.02)
d = 1.0
t = t_(d)
r = np.clip(1 - t / 0.72, 0, 1) ** 1.3
ph = 2 * np.pi * np.cumsum(200 * r) / SR
fx("unplug", mix(d + 0.05, ((np.tanh(2 * np.sin(ph)) + 0.5 * np.sin(2 * ph) + 0.4 * np.sin(5 * ph)) * r ** 0.5 * 0.5 + bp(noise(d), 300, 1500) * r ** 2 * 0.5, 0, 1.0),
                 (metal(410, 0.2), 0.62, 0.35), (metal(360, 0.2), 0.7, 0.45), (metal(330, 0.25), 0.8, 0.3), (knock(0.12, 240, 26), 0.62, 0.6), (knock(0.12, 220, 26), 0.72, 0.8)), 0.004, 0.05)


def crickets(d, g=1.0):
    x = np.zeros(int(d * SR))
    for f, per, off, a in ((4300, 0.62, 0.0, 0.8), (4750, 0.83, 0.27, 0.5), (3950, 1.07, 0.5, 0.35)):
        at = off
        while at < d - 0.25:
            t = t_(0.24)
            place(x, np.sin(2 * np.pi * f * t) * np.maximum(0, np.sin(2 * np.pi * 27 * t)) * np.sin(np.pi * t / 0.24), at, a * g)
            at += per
    return x + 0.05 * bp(noise(d), 250, 900)


fx("crickets", crickets(4.6), 0.4, 0.4)

# ---- matches on paper parachutes ----
fwip = lambda f: mix(0.42, (burst(0.07, 1200, 6500, 45), 0, 0.8), (knock(0.12, f, 26), 0.012, 0.7), (swell(0.3, 900, 3800, 1) * (0.5 + 0.5 * np.sin(2 * np.pi * 23 * t_(0.3))), 0.06, 0.35))
for i, f in enumerate((420, 480, 540)):
    fx(f"chute{i + 1}", fwip(f))
fx("grab", mix(0.35, (burst(0.05, 700, 4000, 60), 0, 0.8), (wood(900, 0.1), 0.0, 0.9), (wood(1150, 0.08), 0.09, 0.4), (swell(0.2, 1500, 6000, 1), 0.06, 0.3)))


# ---- the chalk plan, drawn in time with the plucks (0.125 s a step) ----
def chalk(d, up=True, f=2600):
    t = t_(d)
    k = t / d
    return (bp(noise(d), 1500, 7000) * (0.55 + 0.45 * np.sin(2 * np.pi * 47 * t)) + 0.10 * np.sin(2 * np.pi * np.cumsum(f * (1 + (0.12 if up else -0.12) * k)) / SR)) * np.sin(np.pi * k) ** 0.45


dab = mix(0.07, (burst(0.05, 1500, 7000, 80), 0, 1.0), (tock(1700, 0.05), 0, 0.5))
fx("chalkA", mix(0.98, (chalk(0.2), 0.0, 0.8), (chalk(0.2), 0.25, 0.8), *[(dab, 0.5 + 0.0625 * i, 0.7 + 0.05 * i) for i in range(7)]))
fx("chalkB", mix(1.0, (chalk(0.13, False), 0.0, 0.8), (dab, 0.18, 0.9), (chalk(0.36), 0.25, 0.9), *[(dab, 0.65 + 0.045 * i, 0.55 + 0.05 * i) for i in range(6)], (dab, 0.94, 0.0)))
fx("chalktap", mix(0.2, (tock(1400, 0.08), 0, 1.0), (knock(0.12, 380, 34), 0, 0.8), (burst(0.03, 1500, 7000, 120), 0, 0.8)))

# ---- off he runs; three hiding places ----
fx("scamper", mix(0.62, (patter(0.56, 0.069, 380), 0, 0.9), *[(wood((430, 500)[i % 2], 0.12), 0.03 + 0.138 * i, 0.7) for i in range(4)]))
g = np.random.default_rng(5)
spring = lambda f: np.sin(2 * np.pi * np.cumsum(f * (1 + 0.12 * np.sin(2 * np.pi * 21 * t_(0.3)))) / SR) * np.exp(-t_(0.3) * 11)
fx("bed", mix(0.62, (spring(520), 0, 0.5), (spring(640), 0.08, 0.35), (creak(0.22, 420, 620), 0.02, 0.35), (swell(0.3, 400, 2400, 1.2), 0.1, 0.5), (vox(0.36, [(0, 150), (0.4, 190), (1, 140)], (0.0, 0.05), 0.8, 0.03, 6), 0.2, 0.7)))
fx("safe", mix(0.64, (metal(230, 0.5), 0, 0.7), (metal(311, 0.4), 0.0, 0.5), (knock(0.25, 260, 18), 0, 1.0), (burst(0.06, 500, 3500, 60), 0, 0.8), *[(tock(2400, 0.03), 0.24 + 0.034 * i, 0.4) for i in range(6)], (tock(1100, 0.08), 0.48, 0.9), (metal(620, 0.15), 0.48, 0.3)))
lock_ = lambda f: mix(0.1, (tock(f, 0.05), 0, 0.9), (metal(f * 1.3, 0.1), 0.0, 0.35), (burst(0.02, 1500, 7000, 180), 0, 0.6), (tock(f * 0.7, 0.05), 0.022, 0.6))
fx("locks", mix(0.95, *[(lock_(g.uniform(1100, 1900)), 0.02 + 0.043 * i, 0.55 + 0.03 * i) for i in range(12)], (lock_(1000), 0.66, 1.2), (metal(900, 0.3), 0.66, 0.2)))
chain = lambda d, dens=26, seed=6: (lambda q: mix(d, *[(metal(q.uniform(1300, 2900), 0.09), q.uniform(0, d - 0.1), q.uniform(0.15, 0.5)) for _ in range(int(d * dens))]))(np.random.default_rng(seed))
fx("chains", chain(0.6), 0.01, 0.06)


# ---- the top of the hill ----
def windy(d, seed, f=(260, 1000), slow_=0.4):
    t = t_(d)
    q = np.random.default_rng(seed)
    n = q.standard_normal(len(t))
    m = 0.5 + 0.5 * np.sin(2 * np.pi * slow_ * t + seed)
    hiss = bp(n, f[0], f[1]) * (1 - m * 0.6) + bp(n, f[1] * 0.8, f[1] * 2.4) * m * 0.5
    whistle = np.sin(2 * np.pi * np.cumsum(620 + 170 * m + 12 * np.sin(2 * np.pi * 3 * t)) / SR) * 0.05 * m
    return hiss * (0.55 + 0.45 * m) + whistle


fx("wind1", windy(2.0, 4), 0.06, 0.5)
fx("lean", mix(0.6, (wood(300, 0.25), 0, 1.0), (knock(0.3, 210, 14), 0, 0.9), (wood(420, 0.15), 0.1, 0.5), (burst(0.2, 1500, 7000, 24), 0.02, 0.3)))
fx("rung", wood(460, 0.14))
fx("rungsoft", wood(350, 0.14))


# ---- FIRE. Scratch, flare, crackle, and then every flame has a voice of its own ----
def crackles(d, dens, seed=1, lo=0.15):
    q = np.random.default_rng(seed)
    x = np.zeros(int(d * SR))
    for _ in range(int(d * dens)):
        w = q.uniform(0.006, 0.02)
        place(x, hp(q.standard_normal(int(0.03 * SR)), 1400) * np.exp(-t_(0.03)[: int(0.03 * SR)] / w * 1.8), q.uniform(0, max(0.01, d - 0.04)), lo + 0.7 * q.uniform(0, 1) ** 3)
    return x


def flame(d, n, seed=1, size=1.0, dens=14):
    """a small fire: soft flutter, a few crackles, and one quiet sung note"""
    t = t_(d)
    q = np.random.default_rng(seed)
    fl = lp(q.standard_normal(len(t)), 9)
    fl = fl / np.std(fl)
    amp = np.clip(1 + 0.4 * fl, 0.1, 2)
    air = bp(q.standard_normal(len(t)), 180 + 120 / size, 900 / size ** 0.3) * amp * 0.9
    ph = 2 * np.pi * np.cumsum(note(n) * (1 + 0.004 * fl + 0.008 * np.sin(2 * np.pi * 4.3 * t))) / SR
    sung = (np.sin(ph) + 0.25 * np.sin(2 * ph)) * (0.75 + 0.25 * amp) * 0.16
    return air + sung + crackles(d, dens, seed) * 0.5


def strike(f=1.0, seed=1, flare=1.0):
    """0.17 s of scratch, then it catches"""
    a = 0.17
    t = t_(a)
    rasp = (bp(noise(a), 1100, 7500) * (0.45 + 0.55 * np.sin(2 * np.pi * np.cumsum(70 + 90 * t / a) / SR) ** 2) * (0.35 + 0.65 * t / a) + 0.3 * crackles(a, 120, seed))
    t = t_(0.95)
    whoof = bp(noise(0.95), 260, 1500) * np.minimum(1, t / 0.03) * np.exp(-t * 6.5) * 1.5 + bp(noise(0.95), 1500, 6500) * np.minimum(1, t / 0.012) * np.exp(-t * 13) * 1.0
    whoof += np.sin(2 * np.pi * np.cumsum(240 + 260 * np.exp(-t * 9)) / SR) * np.minimum(1, t / 0.02) * np.exp(-t * 8) * 0.7
    x = mix(1.12, (rasp, 0, 0.8), (whoof, a - 0.012, flare), (crackles(0.8, 38, seed + 3) * np.exp(-t_(0.8) * 1.5), a + 0.05, 0.8))
    return warp(x, f)


SCR = 0.17
fx("strike", strike(), 0.004, 0.1)
fx("flameP", flame(BURNT - STRIKE + 0.05, 62, 2) * curve(BURNT - STRIKE + 0.05, (0, 0.2), (0.25, 1), (SNIFF - STRIKE, 1), (SNIFF - STRIKE + 0.2, 0.5), (LIGHT - STRIKE, 0.5), (BURNT - STRIKE, 0.35)), 0.05, 0.02)
fx("touch", mix(0.7, (bp(noise(0.7), 1800, 7000) * np.exp(-t_(0.7) * 5) * np.minimum(1, t_(0.7) / 0.02), 0, 0.7), (knock(0.12, 330, 30), 0, 0.6), (metal(1900, 0.2), 0.05, 0.12), (crackles(0.6, 40, 9), 0.05, 0.8)), 0.003, 0.15)
d = SNIFF - PATCH + 0.02
t = t_(d)
fx("patch", (sunhum(d, 0.7) + bp(noise(d), 200, 1000) * 0.5 + crackles(d, 42, 11) * 0.8) * (t / d) ** 0.8, 0.05, 0.01)
fx("fingers", mix(0.3, (vox(0.12, [(0, 430), (1, 560)], (0.3, 0.5), 1.2), 0, 0.8), (vox(0.13, [(0, 470), (1, 620)], (0.3, 0.6), 1.2), 0.15, 0.9)))

# ---- the moth ----
fx("sob", mix(0.62, (vox(0.13, [(0, 760), (1, 900)], (0.1, 0.2), 1.6, 0.05, 14, 0.35), 0, 0.7), (vox(0.36, [(0, 900), (0.25, 960), (1, 560)], (0.1, 0.35, 0.1), 1.6, 0.08, 10, 0.12), 0.17, 1.0)), 0.015, 0.08)
fx("sniffle", mix(0.4, (bp(noise(0.11), 1600, 6500) * np.sin(np.pi * t_(0.11) / 0.11) ** 0.7, 0, 0.7), (bp(noise(0.13), 1900, 7000) * np.sin(np.pi * t_(0.13) / 0.13) ** 0.7, 0.17, 0.9)), 0.01, 0.03)
d = GLOW + 0.25 - DOWN
t = t_(d)
rate = np.interp(t, [0, LIGHT - DOWN, GLOW - DOWN, d], [23, 20, 11, 4])
fx("shiver", bp(noise(d), 900, 4200) * np.maximum(0, np.sin(2 * np.pi * np.cumsum(rate) / SR)) ** 2 * (0.6 + 0.4 * np.sin(2 * np.pi * 1.3 * t)) * np.interp(t, [0, LIGHT - DOWN, GLOW - DOWN, d], [0.8, 1, 0.8, 0]), 0.05, 0.1)
fx("ohh", vox(0.62, [(0, 620), (0.35, 880), (1, 760)], (0.0, 0.3, 0.1), 1.6, 0.0, 6, 0.08), 0.05, 0.15)
fx("coo", mix(0.8, (vox(0.3, [(0, 640), (0.5, 760), (1, 700)], (0.0, 0.1), 1.6, 0.0, 6, 0.05), 0, 0.8), (vox(0.42, [(0, 720), (0.4, 930), (1, 860)], (0.0, 0.15, 0.0), 1.6, 0.0, 6, 0.05), 0.33, 1.0)), 0.04, 0.12)
fx("lift", mix(0.5, (vox(0.26, [(0, 700), (0.7, 860), (1, 820)], (0.0, 0.05), 1.6, 0.05, 20), 0, 0.7), (swell(0.35, 1200, 4600, 1) * (0.5 + 0.5 * np.sin(2 * np.pi * 24 * t_(0.35))), 0.06, 0.5)), 0.02, 0.05)
fx("oh", vox(0.34, [(0, 800), (0.3, 740), (1, 520)], (0.2, 0.3, 0.0), 1.6, 0.02, 6, 0.08), 0.02, 0.1)
fx("wow", vox(0.4, [(0, 560), (0.5, 980), (1, 900)], (0.0, 0.7, 0.2), 1.6), 0.03, 0.08)

# ---- down the ladder, the candle ----
fx("look1", stretch(0.08, 1000, 1350) * 0.8)
fx("look2", stretch(0.08, 1300, 1650) * 0.8)
fx("look3", stretch(0.1, 1600, 2200) * 0.8)
fx("exhale", bp(noise(0.55), 500, 2400) * np.sin(np.pi * t_(0.55) / 0.55) ** 1.4 * np.exp(-t_(0.55) * 1.5), 0.05, 0.1)
fx("grass", mix(0.22, (swell(0.16, 1500, 6500, 1), 0, 0.7), (knock(0.1, 240, 36), 0.05, 0.5)))
d = 1.8
t = t_(d)
f = 1 - 0.45 * (t / d) ** 1.4
fx("sundie", sum(a * np.sin(2 * np.pi * np.cumsum(note(n) * f) / SR) for n, a in ((62, 1), (57, 0.9), (74, 0.35), (69, 0.3))) * (1 - t / d) ** 1.3 * (0.8 + 0.2 * np.sin(2 * np.pi * 7 * t)), 0.2, 0.2)
fx("light", mix(0.7, (bp(noise(0.3), 500, 3000) * np.minimum(1, t_(0.3) / 0.03) * np.exp(-t_(0.3) * 14), 0, 1.0), (knock(0.14, 420, 22), 0.01, 0.4), (glock(note(93), 0.6), 0.03, 0.22), (crackles(0.4, 25, 21), 0.08, 0.4)))
fx("flameC", flame(WIDE + 0.5 - LIGHT, 81, 7, 0.6, 7) * curve(WIDE + 0.5 - LIGHT, (0, 0), (0.12, 1), (WIDE - LIGHT - 0.02, 0.9), (WIDE - LIGHT + 0.02, 0.15), (WIDE + 0.5 - LIGHT, 0)), 0.02, 0.1)
fx("burnt", mix(0.6, (hp(noise(0.45), 2600) * np.exp(-t_(0.45) * 9) * np.minimum(1, t_(0.45) / 0.008), 0, 0.8), (vox(0.14, [(0, 520), (1, 640)], (0.2, 0.4), 1.2, 0, 6, 0.4), 0.05, 0.5), (bp(noise(0.3), 700, 3000) * np.exp(-t_(0.3) * 10), 0.24, 0.35)), 0.002, 0.1)
fx("speck", mix(0.7, (ding(4186, 0.6), 0, 0.5), (ding(2793, 0.6), 0.0, 0.35), (crackles(0.3, 40, 30), 0.0, 0.4)))
fx("speckout", mix(0.5, (hp(noise(0.3), 3000) * np.exp(-t_(0.3) * 13), 0, 0.35), (slidew(0.4, [(0, 1700), (1, 700)], 0.05, 0.0) * np.linspace(1, 0, len(t_(0.4))), 0, 0.3)))

# ---- everybody ----
fx("wind2", windy(MAN - WIDE, 8, (300, 950), 0.45), 0.15, 0.03)
fx("hm", vox(0.34, [(0, 150), (0.5, 140), (1, 235)], (0.0, 0.05), 0.8, 0.02, 6), 0.02, 0.06)
fx("bedcreak", mix(0.4, (creak(0.3, 330, 480), 0, 0.6), (spring(480), 0.1, 0.35)))
for i, (r, s) in enumerate(((1.12, 41), (1.3, 42), (1.22, 43), (1.45, 44))):
    fx(f"mini{i + 1}", strike(r, s, 0.8), 0.004, 0.1)
q_ = np.random.default_rng(77)
minis = [strike(q_.uniform(1.15, 1.8), 50 + i, 0.75) for i in range(6)]
d = RIVER + 0.35 - (WINDOWS + 0.48)
fx("thirty", mix(d + 0.5, *[(minis[i % 6], d * (i / 26) ** 0.75 * 0.9, 0.35 + 0.02 * i) for i in range(26)]), 0.005, 0.25)
fx("unlock", mix(0.9, *[(lock_(g.uniform(1000, 2000)), 0.02 + 0.055 * i, 0.7) for i in range(14)], (chain(0.8, 20, 9), 0.0, 0.5)))
cheer = lambda d, n, lo=0.6, up=1.45, sd=5: (lambda q: mix(d, *[(vox(q.uniform(0.5, 0.85) * d, [(0, f), (0.3, f * up), (1, f * 1.12)], (0.5, 1.0), q.uniform(0.82, 1.5), 0.02, 7, 0.1), q.uniform(0, d * 0.14), q.uniform(lo, 1)) for f in q.uniform(170, 680, n)]))(np.random.default_rng(sd))
d = UPALL - RIVER + 0.02
t = t_(d)
k = t / d
walk = np.zeros(len(t))
q = np.random.default_rng(12)
for _ in range(150):
    a = d * q.uniform(0, 1) ** 0.75
    place(walk, mix(0.1, (knock(0.08, q.uniform(200, 380), 45), 0, 0.8), (burst(0.06, 800, 4000, 80), 0, 0.5)), min(a, d - 0.1), q.uniform(0.2, 0.7))
sea = sum(flame(d, n, 60 + i, 1.0, 10) for i, n in enumerate((62, 66, 69, 74, 78, 81)))
write("river.wav", pan(soft((sea * 0.5 + walk * 0.7 + crackles(d, 90, 70) * 0.5) * (0.25 + 0.75 * k), 0.05, 0.02), -0.5, 0.35))
fx("holdup", mix(0.56, (swell(0.2, 500, 3200, 1), 0, 0.8), (swell(0.16, 700, 4000, 1), 0.07, 0.6), (bp(noise(0.4), 800, 4500) * (t_(0.4) / 0.4) ** 1.2, 0.12, 0.6)), 0.02, 0.02)


# THE SUN CATCHES: a gas ring as big as a hill. The weight sits between 150 and 500 Hz so a phone can play it
def whoomph(d=2.2):
    t = t_(d)
    f = 150 + 260 * np.exp(-t * 7)
    ph = 2 * np.pi * np.cumsum(f) / SR
    body = np.tanh(2.6 * np.sin(ph)) * np.minimum(1, t / 0.02) * np.exp(-t * 3.0)
    push = bp(noise(d), 160, 800) * np.minimum(1, t / 0.05) * np.exp(-t * 2.4) * 2.6
    air = bp(noise(d), 800, 4500) * np.minimum(1, t / 0.12) * np.exp(-t * 3.2) * 0.8
    return np.tanh(1.3 * (body * 1.1 + push + air))


fx("whoomph", whoomph(), 0.002, 0.4)
d = 1.75
t = t_(d)
k = t / d
lick = bp(noise(d), 500, 2600) * (0.6 + 0.4 * np.sin(2 * np.pi * np.cumsum(9 + 8 * k) / SR)) + bp(noise(d), 2000, 7000) * 0.4 + crackles(d, 120, 90) * 1.2
write("sweep.wav", pan(soft(lick * np.sin(np.pi * k ** 0.7) ** 0.8, 0.01, 0.2), -0.8, 0.8))
d = FULL - FIRE
t = t_(d)
q = np.clip((t - (INHALE - FIRE)) / (FULL - INHALE), 0, 1)
fx("hum", warp(sunhum(d * 2.2), 1 + 0.7 * q ** 2)[: len(t)] * np.interp(t, [0, 0.8, 2.0, INHALE - FIRE, FULL - FIRE], [0, 1, 0.8, 0.8, 0]), 0.2, 0.05)
fx("aah", verb(cheer(1.5, 9, 0.6, 1.3, 15), 0.6, 0.25), 0.08, 0.3)
fx("cheer", verb(mix(1.3, (cheer(1.2, 14, 0.6, 1.5, 16), 0, 1.0), *[(burst(0.04, 900, 4500, 70), q_.uniform(0.05, 1.1), q_.uniform(0.1, 0.3)) for _ in range(60)]), 0.5, 0.2), 0.02, 0.3)
d = FULL - 26.0
t = t_(d)
x = np.zeros(len(t))
for a in np.arange(0.05, d - 0.15, 0.17):
    place(x, chirp(q_.uniform(2400, 3500), 0.08), a + q_.uniform(-0.05, 0.05), q_.uniform(0.2, 0.7))
fx("birds1", x * np.interp(t, [0, 0.4, INHALE - 26, INHALE - 25.4, d], [0, 1, 1, 0.3, 0]), 0.05, 0.05)

# ---- Lemon, too late ----
fx("skid", mix(0.42, (patter(0.2, 0.055, 420), 0, 0.8), (bp(noise(0.26), 600, 3600) * np.exp(-t_(0.26) * 9) * np.minimum(1, t_(0.26) / 0.02), 0.13, 0.9), (chain(0.3, 30, 14), 0.1, 0.5)))
fx("tada", mix(0.62, (vox(0.13, [(0, 420), (1, 470)], (0.5, 0.8), 1.15), 0, 0.9), (vox(0.4, [(0, 620), (0.25, 640), (1, 340)], (0.7, 1.0, 0.3), 1.15, 0.02), 0.17, 1.0)), 0.01, 0.08)
swing = lambda f0, f1: mix(0.3, (creak(0.22, f0, f1), 0, 0.5), (metal(1500, 0.12), 0.02, 0.2), (stretch(0.2, f0 * 2, f1 * 2), 0, 0.4))
fx("swingA", swing(520, 700))
fx("swingB", swing(700, 500))
fx("fzz", mix(0.55, (hp(noise(0.4), 2400) * np.exp(-t_(0.4) * 9), 0, 0.7), (pop(700, 220, 0.12), 0.0, 0.4), (bp(noise(0.3), 600, 2600) * np.exp(-t_(0.3) * 11), 0.2, 0.3)))

# ---- the biggest breath in the world ----
d = FULL - INHALE
t = t_(d)
k = t / d
n = noise(d)
c = 300 * (9.0) ** k  # the mouth narrows: the sound climbs as the cheeks fill
vac = np.zeros(len(t))
for i in range(7):  # a moving band pass, made of seven fixed ones
    f = 300 * 9.0 ** (i / 6)
    vac += bp(n, f * 0.72, f * 1.4) * np.exp(-((k * 6 - i) / 0.85) ** 2) * (1.3 if i < 3 else 1.0)
ph = 2 * np.pi * np.cumsum(c * 0.9 * (1 + 0.02 * np.sin(2 * np.pi * 9 * t))) / SR
vac += (np.sin(ph) + 0.35 * np.sin(2 * ph)) * 0.16 * k
vac *= (0.18 + 0.82 * k ** 0.7) * (1 - 0.3 * np.maximum(0, np.sin(2 * np.pi * np.cumsum(9 + 12 * k) / SR)))
q = np.random.default_rng(33)
for i in range(30):  # hats, cups and confetti on their way in
    a = d * q.uniform(0.15, 0.95)
    place(vac, warp(wood(q.uniform(500, 1200), 0.08), 1 + a / d), a, 0.25 + 0.3 * a / d)
fx("vacuum", vac, 0.03, 0.012)
fx("hat", mix(0.5, (warp(pop(300, 1700, 0.12), 0.9), 0, 1.0), (tock(700, 0.06), 0, 0.5), (slidew(0.34, [(0, 700), (1, 2300)], 0.2, 0.05) * np.linspace(1, 0.1, len(t_(0.34))), 0.05, 0.5)))
fx("lean2", mix(0.8, *[(vox(0.7, [(0, f), (1, f * 1.7)], (0.0, 0.4), s, 0.03, 8, 0.1), 0.02 * i, 0.6) for i, (f, s) in enumerate(((240, 0.9), (330, 1.1), (430, 1.25), (190, 0.82)))]), 0.1, 0.05)
t = t_(0.62)
fx("cheeks", mix(0.7, (stretch(0.34, 300, 900), 0, 0.8), (stretch(0.2, 900, 1300), 0.36, 0.7), (tock(1900, 0.03), 0.6, 0.15)), 0.02, 0.02)
fx("puff", mix(DUR - PUFF, (blow(DUR - PUFF, ((0, 0), (0.03, 1.0), (0.12, 0.8), (0.5, 0.75), (0.68, 0.8), (0.78, 0.5)), 0.6, 4), 0, 1.0), (knock(0.2, 300, 16), 0.0, 0.7), (warp(pop(200, 700, 0.2), 0.8), 0.0, 0.6),
               (slidew(DUR - PUFF - 0.1, [(0, 500), (1, 1500)], 0.3, 0.01) * np.linspace(0, 1, len(t_(DUR - PUFF - 0.1))), 0.1, 0.16)), 0.002, 0.003)
print("effects written")
