"""Every time Pip helps someone, he shrinks. Pure story, no facts to check."""
import os

_d = os.path.dirname(os.path.abspath(__file__))
for f in ("audiokit.py", "v2voice.py", "v7kit.py", "v8kit.py", "v9kit.py", "v10kit.py"):
    exec(open(os.path.join(_d, f)).read())
PIP = "am_puck"

NAME = "tall"
setup(NAME, 419, bpm=132)
LINES = [
    ("hook", "Every time Pip helps someone, he shrinks.", 0.06, 1.12),
    ("tall", "And tonight, he has to be this tall.", 0.55, 1.12),
    ("nobody", "So tonight, he helps nobody.", 0.35, 1.08),
    ("nobody2", "Nobody.", 1.95, 0.95),
    ("nobody3", "Nobody!", 0.85, 1.0),
    ("then", "So everybody helped Pip.", 9.6, 0.96),
]
vo, META, TOTAL = voice(NAME, before(LINES, tail=11.2), speed=1.1, lead=0.06)
L = {m["id"]: m for m in META}
DUR = TOTAL
music = np.zeros(int(DUR * SR))
S = lambda k: L[k]["start"]
E = lambda k: L[k]["end"]
W = lambda k, i: L[k]["words"][i]["s"]
print(NAME, "total", round(TOTAL, 2), {k: (round(v["start"], 2), round(v["end"], 2)) for k, v in L.items()})
if os.environ.get("VO_ONLY"):
    raise SystemExit

# ---- the same beats as src/tall/timeline.ts ----
DUR = round(TOTAL * 60) / 60
CATCH, RETURN, POP1, SIGN, TIDY, NOBODY, HOOKED, POP2, SNAIL, POP3, ANT, POP4 = 0.3, 0.8, 1.2, 2.5, 3.55, 4.6, 6.45, 7.6, 8.65, 9.6, 10.35, 11.3
DRIP, BACK, SMILE, PUSH, POP5, LEAF, SPLASH, LANDS, SEARCH, FOUND = 12.0, 13.7, 14.9, 15.3, 16.4, 16.6, 16.9, 18.3, 19.85, 21.7
UPS = (22.2, 22.8, 23.5, 24.3, 25.55)
SHORT, DING, RIDE, DROPP, AGAIN, SPLIT, FLY = 24.75, 25.7, 26.3, 27.5, 30.0, 31.55, 32.3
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


# ---- the fairground instruments ----
def cal(n, d=0.2, air=0.12):
    """one pipe of a steam calliope: speaks from below, chuffs, never quite in tune"""
    d = max(0.07, d) + 0.04
    t = t_(d)
    f = note(n)
    ff = f * (1 - 0.04 * np.exp(-t * 55)) * (1 + 0.006 * np.sin(2 * np.pi * 6.7 * t + n)) * 2 ** (0.05 * np.sin(n * 7.0) / 12)
    ph = 2 * np.pi * np.cumsum(ff) / SR
    x = np.sin(ph) + 0.3 * np.sin(2 * ph) + 0.12 * np.sin(3 * ph) + 0.04 * np.sin(4 * ph)
    x += burst(d, f * 0.9, min(9000, f * 3), 75) * 0.7 + bp(noise(d), f * 0.95, min(9000, f * 2.2)) * air
    return x * np.minimum(1, t / 0.01) * np.clip((d - t) / 0.035, 0, 1)


def organ(ns, d, reed=0.0, hi=1.0):
    """the big band organ: ranks of pipes at 1, 2, 3, 4, 6 and 8, two of each, a hair apart"""
    d = d + 0.05
    t = t_(d)
    x = np.zeros_like(t)
    for n in ns:
        for det in (-0.05, 0.06):
            ph = 2 * np.pi * np.cumsum(note(n + det) * (1 + 0.004 * np.sin(2 * np.pi * 5.6 * t + n))) / SR
            x += np.sin(ph) + 0.5 * np.sin(2 * ph) + 0.22 * np.sin(3 * ph) + hi * (0.25 * np.sin(4 * ph) + 0.1 * np.sin(6 * ph) + 0.05 * np.sin(8 * ph))
            if reed:
                x += reed * sum(np.sin(k * ph + 0.3 * k) / k ** 0.8 for k in range(1, 9))
    return x / (2 * len(ns)) * np.minimum(1, t / 0.012) * np.clip((d - t) / 0.04, 0, 1)


def tuba(n, d):
    t = t_(d + 0.05)
    ph = 2 * np.pi * np.cumsum(note(n) * (1 + 0.03 * np.exp(-t * 40))) / SR
    x = sum(np.sin(k * ph) / k ** 0.75 for k in range(1, 9))
    return lp(x, 1100) * np.minimum(1, t / 0.014) * np.exp(-t * 2.5) * np.clip((d + 0.05 - t) / 0.05, 0, 1) * 0.6


def mbox(n, d=1.0):
    """a music-box tooth"""
    t = t_(d)
    f = note(n)
    return (np.sin(2 * np.pi * f * t) * np.exp(-t * 4) + 0.22 * np.sin(2 * np.pi * f * 3.01 * t) * np.exp(-t * 10) + 0.08 * np.sin(2 * np.pi * f * 6.2 * t) * np.exp(-t * 26)) * np.minimum(1, t / 0.002) * np.clip((d - t) / 0.05, 0, 1)


def toy(n, d=0.4):
    """toy piano"""
    t = t_(d)
    f = note(n)
    return (np.sin(2 * np.pi * f * t) + 0.45 * np.sin(2 * np.pi * f * 2.02 * t) + 0.2 * np.sin(2 * np.pi * f * 4.1 * t) * np.exp(-t * 20)) * np.exp(-t * 11) * np.minimum(1, t / 0.002)


def hum(n, d):
    """Pip humming with his fingers in his ears"""
    d = d + 0.03
    t = t_(d)
    ph = 2 * np.pi * np.cumsum(note(n) * (1 - 0.05 * np.exp(-t * 30)) * (1 + 0.012 * np.sin(2 * np.pi * 6 * t))) / SR
    s = sum(np.sin(k * ph) / k for k in range(1, 9))
    return (bp(s, 220, 520) * 1.4 + bp(s, 900, 1500) * 0.3) * np.minimum(1, t / 0.02) * np.clip((d - t) / 0.03, 0, 1)


def snare(d=0.14, g=1.0):
    t = t_(d)
    return (bp(noise(d), 1200, 6500) * np.exp(-t * 32) + 0.6 * np.sin(2 * np.pi * 210 * t) * np.exp(-t * 40)) * g


def roll(a, b, g0, g1, step=0.045):
    for i, x in enumerate(np.arange(a, b - 0.02, step)):
        k = (x - a) / (b - a)
        place(music, snare(0.09), x, (g0 + (g1 - g0) * k ** 1.5) * (1.0 if i % 2 == 0 else 0.75))


# ---- the tune: 8 bars of 3. Three steps up, and every time he helps, a pop cuts it off before the last line.
# Only the ride plays it to the end. (unit, midi, length)
TH = [(0, 79, 1), (1, 78, 1), (2, 79, 1), (3, 76, 2), (5, 72, 1), (6, 81, 1), (7, 80, 1), (8, 81, 1), (9, 77, 2), (11, 74, 1),
      (12, 83, 1), (13, 82, 1), (14, 83, 1), (15, 79, 2), (17, 74, 1), (18, 84, 1), (19, 86, 1), (20, 83, 1), (21, 84, 3)]
