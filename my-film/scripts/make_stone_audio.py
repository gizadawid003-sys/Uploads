"""Everyone turned to stone, except Pip. He pushes a stone duckling clear of a falling bell for nine years. Pure story, no facts to check."""
import os

_d = os.path.dirname(os.path.abspath(__file__))
for f in ("audiokit.py", "v2voice.py", "v7kit.py", "v8kit.py", "v9kit.py", "v10kit.py"):
    exec(open(os.path.join(_d, f)).read())
PIP = "am_puck"

NAME = "stone"
setup(NAME, 523, bpm=112)
LINES = [
    ("hook", "Everyone turned to stone. Except Pip.", 0.06, 1.04),
    ("bell", "So he rang the big bell.", 0.45, 1.12),
    ("falls", "If it falls, everyone wakes up.", 1.78, 1.13),
    ("duck", "Except the duck.", 0.3, 0.98),
    ("ton", "And the duck weighs a ton.", 0.32, 1.12),
    ("push", "So he pushed. One millimeter a day.", 0.6, 1.02),
    ("knew", "The duck never knew.", 7.85, 0.96),
    ("again", "Then it happened again. And this time, it got Pip.", 0.42, 1.13),
]
vo, META, TOTAL = voice(NAME, before(LINES, tail=5.75), speed=1.1, lead=0.06)
L = {m["id"]: m for m in META}
DUR = TOTAL
music = np.zeros(int(DUR * SR))
S = lambda k: L[k]["start"]
E = lambda k: L[k]["end"]
W = lambda k, i: L[k]["words"][i]["s"]
print(NAME, "total", round(TOTAL, 2), {k: (round(v["start"], 2), round(v["end"], 2)) for k, v in L.items()})
if os.environ.get("VO_ONLY"):
    raise SystemExit

# ---- the same beats as src/stone/timeline.ts ----
word = lambda k, w: next(x["s"] for x in L[k]["words"] if x["w"].lower().startswith(w))
DUR = round(TOTAL * 60) / 60
KNOCK = 0.3
TOWN = word("hook", "except") - 0.14
PIGEON = TOWN + 0.5
ROPE = S("bell") - 0.14
DING = E("bell") + 0.08
CRACK = DING + 1.0
UNDER = S("falls") - 0.14
DUCKS = S("duck") - 0.16
TON = S("ton") - 0.14
PUSH = S("push") - 0.14
TICK = word("push", "millimeter") + 0.05
Y1 = E("push") + 0.1
Y3 = Y1 + 0.75
Y5 = Y3 + 0.75
CAKE = Y5 + 0.85
QUIT = CAKE + 1.1
LAST = QUIT + 1.5
SNAP = LAST + 1.1
BONG = SNAP + 0.42
GO = S("knew") + 0.12
AGAIN = S("again") - 0.14
GOT = word("again", "got") - 0.04
JUMP = E("again") + 0.4
SEE = JUMP + 1.05
SEE2 = SEE + 1.15
HUG = SEE2 + 0.9
LOOP = DUR - 0.65


def soft(x, a=0.004, r=0.02):
    """fade both ends so nothing clicks"""
    x = np.array(x, dtype=np.float64)
    i, j = max(1, int(a * SR)), max(1, int(r * SR))
    x[:i] *= np.linspace(0, 1, i)
    x[-j:] *= np.linspace(1, 0, j)
    return x


def mix(dur, *parts):
    """parts: (sound, at, gain) summed into one buffer"""
    buf = np.zeros(int(dur * SR))
    for x, at, g in parts:
        place(buf, x, at, g)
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


def bell(f=262, d=3.0, slow=1.0):
    """a big bronze bell: the weight sits at 250 to 900 Hz so a phone can play it"""
    t = t_(d)
    x = np.zeros_like(t)
    for m, a, k in ((0.5, 0.18, 0.8), (1, 1.0, 1.1), (1.003, 0.6, 1.1), (1.19, 0.55, 1.4), (1.5, 0.4, 1.7), (2, 0.8, 1.5),
                    (2.006, 0.4, 1.5), (2.52, 0.35, 2.4), (3.01, 0.3, 2.8), (4.1, 0.16, 4.0), (5.4, 0.08, 6.0)):
        x += a * np.sin(2 * np.pi * f * m * t + m) * np.exp(-t * k * slow)
    x += bp(noise(d), 700, 3500) * np.exp(-t * 45) * 1.2
    return soft(x * np.minimum(1, t / 0.003) / 3.2, 0.002, 0.25)


