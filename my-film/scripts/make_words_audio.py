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

# ---- the same beats as src/words/timeline.ts ----
from scipy.signal import fftconvolve

DUR = round(TOTAL * 60) / 60
music = np.zeros(int((DUR + 1) * SR))
MILL, TOE, OW, OH, NO, PLASTER, WRITE, HOLDUP, HI, DROOP = 3.17, 6.5, 7.0, 8.22, 8.58, 9.05, 9.72, 11.7, 12.35, 13.55
STREET, FALL, LOOK, OUTW, CRASH, HUSH, FOUR = 14.25, 15.35, 15.9, 16.2, 17.0, 17.55, 18.3
SLOTS = [19.15, 19.55, 19.95, 20.35]
BONK, HOLD, SCREAM, PHEW, RAIN, STOP, PAT, FACE, THINK = 21.35, 21.6, 23.9, 25.5, 26.55, 28.85, 29.4, 30.7, 32.1
SAY = [33.45, 34.55, 35.6, 36.7]
GONE, PEEK, LEAN, DOOR, MUTE, FLOWER, TUG, HANDS = 37.7, 38.3, 39.3, 41.35, 42.9, 44.2, 45.25, 46.1
GIVE, LOVE = [47.9, 48.15, 48.4, 48.65], [49.32, 49.5, 49.7, 49.9]
HUG, TOWN, COMETS, BREATH, SING, TEN = 50.5, 52.4, 53.2, 56.2, 56.95, 60.3
BOX = 38.72  # the music box starts: a full second of nothing after GONE


def soft(x, a=0.004, r=0.02):
    """fade both ends so nothing clicks"""
    x = np.array(x, dtype=np.float64)
    i, j = max(1, int(a * SR)), max(1, int(r * SR))
    x[:i] *= np.linspace(0, 1, i)
    x[-j:] *= np.linspace(1, 0, j)
    return x


def mix(dur, *parts):
    buf = np.zeros(int(dur * SR))
    for x, at, g in parts:
        place(buf, x, at, g)
    return buf


def cut(a, fn, ramp=0.02):
    """run fn(), then stop whatever it added dead at time a (tails included)"""
    global music
    keep = music
    music = np.zeros_like(keep)
    fn()
    i, r = int(a * SR), int(ramp * SR)
    music[i - r:i] *= np.linspace(1, 0, r)
    music[i:] = 0
    music += keep


def room(x, d=0.6, wet=0.3, lo=300, hi=5000, tail=True):
    """a small reverb, so sung notes sit in a place"""
    t = t_(d)
    ir = bp(noise(d), lo, hi) * np.exp(-t * 6.9 / d)
    ir /= np.sqrt(np.sum(ir ** 2))
    y = fftconvolve(x, ir)
    out = np.zeros(len(y))
    out[:len(x)] = x
    out += wet * y
    return out if tail else out[:len(x)]


def norm(x, p=1.0):
    return x / (np.max(np.abs(x)) + 1e-9) * p


# ---- THE TUNE, 16 eighths: la la LAA, la la LAA, up to the high one, and four steps home.
# The four steps home are F E D C = the counter's 3 2 1 0 = You are not alone = I love you Nan.
TUNE = [(0, 76, 1), (1, 77, 1), (2, 79, 2), (4, 76, 1), (5, 77, 1), (6, 79, 2), (8, 84, 2), (10, 81, 1), (11, 79, 1), (12, 77, 1), (13, 76, 1), (14, 74, 1), (15, 72, 2)]
HARM = [(0, (60, 64, 67)), (4, (57, 60, 64)), (8, (53, 57, 60)), (12, (55, 59, 65)), (15, (60, 64, 67))]
STEPS = (0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17)  # the counter's scale: n words left -> semitones above C


# ---- instruments ----
def honky(f, d=0.5):
    """the street piano: two strings that disagree"""
    t = t_(d)
    x = sum(np.sin(2 * np.pi * f * det * h * (1 + 0.0004 * h * h) * t) / h ** 1.2 * np.exp(-t * (4 + 2.2 * h)) for h in range(1, 8) for det in (1.0, 1.007))
    return (x + bp(noise(d), 1500, 4000) * np.exp(-t * 120) * 0.5) * (1 - np.exp(-t * 900)) * 0.5


def uke(f, d=0.5):
    t = t_(d)
    return sum(np.sin(2 * np.pi * f * h * t + h) * abs(np.sin(h * 0.9)) / h * np.exp(-t * (6 + 3 * h)) for h in range(1, 8)) * (1 - np.exp(-t * 1500))


def whistle(f, d=0.4):
    t = t_(d)
    ph = 2 * np.pi * np.cumsum(f * (1 + 0.008 * np.sin(2 * np.pi * 5.5 * t) * np.minimum(1, t / 0.15) - 0.03 * np.exp(-t * 40))) / SR
    return soft(np.sin(ph) + 0.06 * bp(noise(d), 1500, 5000), 0.03, 0.06)


def reed(f, d=0.6, br=1300):
    """a small sad clarinet"""
    t = t_(d)
    ph = 2 * np.pi * np.cumsum(f * (1 + 0.004 * np.sin(2 * np.pi * 4.8 * t) * np.minimum(1, t / 0.4))) / SR
    return soft(lp(sum(np.sin(h * ph) / h for h in (1, 3, 5, 7, 9)) + 0.15 * np.sin(2 * ph), br), 0.05, min(0.15, d / 3))


def tuba(f, d=0.25):
    t = t_(d)
    ph = 2 * np.pi * np.cumsum(f * (1 - 0.06 * np.exp(-t * 50))) / SR
    return soft(lp(sum(np.sin(h * ph) / h ** 0.8 for h in range(1, 10)), 700) * np.exp(-t * 3), 0.012, 0.05)


def brass(f, d=0.4, br=2600):
    t = t_(d)
    x = np.zeros_like(t)
    for det in (0.996, 1.0, 1.005):
        ph = 2 * np.pi * np.cumsum(f * det * (1 - 0.03 * np.exp(-t * 45))) / SR
        x += sum(np.sin(h * ph) / h for h in range(1, 12))
    return soft(lp(x, br), 0.018, 0.05) * 0.4


def boxnote(f, d=2.0):
    """a music box tooth: a tiny tick, then a pure ring"""
    t = t_(d)
    return glock(f, d) * 0.9 + 0.35 * np.sin(2 * np.pi * f * 3.01 * t) * np.exp(-t * 9) + bp(noise(d), 2500, 6000) * np.exp(-t * 260) * 0.25


def held(ns, d, br=1500, a=0.15, r=0.15):
    return soft(strings([note(n) for n in ns], d + 0.4, br)[: int(d * SR)], a, r)


def swell(ns, d, br=2400, k=1.6, a=0.05):
    x = strings([note(n) for n in ns], d + 1.2, br)[int(0.5 * SR):][: int(d * SR)]
    return soft(x * np.linspace(0.08, 1, len(x)) ** k, a, 0.02)


def P(x, at, g=1.0):
    place(music, x, at, g)


# ---- music ----
# 0 to MILL: on tiptoe. The tune's first three notes, plucked, holding their breath
TIP = [(0, 76), (1, 77), (2, 79), (5, 67), (8, 76), (9, 77), (10, 79), (13, 71)]
TU = 3.17 / 16


def tiptoe(at0, a, b):
    k = 0
    while at0 + k * 16 * TU < b:
        for on, n in TIP:
            x = at0 + (k * 16 + on) * TU
            if a <= x < b - 0.02:
                P(pizz(note(n - 12), 0.3), x, 0.6)
                P(marimba(note(n), 0.25), x, 0.22)
        for i in range(0, 16, 2):
            x = at0 + (k * 16 + i) * TU
            if a <= x < b - 0.02:
                P(tock(1500 if i % 4 else 1150, 0.06), x, 0.16)
        k += 1


cut(S("hook") + 1.83, lambda: tiptoe(0.0, 0.0, 2.0), 0.02)  # "then he never" and even the tiptoeing stops


# MILL: the shower band: tuba, plunger and a rubber duck on the off beat
def duck_sq(f=1150, d=0.11):
    t = t_(d)
    return soft(np.sin(2 * np.pi * np.cumsum(f + 500 * np.sin(np.pi * t / d)) / SR) + 0.4 * np.sin(4 * np.pi * np.cumsum(f + 500 * np.sin(np.pi * t / d)) / SR), 0.01, 0.03)


MU = (5.93 - 3.2) / 15  # so that the last, awful, held note starts just as the narrator stops


def oompah(at0, u, units, duck=True, fall=0.0):
    for i in range(units):
        x = at0 + i * u
        ch = [c for a, c in HARM if a <= i][-1]
        late = fall * rs.uniform(-1, 1) * (i / units)
        if i % 2 == 0:
            P(tuba(note(ch[0 if i % 4 == 0 else 2] - 12)), max(0, x + late), 0.9)
        else:
            for n in ch:
                P(ep([note(n + 12)], 0.16), x + late, 0.28)
            if duck:
                P(duck_sq(1150 if i % 4 == 1 else 950), x, 0.16)