BASS = (48, 43, 53, 50, 43, 47, 43, 48)
PAH = ((64, 67, 72), (64, 67, 72), (65, 69, 72), (65, 69, 74), (65, 71, 74), (65, 67, 71), (65, 71, 74), (64, 67, 72))
FLAT = {76: 75, 81: 80, 80: 79}  # the sad version, C minor


def theme(at, u, b0, b1, sh, *leads, rest=()):
    """bars b0..b1 of the tune at unit u, sh semitones up. leads: (instrument(n, dur), octave shift, gain)"""
    for on, n, d in TH:
        if b0 * 3 <= on < b1 * 3 and on not in rest:
            for fn, o, g in leads:
                place(music, fn(n + sh + o, d * u), at + (on - 3 * b0) * u, g)


def oom(at, u, b0, b1, sh, og, pg, pah=lambda ch, d: organ(ch, d), low=0):
    for b in range(b0, b1):
        x = at + (b - b0) * 3 * u
        if og:
            place(music, tuba(BASS[b] + sh + low, u * 1.5), x, og)
        for k in (1, 2):
            if pg:
                place(music, pah([m + sh for m in PAH[b]], u * 0.6), x + k * u, pg)


def drums(at, u, bars, k=0.0, s=0.0, h=0.0):
    """the driving beat: kick on every bar, brush on 2 and 3, clap every second bar"""
    for b in range(bars):
        x = at + b * 3 * u
        if k:
            place(music, kick(), x, k * 0.5)
            place(music, knock(0.12, 230, 28), x, k * 0.7)  # the part of the kick a phone can play
        if s:
            place(music, snare(), x + u, s * 0.55)
            place(music, snare(), x + 2 * u, s * (1.0 if b % 2 else 0.7))
        if h:
            for q in range(3):
                place(music, hat(), x + q * u, h * (1.0 if q == 0 else 0.6))


gl = lambda n, d: glock(note(n), 0.5 + d)
pz = lambda n, d: pizz(note(n), 0.3)
box = lambda n, d: mbox(n, 0.5 + d)


# 0 to POP1: the fair in full swing
def fair():
    u = 0.4 / 3
    theme(0, u, 0, 3, 0, (cal, 0, 0.6), (lambda n, d: organ([n, n - 12], d * 0.85), 0, 0.5), (gl, 12, 0.16))
    oom(0, u, 0, 3, 0, 0.8, 0.45)
    drums(0, u, 3, 0.8, 0.6, 0.5)
    place(music, crash(0.8), 0, 0.08)


cut(POP1, fair)


# one head shorter: up a fourth, no low pipes
def fair2():
    u = (SIGN - POP1) / 9
    a = POP1 + 3 * u
    theme(a, u, 0, 2, 5, (cal, 0, 0.6), (gl, 12, 0.12))
    oom(a, u, 0, 2, 5, 0.4, 0.3, lambda ch, d: cal(ch[0], d, 0.05) + cal(ch[2], d, 0.05))
    drums(a, u, 2, 0.4, 0.4, 0.4)


cut(SIGN, fair2)


# the sign: stately, a fat tuba. The tune stops for the ding, then walks on
def sign():
    u = (TIDY - SIGN) / 6
    fl = lambda n, d: cal(n, d, 0.25)
    theme(SIGN, u, 2, 4, 5, (fl, 0, 0.5), (pz, -12, 0.5))
    oom(SIGN, u, 2, 4, 5, 0.75, 0.0, low=-12)
    for b in range(2):
        for k in (1, 2):
            place(music, pizz(note(PAH[2 + b][1] + 5), 0.25), SIGN + (b * 3 + k) * u, 0.5)


cut(TIDY + 0.06, sign, 0.03)


def sign2():
    u = (TIDY - SIGN) / 6
    a = NOBODY - 3 * u
    theme(a, u, 5, 6, 5, (lambda n, d: cal(n, d, 0.25), 0, 0.5), (pz, -12, 0.5))
    oom(a, u, 5, 6, 5, 0.7, 0.0, low=-12)
    roll(NOBODY - 0.3, NOBODY, 0.1, 0.5)


cut(NOBODY, sign2)


# nobody: a little army of one. He hums the tune so he cannot hear anything
def march():
    u = (HOOKED - NOBODY) / 12
    theme(NOBODY, u, 0, 4, 5, (hum, -12, 0.75), (pz, 0, 0.35))
    for b in range(4):
        x = NOBODY + b * 3 * u
        place(music, tuba(BASS[b] + 5 - 12, u), x, 0.6)
        place(music, tuba(BASS[b] + 5 - 5, u), x + 1.5 * u, 0.45)
        for q, g in ((0, 1.0), (1, 0.4), (1.5, 0.8), (2, 0.4), (2.5, 0.5)):
            place(music, snare(0.1), x + q * u, 0.5 * g)
    # the last note is dragged off its feet when the string catches
    t = t_(0.34)
    f = note(74 + 5 - 12) * 2 ** (-9 * (t / 0.34) ** 1.6 / 12)
    ph = 2 * np.pi * np.cumsum(f) / SR
    place(music, soft(bp(sum(np.sin(k * ph) / k for k in range(1, 9)), 200, 1500), 0.01, 0.08), HOOKED, 1.2)


cut(HOOKED + 0.34, march, 0.03)

# oh no: three plucks creeping up, then he gives it back
for i, (x, n) in enumerate(((6.88, 64), (7.08, 65), (7.28, 66))):
    place(music, pizz(note(n + 5 - 12), 0.4), x, 0.7 + 0.1 * i)
    place(music, pizz(note(n + 5), 0.3), x, 0.4)
place(music, soft(strings([note(66 + 5), note(72 + 5)], 0.32, 2200) * np.linspace(0.4, 1, int(0.32 * SR)), 0.05, 0.01), 7.28, 0.8)