# ---- music ----
# the theme, original, 4 bars of 4 units: (unit, midi, length in units)
THEME = [(0, 72, 1), (1, 76, 1), (2, 79, 2), (4, 81, 1), (5, 79, 1), (6, 76, 2),
         (8, 77, 1), (9, 81, 1), (10, 79, 1), (11, 76, 1), (12, 74, 1), (13, 79, 1), (14, 72, 2.5)]
CH = [(60, 64, 67), (57, 60, 64), (53, 57, 60), (55, 59, 62)]


def melody(at, u, a, b, g=0.4, top=0.0, pz=0.0, ring=1.3):
    """units [a,b) of the theme, played from `at`"""
    for on, n, d in THEME:
        if a <= on < b:
            x = at + (on - a) * u
            place(music, glock(note(n), max(ring, d * u + 0.4)), x, g)
            if top:
                place(music, glock(note(n + 12), 1.0), x + 0.012, top)
            if pz:
                place(music, pizz(note(n - 12), 0.45), x, pz)


def chords(at, u, a, b, st=0.0, low=0.0, bright=1800):
    for k in range(a // 4, (b + 3) // 4):
        x = at + (k * 4 - a) * u
        ch = CH[k]
        if st:
            place(music, soft(strings([note(n) for n in ch], 4 * u + 0.5, bright), 0.05, 0.1), max(0, x - 0.1), st)
        if low:
            place(music, bass(note(ch[0] - 12), 4 * u), max(0, x), low)
            place(music, ep([note(n) for n in ch], 4 * u), max(0, x), low * 0.7)


def held(n, d, br=1500, a=0.15, r=0.15):
    return soft(strings([note(n)], d, br), a, r)


# 0 to DING: dry mallets and pizzicato on stone, a tick like time passing, lots of air
def stone_tick(at, i, g=0.5):
    place(music, tock(1750 if i % 2 else 1350, 0.06), at, g)


def opening():
    for i, at in enumerate(np.arange(0.0, DING - 0.05, 0.5)):
        stone_tick(at, i, 0.3)
    for at, n, g in ((0.05, 64, 1), (0.42, 71, 0.7), (0.8, 69, 0.8), (1.55, 62, 1), (1.8, 65, 0.7), (2.3, 64, 0.8), (2.8, 67, 0.8),
                     (3.05, 71, 0.8), (3.3, 69, 0.8), (3.55, 74, 0.9), (3.8, 76, 1.0)):
        place(music, marimba(note(n), 0.4), at, 0.45 * g)
        place(music, pizz(note(n - 12), 0.35), at, 0.35 * g)
    place(music, held(76, DING - TOWN, 1200, 0.5, 0.2), TOWN, 0.12)


cut(DING, opening)


# DING: the bell, two notes of the theme in full colour, then cut dead
def ding_():
    place(music, bell(392, 0.5, 1.5), DING, 0.8)
    for j, n in enumerate((72, 76)):
        x = DING + j * 0.15
        place(music, glock(note(n), 0.8), x, 0.5)
        place(music, glock(note(n + 12), 0.8), x, 0.2)
        place(music, pizz(note(n - 12), 0.4), x, 0.5)
    place(music, soft(strings([note(n) for n in (60, 64, 67, 72)], 0.5, 3600) * 1.0, 0.03, 0.02), DING, 1.6)


cut(DING + 0.36, ding_)


# CRACK to TON: a held uneasy note, a small lift on "everyone wakes up", a stop on "Except the duck"
def uneasy():
    place(music, held(58, UNDER + 0.2 - CRACK, 1600), CRACK + 0.08, 0.7)
    place(music, held(59, S("duck") - UNDER + 0.1, 1400), UNDER, 0.55)
    for i, at in enumerate(np.arange(CRACK + 0.35, S("duck") - 0.1, 0.5)):
        stone_tick(at, i, 0.15)
    w = word("falls", "everyone")
    for j, n in enumerate((67, 72, 74, 76)):
        place(music, glock(note(n), 0.9), w + j * 0.2, 0.3)
        place(music, pizz(note(n - 12), 0.35), w + j * 0.2, 0.3)
    place(music, held(72, S("duck") - w, 2400, 0.4, 0.05), w, 0.35)


cut(S("duck") - 0.02, uneasy)
place(music, pizz(note(52), 0.5), E("duck") + 0.03, 0.55)
place(music, marimba(note(64), 0.4), E("duck") + 0.03, 0.3)
place(music, held(55, TON - E("duck") - 0.02, 1300, 0.1, 0.08), E("duck") + 0.02, 0.2)


# TON to Y1: comic effort, short grunting low plucks, a sparkle at TICK
def effort():
    for k, at in enumerate(np.arange(TON, TICK - 0.12, 0.24)):
        n = (50, 50, 51, 50, 53, 52, 51, 55)[k % 8]
        place(music, pizz(note(n), 0.3), at, 0.7)
        place(music, pizz(note(n + 12), 0.2), at, 0.3)
        if k % 2:
            stone_tick(at + 0.12, k, 0.2)
    for j, n in enumerate((84, 88, 91, 96, 100)):
        place(music, glock(note(n), 1.1), TICK + j * 0.055, 0.34)
    place(music, soft(strings([note(n) for n in (64, 67, 72)], Y1 - TICK - 0.1, 2400), 0.2, 0.2), TICK + 0.1, 0.4)


cut(Y1, effort, 0.04)

# Y1 to SNAP: the theme on a lonely music box, a layer a season, then he leaves, then he comes back
U = (QUIT - Y1) / 10.0


def seasons():
    melody(Y1, U, 0, 10, 0.42)
    chords(Y1, U, 0, 8, st=0.3, bright=1300)
    for i, at in enumerate(np.arange(Y3, QUIT - 0.05, U)):  # autumn: plucks
        place(music, pizz(note((48, 55, 52, 55)[i % 4] + 12), 0.3), at + U / 2, 0.3)
    for at, ch in ((Y5, CH[1]), (CAKE, CH[2])):  # snow: warmth
        place(music, ep([note(n) for n in ch], 1.2), at, 0.4)
        place(music, bass(note(ch[0] - 12), 1.0), at, 0.45)
    for on, n, d in THEME:  # the cake: a high second box
        x = Y1 + on * U
        if CAKE - 0.1 <= x < QUIT - 0.05:
            place(music, glock(note(n + 12), 1.0), x + 0.012, 0.2)
    place(music, soft(strings([note(n) for n in (65, 69, 72)], QUIT - CAKE + 0.2, 2800), 0.3, 0.1), CAKE, 0.45)


cut(QUIT, seasons, 0.12)
BACK = QUIT + 0.93


def leaving():
    place(music, glock(note(76), 1.5), QUIT + 0.02, 0.35)
    place(music, held(64, 0.65, 1200, 0.1, 0.1), QUIT, 0.2)


cut(QUIT + 0.6, leaving, 0.06)


def returning():
    u = (LAST - BACK) / 4.0
    melody(BACK, u, 8, 12, 0.45, top=0.14, pz=0.25)
    chords(BACK, u, 8, 12, st=0.6, low=0.4, bright=2400)
    d = SNAP - LAST
    for j, n in enumerate((74, 76, 77, 79, 81, 83)):  # the climb; the last bar is held back
        x = LAST + j * d / 6
        place(music, glock(note(n), 1.3), x, 0.36 + 0.03 * j)
        place(music, glock(note(n + 12), 1.0), x + 0.012, 0.15 + 0.02 * j)
        place(music, pizz(note(n - 12), 0.35), x, 0.35)
    place(music, soft(strings([note(n) for n in (55, 62, 67, 71, 74)], d + 0.1, 3400) * np.linspace(0.35, 1, int((d + 0.1) * SR)), 0.02, 0.02), LAST, 1.2)
    place(music, bass(note(43), d), LAST, 0.5)


cut(SNAP, returning, 0.02)


# BONG to AGAIN: the bell, then the whole theme with everything
def glory():
    place(music, bell(262, 3.0, 0.55), BONG, 1.5)
    place(music, bell(523, 2.4, 0.9), BONG + 0.01, 0.4)
    place(music, crash(1.8), BONG, 0.12)
    u = (AGAIN - BONG - 0.05) / 16.0
    melody(BONG, u, 0, 16, 0.6, top=0.3, pz=0.4, ring=1.4)
    for on, n, d in THEME:
        place(music, soft(strings([note(n), note(n - 12)], d * u + 0.3, 3600), 0.03, 0.1), BONG + on * u, 0.7)
    chords(BONG, u, 0, 16, st=1.0, low=0.55, bright=3000)
    for i in range(16):
        x = BONG + i * u
        if i % 2 == 0:
            place(music, kick(), x, 0.45)
            place(music, tom(180, 0.4), x, 0.25)
        if i % 4 == 2:
            place(music, clap(), x, 0.3)
        place(music, hat(), x + u / 2, 0.3)
        if i % 2 == 0:
            place(music, bells(), x, 0.35)


cut(AGAIN + 0.1, glory, 0.2)


# AGAIN to JUMP: the grey swallows the theme: pitch and brightness sag, dead at GOT
def sag():
    d = GOT - AGAIN
    u = d / 9.0
    for on, n, ln in THEME:
        if on >= 9:
            break
        k = on / 9.0
        t = t_(u * ln + 0.3)
        f = note(n) * 2 ** (-(2.5 * k + 1.2 * t / t[-1] * k) / 12)
        ph = 2 * np.pi * np.cumsum(f) / SR
        x = np.sin(ph) + (1 - k) * (0.45 * np.sin(2 * ph) + 0.25 * np.sin(3 * ph))
        place(music, soft(x * np.exp(-t * 3), 0.005, 0.05), AGAIN + on * u, 0.45 * (1 - 0.3 * k))
        place(music, tock(1500 - 800 * k, 0.07), AGAIN + on * u + u / 2, 0.2 + 0.3 * k)
    n = int(d * SR)
    t = t_(d)[:n]
    ph = 2 * np.pi * np.cumsum(note(60) * 2 ** (-4 * (t / d) / 12)) / SR
    place(music, soft(lp(np.sin(ph) + 0.6 * np.sin(2 * ph) + 0.4 * np.sin(3 * ph), 900), 0.2, 0.01), AGAIN, 0.22)


cut(GOT, sag, 0.006)

# JUMP to SEE: the bell's tail heard from inside a dream, waking up
d = SEE - JUMP + 0.1
tail = bell(262, d + 1.0, 0.5)[int(0.35 * SR):][:int(d * SR)]
k = np.linspace(0, 1, len(tail))
wake = lp(tail, 450) * (1 - k) + tail * k
wake *= (0.35 + 0.65 * k) * (1 + 0.25 * np.sin(2 * np.pi * 4 * t_(d)[:len(tail)]) * (1 - k))
place(music, soft(wake, 0.3, 0.2), JUMP, 0.8)

# SEE to HUG: almost nothing, one slow music-box line
for j, n in enumerate((72, 76, 79, 81)):
    place(music, glock(note(n), 1.6), SEE + 0.08 + j * 0.34 + (0.25 if j else 0), 0.3)
place(music, held(60, HUG - SEE + 0.1, 900, 0.4, 0.2), SEE, 0.1)


# HUG to LOOP: the last phrase, warm and complete
def home():
    u = (LOOP - HUG) / 4.6
    melody(HUG, u, 12, 16, 0.45, top=0.12, pz=0.25, ring=1.6)
    place(music, soft(strings([note(n) for n in (55, 59, 62)], 2 * u + 0.15, 2600), 0.08, 0.1), HUG, 0.9)
    place(music, soft(strings([note(n) for n in (60, 64, 67, 72)], LOOP - HUG - 2 * u + 0.3, 2600), 0.05, 0.2), HUG + 2 * u, 0.9)
    place(music, bass(note(43), 2 * u), HUG, 0.4)
    place(music, bass(note(48), 2 * u), HUG + 2 * u, 0.45)


cut(LOOP + 0.12, home, 0.1)

# LOOP to the end: the dry opening again
for i, at in enumerate((LOOP + 0.2, LOOP + 0.45, DUR - 0.14)):
    stone_tick(at, i + 1, 0.3)
place(music, marimba(note(64), 0.4), LOOP + 0.3, 0.45)
place(music, pizz(note(52), 0.35), LOOP + 0.3, 0.35)
place(music, marimba(note(71), 0.35), LOOP + 0.6, 0.3)

music = music[:int(DUR * SR)]
duck_under(vo, depth=0.45)

# set each section's loudness (dB RMS as written), so the quiet ones still carry on a phone
# and the bell is the biggest thing in the film. finish() lifts small signals by about 7.8 dB
music /= np.max(np.abs(music))
LEVELS = [(0, -24), (DING, -18), (CRACK, -25), (TON, -23), (Y1, -22), (CAKE, -19), (QUIT, -20), (BACK, -18), (SNAP, None),
          (BONG, "peak"), (GO, -14), (AGAIN, -21), (JUMP, -23), (SEE, -27), (HUG, -19), (LOOP, -25), (DUR, None)]
gains = np.ones_like(music)
for (a, lv), (b, _) in zip(LEVELS, LEVELS[1:]):
    i, j = int(a * SR), int(b * SR)
    seg = music[i:j]
    if lv is None:
        continue
    if lv == "peak":
        gains[i:j] = 1.0 / np.max(np.abs(seg))
    else:
        gains[i:j] = 10 ** ((lv - 7.8) / 20) / np.sqrt(np.mean(seg ** 2))
r = int(0.012 * SR)
gains = np.convolve(np.pad(gains, r, mode="edge"), np.ones(r) / r, mode="same")[r:-r]
music *= gains
over = np.abs(music) > 0.7
music[over] = np.sign(music[over]) * (0.7 + 0.3 * np.tanh((np.abs(music[over]) - 0.7) / 0.3))
music[:int(0.004 * SR)] *= np.linspace(0, 1, int(0.004 * SR))
finish(fade_at=DUR - 0.08)


# ---- effects ----
def fx(name, x, a=0.003, r=0.025):
    write(f"{name}.wav", soft(x, a, r))


def stone_hit(f=520, d=0.3):
    t = t_(d)
    x = sum(np.sin(2 * np.pi * f * m * t) * np.exp(-t * k) * a for m, k, a in ((1, 38, 1), (1.83, 55, 0.6), (2.9, 80, 0.4), (0.52, 30, 0.5)))
    return x + bp(noise(d), 700, 4500) * np.exp(-t * 90) * 1.2


def scrape(d=0.3, lo=220, hi=2600, grit=34):
    t = t_(d)
    am = 0.55 + 0.45 * np.sin(2 * np.pi * grit * t + 3 * np.sin(2 * np.pi * 7 * t))
    x = bp(noise(d), lo, hi) * am + bp(noise(d), 250, 600) * 0.9
    return x * np.sin(np.pi * np.minimum(1, t / d)) ** 0.6


def cloth(d=0.4):
    t = t_(d)
    return bp(noise(d), 700, 5000) * np.sin(np.pi * t / d) ** 2 * (0.6 + 0.4 * np.sin(2 * np.pi * 13 * t))


def crumble(d=1.0, rise=True):
    """stone creeping over things: thickening crackle and grind"""
    x = scrape(d, 300, 2000, 19) * 0.5 * np.linspace(0.2, 1, int(d * SR))
    for i in range(int(d * 55)):
        at = d * rs.uniform(0, 1) ** (0.6 if rise else 1.6)
        place(x, stone_hit(rs.uniform(600, 2200), 0.06), min(at, d - 0.07), rs.uniform(0.1, 0.45))
    return x


def quack(old=False, d=0.19):
    """nasal and rounded: bright for the young duck, cracked and breathy for the old one"""
    if old:
        d = 0.42
    t = t_(d)
    k = t / d
    f = (250 if old else 520) * (1 + 0.22 * np.sin(np.pi * np.minimum(1, k * 1.5))) * (1 - 0.22 * k)
    if old:
        f = f * (1 + 0.05 * np.sin(2 * np.pi * 9 * t) + 0.02 * np.sin(2 * np.pi * 23 * t))
    ph = 2 * np.pi * np.cumsum(f) / SR
    src = sum(np.sin(h * ph) / h ** 0.6 for h in range(1, 12))
    x = bp(src, 800, 1500) * 1.2 + bp(src, 2000, 2900) * 0.6 + bp(src, 350, 700) * 0.4
    if old:
        x = x * (0.35 + 0.65 * (np.sin(2 * np.pi * 27 * t) > -0.35)) + bp(noise(d), 1000, 3800) * 0.55
    env = np.minimum(1, t / 0.018) * np.minimum(1, (d - t) / (d * 0.45))
    return x * env


def chirp(f=3000, d=0.09):
    t = t_(d)
    return np.sin(2 * np.pi * np.cumsum(f + 1400 * np.sin(np.pi * t / d)) / SR) * np.sin(np.pi * t / d) ** 2


def birds(d=1.4, n=16):
    x = np.zeros(int(d * SR))
    for i in range(n):
        place(x, chirp(rs.uniform(2200, 3800), rs.uniform(0.05, 0.11)), rs.uniform(0, d - 0.12), rs.uniform(0.3, 0.8))
    return x


def murmur(d=1.4):
    t = t_(d)
    x = np.zeros_like(t)
    for i in range(14):
        f = rs.uniform(130, 330) * (1 + 0.12 * np.sin(2 * np.pi * rs.uniform(1.5, 4) * t + rs.uniform(0, 6)))
        ph = 2 * np.pi * np.cumsum(f) / SR
        v = sum(np.sin(h * ph) / h for h in range(1, 10))
        x += bp(v, *((300, 800) if i % 2 else (700, 1800))) * np.maximum(0, np.sin(2 * np.pi * rs.uniform(2, 4.5) * t + rs.uniform(0, 6)))
    return x * np.minimum(1, t / 0.2) * np.minimum(1, (d - t) / 0.4)


def voiced(text, who=PIP, speed=1.1):
    x = say(text, who, speed)
    idx = np.where(np.abs(x) > np.abs(x).max() * 0.02)[0]
    return x[max(0, idx[0] - 200): idx[-1] + 600]


fx("knock", mix(0.75, *[(stone_hit(430 - 25 * i, 0.3), 0.2 * i, 1.0 - 0.08 * i) for i in range(3)]))
t = t_(0.3)
whistle = np.sin(2 * np.pi * np.cumsum(2100 - 1400 * (t / 0.3) ** 1.3) / SR) * np.minimum(1, t / 0.04) * 0.45
fx("pigeon", mix(0.85, (soft(whistle), 0, 1.0), (stone_hit(300, 0.4), 0.3, 1.0), (sfx_thud(0.4, 180), 0.3, 1.2), (crumble(0.25, False), 0.34, 0.4)))
fx("rope", mix(1.0, (creak(0.45, 220, 420), 0, 1.0), (creak(0.4, 420, 260), 0.45, 0.8)), 0.01, 0.05)
fx("hnngh", voiced("Hnngh!", PIP, 1.0))
fx("ringmid", bell(392, 1.0, 2.2), 0.002, 0.2)
fx("rush", mix(0.95, (wind(0.4, 400, 3600, False), 0, 1.0), (sfx_riser(0.4, 300, 1800), 0, 0.5),
               (soft(wind(0.35, 500, 3000, True), 0.01, 0.008), 0.45, 1.3), (pop(1400, 250, 0.12), 0.8, 0.7)))
hi = voiced("Hi there.", "bf_emma", 1.0)
fx("hicut", hi[:int(0.24 * SR)], 0.004, 0.012)
fx("crack", mix(0.9, (hp(noise(0.3), 700) * np.exp(-t_(0.3) * 35), 0, 1.6), (tock(900, 0.2), 0.0, 1.0), (tock(1400, 0.1), 0.07, 0.8),
                (sfx_thud(0.4, 200), 0.1, 1.0), (bell(233, 0.7, 7.0), 0.16, 1.2), (creak(0.3, 500, 250), 0.3, 0.6)))
fx("hang", creak(1.5, 160, 260) + 0.4 * creak(1.5, 330, 420), 0.1, 0.2)
slip = scrape(0.28, 500, 3800, 60)
fx("slip", mix(1.15, (voiced("Nnngh!", PIP, 0.95), 0, 0.9), (creak(0.4, 300, 650), 0.3, 0.5), (slip, 0.72, 0.8), (stone_hit(340, 0.3), 0.98, 1.0)))
fx("tinyscrape", scrape(0.16, 900, 4200, 80), 0.015, 0.04)
fx("sparkle", mix(1.3, *[(glock(note(n), 0.9), i * 0.06, 0.5) for i, n in enumerate((91, 96, 100, 103))]))
fx("tally", mix(0.3, (scrape(0.2, 1500, 6500, 95), 0, 1.0), (tock(2400, 0.04), 0.0, 0.3)))
fx("push", mix(0.42, (scrape(0.38, 240, 2400, 31), 0, 1.0), (stone_hit(260, 0.2), 0.28, 0.5)), 0.02, 0.05)
rain = bp(noise(0.95), 900, 6500) * 0.4
for i in range(70):
    place(rain, tock(rs.uniform(1800, 3800), 0.025), rs.uniform(0, 0.9), rs.uniform(0.1, 0.5))
fx("rain", rain, 0.12, 0.2)
leaves = wind(0.95, 300, 1400, False) * (0.6 + 0.4 * np.sin(2 * np.pi * 2.2 * t_(0.95)))
for i in range(28):
    place(leaves, bp(noise(0.04), 2000, 7000) * np.exp(-t_(0.04) * 90), rs.uniform(0.05, 0.85), rs.uniform(0.4, 1.3))
fx("leaves", leaves, 0.12, 0.2)
t = t_(1.0)
fx("snow", (bp(noise(1.0), 500, 2200) * 0.7 + lp(noise(1.0), 700) * 0.5) * np.sin(np.pi * t) ** 0.8 + mix(1.0, (glock(note(100), 0.6), 0.25, 0.08)), 0.15, 0.2)
fx("scarf", mix(0.55, (cloth(0.35), 0, 1.0), (cloth(0.25), 0.28, 0.6)))
cr = mix(1.25, (bp(noise(0.14), 1500, 7000) * np.linspace(1, 0.3, int(0.14 * SR)), 0.0, 1.0), (soft(fire(0.7, 0.2), 0.05, 0.2), 0.12, 0.35))
for i in range(9):
    place(cr, soft(np.sin(2 * np.pi * 4300 * t_(0.035)), 0.008, 0.012), 0.3 + 0.28 * (i // 3) + 0.05 * (i % 3), 0.22)
fx("cake", cr)
steps = [(sfx_thud(0.14, 230) + bp(noise(0.14), 500, 2000) * np.exp(-t_(0.14) * 50) * 0.5, i) for i in range(4)]
fx("huff", mix(0.4, (bp(noise(0.28), 500, 2400) * np.sin(np.pi * t_(0.28) / 0.28) ** 1.2, 0, 1.0), (voiced("Hmph.", PIP, 1.0), 0, 0.5)))
fx("away", mix(0.75, *[(s, 0.17 * i, 1.0 - 0.22 * i) for s, i in steps]))
fx("comeback", mix(0.75, *[(s, 0.17 * i, 0.35 + 0.2 * i) for s, i in steps]))
fx("birds", birds(1.2, 9), 0.01, 0.1)
fx("snap", mix(0.7, (hp(noise(0.25), 1100) * np.exp(-t_(0.25) * 50), 0, 1.6), (tock(1600, 0.12), 0, 0.9), (creak(0.22, 480, 240), 0.06, 0.7),
               (soft(np.sin(2 * np.pi * np.cumsum(1100 - 700 * (t_(0.3) / 0.3) ** 1.6) / SR), 0.05, 0.02), 0.12, 0.2), (wind(0.3, 300, 1800, True), 0.12, 0.6)))
fx("bong", mix(3.0, (bell(262, 3.0, 0.7), 0, 1.0), (bell(393, 2.2, 1.2), 0.004, 0.5), (sfx_thud(0.5, 210), 0, 0.8), (crash(1.0), 0, 0.15)), 0.002, 0.3)
t = t_(1.2)
fx("whooshout", bp(noise(1.2), 300, 3200) * np.minimum(1, t / 0.15) * np.exp(-t * 2.2), 0.02, 0.2)
town = mix(1.8, (birds(1.6, 22), 0.05, 0.7), (murmur(1.6), 0.15, 0.35), (voiced("Hooray!", "bf_emma", 1.1), 0.45, 0.35), (voiced("Oh!", "bm_george", 1.0), 0.25, 0.4))
fx("town", town, 0.02, 0.3)
flap = [(cloth(0.07), 0.065 * i, 0.8) for i in range(6)]
fx("shake", mix(0.45, *flap))
fx("quacks", mix(0.55, (quack(), 0, 1.0), (quack(), 0.27, 0.9)))
pat = lambda: bp(noise(0.06), 400, 2400) * np.exp(-t_(0.06) * 60) + stone_hit(700, 0.06) * 0.15
fx("waddle", mix(1.1, *[(pat(), 0.13 * i, (1.0 if i % 2 else 0.75) * (1 - 0.07 * i)) for i in range(8)]))
fx("crowd", murmur(1.5), 0.05, 0.3)
fx("creep", crumble(1.6), 0.05, 0.1)
fx("freeze", mix(0.55, (crumble(0.3), 0, 1.0), (stone_hit(330, 0.3), 0.24, 1.3)), 0.004, 0.05)
t = t_(0.3)
fx("worried", mix(0.4, (quack(False, 0.2) * 0.8, 0.0, 1.0), (soft(np.sin(2 * np.pi * np.cumsum(560 + 320 * t / 0.3) / SR), 0.05, 0.08), 0.12, 0.12)))
fray = creak(0.7, 380, 560) * 0.8
for i in range(9):
    place(fray, tock(rs.uniform(1800, 2800), 0.03), rs.uniform(0.05, 0.62), rs.uniform(0.3, 0.8))
fx("fray", fray, 0.02, 0.06)
g = voiced("Huh!", PIP, 1.15)
fx("gasp", mix(0.7, (soft(bp(noise(0.3), 900, 4000) * np.linspace(0.15, 1, int(0.3 * SR)), 0.03, 0.04), 0, 0.9), (g, 0.25, 0.45)))
puff = lambda d: bp(noise(d), 600, 2800) * np.sin(np.pi * t_(d) / d) ** 1.5
fx("pant", mix(1.05, (puff(0.26), 0.0, 0.8), (puff(0.3), 0.36, 0.55), (puff(0.34), 0.72, 0.45)))
fx("cane", mix(0.55, (stone_hit(820, 0.16), 0, 1.0), (tock(1100, 0.08), 0.0, 0.6), (stone_hit(820, 0.16), 0.3, 0.6)))
fx("oldquack", quack(True), 0.015, 0.08)
t = t_(0.22)
squeak = np.sin(2 * np.pi * np.cumsum(720 + 340 * np.sin(np.pi * t / 0.22)) / SR) * np.sin(np.pi * t / 0.22) ** 1.5
fx("hug", mix(0.8, (cloth(0.5), 0, 0.8), (squeak, 0.34, 0.4)))
fx("hi", mix(0.45, (hi[:int(0.2 * SR)], 0, 1.0), (stone_hit(420, 0.2), 0.185, 0.9)), 0.004, 0.02)
print("effects written")

# the giant bell and the crowd step back when the voice returns (about 1.3 s after the bell lands)
import wave as _w
for _n, _at in (("bong", BONG), ("town", BONG + 0.15), ("whooshout", BONG + 0.03)):
    _p = os.path.join(OUT, _n + ".wav")
    with _w.open(_p) as _f:
        _par, _x = _f.getparams(), np.frombuffer(_f.readframes(_f.getnframes()), np.int16).astype(float)
    _x = _x.reshape(-1, _par.nchannels)
    _k = S("knew") - 0.12 - _at
    _tt = np.arange(len(_x)) / _par.framerate
    _x = _x * (1 - 0.72 * np.clip((_tt - _k) / 0.22, 0, 1))[:, None]
    with _w.open(_p, "wb") as _f:
        _f.setparams(_par)
        _f.writeframes(np.clip(_x, -32768, 32767).astype(np.int16).tobytes())