cut(TOE, lambda: oompah(3.2, MU, 18), 0.01)


# TOE: nobody plays. Two worried plucks while he looks at the 9, one low one after the 7
def toe():
    for x, n in ((7.62, 55), (7.86, 54)):
        P(pizz(note(n), 0.3), x, 0.6)
        P(marimba(note(n + 12), 0.25), x, 0.2)
    P(pizz(note(48), 0.5), 9.4, 0.6)


cut(WRITE, toe)


# WRITE: ukulele, and somebody whistling the tune, because writing is safe
def write_():
    u = (HI - WRITE) / 12
    for i in range(12):
        x = WRITE + i * u
        ch = ((60, 64, 67, 72), (57, 60, 64, 69), (53, 57, 60, 65))[i // 4]
        if i % 4 in (0, 2, 3):
            for j, n in enumerate(ch if i % 4 else ch[::-1]):
                P(uke(note(n), 0.4), x + j * 0.011, 0.22)
        if i % 4 == 0:
            P(bass(note(ch[0] - 12), u * 3), x, 0.3)
    for on, n, d in TUNE:
        if on < 11:
            P(whistle(note(n + 12), d * u * 0.92), WRITE + on * u, 0.22)


cut(HI - 0.005, write_, 0.02)


def droop():
    for j, n in enumerate((67, 72, 76)):  # writing counts. oh.
        P(uke(note(n), 0.5), 12.4 + 0.02 * j, 0.0)
    for x, n in ((12.78, 55), (13.1, 54), (13.42, 53)):
        P(pizz(note(n), 0.3), x, 0.5)
    t = t_(0.55)  # a small muted trombone gives up
    ph = 2 * np.pi * np.cumsum(note(55) * 2 ** (-3.2 * (t / 0.55) ** 1.4 / 12) * (1 + 0.012 * np.sin(2 * np.pi * 6 * t))) / SR
    x = sum(np.sin(h * ph) / h ** 0.7 for h in range(1, 12))
    wah = 0.5 - 0.5 * np.cos(2 * np.pi * t / 0.55)
    P(soft(lp(x, 500) * 0.6 + bp(x, 600, 1500) * wah, 0.03, 0.12), DROOP, 0.55)


cut(STREET, droop)


# STREET: a honky-tonk piano, bright and nosy, two hands. It is the piano that is hanging up there
def street():
    u = 0.1375
    for i in range(8):
        x = STREET + i * u
        ch = HARM[i // 4][1]
        if i % 2 == 0:
            P(honky(note(ch[0 if i % 4 == 0 else 2] - 12), 0.3), x, 0.6)
        else:
            for n in ch:
                P(honky(note(n), 0.18), x, 0.3)
    for on, n, d in TUNE:
        if on < 8:
            P(honky(note(n), 0.4), STREET + on * u, 0.6)
            P(honky(note(n + 12), 0.3), STREET + on * u, 0.25)


cut(FALL, street, 0.008)


# FALL: the same piano, coming down: the tune's chord slides off the edge while the notes scramble
def falling():
    d = CRASH - FALL
    t = t_(d)
    k = t / d
    for n in (72, 76, 79):
        ph = 2 * np.pi * np.cumsum(note(n) * 2 ** (-(5 * k + 17 * k ** 2.2) / 12)) / SR
        quiet = 1 - 0.4 * (np.abs(t + FALL - 16.1) < 0.42)  # let him shout
        P(soft(lp(quiet, 8) * (np.sin(ph) + 0.4 * np.sin(2 * ph) + 0.2 * np.sin(3 * ph)) * (0.6 + 0.4 * np.sin(2 * np.pi * (9 + 9 * k) * t)) * (0.5 + 0.5 * k), 0.02, 0.01), FALL, 0.3)
    x, i = FALL + 0.12, 0
    while x < CRASH - 0.03:
        q = (x - FALL) / d
        P(honky(note(88 - int(34 * q) - (i % 3)), 0.2), x, 0.35 + 0.35 * q)
        x += 0.115 - 0.06 * q
        i += 1


cut(CRASH, falling, 0.006)


# after the crash nobody plays: only a string dying. FOUR: a warm small chord, and the four words he is saving
def four():
    P(ep([note(n) for n in (53, 57, 60, 64)], 1.2), FOUR + 0.04, 0.5)
    for x, n, ch in zip(SLOTS, (77, 76, 74, 72), ((50, 57, 62), (52, 55, 60), (43, 55, 59), (48, 55, 64))):
        P(glock(note(n + 12), 0.9), x, 0.34)
        P(ep([note(m) for m in ch], 0.6), x, 0.6)
    P(held((48, 55, 60, 64), 1.1, 1400, 0.3, 0.3), SLOTS[2], 0.4)
    for on, n, d in TUNE[:4]:  # off he goes, very pleased with himself
        x = 20.62 + on * 0.17
        P(reed(note(n - 12), 0.15 * d, 1800), x, 0.45)
        if on % 2 == 0:
            P(tuba(note(48 if on % 4 == 0 else 43), 0.2), x, 0.7)


cut(BONK, four, 0.008)


# HOLD: it all has to stay in. Everything climbs, nothing is allowed out
def hold():
    d = SCREAM - HOLD
    t = t_(d)
    k = t / d
    x = np.zeros_like(t)
    for n in (52, 55, 58, 61, 64):
        for det in (0.995, 1.004):
            ph = 2 * np.pi * np.cumsum(note(n) * det * 2 ** (13 * k ** 1.5 / 12)) / SR
            x += sum(np.sin(h * ph) / h for h in range(1, 9))
    x = lp(x, 2600) * (0.55 + 0.45 * np.sin(2 * np.pi * np.cumsum(9 + 9 * k) / SR)) * (0.18 + 0.82 * k ** 1.3)
    P(soft(x, 0.05, 0.004), HOLD, 0.16)
    at, i = HOLD + 0.05, 0
    while at < SCREAM - 0.03:
        q = (at - HOLD) / d
        P(tom(150 + 130 * q, 0.2), at, 0.25 + 0.6 * q)
        P(pizz(note(52 + int(13 * q)), 0.2), at, 0.4 + 0.4 * q)
        at += 0.24 - 0.175 * q
        i += 1


cut(SCREAM, hold, 0.004)
# PHEW: three tiny plucks, walking on
for x, n in ((25.98, 64), (26.17, 65), (26.36, 67)):
    P(pizz(note(n), 0.16), x, 0.5)
    P(marimba(note(n + 12), 0.14), x, 0.14)


# RAIN: the tune gone minor, a small clarinet far away between the umbrellas
def rain_():
    d = SAY[0] - RAIN
    for x, ch in ((RAIN, (45, 52, 57, 60)), (28.3, (41, 48, 57, 60)), (30.1, (38, 45, 53, 57)), (31.9, (40, 47, 52, 59))):
        P(held(ch, min(2.0, SAY[0] - x - 0.1), 900, 0.3, 0.35), x, 0.5)
        P(ep([note(ch[2])], 1.4), x, 0.4)
    for x, n, l in ((RAIN + 0.15, 72, 0.4), (RAIN + 0.57, 74, 0.4), (RAIN + 0.99, 76, 1.0), (28.45, 72, 0.4), (28.87, 74, 0.4), (29.3, 76, 0.85), (30.3, 81, 0.9), (31.25, 77, 0.45), (31.72, 76, 0.75), (32.6, 71, 0.6)):
        P(reed(note(n), l), x, 0.45)
    g = np.random.default_rng(5)
    for x in np.arange(RAIN + 0.3, THINK + 0.3, 0.42):
        P(boxnote(note(g.choice([81, 84, 88, 76])), 0.7), x + g.uniform(-0.05, 0.05), 0.08)


cut(SAY[0] - 0.12, rain_, 0.3)
# SAY: one soft note per word, four steps down. That is all there is
for x, n in zip(SAY, (77, 76, 74, 72)):
    P(boxnote(note(n), 1.3), x + 0.02, 0.5)
    P(ep([note(n - 12)], 1.1), x + 0.02, 0.45)
i = int((GONE - 0.05) * SR)
j = int((GONE + 0.12) * SR)
music[i:j] *= np.linspace(1, 0, j - i) ** 1.5
music[j:] = 0

# BOX: his tune, on a music box, very small. Then she leans, and one string holds them both


def box():
    u = 0.327
    for on, n, d in TUNE[:6]:
        P(boxnote(note(n), 2.0), BOX + on * u, 0.5)
        if on in (0, 4):
            P(boxnote(note({0: 60, 4: 57}[on]), 1.6), BOX + on * u, 0.22)
        P(tock(2600, 0.03), BOX + on * u + u / 2, 0.02)
    P(held((60, 67), 2.0, 900, 0.7, 0.2), LEAN + 0.05, 0.16)
    # DOOR: Nan, the high note, the warmest chord there is
    v = 0.36
    for on, n, d in TUNE[6:9]:
        x = DOOR + 0.05 + (on - 8) * v
        P(boxnote(note(n), 1.6), x, 0.42)
        P(glock(note(n + 12), 1.0), x + 0.01, 0.1)
        P(held((n - 12,), d * v + 0.12, 2200, 0.06, 0.1), x, 0.5)
    P(held((53, 60, 65, 69), MUTE - DOOR + 0.1, 1700, 0.12, 0.1), DOOR, 0.9)
    P(ep([note(n) for n in (53, 57, 60)], 1.5), DOOR, 0.5)


cut(MUTE + 0.02, box, 0.1)  # and there, where the four steps home should come, nothing

# FLOWER and TUG: a harp trying to help
for x, n, g in ((FLOWER + 0.03, 67, 0.4), (FLOWER + 0.2, 72, 0.32), (FLOWER + 0.6, 71, 0.22), (TUG + 0.02, 79, 0.2), (TUG + 0.3, 79, 0.26)):
    P(uke(note(n), 0.8), x, g)
    P(boxnote(note(n), 0.9), x, g * 0.4)


# HANDS: there they are, the four missing notes. She kept them
def hands():
    P(held((53, 60, 65), 1.9, 1500, 0.4, 0.2), HANDS, 0.7)
    for i, n in enumerate((77, 76, 74, 72)):
        P(boxnote(note(n), 1.2), HANDS + 0.1 + i * 0.36, 0.42)
        P(glock(note(n + 12), 0.9), HANDS + 0.12 + i * 0.36, 0.12)
    # GIVE: they climb, and everything behind them opens
    for x, n in zip(GIVE, (74, 76, 77, 79)):
        for o, g in ((0, 0.5), (12, 0.35)):
            P(glock(note(n + o), 0.9), x, g)
        P(uke(note(n - 12), 0.5), x, 0.4)
    P(swell((55, 59, 62, 65, 71), LOVE[0] - GIVE[0], 2800, 1.4), GIVE[0], 1.6)
    for i in range(6):
        P(glock(note((79, 83, 86, 89, 91, 95)[i]), 0.6), GIVE[3] + 0.09 + i * 0.085, 0.16)


cut(LOVE[0] + 0.02, hands, 0.05)
# LOVE: the four steps home, at last, and home is a very big chord
for x, n, ch in zip(LOVE, (77, 76, 74, 72), ((50, 57, 62, 65), (52, 55, 60, 64), (43, 55, 59, 62), (48, 55, 60, 64))):
    P(held(ch, 0.26 if x < 49.85 else 0.7, 2200, 0.02, 0.05), x, 1.0)
    P(glock(note(n), 1.2), x, 0.4)
    P(glock(note(n + 12), 1.0), x, 0.16)
    P(bass(note(ch[0] - 12 if ch[0] > 45 else ch[0]), 0.3), x, 0.4)


def hugging():
    d = TOWN - HUG
    e = strings([note(n) for n in (48, 55, 60, 64, 67, 71)], d + 0.9, 3000)[int(0.25 * SR):][: int((d + 0.05) * SR)]
    P(soft(e, 0.05, 0.04), HUG - 0.02, 1.5)
    P(bass(note(36 + 12), 1.8), HUG, 0.6)
    for i, n in enumerate((60, 64, 67, 72, 76, 79, 84, 88)):  # harp
        P(uke(note(n), 1.0), HUG + i * 0.045, 0.3)
        P(glock(note(n + 12), 1.0), HUG + i * 0.045, 0.1)
    for x, n, l in ((HUG + 0.05, 76, 0.5), (HUG + 0.5, 77, 0.5), (HUG + 0.95, 79, 1.0)):  # the tune, slow, on violins
        P(held((n, n + 12), l + 0.12, 3400, 0.06, 0.1), x, 1.3)
        P(glock(note(n + 12), 1.2), x, 0.24)
    P(held((53, 57, 60), 0.5, 2400, 0.1, 0.1), HUG + 0.95, 0.5)


cut(TOWN + 0.05, hugging, 0.06)


# TOWN: here they come. A drum roll and a scale that cannot wait
def town():
    d = COMETS - TOWN
    x, i = TOWN, 0
    while x < COMETS - 0.01:
        q = (x - TOWN) / d
        P(clap(0.08), x, 0.12 + 0.35 * q)
        P(tom(200, 0.1), x, 0.12 + 0.3 * q)
        x += d / 16
        i += 1
    P(swell((55, 59, 62, 67, 74), d, 3600, 1.2), TOWN, 2.0)
    for i, n in enumerate((67, 69, 71, 72, 74, 76, 77, 79, 81, 83, 84, 86, 88, 89, 91, 95)):
        P(glock(note(n), 0.4), TOWN + i * d / 16, 0.12 + 0.016 * i)
        P(pizz(note(n - 12), 0.2), TOWN + i * d / 16, 0.2 + 0.02 * i)
    for x in (TOWN, TOWN + d / 2):
        P(kick(), x, 0.7)
        P(tuba(note(43), 0.3), x, 0.8)


cut(COMETS, town, 0.006)
CU = (BREATH - COMETS) / 16.0


# COMETS: the whole tune, with the whole town. The loudest music in the film
def comets():
    P(crash(1.6), COMETS, 0.2)
    for i, (a, ch) in enumerate(HARM):
        b = HARM[i + 1][0] if i < 4 else 16.5
        x, l = COMETS + a * CU, (b - a) * CU
        s = strings([note(n) for n in ch] + [note(ch[0] + 12), note(ch[1] + 12)], l + 1.2, 3600)[int(0.5 * SR):][: int((l + 0.03) * SR)]
        P(soft(s, 0.02, 0.03), x, 1.5)
        for n in ch:
            P(brass(note(n), l * 0.96, 1700), x, 0.16)
    for i in range(16):
        x = COMETS + i * CU
        ch = [c for a, c in HARM if a <= i][-1]
        P(bass(note(ch[0] - 12 if i % 2 == 0 else ch[0]), CU * 0.95), x, 0.75)
        if i % 2 == 0:
            P(kick(0.3), x, 0.75)
            P(bells(), x, 0.3)
        else:
            P(clap(), x, 0.42)
        P(hat(0.05), x + CU / 2, 0.3)
        P(hat(0.06, True), x, 0.16)
        for j in (0, 1):  # sparkle on the sixteenths
            P(glock(note(ch[(i + j) % 3] + 24), 0.35), x + j * CU / 2, 0.12)
    for on, n, d in TUNE:
        x, l = COMETS + on * CU, d * CU * (0.96 if on < 15 else 1.0)
        P(brass(note(n), l, 3400), x, 0.62)
        P(brass(note(n - 12), l, 2600), x, 0.4)
        P(glock(note(n + 12), 0.7), x, 0.42)
        P(whistle(note(n + 12), l), x, 0.12)
    for i, n in enumerate((77, 76, 74, 72)):
        P(tom(150 + 30 * (3 - i), 0.3), COMETS + (12 + i) * CU, 0.6)
    P(crash(0.8), COMETS + 8 * CU, 0.12)
    P(crash(0.6), COMETS + 15 * CU, 0.14)


cut(BREATH, comets, 0.012)

# SING: the band politely tries to follow him, and gives up one by one
SU = 0.18


def sing_band():
    oompah(SING, SU, 11, False, 0.05)
    t = t_(0.8)  # the tuba player leaves
    ph = 2 * np.pi * np.cumsum(note(48) * 2 ** (-14 * (t / 0.8) ** 1.3 / 12)) / SR
    P(soft(lp(sum(np.sin(h * ph) / h ** 0.8 for h in range(1, 10)), 700), 0.02, 0.2), SING + 11.2 * SU, 0.6)


cut(TEN, sing_band, 0.01)
# TEN to the end: tiptoe again, lined up with frame 0
cut(DUR, lambda: tiptoe(DUR - 16 * TU, 61.0, DUR), 0.01)

music = music[:int(DUR * SR)]
# how loud each scene is in the finished file (dB RMS while it sounds)
LEVELS = [(0, -23), (1.95, None), (MILL, -22), (TOE, -25), (WRITE, -21), (HI, -23), (STREET, -18), (FALL, -17.5), (CRASH, None), (FOUR, -22), (20.6, -19), (BONK, None), (HOLD, -15), (SCREAM, None), (25.9, -24),
          (26.5, -22.5), (33.3, -20.5), (GONE + 0.12, None), (BOX - 0.02, -22.5), (DOOR - 0.02, -20.5), (MUTE + 0.02, None), (FLOWER - 0.02, -26.5), (HANDS - 0.05, -21), (GIVE[0] - 0.02, -17), (LOVE[0], -18), (HUG - 0.05, -13.2),
          (TOWN, -14), (COMETS, -10.5), (BREATH, None), (SING, -20), (TEN, None), (61.0, -25), (DUR, None)]
gains = np.ones_like(music)
last = 0.0
for (a, lv), (b, _) in zip(LEVELS, LEVELS[1:]):
    i, j = int(a * SR), int(b * SR)
    if lv is not None:
        last = 10 ** (lv / 20) / np.sqrt(np.mean(music[i:j] ** 2) + 1e-12)
    gains[i:j] = last
r = int(0.02 * SR)
gains = np.convolve(np.pad(gains, r, mode="edge"), np.ones(r) / r, mode="same")[r:-r]
music *= gains
over = np.abs(music) > 0.6
music[over] = np.sign(music[over]) * (0.6 + 0.29 * np.tanh((np.abs(music[over]) - 0.6) / 0.29))
music[-int(0.01 * SR):] *= np.linspace(1, 0, int(0.01 * SR))
print("music peak", round(float(np.abs(music).max()), 3))
write("music.wav", music)


# ---- voices ----
import shutil

from kokoro_onnx import Kokoro

_K = Kokoro(os.path.join(KOKORO_DIR, "kokoro-v1.0.onnx"), os.path.join(KOKORO_DIR, "voices-v1.0.bin"))


def fx(name, x, a=0.002, r=0.03):
    write(f"{name}.wav", soft(x, a, r))


def tts(text, who=PIP, speed=1.0, ph=False):
    """one line of speech, silence trimmed off both ends"""
    x, sr = _K.create(text, voice=who, speed=speed, lang="en-gb" if who.startswith("b") else "en-us", is_phonemes=ph)
    x = resample_poly(np.asarray(x, dtype=np.float64), SR, sr)
    on = np.where(np.abs(x) > np.abs(x).max() * 0.03)[0]
    return norm(x[max(0, on[0] - 300): on[-1] + 900])


def tape(x, k):
    """play it k times faster: higher and smaller, like a tape"""
    q = np.arange(0, len(x) - 1, k)
    return np.interp(q, np.arange(len(x)), x)


def f0track(x, hop=0.005, lo=70, hi=420):
    n = int(0.036 * SR)
    w0 = np.hanning(n)
    base = np.fft.irfft(np.abs(np.fft.rfft(w0, 4 * n)) ** 2)[:n]
    ts, fs, es = [], [], []
    l, h = int(SR / hi), int(SR / lo)
    for i in range(0, len(x) - n, int(hop * SR)):
        w = x[i:i + n] * w0
        a = np.fft.irfft(np.abs(np.fft.rfft(w, 4 * n)) ** 2)[:n] / np.maximum(base, base[0] * 0.02)
        a /= a[0] + 1e-12
        k = l + int(np.argmax(a[l:h] - 0.0002 * np.arange(h - l)))
        ts.append((i + n / 2) / SR)
        fs.append(SR / k if a[k] > 0.6 else 0)
        es.append(np.sqrt(np.mean(w ** 2)))
    return np.array(ts), np.array(fs), np.array(es)


class Syllable:
    """one spoken "la", cut into single vibrations of the voice, ready to be sung at any pitch and any length"""

    def __init__(self, text, who, speed=0.6, ph=True):
        x = tts(text, who, speed, ph)
        ts, fs, es = f0track(x)
        ok = (fs > 0) & (es > es.max() * 0.12)
        med = np.median(fs[ok])
        ok &= (fs > med * 0.7) & (fs < med * 1.45)
        self.x, self.med = x, med
        f = np.interp(np.arange(len(x)) / SR, ts[ok], fs[ok])
        a, b = int(ts[ok][0] * SR), int(ts[ok][-1] * SR)
        y = lp(x, med * 3)
        m = a + int(np.argmax(np.abs(y[a:a + int(1.2 * SR / med)])))
        s = np.sign(y[m])
        marks = [m]
        while marks[-1] + 1.3 * SR / f[min(len(f) - 1, marks[-1])] < b:
            T = SR / f[marks[-1]]
            c = int(marks[-1] + T)
            q = int(0.15 * T)
            marks.append(c - q + int(np.argmax(s * y[c - q:c + q])))
        self.marks = np.array(marks)
        self.T = np.array([SR / f[i] for i in marks])
        self.t = (self.marks - a) / SR
        self.rms = np.array([np.sqrt(np.mean(x[max(0, i - 700):i + 700] ** 2)) for i in marks])
        # where the l opens into the vowel: the part above 700 Hz jumps up
        up_ = hp(x, 700, 4)
        op = np.array([np.sqrt(np.mean(up_[max(0, i - 500):i + 500] ** 2)) for i in marks])
        self.open = float(self.t[int(np.argmax(op > 0.5 * op.max()))])

    def sing(self, f, size=1.0, jitter=0.012, l=0.055):
        """f: wanted pitch in Hz for every output sample. size > 1 = a smaller head"""
        n = len(f)
        out = np.zeros(n + 4000)
        v0 = self.open + 0.035
        span = max(0.03, min(0.15, self.t[-1] - 0.06 - v0))
        pos, at, dirn = 0.0, 0.0, 1
        while at < n:
            p = SR / f[int(at)] * (1 + jitter * rs.standard_normal())
            if at / SR < l:  # a quick l, then the mouth flies open
                src = v0 - 0.085 + 0.085 * at / SR / l
            else:
                pos += dirn * p / SR * 0.6
                if pos > span or pos < 0:
                    dirn = -dirn
                    pos = min(max(pos, 0), span)
                src = v0 + pos
            i = int(np.argmin(np.abs(self.t - src)))
            m, T = self.marks[i], int(min(self.T[i], 1.6 * p * size))
            g = self.x[max(0, m - T):m + T]
            if len(g) == 2 * T:
                g = g * np.hanning(2 * T) / (self.rms[i] + 1e-6) * min(1.0, 0.55 + 0.45 * self.rms[i] / self.rms.max())
                if size != 1.0:
                    g = tape(g, size)
                o = int(at) - len(g) // 2 + 2000
                e = min(len(out), o + len(g))
                out[o:e] += g[:e - o] * (1 + 4 * jitter * rs.standard_normal())
            at += p
        return out[2000:2000 + n]


def sung(notes, total, syl, wob=(5.6, 45), size=1.0, scoop=2.5, gap=0.015, loud=None, jitter=0.01):
    """notes: (start, seconds, midi, cents off at the start, cents off at the end, how much wobble)"""
    out = np.zeros(int(total * SR) + 4000)
    tgt = []
    for i, (a, d, n, c0, c1, w) in enumerate(notes):
        t = t_(d - gap)
        k = t / t[-1]
        rate = wob[0] * (1 + 0.12 * np.sin(2 * np.pi * 0.9 * t + i))
        cents = c0 + (c1 - c0) * k - 100 * scoop * np.exp(-t / 0.035) + w * wob[1] * np.sin(2 * np.pi * np.cumsum(rate) / SR) * np.clip((t - 0.09) / 0.15, 0, 1) + 9 * lp(rs.standard_normal(len(t)), 6) * 20
        f = note(n) * 2 ** (cents / 1200)
        x = syl[i % len(syl)].sing(f, size=size, jitter=jitter)
        env = np.minimum(1, t / 0.02) * np.minimum(1, (d - gap - t) / 0.03) * (0.8 + 0.2 * np.minimum(1, t / 0.12))
        if loud is not None:
            env = env * loud[i]
        place(out, x * env, a)
        tgt.append((a, d, float(np.median(f))))
    return out[: int(total * SR)], tgt


LA = [Syllable(p, PIP, 0.6) for p in ("lˈɑː!", "lˈɑːː", "lˈɔː!", "lˈæː!")]


def hum(syl, points, d, close=620, vib=0.0, rate=6):
    """the same voice with its mouth shut. points: (part of the time, midi)"""
    t = t_(d)
    n = np.interp(t / d, [a for a, _ in points], [b for _, b in points]) + vib * np.sin(2 * np.pi * rate * t)
    x = syl.sing(440.0 * 2 ** ((n - 69) / 12), jitter=0.008)
    return norm(lp(lp(x, close), close * 1.6) + 0.05 * bp(x, 1500, 3000)) * np.minimum(1, t / 0.03) * np.minimum(1, (d - t) / 0.05)


def belt(x):
    """chest out"""
    x = hp(x, 110)
    x = x + 1.5 * bp(x, 1100, 3600)
    return np.tanh(norm(x) * 2.2)


def crack(a, d, n, c, w):
    """the voice breaks on the high one: yodel up, fall off, land flat"""
    return [(a, 0.085, n + 9, 0, 60, 0), (a + 0.085, d - 0.085, n, c - 160, c, w)]


def solo(u, end, bad, seed):
    """the tune as Pip sings it. bad = cents off, note by note"""
    ns, vol = [], []
    for i, (on, n, d) in enumerate(TUNE):
        a, l = on * u, d * u
        c = bad[i]
        if on == 8:
            ns += crack(a, l, n - 24, c, 1.3)
            vol += [1.0, 1.15]
        elif on == 15:
            ns.append((a, end - a, n - 24, -170, 60, 1.9))
            vol.append(1.2)
        else:
            ns.append((a, l, n - 24, c, c + 25, 0.9 if d > 1 else 0.3))
            vol.append(1.1 if d > 1 else 0.95)
    return ns, vol


# the shower: proud, only a bit off, in a tiled echo. Two files: under the narrator, then the big last note alone
end = TOE - 3.2
ns, vol = solo(MU, end, (20, 35, -45, 10, 60, -60, -70, 40, -30, 55, -40, 45, 0), 1)
x, SHOWER_NOTES = sung(ns, end, LA, wob=(5.8, 55), loud=vol)
x = room(belt(x), 0.7, 0.45, 350, 4200, tail=False)
i = int((5.92 - 3.2) * SR)
x1, x2 = soft(x[:i + 900], 0.005, 0.02), soft(x[i:], 0.02, 0.008)
pk = max(np.abs(x1).max(), np.abs(x2).max())
write("shower1.wav", x1)
write("shower2.wav", x2)

# the big one: worse, louder, prouder. The hands land on his mouth at TEN and it goes on for a moment behind them
end = TEN - SING
ns, vol = solo(SU, end + 0.34, (45, 80, -95, -60, 95, -110, -95, 85, -75, 110, -90, 95, 0), 2)
x, SING_NOTES = sung(ns, end + 0.34, LA, wob=(5.2, 85), scoop=2.6, loud=vol)
x = belt(x)
i, r = int(end * SR), int(0.012 * SR)
hand = lp(x, 480) * 0.5 * np.concatenate([np.ones(i), np.linspace(1, 0.15, len(x) - i)])
k = np.concatenate([np.zeros(i - r), np.linspace(0, 1, r), np.ones(len(x) - i)])
dry = x * (1 - k)
slap = np.zeros(len(x))
s = int(0.19 * SR)  # it comes back off the hill
slap[s:] = lp(dry, 2200)[:-s] * 0.16
fx("sing", room(dry + slap * (1 - k), 0.35, 0.14, tail=False) * (1 - k) + hand * k, 0.004, 0.06)

# the town choir: ten people, in tune, more or less
CREW = [("bf_emma", 12, 1.0), ("af_sarah", 12, 1.04), ("bf_lily", 12, 1.1), ("af_nova", 12, 1.15), ("am_michael", 24, 1.0), ("bm_george", 24, 0.97), ("am_fenrir", 24, 1.0), ("bf_isabella", 12, 1.2)]
total = BREATH - COMETS
ch = np.zeros(int(total * SR) + 9000)
for v, (who, down, size) in enumerate(CREW):
    sy = [Syllable(p, who, 0.6) for p in ("lˈɑː!", "lˈɑːː")]
    third = v in (3, 6)
    ns = []
    for on, n, d in TUNE:
        if third:
            n = {76: 72, 77: 74, 79: 76, 84: 81, 81: 77, 74: 71, 72: 67}[n]
        c = rs.normal(0, 9)
        ns.append((on * CU + (rs.uniform(0, 0.022) if on else 0), d * CU + 0.03 if on < 15 else total - 15 * CU, n - down, c, c, 0.7 if d > 1 else 0.2))
    y, _ = sung(ns, total, sy, wob=(rs.uniform(5, 6), 22), size=size, scoop=0.8, gap=0.012, jitter=0.003)
    y = hp(y, 140)
    place(ch, y / np.sqrt(np.mean(y ** 2)), 0, 0.75 if third else 1.0)
ch = room(ch[: int(total * SR)], 0.7, 0.28, 300, 6000, tail=False)
fx("choir", np.tanh(norm(ch + 0.4 * bp(ch, 1500, 4000)) * 1.8), 0.004, 0.012)

# Lemon never stops: real nonsense, quick and tiny, with her counter ticking away under it
gib = [tts(s, "af_jessica", 1.35) for s in ("Babba dibba, noo noo, an wibba dabba shoo!", "Ooh, sibba lee, dabba dee dabba dah, a fibba nibba noo?", "Heh heh, an so ah, bibba lobba, mibba mobba, tibba too!")]
want = HUSH - STREET + 0.4
y = np.zeros(int((want + 3) * SR))
at, i = 0.02, 0
while at < want:
    q = tape(gib[i % 3], 1.42 + 0.05 * (i % 2))
    place(y, q, at)
    at += len(q) / SR - 0.02
    i += 1
y = hp(y, 350) + 0.4 * bp(y, 2000, 5000)
y = np.tanh(norm(y) * 2.0)
at = 0.05
while at < want:
    place(y, tock(2700, 0.03), at, 0.16)
    at += 0.105
n = int((HUSH - STREET) * SR)
tt = np.arange(n) / SR + STREET
y = y[:n] * (1 - 0.72 * np.clip((tt - S("look") + 0.1) / 0.08, 0, 1) * np.clip((E("look") + 0.12 - tt) / 0.1, 0, 1))
fx("chatter", y, 0.02, 0.005)


# ---- effects ----
def clunk(n, up=False):
    """THE sound of the film: a heavy wooden wheel dropping one notch. n words left picks the note, so it walks down the scale"""
    f = note(60 + STEPS[n]) * (2 if up else 1)
    d = 0.42
    t = t_(d)
    body = f * (1 + (0.35 if not up else -0.12) * np.exp(-t * 70))
    ph = 2 * np.pi * np.cumsum(body) / SR
    x = np.sin(ph) * np.exp(-t * 17) + 0.55 * np.sin(2.42 * ph) * np.exp(-t * 34) + 0.3 * np.sin(4.1 * ph) * np.exp(-t * 60)
    x += 0.75 * np.sin(0.5 * ph) * np.exp(-t * 15) * (0 if up else 1)
    x += bp(noise(d), 350, 1800) * np.exp(-t * 85) * 1.1
    latch = np.where(t > 0.058, 1, 0) * bp(noise(d), 1400, 4200) * np.exp(-np.maximum(0, t - 0.058) * 190) * 0.8
    knock = np.where(t > 0.058, 1, 0) * np.sin(2 * np.pi * f * 1.5 * t) * np.exp(-np.maximum(0, t - 0.058) * 55) * 0.35
    return np.tanh((x + latch + knock) * 1.1)


def tink(n, up=False):
    """its tiny bell, three octaves up, and the teeth of the wheel"""
    f = note(96 + STEPS[n])
    d = 0.75
    t = t_(d)
    x = np.sin(2 * np.pi * f * t) * np.exp(-t * 8) + 0.35 * np.sin(2 * np.pi * f * 1.503 * t) * np.exp(-t * 15)
    x += np.sin(2 * np.pi * f / 2 * t) * np.exp(-t * 11) * 0.8
    if up:
        for i, m in enumerate((7, 12)):
            place(x, np.sin(2 * np.pi * f * 2 ** (m / 12) * t_(0.4)) * np.exp(-t_(0.4) * 11), 0.045 * (i + 1), 0.55)
    return x * (1 - np.exp(-t * 1500)) + bp(noise(d), 2500, 7000) * np.exp(-t * 300) * 0.5


for n in range(11):
    fx(f"tink{n}", tink(n), 0.0008, 0.1)
    if n >= 4:
        fx(f"clunk{n}", clunk(n), 0.0008, 0.06)
    else:  # the quiet ones: You are not alone, I love you Nan
        fx(f"soft{n}", lp(clunk(n), 900) + 0.25 * tink(n)[: int(0.42 * SR)], 0.004, 0.08)
    if 1 <= n <= 4:
        fx(f"up{n}", mix(0.8, (clunk(n, True), 0, 0.8), (tink(n, True), 0, 0.7)), 0.0008, 0.1)


def whirr(a, b, value, base=1.0, d=None, up=False):
    """the wheels of the counter spinning: one tooth per flap, pitched by how big the number is"""
    d = d or b - a
    x = np.zeros(int((d + 0.1) * SR))
    lg = lambda s: np.log10(max(1.0, value(a + s)))
    s, i = 0.0, 0
    while s < d - 0.01:
        v = lg(s)
        g = 0.35 + 0.65 * min(1.0, v / 4)
        q = tock(700 * 2 ** (v * 0.42) * base * (1.06 if i % 2 else 1.0), 0.035)
        place(x, q, s, g)
        s += 0.022 + 0.1 * max(0.0, 1 - (v - 1) / 2.2) ** 1.6
        i += 1
    return x


mill_v = lambda t: 10 + 999990 * (1 - min(1, max(0, (t - MILL - 0.35) / 2.6))) ** 3
town_v = lambda t: max(1, 8204 * min(1, max(0, (t - TOWN - 0.5) / 3.0)) ** 2)
sing_v = lambda t: 10 + 8194 * (1 - min(1, max(0, (t - SING) / (TEN - SING)))) ** 2.2
fx("whirrdown", whirr(MILL + 0.35, 6.08, mill_v), 0.02, 0.03)
fx("whirrsing", whirr(SING, TEN - 0.02, sing_v), 0.02, 0.02)
# the joyful run: the number whirls up and rings a higher bell at every hundred
d = 3.0
x = whirr(TOWN + 0.5, TOWN + 3.5, town_v) * 0.5
RUN = [84 + 12 * o + s for o in range(2) for s in (0, 2, 4, 7, 9)] + [108]
for i in range(44):
    s = d * (i / 44) ** 0.72
    place(x, glock(note(RUN[(i % 11 if i < 33 else i - 33)]), 0.3), min(s, d - 0.05), 0.12 + 0.006 * i)
fx("whirrup", x, 0.01, 0.05)

# the shower
d = TOE - MILL
t = t_(d)
x = bp(noise(d), 900, 6500) * 0.5 + bp(noise(d), 300, 900) * 0.25
for i in range(90):
    place(x, pop(rs.uniform(500, 900), rs.uniform(1100, 2200), 0.03), rs.uniform(0, d - 0.05), rs.uniform(0.05, 0.3))
fx("water", x, 0.004, 0.006)

# his room
step = lambda f=190: sfx_thud(0.12, f) + bp(noise(0.12), 500, 2200) * np.exp(-t_(0.12) * 60) * 0.45
fx("walk", mix(0.5, (step(200), 0.0, 0.9), (step(180), 0.2, 1.0)))
fx("stub", mix(0.6, (norm(sfx_thud(0.4, 165)), 0, 1.0), (tock(620, 0.14), 0, 1.0), (creak(0.22, 420, 300), 0.03, 0.5), (norm(bp(noise(0.1), 300, 1600) * np.exp(-t_(0.1) * 50)), 0, 0.7), (tock(1900, 0.05), 0.2, 0.3), (tock(2300, 0.05), 0.27, 0.2)))
throb = lambda f: soft(np.sin(2 * np.pi * np.cumsum(f * (1 + 0.5 * np.sin(np.pi * t_(0.16) / 0.16))) / SR), 0.03, 0.05)
fx("throb", mix(0.62, (throb(330), 0, 1.0), (throb(330), 0.32, 0.7)))
t = t_(0.09)
fx("plaster", mix(0.6, (bp(noise(0.12), 1500, 7000) * np.linspace(0.3, 1, int(0.12 * SR)), 0, 0.55), (norm(bp(noise(0.12), 400, 3000) * np.exp(-t_(0.12) * 45)), 0.12, 1.0), (sfx_thud(0.12, 230), 0.12, 0.8), (hum(LA[0], [(0, 53), (0.4, 57), (1, 50)], 0.24), 0.2, 0.6)))
rip = bp(noise(0.24), 900, 7000) * (0.4 + 0.6 * (np.sin(2 * np.pi * 74 * t_(0.24)) > 0)) * np.linspace(0.4, 1, int(0.24 * SR))
fx("rip", mix(0.36, (rip, 0, 1.0), (pop(500, 1700, 0.07), 0.23, 1.0)))

# the desk
x = np.zeros(int(1.75 * SR))
at = 0.0
for i in range(13):  # H, I, and a lot of colouring in
    l = rs.uniform(0.07, 0.15)
    tt = t_(l)
    place(x, bp(noise(l), 1600 + 500 * (i % 2), 5200) * np.sin(np.pi * tt / l) ** 0.7 * (0.7 + 0.3 * np.sin(2 * np.pi * 90 * tt)), at, rs.uniform(0.6, 1))
    at += l + (0.02 if i not in (2, 5) else 0.12)
fx("pencil", x)
fx("glass", mix(0.4, (tock(1500, 0.08), 0, 0.8), (soft(np.sin(2 * np.pi * np.cumsum(1500 + 700 * t_(0.16) / 0.16) / SR), 0.03, 0.05), 0.07, 0.22), (ding(2100, 0.3), 0, 0.25)))
fx("peel", mix(0.62, (bp(noise(0.3), 1200, 6000) * np.linspace(0.1, 1, int(0.3 * SR)) ** 1.5, 0, 0.6), (pop(500, 1500, 0.09), 0.3, 0.8), (soft(np.sin(2 * np.pi * np.cumsum(700 + 1500 * t_(0.26) / 0.26) / SR), 0.04, 0.01), 0.32, 0.35)))
fx("nanwave", mix(0.6, *[(ding(f, 0.4), a, g) for f, a, g in ((2637, 0, 0.5), (3136, 0.12, 0.4), (2637, 0.24, 0.3))]))
fx("cardflop", mix(0.4, (bp(noise(0.12), 500, 3000) * np.sin(np.pi * t_(0.12) / 0.12), 0, 0.8), (tock(900, 0.07), 0.13, 0.5)))

# the piano
t = t_(1.1)
fx("ropecreak", mix(1.1, (creak(0.5, 200, 330), 0, 1.0), (creak(0.45, 330, 240), 0.55, 0.8)), 0.02, 0.05)
fx("ropesnap", mix(0.7, (norm(hp(noise(0.2), 900) * np.exp(-t_(0.2) * 60)), 0, 1.0), (tock(1300, 0.12), 0, 0.8), (norm(uke(220, 0.6)), 0.01, 0.7), (norm(wind(0.3, 500, 3000, True)), 0.08, 0.4)))
d = CRASH - FALL - 0.06
t = t_(d)
tt = t + FALL + 0.05
under_look = 1 - 0.65 * np.clip((tt - S("look") + 0.1) / 0.1, 0, 1) * np.clip((E("look") + 0.1 - tt) / 0.1, 0, 1)
fx("fallwind", under_look * (np.sin(2 * np.pi * np.cumsum(1900 * 2 ** (-1.9 * (t / d) ** 1.3)) / SR) * 0.25 * np.minimum(1, t / 0.1) + bp(noise(d), 400, 2600) * (t / d) ** 2 * 0.5), 0.03, 0.02)
x = np.zeros(int(2.3 * SR))
for i, m in enumerate((36, 41, 42, 47, 49, 54, 55, 61, 66, 67, 73, 78, 80, 85)):  # every string at once
    place(x, honky(note(m), 2.2), 0.002 * i, 0.5 if m > 50 else 0.8)
x = norm(x) * 1.0
place(x, norm(sfx_thud(0.5, 95)), 0, 0.9)
place(x, norm(bp(noise(0.9), 200, 3200) * np.exp(-t_(0.9) * 9)), 0, 0.9)
for i in range(16):  # planks
    place(x, norm((np.sin(2 * np.pi * rs.uniform(220, 700) * t_(0.14)) * np.exp(-t_(0.14) * 38) + bp(noise(0.14), 400, 2400) * np.exp(-t_(0.14) * 55))), 0.05 + 0.75 * rs.uniform() ** 1.5, rs.uniform(0.2, 0.55))
for i in range(20):  # keys, skipping down the street
    a = 0.12 + 1.1 * rs.uniform() ** 1.2
    place(x, mix(0.23, (honky(note(rs.integers(70, 98)), 0.22), 0, 1.0), (tock(rs.uniform(1500, 2600), 0.04), 0, 0.6)), a, rs.uniform(0.2, 0.5) * (1 - a / 1.7))
env = np.ones(len(x))
i = int((HUSH - CRASH) * SR)  # everyone is quiet when she is
env[i:] = 0.24 * np.exp(-np.arange(len(x) - i) / SR * 3.2)
r = int(0.03 * SR)
env[i - r:i] = np.linspace(1, 0.24, r)
fx("crash", np.tanh(x * env * 1.4), 0.001, 0.2)
fx("keystuck", mix(0.6, (norm(honky(note(84), 0.5)), 0, 0.9), (pop(300, 700, 0.07), 0, 0.7)))
fx("plip", mix(0.5, (pop(700, 1500, 0.07), 0, 0.8), (glock(note(88), 0.45), 0.01, 0.35)))
fx("beadslot", mix(0.3, (tock(1100, 0.07), 0, 0.8), (pop(500, 900, 0.05), 0, 0.5)))
fx("trot", mix(0.75, *[(step(210 + 25 * (i % 2)), 0.17 * i, 0.9) for i in range(4)]))
x = mix(1.1, (norm(sfx_thud(0.4, 160)), 0, 1.0), (norm(tock(480, 0.16)), 0, 0.9))
for i, m in enumerate((38, 39, 45, 51)):
    place(x, norm(honky(note(m), 1.0)), 0.004 * i, 0.35)
fx("bonk", np.tanh(x * 1.2) * np.concatenate([np.ones(int(0.2 * SR)), np.exp(-np.arange(len(x) - int(0.2 * SR)) / SR * 7)]), 0.001, 0.1)

# the scream that is not allowed out
d = SCREAM - HOLD
t = t_(d)
k = t / d
kettle = np.sin(2 * np.pi * np.cumsum(500 + 1500 * k ** 2 + 30 * np.sin(2 * np.pi * 13 * t)) / SR) * k ** 2 * 0.35 + bp(noise(d), 1500, 6500) * k ** 1.6 * 0.6
fx("kettle", kettle, 0.05, 0.004)
fx("cheeks", mix(1.5, (norm(stretch(0.5, 170, 420)), 0, 0.9), (norm(stretch(0.42, 300, 640)), 0.55, 0.9), (norm(stretch(0.36, 480, 940)), 1.05, 1.0)), 0.01, 0.03)
x = np.zeros(int(d * SR))
at, i = 0.0, 0
while at < d - 0.05:
    q = at / d
    place(x, tock(560 + 160 * (i % 3) + 300 * q, 0.05) + 0.6 * norm(bp(noise(0.05), 500, 2500) * np.exp(-t_(0.05) * 90)), at, 0.35 + 0.65 * q)
    at += 0.085 - 0.045 * q
    i += 1
fx("rattle", x, 0.002, 0.004)
muff = hum(LA[3], [(0, 55), (0.35, 62), (0.85, 66), (1, 63)], 0.56, 560, 0.7, 11)  # everything he has, into a cushion
t2 = t_(0.42)
pff = bp(noise(0.42), 260, 1500) * (0.35 + 0.65 * np.maximum(0, np.sin(2 * np.pi * np.cumsum(38 - 30 * t2 / 0.42) / SR))) * np.exp(-t2 * 5.5)
t3 = t_(0.3)
fx("pfff", mix(1.0, (soft(muff, 0.03, 0.05), 0, 0.8), (norm(pff), 0.5, 1.0), (norm(np.sin(2 * np.pi * np.cumsum(240 - 300 * t3) / SR) * np.exp(-t3 * 14)), 0.5, 0.35)), 0.01, 0.06)
t = t_(0.5)
fst = 2350 * (1 - 0.35 * np.exp(-t * 16)) * (1 - 0.22 * np.maximum(0, (t - 0.32) / 0.18) ** 1.5)
fx("steam", (np.sin(2 * np.pi * np.cumsum(fst) / SR) + 0.35 * np.sin(2 * np.pi * np.cumsum(fst * 1.26) / SR)) * 0.5 * np.minimum(1, t / 0.05) + bp(noise(0.5), 2500, 7500) * 0.35 * np.minimum(1, t / 0.02), 0.01, 0.12)
ph_ = tts("Phew.", PIP, 1.15)
fx("phew", norm(bp(ph_, 250, 4500)) + 0.25 * np.pad(norm(bp(noise(0.3), 700, 3000) * np.sin(np.pi * t_(0.3) / 0.3) ** 1.5), (0, max(0, len(ph_) - int(0.3 * SR))))[: len(ph_)], 0.01, 0.08)

# rain, legs, a small person crying
d = GONE - RAIN + 0.1
t = t_(d)
x = bp(noise(d), 700, 5200) * 0.33 + bp(noise(d), 2500, 8000) * 0.12
for i in range(int(d * 34)):
    f = rs.uniform(900, 2600)
    place(x, np.sin(2 * np.pi * (f * t_(0.03) + 9000 * t_(0.03) ** 2)) * np.exp(-t_(0.03) * 130), rs.uniform(0, d - 0.05), rs.uniform(0.05, 0.4))
tt = t + RAIN
env = np.interp(tt, [RAIN, S("rain") - 0.1, S("rain") + 0.1, E("rain"), E("rain") + 0.25, THINK, THINK + 0.6, SAY[0] - 0.05, SAY[1], SAY[3], GONE - 0.1, GONE + 0.06], [1, 1, 0.55, 0.55, 0.85, 0.7, 0.55, 0.1, 0.06, 0.04, 0.025, 0])
fx("rain", x * env, 0.01, 0.02)
g = np.random.default_rng(3)
wet = lambda f: mix(0.3, (step(f), 0, 1.0), (norm(bp(noise(0.22), 700, 5500) * np.minimum(1, t_(0.22) / 0.012) * np.exp(-t_(0.22) * 20)), 0.012, 0.55))
x = np.zeros(int(2.4 * SR))
for who, (a, dt, f, g_) in enumerate(((0.0, 0.3, 170, 1.0), (0.14, 0.36, 240, 0.7), (0.35, 0.27, 205, 0.85), (0.22, 0.42, 150, 0.9))):
    at = a
    while at < 2.05 + 0.05 * who:
        place(x, wet(f * g.uniform(0.94, 1.06)), at, g_ * g.uniform(0.7, 1.0))
        at += dt * g.uniform(0.95, 1.05)
fx("legs", x, 0.004, 0.05)
fx("stop", mix(0.75, (wet(230), 0, 0.8), (wet(210), 0.3, 1.0)))


def tiny(f0s, d, trem=0.03, breath=0.06, rate=8, form=(900, 2100)):
    """the blueberry: a very small round voice"""
    t = t_(d)
    k = t / d
    f = np.interp(k, [a for a, _ in f0s], [b for _, b in f0s]) * (1 + trem * np.sin(2 * np.pi * rate * t))
    ph = 2 * np.pi * np.cumsum(f) / SR
    s = sum(np.sin(h * ph) / h for h in range(1, 9))
    x = np.sin(ph) * 0.8 + bp(s, form[0], form[1]) * 0.9 + breath * bp(noise(d), 1200, 5000)
    return x * np.sin(np.pi * k ** 0.6) ** 0.8


sob = tiny([(0, 560), (0.3, 700), (1, 430)], 0.34, 0.06, 0.12, 11)
hic = tiny([(0, 620), (1, 820)], 0.09, 0, 0.3)
fx("sob", mix(0.95, (sob, 0, 1.0), (hic, 0.42, 0.55), (tiny([(0, 520), (1, 400)], 0.26, 0.07, 0.15, 12), 0.6, 0.6)), 0.02, 0.08)
fx("sob2", mix(0.6, (hic, 0, 0.6), (tiny([(0, 600), (0.3, 660), (1, 410)], 0.4, 0.07, 0.12, 10), 0.15, 0.9)), 0.02, 0.1)
fx("pat", mix(0.45, *[(sfx_thud(0.12, 210) + bp(noise(0.12), 500, 1700) * np.exp(-t_(0.12) * 50) * 0.5, 0.2 * i, 1 - 0.15 * i) for i in range(2)]))
t = t_(0.45)
fx("bbbl", mix(0.8, (norm(bp(noise(0.45), 250, 1800) * (0.15 + 0.85 * np.maximum(0, np.sin(2 * np.pi * 27 * t))) * np.sin(np.pi * t / 0.45) ** 0.6), 0, 0.8), (norm(np.sin(2 * np.pi * np.cumsum(180 + 260 * np.sin(2 * np.pi * 3.2 * t)) / SR)) * np.exp(-t * 4), 0.0, 0.35), (pop(400, 1200, 0.09), 0.46, 0.8)))
fx("tremble", mix(0.5, *[(tock(620 + 120 * (i % 2), 0.05), 0.055 * i, 0.9 * 0.86 ** i) for i in range(8)]))
fx("window", mix(1.0, (glock(note(91), 0.9), 0, 0.5), (glock(note(95), 0.8), 0.13, 0.35)))
t = t_(0.5)
fx("candle", mix(0.6, (norm(bp(noise(0.12), 500, 2600) * np.sin(np.pi * t_(0.12) / 0.12) ** 1.4), 0, 0.8), (norm(bp(noise(0.4), 1800, 4200) * np.exp(-t_(0.4) * 9)), 0.1, 0.12)), 0.01, 0.15)
fx("lean", mix(0.8, (norm(bp(noise(0.45), 500, 2600) * np.sin(np.pi * t_(0.45) / 0.45) ** 2), 0, 0.5), (norm(tiny([(0, 480), (0.4, 560), (1, 380)], 0.5, 0.01, 0.2)), 0.22, 0.7)), 0.03, 0.15)

# Nan's door
fx("door", mix(1.1, (tock(700, 0.1), 0, 0.9), (tock(1200, 0.06), 0.05, 0.6), (creak(0.5, 250, 520), 0.1, 0.55), (norm(wind(0.8, 250, 1300, False)), 0.12, 0.3)))
emma = Syllable("lˈɑː!", "bf_emma", 0.6)  # Nan: "mm-hm-hmmm", an old warm hum on the tune's high note
fx("nan", mix(0.95, (hum(emma, [(0, 60), (1, 62)], 0.16, 800, 0.25), 0, 0.7), (hum(emma, [(0, 62), (1, 64)], 0.16, 800, 0.25), 0.19, 0.8), (hum(emma, [(0, 65), (0.2, 67), (1, 64)], 0.52, 800, 0.35), 0.38, 1.0)), 0.02, 0.08)


def whisper(x):
    """the same mouth, no voice: keep the shape of the sound, swap the voice for air"""
    n, h = 1024, 256
    w = np.hanning(n)
    out = np.zeros(len(x) + n)
    air = rs.standard_normal(len(x) + n)
    for i in range(0, len(x) - n, h):
        X = np.abs(np.fft.rfft(x[i:i + n] * w))
        c = np.fft.irfft(np.log(X + 1e-4))
        c[34:-33] = 0
        out[i:i + n] += np.fft.irfft(np.fft.rfft(air[i:i + n] * w) * np.exp(np.fft.rfft(c).real)) * w
    return norm(hp(out[: len(x)], 350))


inh = bp(noise(0.34), 700, 3600) * np.linspace(0.1, 1, int(0.34 * SR)) ** 1.3
try1 = whisper(np.pad(tts("Aye... ", PIP, 0.75), (0, 2000)))
try2 = whisper(np.pad(tts("Aye luh", PIP, 1.0), (0, 2000)))
fx("breath", mix(1.32, (norm(soft(inh, 0.03, 0.05)), 0.02, 0.6), (try1[: int(0.42 * SR)] * np.linspace(1, 0.3, int(0.42 * SR)), 0.4, 1.0), (soft(try2[: int(0.36 * SR)], 0.02, 0.1), 0.9, 0.55)), 0.01, 0.1)
fx("rustle", mix(0.5, (norm(bp(noise(0.3), 1500, 6500) * np.sin(np.pi * t_(0.3) / 0.3) ** 2), 0, 0.6), (tock(1700, 0.04), 0.2, 0.2)))
cl = lambda d: norm(bp(noise(d), 600, 3600) * np.sin(np.pi * t_(d) / d) ** 2)
fx("tug", mix(0.85, (cl(0.13), 0, 0.7), (cl(0.13), 0.2, 0.8), (norm(tiny([(0, 520), (1, 780)], 0.24, 0.0, 0.08)), 0.38, 0.7)), 0.005, 0.05)
fx("glow", mix(1.5, *[(glock(note(n), 1.0), 0.07 * i, 0.4 - 0.02 * i) for i, n in enumerate((84, 88, 91, 95, 96, 100, 103))], (norm(bp(noise(1.4), 3000, 8000) * np.sin(np.pi * t_(1.4) / 1.4)), 0, 0.12)), 0.02, 0.3)

# the hug and the town
fx("hug", mix(0.9, (cl(0.5), 0, 0.7), (sfx_thud(0.2, 180), 0.03, 0.7), (norm(stretch(0.2, 420, 600)), 0.16, 0.35), (norm(tiny([(0, 500), (0.5, 760), (1, 640)], 0.36, 0.02, 0.08)), 0.36, 0.4)), 0.01, 0.1)
hup = tape(tts("Hup!", "af_jessica", 1.2), 1.4)
throw = lambda f=1.0: norm(np.sin(2 * np.pi * np.cumsum((500 + 1500 * t_(0.3) / 0.3) * f) / SR) * np.sin(np.pi * t_(0.3) / 0.3) ** 2) * 0.5 + norm(bp(noise(0.3), 700, 4000) * np.sin(np.pi * t_(0.3) / 0.3) ** 2) * 0.6
fx("throw", mix(0.7, (norm(hup), 0, 0.8), (throw(), 0.08, 0.8), (ding(2093, 0.3), 0.36, 0.6)))
x = np.zeros(int(0.95 * SR))
for i in range(14):
    a = 0.6 * (i / 14) ** 0.7
    place(x, throw(rs.uniform(0.7, 1.4)), a, 0.5)
    place(x, ding(note(84 + [0, 2, 4, 7, 9, 12][i % 6]), 0.25), min(0.7, a + 0.24), 0.35)
fx("throws", x, 0.01, 0.08)
d = BREATH - COMETS
t = t_(d)
x = norm(bp(noise(d), 500, 4500) * (np.exp(-t * 2.4) + 0.12)) * 0.8
for i in range(60):
    f = rs.uniform(2200, 5200)
    l = rs.uniform(0.15, 0.4)
    place(x, np.sin(2 * np.pi * np.cumsum(f * (1 - 0.5 * t_(l) / l)) / SR) * np.sin(np.pi * t_(l) / l) ** 2, rs.uniform(0, d - 0.42), 0.1)
fx("comets", x, 0.003, 0.012)
cheer = np.zeros(int(1.7 * SR))
for i, (who, k) in enumerate((("bf_emma", 1.0), ("bm_george", 0.95), ("af_jessica", 1.35), ("am_michael", 1.05), ("af_bella", 1.15), ("bf_lily", 1.25), ("am_fenrir", 0.9))):
    place(cheer, tape(tts("jˈeɪːː!" if i % 2 else "wˈeɪːː!", who, 0.65, True), k), 0.02 + 0.045 * i, 0.6)
fx("cheer", room(cheer, 0.5, 0.35, tail=False), 0.01, 0.2)

# the breath, and what it does to people
d = SING - BREATH - 0.09
t = t_(d)
k = t / d
nz = noise(d)
x = sum(bp(nz, 350 + 420 * j, 800 + 800 * j) * np.exp(-((k - j / 4) / 0.3) ** 2) for j in range(5)) * (0.25 + 0.75 * k ** 0.8)
fx("inhale", norm(x) + 0.12 * np.sin(2 * np.pi * np.cumsum(380 + 420 * k) / SR) * k, 0.02, 0.012)
gr = np.zeros(int(1.3 * SR))
for i, (who, k_) in enumerate((("bm_george", 0.92), ("bf_emma", 1.05), ("am_michael", 1.0), ("af_bella", 1.2))):
    place(gr, tape(tts("ˈɜːː!" if i % 2 else "ˈəʊːː!", who, 0.65, True), k_), 0.06 * i, 0.6)
fx("groan", room(gr, 0.4, 0.3, tail=False), 0.02, 0.15)
fx("cracked", mix(0.9, (norm(hp(noise(0.12), 2500) * np.exp(-t_(0.12) * 60)), 0, 0.7), *[(ding(f, 0.4), a, 0.5) for f, a in ((3300, 0.0), (4100, 0.05), (2700, 0.12), (3700, 0.2), (4600, 0.27), (3000, 0.4))]), 0.001, 0.1)
fx("clap", mix(0.4, (norm(bp(noise(0.16), 500, 3600) * np.exp(-t_(0.16) * 55)), 0, 1.0), (sfx_thud(0.16, 230), 0, 0.8), (norm(bp(noise(0.08), 700, 3000) * np.exp(-t_(0.08) * 80)), 0.022, 0.6)), 0.001, 0.05)
fx("gulp", mix(0.4, (pop(520, 190, 0.12), 0, 0.9), (pop(260, 620, 0.09), 0.13, 0.7)))
fx("mm", mix(0.3, (hum(LA[0], [(0, 55), (1, 56)], 0.1), 0, 0.8), (hum(LA[1], [(0, 52), (1, 49)], 0.15), 0.12, 1.0)), 0.005, 0.03)

# the hum of the 10, one long sound cut at the loop, so the end runs straight into the beginning
a, b = 1.25, 3.0
t = t_(a + b)
x = (np.sin(2 * np.pi * 523.25 * t) * 0.5 + np.sin(2 * np.pi * 392 * t) * 0.6 + np.sin(2 * np.pi * 659.3 * t) * 0.3) * (0.75 + 0.25 * np.sin(2 * np.pi * 1.6 * t)) + bp(noise(a + b), 500, 2500) * 0.12
x *= np.minimum(1, t / 0.7) * np.minimum(1, (a + b - t) / 0.4)
i = int(a * SR)
pk = np.abs(x).max()
for nm, y in (("humend", x[:i]), ("humstart", x[i:])):
    y = np.array(y)
    y[0 if nm == "humstart" else -1] = pk  # one hidden sample keeps both halves at the same level
    y[0 if nm == "humstart" else -1] *= 0
    write(nm + ".wav", y)
    print(nm, "peak ratio", round(float(np.abs(y).max() / pk), 3))

fx("howl", tiny([(0, 330), (0.18, 640), (0.7, 610), (1, 380)], 1.0, 0.02, 0.05, 6, (500, 1300)), 0.03, 0.15)  # somebody's dog joins in
for src, dst in (("hatch/giggle", "giggle"),):
    shutil.copy(os.path.join(OUT, "..", src + ".wav"), os.path.join(OUT, dst + ".wav"))


def heard(x, notes, name, octave=0):
    """check the singing by measuring it: pitch heard against pitch wanted, in cents"""
    out = []
    for a, d, f in notes:
        if d < 0.12:
            continue
        ts, fs, es = f0track(x[int((a + 0.08) * SR): int((a + d - 0.02) * SR)], lo=100, hi=700)
        fs = fs[fs > 0]
        out.append(f"{int(1200 * np.log2(np.median(fs) / f)):+d}" if len(fs) else "?")
    print(name, " ".join(out))


import wave as _w


def back(n):
    with _w.open(os.path.join(OUT, n + ".wav")) as f:
        return np.frombuffer(f.readframes(f.getnframes()), np.int16).astype(float).reshape(-1, 2)[:, 0] / 32767


heard(back("sing"), SING_NOTES[:-1] + [(SING_NOTES[-1][0], 0.6, SING_NOTES[-1][2])], "sing: cents from target")
heard(back("shower1"), SHOWER_NOTES[:-1], "shower: cents from target")
print("effects written")