# out of his shoes: toy piano, quick and thin
def tiny1():
    u = (SNAIL - POP2) / 9
    a = POP2 + 3 * u
    theme(a, u, 0, 2, 8, (toy, 0, 0.7), (gl, 12, 0.1))
    oom(a, u, 0, 2, 8, 0.0, 0.3, lambda ch, d: toy(ch[0], 0.2) + toy(ch[2], 0.2))
    for q in range(6):
        place(music, tock(1500 if q % 3 else 1000, 0.05), a + q * u, 0.35 if q % 3 else 0.6)
    theme(SNAIL, (POP3 - SNAIL) / 9, 2, 4, 8, (toy, 0, 0.75), (gl, 12, 0.12))
    v = (POP3 - SNAIL) / 9
    for q in range(9):
        place(music, tock(1500 if q % 3 else 1000, 0.05), SNAIL + q * v, 0.35 if q % 3 else 0.6)
        place(music, toy(BASS[2 + q // 3] + 8 + 12, 0.2), SNAIL + q * v, 0.35 if q % 3 == 0 else 0.0)
    for q, n in enumerate((83, 84, 86)):
        place(music, toy(n + 8, 0.3), SNAIL + (6 + q) * v, 0.8)


cut(POP3, tiny1)


# an ant's size: only the music box is left, and it runs like a mouse's heart
def tiny2():
    u = (ANT - POP3 - 0.2) / 6
    theme(ANT - 6 * u, u, 0, 2, 12, (box, 0, 0.6), (toy, 0, 0.3))
    v = (POP4 - ANT) / 9
    theme(ANT, v, 4, 6, 12, (box, 0, 0.6), (toy, 0, 0.35))
    for q in range(9):
        place(music, tock(2300 if q % 3 else 1700, 0.04), ANT + q * v, 0.2 if q % 3 else 0.35)
    for q, n in enumerate((84, 86, 88)):
        place(music, mbox(n + 12, 0.4), ANT + (6 + q) * v, 0.6)


cut(POP4, tiny2)


def tiny3():
    u = 0.077
    theme(DRIP - 6 * u - 0.02, u, 0, 2, 15, (box, 0, 0.5))


cut(DRIP, tiny3, 0.05)

# DRIP to POP5: a music box a mile away, in the minor. BACK looks at it, SMILE turns it to the major,
# and the pop stops it one note before it can land
u = (POP5 - DRIP) / 18
far = np.zeros(int((POP5 - DRIP + 0.2) * SR))
for on, n, d in TH:
    if on < 18:
        n = FLAT.get(n, n) if on < 12 else n
        place(far, mbox(n + 12, 1.6), on * u, 0.6)
        if on % 3 == 0:
            b = on // 3
            for m in ((60, 63, 67), (55, 60, 63), (53, 56, 60), (50, 53, 56), (55, 59, 62), (55, 59, 65))[b]:
                place(far, mbox(m + 12, 1.8), on * u + 0.012 * (m % 7), 0.2)
t = t_(POP5 - DRIP + 0.2)
far = warp(far, 1 + 0.004 * np.sin(2 * np.pi * 0.9 * t) + 0.002 * np.sin(2 * np.pi * 4.3 * t))
lid_ = np.interp(t_(len(far) / SR), [0, BACK - DRIP, BACK - DRIP + 0.3, POP5 - DRIP], [0.15, 0.25, 0.6, 0.75])  # opens a little when he looks back
far = lp(far, 1100, 4) * (1 - lid_[: len(far)]) + lp(far, 3000) * lid_[: len(far)]
far = verb(far, 1.6, 0.45, 250, 2600)


def faraway():
    place(music, far, DRIP, 1.0)
    d = POP5 - SMILE + 0.02
    place(music, soft(strings([note(n) for n in (55, 62, 67, 71)], d, 1300) * np.linspace(0.25, 1, int(d * SR)), 0.3, 0.01), SMILE, 0.5)


cut(POP5, faraway, 0.008)

# POP5 to LANDS: nothing. Then one tooth of the music box as the leaf comes down
place(music, verb(mbox(91, 1.4), 1.2, 0.3), LANDS + 0.02, 0.8)
for x, n in ((18.68, 74), (18.74, 79), (19.0, 74), (19.06, 78)):  # the ant looks one way, then the other
    place(music, pizz(note(n), 0.25), x, 0.7)


def run():
    d = SEARCH - 19.22
    ns = (67, 67, 68, 68, 69, 69, 70, 71)
    for i, n in enumerate(ns):
        place(music, pizz(note(n), 0.18), 19.22 + i * d / 8, 0.5 + 0.06 * i)
        place(music, pizz(note(n + 12), 0.14), 19.22 + (i + 0.5) * d / 8, 0.4 + 0.05 * i)


cut(SEARCH, run)


# SEARCH: the march again, on tiptoe
def search():
    u = (FOUND - SEARCH) / 12
    theme(SEARCH, u, 0, 4, 0, (pz, 0, 0.6), (lambda n, d: cal(n, d * 0.7, 0.05), -12, 0.3))
    for b in range(4):
        x = SEARCH + b * 3 * u
        place(music, tuba(BASS[b], u * 0.8), x, 0.5)
        for k in (1, 2):
            place(music, pizz(note(PAH[b][k]), 0.2), x + k * u, 0.35)
            place(music, hat(), x + k * u, 0.35)


cut(FOUND, search)

# FOUND: everybody stops breathing
t = t_(UPS[0] - FOUND)
place(music, soft((np.sin(2 * np.pi * note(91) * t) + 0.5 * np.sin(2 * np.pi * note(96) * t)) * (0.6 + 0.4 * np.sin(2 * np.pi * 11 * t)), 0.1, 0.04), FOUND, 0.12)
place(music, mbox(96, 0.6), FOUND + 0.02, 0.6)


# UPS: every friend is one line of the tune and one more part of the organ
def ups():
    a, b, c, e = UPS[:4]
    theme(a, (b - a) / 6, 0, 2, 0, (box, 12, 0.7), (toy, 12, 0.35))
    u = (c - b) / 6
    theme(b, u, 2, 4, 0, (box, 12, 0.5), (toy, 0, 0.8), (pz, 0, 0.5))
    oom(b, u, 2, 4, 0, 0.45, 0.35, lambda ch, d: toy(ch[0], 0.2) + toy(ch[2], 0.2))
    drums(b, u, 2, 0.0, 0.3, 0.4)
    u = (e - c) / 6
    theme(c, u, 4, 6, 0, (cal, 0, 0.65), (toy, 0, 0.5), (gl, 12, 0.16), (lambda n, d: organ([n], d * 0.8), 0, 0.3))
    oom(c, u, 4, 6, 0, 0.8, 0.45)
    drums(c, u, 2, 0.7, 0.6, 0.5)
    place(music, organ((67, 72, 76, 84), 0.17), e, 1.1)
    place(music, organ((65, 69, 74, 86), 0.2), e + 0.215, 1.1)
    place(music, tuba(48, 0.2), e, 0.8)
    place(music, tuba(50, 0.2), e + 0.215, 0.8)
    place(music, kick(), e, 0.8)
    place(music, clap(), e + 0.215, 0.4)


cut(SHORT, ups, 0.01)


# SHORT: one hair below the line. One note, and it is shaking
def tremble():
    d = UPS[4] - SHORT
    t = t_(d)
    sh = 0.6 + 0.4 * np.sin(2 * np.pi * np.cumsum(9 + 7 * t / d) / SR)
    x = strings([note(83), note(83)], d + 1.2, 3600)[int(0.5 * SR):][: len(t)] * 3 + 0.35 * np.sin(2 * np.pi * np.cumsum(note(83) * (1 + 0.006 * np.sin(2 * np.pi * 7 * t))) / SR)
    place(music, soft(x * sh * (0.45 + 0.55 * (t / d) ** 1.5), 0.01, 0.02), SHORT, 0.9)
    place(music, soft(strings([note(55), note(65)], d + 1.2, 900)[int(0.5 * SR):][: len(t)] * sh, 0.05, 0.02), SHORT, 0.8)
    for i, x0 in enumerate(np.arange(SHORT, UPS[4] - 0.03, 0.05)):
        place(music, snare(0.07), x0, 0.05 + 0.012 * i)


cut(UPS[4] - 0.01, tremble, 0.02)


# DING: it lands
def lands():
    place(music, organ((60, 64, 67, 72, 84), 0.42, 0.2), DING, 1.2)
    place(music, tuba(48, 0.4), DING, 0.9)
    place(music, kick(), DING, 0.9)
    place(music, crash(0.9), DING, 0.14)
    for i, n in enumerate((84, 88, 91, 96)):
        place(music, glock(note(n), 0.7), DING + i * 0.05, 0.3)
    roll(DING + 0.3, RIDE, 0.2, 0.9)


cut(RIDE, lands, 0.008)


# RIDE: the whole organ, and at last the whole tune
def ride():
    full = lambda n, d: organ([n, n + 12], d * 0.92, 0.5)
    fid = lambda n, d: soft(strings([note(n), note(n + 12)], d + 1.1, 4200)[int(0.45 * SR):][: int((d + 0.06) * SR)], 0.01, 0.04)
    trp = lambda n, d: soft(lp(sum(np.sin(2 * np.pi * k * note(n) * t_(d + 0.05)) / k ** 0.7 for k in range(1, 10)), 2600), 0.02, 0.05)

    def block(at, u, b0, b1, g=1.0):
        theme(at, u, b0, b1, 0, (full, 0, 0.75 * g), (cal, 12, 0.3 * g), (gl, 12, 0.22 * g), (fid, 0, 1.6 * g), (trp, -12, 0.2 * g))
        oom(at, u, b0, b1, 0, 1.0 * g, 0.7 * g, lambda ch, d: organ(ch, d, 0.35))
        drums(at, u, b1 - b0, 1.0 * g, 0.85 * g, 0.6 * g)
        for b in range(b0, b1):  # piccolo arpeggios racing over the top
            ch = PAH[b]
            for q in range(6):
                place(music, cal(ch[(0, 1, 2, 1, 2, 0)[q]] + 24, u * 0.4, 0.03), at + ((b - b0) * 3 + q / 2) * u, 0.12 * g)
            place(music, bells(), at + (b - b0) * 3 * u, 0.3 * g)
            place(music, soft(strings([note(m) for m in ch], 3 * u + 0.9, 2600)[int(0.4 * SR):][: int((3 * u + 0.03) * SR)], 0.02, 0.03), at + (b - b0) * 3 * u, 1.2 * g)

    u = (DROPP - RIDE) / 9
    place(music, crash(1.2), RIDE, 0.16)
    block(RIDE, u, 0, 2, 0.85)
    for q, n in enumerate((79, 81, 83)):  # the climb: one bar of ladder, then over
        for o, g in ((0, 0.8), (-12, 0.5)):
            place(music, organ([n + o, n + o + 12], u * 0.9, 0.5), RIDE + (6 + q) * u, g)
        place(music, tuba((43, 45, 47)[q], u), RIDE + (6 + q) * u, 0.9)
        place(music, organ((65, 71, 74), u * 0.6, 0.3), RIDE + (6 + q) * u, 0.6)
    roll(RIDE + 6 * u, DROPP - 0.06, 0.3, 1.0)
    u = (AGAIN - DROPP) / 18
    place(music, crash(2.0), DROPP, 0.26)
    block(DROPP, u, 2, 8, 1.0)
    end = DROPP + 15 * u
    place(music, crash(1.2), end, 0.2)
    place(music, organ((60, 64, 67, 72, 76, 84), AGAIN - end, 0.45), end, 1.1)
    for i, n in enumerate((84, 88, 91, 96, 100, 103)):
        place(music, glock(note(n), 0.6), end + i * 0.055, 0.3)
        place(music, cal(n, 0.06), end + i * 0.055, 0.25)


cut(AGAIN, ride, 0.03)


# AGAIN: the sign, the waltz at walking pace, until a bag creaks
def again():
    u = (SPLIT - AGAIN) / 9
    theme(AGAIN, u, 0, 3, 0, (lambda n, d: cal(n, d, 0.2), 0, 0.5), (gl, 12, 0.14), (pz, -12, 0.4))
    oom(AGAIN, u, 0, 3, 0, 0.6, 0.3)
    drums(AGAIN, u, 3, 0.25, 0.3, 0.3)


cut(SPLIT, again)
for x, n in ((SPLIT + 0.36, 66), (SPLIT + 0.55, 65)):
    place(music, pizz(note(n - 12), 0.3), x, 0.8)
    place(music, pizz(note(n), 0.25), x, 0.4)
# the pick-up: three steps into the first note of frame 0
u = 0.4 / 3
for q, n in enumerate((76, 77, 78)):
    x = DUR - 0.4 + q * u
    place(music, cal(n, u * 0.9), x, 0.6)
    place(music, organ([n, n - 12], u * 0.8), x, 0.5)
    place(music, snare(), x, 0.35 + 0.15 * q)
place(music, tuba(43, 0.3), DUR - 0.4, 0.7)

# ---- loudness of every section (dB RMS that comes out of finish) ----
n1 = int(DUR * SR)
music[: len(music) - n1] += music[n1:]
music = music[:n1]
# measured above 200 Hz, because that is what a phone plays
LEVELS = [(0, -18), (POP1, -19), (SIGN, -19), (TIDY + 0.06, -19), (NOBODY, -18), (HOOKED, -16), (HOOKED + 0.34, -18), (POP2, -16.5), (SNAIL, -16.5), (POP3, -17), (ANT, -17), (POP4, -20.5),
          (DRIP, -23), (SMILE, -22.5), (POP5, None), (LANDS, -24), (19.2, -20), (SEARCH, -17.5), (FOUND, -25), (UPS[0], -18), (UPS[1], -16.5), (UPS[2], -14.5), (UPS[3], -14), (SHORT, -19),
          (DING, -14), (RIDE, -14), (DROPP, -8), (AGAIN, -17), (SPLIT, -23), (DUR - 0.4, -15), (DUR, None)]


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


def pocket(x, g=0.75, dip=0.6):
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
# finish() without its normalising step, so the levels above stay true and the organ is not crushed
music[-200:] *= np.linspace(1, 0, 200)
music = 0.97 * np.tanh(music * 2.5) / np.tanh(2.5)
# wide in headphones, unchanged in mono: a short room added to one side and taken from the other
side = verb(music, 0.5, 1.0, 400, 6000, 9)[: len(music)] * 0.3
side *= np.minimum(1, np.convolve(np.abs(music), np.ones(2000) / 2000, "same") * 40)  # stops stay dead


def limit(x, thr, win=0.004):
    """hold the peaks at thr without bending the waveform, so the full organ can be loud and still clean"""
    n = int(win * SR)
    e = np.abs(x).max(axis=1)
    e = np.lib.stride_tricks.sliding_window_view(np.pad(e, n, mode="edge"), 2 * n + 1).max(axis=1)
    g = np.minimum(1, thr / np.maximum(e, 1e-6))
    g = np.convolve(np.pad(g, n, mode="edge"), np.hanning(2 * n + 1) / np.hanning(2 * n + 1).sum(), mode="valid")
    return x * g[:, None]


stereo = limit(np.stack([music + side, music - side], axis=1), 0.62)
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


# THE POP. A cork out of a bottle, a slide whistle that dips and wobbles, and the world swelling up behind it.
# Every time it is smaller and quicker, and the world behind it bigger and slower
def cork(r=1.0):
    x = mix(0.3, (pop(260, 1500, 0.09), 0, 1.2), (knock(0.2, 330, 26), 0, 0.9), (burst(0.03, 900, 7000, 150), 0, 1.0), (knock(0.12, 760, 45), 0.004, 0.7), (burst(0.12, 400, 2200, 40), 0.0, 0.6))
    return warp(x, r)


def world(r, d=0.9):
    """everything around him gets bigger: a wide breath sliding down"""
    t = t_(d)
    k = t / d
    n = noise(d)
    lo, hi = bp(n, 160, 700), bp(n, 600, 2400)
    f = 420 * r * (0.38 + 0.62 * np.exp(-k * 4))
    ph = 2 * np.pi * np.cumsum(f) / SR
    return (hi * np.exp(-k * 7) * 0.5 + lo * np.sin(np.pi * k ** 0.6) * 0.9 + 0.5 * np.tanh(2 * np.sin(ph)) * np.sin(np.pi * k ** 0.5) * 0.5) * np.minimum(1, t / 0.02)


for i, (r, f, w) in enumerate(((1.0, 1500, 0.0), (1.22, 1800, 0.0), (1.5, 2150, 0.0), (1.9, 2600, 0.0))):
    dip = slidew(0.42 / r ** 0.5, [(0, f), (0.5, f * 0.36), (0.68, f * 0.5), (0.85, f * 0.4), (1, f * 0.44)])
    fx(f"pop{i + 1}", mix(0.62, (cork(r), 0, 1.0), (dip, 0.045, 0.42)))
    fx(f"grow{i + 1}", world((1.0, 0.8, 0.62, 0.5)[i], (0.7, 0.85, 0.95, 1.1)[i]), 0.01, 0.15)
fx("pop5", mix(0.16, (warp(cork(1.0), 3.2), 0, 1.0), (slidew(0.07, [(0, 3300), (1, 2100)]), 0.02, 0.2)))
# and back up again: the whistle climbs, the cork lands on top, deeper every time
for i, (r, f) in enumerate(((2.3, 1500), (1.7, 1150), (1.25, 850), (0.85, 560))):
    d = 0.2 + 0.03 * i
    fx(f"up{i + 1}", mix(d + 0.4, (slidew(d, [(0, f), (0.9, f * 2.5), (1, f * 2.4)]), 0, 0.5), (cork(r), d - 0.015, 1.0), (glock(note(96 - 5 * i), 0.3), d - 0.01, 0.25)))
UPLEN = [0.185 + 0.03 * i for i in range(4)]  # the cork sits this long after the start of the file

# the sign's bell: the same one at TIDY and at DING
fx("ding", mix(1.5, (ding(2093, 1.4), 0, 1.0), (ding(1046.5, 1.4), 0, 0.6), (ding(3136, 1.0), 0.0, 0.35), (tock(2600, 0.04), 0, 0.5)), 0.001, 0.3)
fx("hair", mix(0.2, (warp(cork(), 1.7), 0.06, 1.0), (slidew(0.07, [(0, 900), (1, 1700)]), 0, 0.6)))
fx("tidy", mix(0.3, (swell(0.12, 2200, 8000, 1), 0, 0.8), (swell(0.1, 1800, 7000, 1), 0.13, 0.7)))


def tink(r):
    g = np.random.default_rng(7)
    x = mix(0.8, (tock(4200, 0.03), 0, 0.5), (ding(3520, 0.5), 0, 0.7), (ding(4699, 0.4), 0.018, 0.4), *[(ding(g.uniform(4200, 7600), 0.16), g.uniform(0.05, 0.4), g.uniform(0.1, 0.3)) for _ in range(9)],
            (hp(noise(0.12), 2500) * (np.sin(2 * np.pi * 50 * t_(0.12)) > 0) * np.exp(-t_(0.12) * 20), 0.0, 0.25))
    return x if r == 1 else verb(warp(x, r), 0.6, 0.3)


for i, r in enumerate((1.0, 0.72, 0.52, 0.4)):
    fx(f"tink{i + 1}", tink(r), 0.001, 0.1)

# the fair itself: one long recording that slows down every time he shrinks
d = 24.0
base = np.zeros(int(d * SR))
t = t_(d)
g = np.random.default_rng(11)
for i in range(16):
    f = g.uniform(130, 330) * (1 + 0.13 * np.sin(2 * np.pi * g.uniform(1.2, 3.6) * t + g.uniform(0, 6)))
    ph = 2 * np.pi * np.cumsum(f) / SR
    s = sum(np.sin(h * ph) / h for h in range(1, 9))
    base += bp(s, *((350, 900) if i % 2 else (800, 2100))) * np.maximum(0, np.sin(2 * np.pi * g.uniform(1.8, 4.2) * t + g.uniform(0, 6))) ** 1.5 * (0.6 + 0.4 * np.sin(2 * np.pi * g.uniform(0.1, 0.3) * t + i))
base *= 0.10 / np.sqrt(np.mean(base ** 2))
for x in np.arange(0.6, d - 2, 2.3):  # far screams from the coaster
    f = g.uniform(480, 760)
    place(base, vox(1.1, [(0, f), (0.3, f * 1.5), (1, f * 0.9)], (0.7, 1.0), 1.1, 0.03, 7), x + g.uniform(-0.3, 0.3), 0.14)
for x in np.arange(0.3, d - 1, 0.115):  # wheels on the track, coming and going
    place(base, burst(0.05, 500, 3000, 90), x, 0.18 * max(0, np.sin(2 * np.pi * x / 4.6)) ** 2)
base = verb(base, 0.8, 0.35)[: int(d * SR)]


def fairbed(a, b, rates, gains, dull=()):
    """the fair from a to b. rates, gains: (second, value) in film time. dull: (a, b, Hz) where it is muffled"""
    n = b - a
    t = t_(n) + a
    x = warp(base, np.interp(t, *zip(*rates)))[: len(t)]
    x = np.pad(x, (0, len(t) - len(x)))
    x = hp(x, 130)
    for p, q, f in dull:
        m = np.clip(np.minimum((t - p) / 0.05, (q - t) / 0.05), 0, 1)
        x = x * (1 - m) + lp(x, f, 4) * m * 1.5
    return x * np.interp(t, *zip(*gains))


gl_ = 0.3
fx("bedA", fairbed(0, POP5, [(0, 1), (POP1, 1), (POP1 + gl_, 0.8), (POP2, 0.8), (POP2 + gl_, 0.6), (POP3, 0.6), (POP3 + gl_, 0.46), (POP4, 0.46), (POP4 + 0.5, 0.34), (POP5, 0.34)],
                    [(0, 0.35), (2.1, 0.45), (NOBODY, 0.55), (HOOKED, 0.8), (HOOKED + 0.2, 1), (POP3, 1.1), (POP4, 1.4), (DRIP, 1.4), (DRIP + 0.1, 0.45), (POP5, 0.45)], [(NOBODY + 0.12, HOOKED + 0.02, 520), (DRIP, POP5 + 1, 800)]), 0.002, 0.006)
fx("bedB", fairbed(SEARCH - 0.3, RIDE, [(SEARCH - 0.3, 1), (FOUND, 1), (FOUND + 0.05, 0.4), (UPS[0], 0.4), (UPS[0] + 0.2, 0.5), (UPS[1] + 0.2, 0.62), (UPS[2] + 0.2, 0.8), (UPS[3] + 0.2, 1), (RIDE, 1)],
                    [(SEARCH - 0.3, 0), (SEARCH, 0.7), (FOUND, 0.7), (FOUND + 0.05, 0.35), (UPS[0], 0.5), (UPS[3], 1), (SHORT, 0.9), (SHORT + 0.1, 0.12), (DING - 0.02, 0.12), (DING, 1.1), (RIDE, 1.2)]), 0.01, 0.02)
fx("bedC", fairbed(AGAIN, DUR, [(AGAIN, 1), (DUR, 1)], [(AGAIN, 1), (DUR, 1)]), 0.02, 0.004)


# feet. His own get lighter and quicker, everybody else's turn into thunder
def shoe(f=330, crisp=1.0):
    return mix(0.13, (knock(0.1, f, 42), 0, 0.8), (burst(0.08, 900, 5000, 70), 0, 0.6 * crisp), (burst(0.06, 1500, 6000, 80), 0.045, 0.25 * crisp))


def giant(r):
    x = mix(0.42, (knock(0.35, 300, 13), 0, 1.0), (knock(0.25, 520, 20), 0, 0.6), (burst(0.3, 500, 4500, 26), 0, 0.8), (burst(0.16, 1200, 7000, 30), 0.12, 0.35), *[(burst(0.03, 1500, 8000, 150), 0.02 + 0.035 * i, 0.3) for i in range(8)])
    x = np.tanh(2.2 * warp(x, r))
    return hp(verb(x, 0.9, 0.25), 110)


for i in range(3):
    fx(f"march{i + 1}", shoe((300, 345, 320)[i]))
for i, r in enumerate((0.75, 0.5, 0.34, 0.25)):
    fx(f"giant{i + 1}", giant(r), 0.002, 0.2)
patter = lambda d, step, f: mix(d, *[(warp(shoe(f * (1.08 if i % 2 else 1)), 1.6), i * step, 0.7 + 0.3 * (i % 2)) for i in range(int((d - 0.08) / step))])
fx("patter1", patter(1.0, 0.085, 420))
fx("patter2", patter(0.62, 0.06, 600))
fx("antrun", np.linspace(0.5, 1, int(0.66 * SR)) * mix(0.66, *[(warp(tock(2600 if i % 2 else 3000, 0.04), 1), i * 0.031, 0.8) for i in range(20)]))

# frame 0: the bag and the apple
fx("appledown", slidew(0.32, [(0, 1900), (1, 620)], 0.2, 0.01) * np.linspace(0.6, 1, int(0.32 * SR)), 0.002, 0.03)
fx("catch", mix(0.35, (burst(0.08, 700, 5000, 55), 0, 1.0), (knock(0.2, 260, 24), 0, 1.0), (knock(0.12, 620, 40), 0.01, 0.5), (tock(1300, 0.06), 0.03, 0.3)))
g = np.random.default_rng(3)
fx("apples", mix(1.2, (hp(noise(0.25), 1800) * np.exp(-t_(0.25) * 12), 0, 0.5), *[(mix(0.12, (knock(0.1, g.uniform(230, 340), 34), 0, 1), (burst(0.05, 700, 3000, 80), 0, 0.5)), a, v) for a, v in ((0.08, 0.9), (0.17, 0.7), (0.34, 0.8), (0.42, 0.5), (0.5, 0.35), (0.66, 0.5), (0.74, 0.3), (0.85, 0.3), (0.95, 0.2))]))
fx("give", mix(0.35, (knock(0.12, 420, 36), 0, 0.8), (hp(noise(0.2), 2000) * np.exp(-t_(0.2) * 16), 0.02, 0.5)))
fx("ladyooh", vox(0.55, [(0, 260), (0.35, 400), (1, 300)], (0.1, 0.35, 0.1), 0.95, 0.03, 6.5), 0.02, 0.08)
fx("ladyoh", vox(0.36, [(0, 420), (0.3, 520), (1, 300)], (0.4, 0.7, 0.3), 0.95, 0.03, 7), 0.01, 0.06)

# the sign
t = t_(1.0)
fx("neon", (bp(np.sign(np.sin(2 * np.pi * 100 * t)), 300, 2400) * (0.6 + 0.4 * (np.sin(2 * np.pi * 13 * t) > -0.6)) + 0.4 * bp(noise(1.0), 2000, 6000)) * np.exp(-t * 2.2), 0.01, 0.2)
fx("signcreak", mix(0.7, (creak(0.6, 210, 330), 0, 1.0), (tock(620, 0.08), 0.02, 0.6)), 0.02, 0.08)
fx("gulp", mix(0.24, (slidew(0.09, [(0, 420), (1, 240)], 0.05), 0, 0.8), (slidew(0.1, [(0, 240), (1, 620)], 0.05), 0.1, 0.9)))
fx("plug", mix(0.24, (warp(cork(), 1.35)[: int(0.1 * SR)], 0, 0.8), (warp(cork(), 1.55)[: int(0.1 * SR)], 0.1, 0.8)))
fx("huff", swell(0.22, 600, 3200, 1.0))

# the balloon
t = t_(0.6)
twang = np.sin(2 * np.pi * np.cumsum(240 + 330 * np.minimum(1, t / 0.12) + 28 * np.sin(2 * np.pi * 19 * t) * np.exp(-t * 6)) / SR)
fx("snag", mix(0.62, (np.tanh(2 * twang) * np.exp(-t * 7), 0, 0.9), (burst(0.05, 900, 5000, 70), 0, 0.8), (stretch(0.3, 700, 1150), 0.06, 0.45)))
fx("rubber", mix(0.7, (stretch(0.24, 900, 1500), 0, 0.8), (stretch(0.2, 1500, 1050), 0.22, 0.7), (stretch(0.22, 1100, 1750), 0.44, 0.6)))
fx("kidoh", vox(0.5, [(0, 520), (0.25, 610), (1, 400)], (0.3, 0.6, 0.1), 1.3, 0.02), 0.01, 0.08)
fx("kidsniff", mix(0.45, (vox(0.4, [(0, 560), (0.4, 480), (1, 380)], (0.1, 0.3, 0.1), 1.3, 0.09, 9, 0.1), 0, 1.0)))
fx("kidyay", vox(0.5, [(0, 480), (0.3, 760), (0.6, 690), (1, 880)], (0.4, 1.0), 1.3, 0.02), 0.01, 0.06)
fx("shoes", mix(0.6, (knock(0.12, 300, 30), 0, 1.0), (burst(0.05, 900, 4000, 80), 0, 0.6), (knock(0.1, 360, 34), 0.13, 0.7), (burst(0.04, 900, 4000, 80), 0.13, 0.4), (knock(0.08, 330, 40), 0.24, 0.35), (knock(0.08, 370, 40), 0.31, 0.2)))

# the snail and the pram: a wheel as big as a house
t = t_(1.15)
k = t / 1.15
near = np.exp(-((k - 0.72) / 0.26) ** 2)
wheel = (bp(noise(1.15), 170, 900) * (0.55 + 0.45 * np.sin(2 * np.pi * np.cumsum(7 + 6 * k) / SR)) * 1.6 + bp(noise(1.15), 900, 3500) * 0.25) * near
write("pram.wav", pan(soft(np.tanh(1.5 * wheel) + 0.35 * mix(1.15, *[(warp(creak(0.3, 700, 1150), 0.6), 0.1 + 0.36 * i, 0.5 + 0.2 * i) for i in range(3)]), 0.03, 0.1), -0.7, 0.8))
fx("eep", vox(0.38, [(0, 230), (0.3, 420), (1, 330)], (0.2, 0.5, 0.1), 0.85, 0.06, 13), 0.01, 0.06)
fx("shove", mix(0.45, (vox(0.16, [(0, 480), (1, 620)], (0.3, 0.6), 1.2), 0, 0.8), (swell(0.2, 500, 3000, 1), 0.05, 0.6), (knock(0.14, 300, 28), 0.12, 0.9), (stretch(0.2, 420, 700), 0.14, 0.4)))

# the ant and the crumb
fx("hnn1", vox(0.26, [(0, 760), (0.6, 900), (1, 820)], (0.0, 0.1), 1.6, 0.05, 23), 0.01, 0.03)
fx("hnn2", vox(0.34, [(0, 820), (0.7, 1060), (1, 980)], (0.0, 0.2), 1.6, 0.07, 27), 0.01, 0.03)
g = np.random.default_rng(9)
fx("crumb", mix(0.4, *[(burst(0.05, 500, 3200, 90) + knock(0.05, g.uniform(500, 900), 70), a, v) for a, v in ((0, 0.5), (0.05, 0.6), (0.09, 0.8), (0.13, 1.0))], (warp(cork(), 1.2), 0.15, 0.9)))
fx("antyay", mix(0.4, (vox(0.14, [(0, 900), (1, 1250)], (0.3, 0.9), 1.6), 0, 0.9), (vox(0.2, [(0, 1150), (0.5, 1400), (1, 1300)], (0.4, 1.0), 1.6), 0.15, 1.0)))
fx("anthuh", vox(0.24, [(0, 760), (0.4, 720), (1, 1180)], (0.5, 0.2), 1.6), 0.01, 0.04)
fx("antmm", vox(0.2, [(0, 1000), (1, 760)], (0.1, 0.05), 1.6), 0.01, 0.04)
fx("antgasp", mix(0.42, (bp(noise(0.24), 1500, 7000) * (t_(0.24) / 0.24) ** 1.2, 0, 0.7), (vox(0.18, [(0, 1000), (0.4, 1500), (1, 1350)], (0.6, 0.9), 1.6), 0.22, 1.0)))

# the puddle: a lake, and a drop as big as a car
d = SPLASH - DRIP
t = t_(d)
lap = bp(noise(d), 180, 700) * (0.35 + 0.65 * np.maximum(0, np.sin(2 * np.pi * 0.62 * t + 0.4)) ** 2)
for i, x in enumerate((0.7, 1.9, 3.1, 4.0)):
    place(lap, warp(pop(300, 900, 0.16), 0.7), x, 0.35)
fx("lake", verb(lap, 0.8, 0.3)[: len(t)] * np.interp(t, [0, 3.2, POP5 - DRIP - 0.02, POP5 - DRIP + 0.01, d], [1, 1.2, 1.2, 0.0, 0]), 0.1, 0.02)


def swelling(d, f0, f1, wob):
    """water being stretched until it nearly tears: a wet rubber groan with glass in it"""
    t = t_(d)
    k = t / d
    f = f0 + (f1 - f0) * k ** 1.6 + wob * np.sin(2 * np.pi * np.cumsum(5 + 9 * k) / SR)
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sin(ph) + 0.5 * np.sin(2.01 * ph) + 0.3 * np.sin(3.98 * ph) * k + bp(np.tanh(4 * np.sin(ph * 0.5)) * (np.sin(2 * np.pi * (19 + 14 * k) * t) > 0), 400, 2600) * 0.9
    return x * np.sin(np.pi * k ** 0.8) ** 0.9


fx("swell1", swelling(0.7, 210, 320, 12), 0.03, 0.08)
fx("swell2", swelling(0.8, 190, 340, 16), 0.03, 0.08)
fx("swell3", swelling(1.05, 170, 420, 24), 0.03, 0.06)
fx("babyeep", vox(0.42, [(0, 980), (0.3, 860), (0.6, 960), (1, 700)], (0.1, 0.4, 0.15), 1.8, 0.08, 10, 0.08), 0.02, 0.08)
fx("babysob", mix(0.7, (vox(0.24, [(0, 900), (1, 760)], (0.1, 0.3), 1.8, 0.09, 11, 0.12), 0, 0.8), (vox(0.36, [(0, 960), (0.4, 1040), (1, 640)], (0.1, 0.4, 0.1), 1.8, 0.09, 10, 0.1), 0.28, 1.0)), 0.02, 0.08)
t = t_(0.9)
fx("lastbulb", (bp(np.sign(np.sin(2 * np.pi * 100 * t)), 700, 3000) * 0.5 + 0.25 * np.sin(2 * np.pi * 1318 * t)) * np.interp(t, [0, 0.02, 0.1, 0.12, 0.2, 0.22, 0.34, 0.36, 0.9], [0, 1, 1, 0.1, 0.1, 1, 0.8, 0.5, 0]), 0.002, 0.1)
fx("smile", vox(0.6, [(0, 520), (0.4, 600), (1, 470)], (0.0, 0.15, 0.0), 1.35, 0.0, 6, 0.04), 0.06, 0.15)
fx("strain", mix(1.05, (vox(0.3, [(0, 560), (1, 700)], (0.0, 0.1), 1.4, 0.06, 24), 0, 0.7), (vox(0.6, [(0, 600), (0.8, 860), (1, 900)], (0.0, 0.3), 1.4, 0.08, 27), 0.38, 1.0)), 0.02, 0.04)
fx("raft", mix(1.0, (swell(0.5, 350, 2200, 1.2), 0, 0.7), (gurgle(0.5, 22), 0.1, 0.4), (swell(0.45, 400, 2600, 1.0), 0.5, 0.9)), 0.03, 0.05)
# it lands: a slow, round, enormous drop. Then the last ring dies and there is nothing
big = mix(1.3, (warp(pop(240, 1250, 0.4), 0.55), 0.03, 1.2), (warp(splash(0.6, 0.6), 0.6), 0.0, 0.8), (knock(0.5, 200, 9), 0, 1.0))
fx("bigdrip", big * np.exp(-t_(1.3)[: len(big)] * 3.2), 0.001, 0.3)

# the leaf, the magnifying glass
fx("leaftap", mix(0.4, (burst(0.05, 1800, 7000, 90), 0, 0.5), (knock(0.09, 520, 45), 0, 0.8), (swell(0.16, 2500, 8000, 1), 0.06, 0.25), (swell(0.12, 2500, 8000, 1), 0.2, 0.12)))
fx("shuffle", mix(0.5, (swell(0.16, 500, 2600, 1), 0, 0.8), (knock(0.1, 270, 36), 0.12, 0.5), (swell(0.14, 600, 3000, 1), 0.24, 0.6), (knock(0.1, 300, 36), 0.35, 0.4)))
fx("glass", mix(0.5, (stretch(0.16, 1700, 2300), 0, 0.5), (stretch(0.16, 2300, 1800), 0.18, 0.4), (ding(3136, 0.25), 0.36, 0.25)))
fx("hmm", vox(0.5, [(0, 250), (0.5, 230), (1, 330)], (0.0, 0.05), 0.95, 0.03, 6), 0.03, 0.08)
fx("found", mix(0.7, (ding(4186, 0.6), 0, 0.6), (ding(3136, 0.6), 0.0, 0.5), (glock(note(96), 0.6), 0.06, 0.4)))

# everybody helps
fx("hup", mix(0.3, (vox(0.1, [(0, 900), (1, 1000)], (0.4, 0.6), 1.6), 0, 0.8), (vox(0.13, [(0, 1100), (1, 1500)], (0.5, 0.9), 1.6), 0.13, 1.0)))
fx("slime", mix(0.5, (warp(swell(0.4, 700, 3500, 1), 0.9), 0, 0.5), (stretch(0.34, 260, 520), 0.03, 0.6), (gurgle(0.4, 30), 0.02, 0.4)))
fx("whee", vox(0.6, [(0, 560), (0.35, 980), (0.7, 900), (1, 1060)], (0.0, 0.05, 0.0), 1.45, 0.02), 0.02, 0.08)
fx("inshoes", mix(0.6, (knock(0.2, 240, 20), 0, 1.0), (burst(0.08, 600, 4000, 50), 0, 0.7), (knock(0.16, 290, 24), 0.075, 0.9), (burst(0.06, 600, 4000, 60), 0.075, 0.5), (stretch(0.16, 600, 380), 0.02, 0.35)))
fx("breathin", mix(0.55, (bp(noise(0.5), 700, 4200) * (t_(0.5) / 0.5) ** 1.1 * np.clip((0.5 - t_(0.5)) / 0.02, 0, 1), 0, 1.0), *[(vox(0.16, [(0, f), (1, f * 1.4)], (0.4, 0.7), s, 0, 6, 0.4), 0.28 + 0.03 * i, 0.25) for i, (f, s) in enumerate(((260, 0.95), (520, 1.3), (210, 0.85), (900, 1.6)))]), 0.02, 0.02)
t = t_(0.52)
fx("flit", (bp(np.tanh(3 * np.sin(2 * np.pi * np.cumsum(170 + 60 * t / 0.52 + 14 * np.sin(2 * np.pi * 5 * t)) / SR)), 300, 3800) * 0.7 + 0.2 * bp(noise(0.52), 2000, 6000) * (0.5 + 0.5 * np.sin(2 * np.pi * 190 * t))) * np.interp(t, [0, 0.4, 0.5, 0.52], [0.2, 1, 0.7, 0]), 0.03, 0.01)
fx("sit", mix(0.15, (tock(2400, 0.05), 0, 0.7), (warp(cork(), 2.6), 0.0, 0.7)))
fx("jaw", mix(0.75, *[(tock(1100 - 70 * i, 0.05), 0.03 * i, 0.45) for i in range(6)], (knock(0.2, 270, 20), 0.2, 1.0), (tock(760, 0.12), 0.2, 1.0), (burst(0.05, 900, 4500, 70), 0.2, 0.5), (vox(0.42, [(0, 170), (0.3, 230), (1, 130)], (0.3, 0.8, 0.5), 0.85), 0.3, 0.7)))
cheer = lambda d, n, lo=0.6: mix(d, *[(vox(rs.uniform(0.45, d * 0.8), [(0, f), (0.3, f * 1.45), (1, f * 1.1)], (0.5, 1.0), rs.uniform(0.85, 1.5), 0.02, 7, 0.1), rs.uniform(0, d * 0.18), rs.uniform(lo, 1)) for f in rs.uniform(190, 720, n)])
fx("yays", verb(cheer(0.9, 9), 0.5, 0.2), 0.01, 0.15)

# the ride
clack = mix(0.09, (tock(1500, 0.05), 0, 0.8), (knock(0.07, 420, 45), 0, 1.0), (burst(0.03, 1500, 6000, 120), 0, 0.6), (tock(2100, 0.04), 0.03, 0.4))
fx("chain", mix(1.2, *[(clack, i * 0.4 / 6, (0.6 + 0.05 * i) * (1 if i % 2 == 0 else 0.6)) for i in range(17)]))
fx("gaspall", mix(0.34, (bp(noise(0.3), 800, 5000) * (t_(0.3) / 0.3) ** 1.3, 0, 1.0), *[(vox(0.24, [(0, f), (1, f * 1.7)], (0.3, 0.8), s, 0, 6, 0.5), 0.06, 0.4) for f, s in ((300, 0.95), (560, 1.3), (330, 1.15))]), 0.02, 0.01)


def scream(d, f, fs, wob=6.5, lag=0.0):
    """arms up: straight to the top, held with a shake, then sliding down with the hill"""
    return vox(d, [(0, f), (0.12, f * 1.75), (0.45, f * 1.65), (0.8, f * 1.4), (1, f * 1.05)], (0.35, 0.9, 1.0, 0.8), fs, 0.035, wob, 0.12, lambda k: np.minimum(1, k / 0.05) * np.minimum(1, (1 - k) / 0.25))


who = ((330, 1.15), (460, 1.3), (235, 0.95), (180, 0.82), (640, 1.55))
s1 = mix(1.75, *[(scream(1.45 + 0.05 * i, f, fs, 6 + i * 0.7), 0.02 + 0.035 * i, (0.9, 0.9, 0.8, 0.75, 0.6)[i]) for i, (f, fs) in enumerate(who)])
s2 = mix(1.5, *[(scream(1.1 + 0.06 * i, f * 1.08, fs, 6.4 + i * 0.6), 0.02 + 0.05 * ((i * 3) % 5), (0.9, 1.0, 0.7, 0.8, 0.7)[i]) for i, (f, fs) in enumerate(who)])
fx("scream1", verb(s1, 0.5, 0.18), 0.005, 0.2)
fx("scream2", verb(s2, 0.5, 0.18), 0.005, 0.2)
d = AGAIN - DROPP
t = t_(d)
k = t / d
roar = bp(noise(d), 250, 1100) * (0.6 + 0.4 * np.sin(2 * np.pi * 17 * t)) + bp(noise(d), 1000, 4200) * 0.45
for x in np.arange(0, d - 0.1, 0.0695):
    place(roar, burst(0.05, 600, 3000, 80) + knock(0.05, 330, 60), x, 0.5)
write("coaster.wav", pan(soft(roar * np.interp(k, [0, 0.12, 0.4, 0.55, 0.8, 1], [0.3, 1, 0.8, 1, 0.75, 0.6]), 0.02, 0.03), -0.4, 0.4))


def firework(d=1.1, seed=1, big=1.0):
    g = np.random.default_rng(seed)
    t = t_(d)
    x = knock(d, 210, 8) * 1.1 + bp(noise(d), 200, 1600) * np.exp(-t * 11) * 1.4
    for _ in range(int(46 * big)):
        a = 0.16 + g.uniform(0, 1) ** 1.3 * (d - 0.25)
        place(x, burst(0.03, 2000, 8000, 170), a, 0.55 * np.exp(-a * 1.6) * g.uniform(0.4, 1))
    return verb(x, 0.6, 0.25)


write("fire1.wav", pan(soft(firework(0.95, 1), 0.001, 0.2), -0.6, -0.5))
write("fire2.wav", pan(soft(firework(0.95, 2), 0.001, 0.2), 0.6, 0.5))
fx("fire3", firework(1.0, 4, 1.6), 0.001, 0.25)

# the ticket, and here we go again
fx("ticket", mix(0.4, (swell(0.08, 1800, 8000, 1), 0, 0.7), (burst(0.05, 1500, 8000, 90), 0.08, 1.0), (swell(0.12, 2000, 8000, 1), 0.16, 0.35)))
d = 0.78
g = np.random.default_rng(17)
fx("split", mix(d, (creak(0.42, 280, 620), 0, 0.7), *[(burst(0.035, 900, 7000, 110), 0.06 + 0.055 * i + g.uniform(0, 0.02), 0.25 + 0.05 * i) for i in range(9)],
                (bp(noise(0.2), 1100, 7500) * (0.4 + 0.6 * (np.sin(2 * np.pi * 70 * t_(0.2)) > 0)) * np.linspace(0.4, 1, int(0.2 * SR)), 0.56, 1.1)), 0.01, 0.02)
fx("eye1", stretch(0.1, 1500, 2100) * 0.8)
fx("eye2", stretch(0.12, 2100, 1400) * 0.8)
fx("appleup", slidew(DUR - FLY, [(0, 700), (0.8, 1850), (1, 1900)], 0.2, 0.01) * np.linspace(1, 0.6, int((DUR - FLY) * SR))[: len(t_(DUR - FLY))], 0.004, 0.004)
# Pip himself: the voice he always has
for nm, src, r in (("pipuhoh", "v_uhoh", 1.0), ("pipphew", "v_phew", 1.0), ("piphappy", "v_happy", 1.0)):
    fx(nm, warp(old("fall", src), r), 0.004, 0.03)
print("effects written")
