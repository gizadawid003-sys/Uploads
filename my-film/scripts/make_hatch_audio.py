"""The Moon hatches and thinks Pip is its mom. Pure story, no facts to check."""
import os

_d = os.path.dirname(os.path.abspath(__file__))
for f in ("audiokit.py", "v2voice.py", "v7kit.py", "v8kit.py", "v9kit.py", "v10kit.py"):
    exec(open(os.path.join(_d, f)).read())
PIP = "am_puck"

NAME = "hatch"
setup(NAME, 419, bpm=84)
LINES = [
    ("hook", "The Moon just hatched. And it thinks Pip's its mom.", 0.06, 1.05),
    ("run", "So he ran home.", 0.3, 1.1),
    ("lock", "And locked the door.", 0.85, 1.08),
    ("tell", "He told it he's not its mom.", 1.55, 1.06),
    ("bad", "Bad idea.", 0.85, 0.95),
    ("hour", "It was only an hour old.", 3.5, 0.92),
    ("month", "Now once a month, it wakes up.", 9.6, 0.96),
    ("check", "Just to check on him.", 0.3, 0.92),
]
vo, META, TOTAL = voice(NAME, before(LINES, tail=2.3), speed=1.1, lead=0.06)
L = {m["id"]: m for m in META}
DUR = TOTAL
music = np.zeros(int(DUR * SR))
S = lambda k: L[k]["start"]
E = lambda k: L[k]["end"]
W = lambda k, i: L[k]["words"][i]["s"]
print(NAME, "total", round(TOTAL, 2), {k: (round(v["start"], 2), round(v["end"], 2)) for k, v in L.items()})
if os.environ.get("VO_ONLY"):
    raise SystemExit

# ---- the same beats as src/hatch/timeline.ts ----
word = lambda k, w: next(x["s"] for x in L[k]["words"] if x["w"].lower().startswith(w))
BLINK = 0.5
POP = word("hook", "and") - 0.12
RUN = S("run") - 0.14
PAW = RUN + 0.72
LOCK = S("lock") - 0.18
BOLT = LOCK + 0.38
ROOF = E("lock") + 0.16
TELL = S("tell") - 0.16
WOB = E("tell") + 0.02
TEAR = E("bad") - 0.12
SPLASH = TEAR + 0.5
SURF = SPLASH + 0.62
HOUR = S("hour") - 0.3
NEAR = E("hour") + 0.3
OFF = NEAR + 0.75
LAY = OFF + 0.85
CALM = LAY + 0.55
CURL = CALM + 1.05
CLOSE = CURL + 1.25
COLD = CLOSE + 0.95
GIFT = COLD + 1.1
PAT = GIFT + 0.95
MONTH = S("month") - 0.22
OPEN = word("month", "wakes") - 0.05
CHECK = S("check") - 0.12

# ---- music ----
# the lullaby, original: 4 bars of 4 units. (unit, midi, length in units)
THEME = [(0, 76, 1.5), (1.5, 79, 0.5), (2, 84, 2), (4, 83, 1), (5, 81, 1), (6, 79, 2),
         (8, 77, 1), (9, 81, 1), (10, 86, 2), (12, 84, 1), (13, 83, 1), (14, 84, 2)]
CHORDS = [(60, 64, 67), (55, 59, 64), (53, 57, 62), (55, 62, 65), (60, 64, 67)]  # bar 1, 2, 3, pickup-to-home, home
UNIT = 0.1875


def lull(at, u, bars=(0, 4), g=0.3, st=0.0, low=0.0, top=0.0, hum=0.0, bright=2200, ring=1.5):
    """play bars [a,b) of the theme from `at`: glock, with optional strings, warm bass, high glock and a hummed line"""
    a, b = bars
    for on, n, d in THEME:
        if a * 4 <= on < b * 4:
            x = at + (on - a * 4) * u
            place(music, glock(note(n), max(ring, d * u + 0.5)), x, g)
            if top:
                place(music, glock(note(n + 12), 1.0), x + 0.012, top)
            if hum:
                place(music, strings([note(n - 12)], d * u + 0.45, 2600), x - 0.1, hum)
    for k in range(a, b):
        x = at + (k - a) * 4 * u
        parts = [(x, 4 * u, CHORDS[k])] if k < 3 else [(x, 2 * u, CHORDS[3]), (x + 2 * u, 2 * u + 0.5, CHORDS[4])]
        for y, d, ch in parts:
            if st:
                place(music, strings([note(n) for n in ch], d + 0.55, bright), max(0, y - 0.18), st)
            if low:
                place(music, bass(note(ch[0] - 12), d + 0.2), y, low)
                place(music, ep([note(n) for n in ch], d + 0.2), y, low * 0.6)


def soft(x, a=0.02, r=0.05):
    """fade both ends so nothing clicks"""
    x = np.array(x, dtype=np.float64)
    i, j = max(1, int(a * SR)), max(1, int(r * SR))
    x[:i] *= np.linspace(0, 1, i)
    x[-j:] *= np.linspace(1, 0, j)
    return x


def hush(a, b, ramp=0.012):
    """true silence in the music between a and b"""
    i0, i1, r = int(a * SR), int(b * SR), int(ramp * SR)
    music[i0 - r:i0] *= np.linspace(1, 0, r)
    music[i0:i1] = 0
    music[i1:i1 + r] *= np.linspace(0, 1, r)


def cut(a, fn, ramp=0.06):
    """run fn(), then stop whatever it added dead at time a (tails included)"""
    global music
    keep = music
    music = np.zeros_like(keep)
    fn()
    i, r = int(a * SR), int(ramp * SR)
    music[i - r:i] *= np.linspace(1, 0, r)
    music[i:] = 0
    music += keep


# 0 to POP: hushed wonder, one high note on the blink, then the swell
def opening():
    place(music, soft(strings([note(n) for n in (48, 55, 64)], POP + 0.3, 900), 0.15, 0.1), 0.0, 0.22)
    place(music, glock(note(96), 1.4), BLINK, 0.16)
    d = POP - 0.55
    place(music, soft(strings([note(n) for n in (55, 62, 67, 71)], d, 3200) * np.linspace(0, 1, int(d * SR)) ** 1.6, 0.02, 0.03), 0.55, 1.1)
    place(music, soft(sfx_riser(d, 300, 1568), 0.02, 0.01), 0.55, 0.55)


cut(POP, opening, 0.03)


# POP: the theme, once, huge
def arrive():
    lull(POP, UNIT, (0, 2), g=0.5, st=0.8, low=0.45, top=0.22, hum=0.45, bright=3400)
    place(music, crash(1.4), POP, 0.1)
    place(music, tom(180, 0.6), POP, 0.45)


cut(RUN, arrive)


# RUN to BOLT: a comic chase, bouncy on top, the giant stepping underneath
def run():
    step, k, at = 0.134, 0, RUN
    line = (76, 79, 83, 79, 77, 81, 84, 81, 78, 81, 85, 81, 79, 83, 86, 89)
    while at < BOLT - 0.02:
        place(music, pizz(note(line[k % 16]), 0.25), at, 0.34)
        if k % 2 == 0:
            place(music, pizz(note((48, 55, 50, 57)[(k // 2) % 4]), 0.25), at, 0.5)
            place(music, soft(bp(noise(0.08), 1500, 6000) * np.exp(-t_(0.08) * 50), 0.002, 0.01), at + step, 0.18)
        if k % 4 == 0:
            place(music, marimba(note(line[k % 16] + 12), 0.3), at, 0.2)
        at += step
        k += 1
    for j, at in enumerate(np.arange(RUN + 0.18, BOLT - 0.1, 0.536)):
        place(music, soft(sax(note((55, 54, 53, 52)[j % 4]), 0.34, 0), 0.02, 0.1), at, 0.55)
        place(music, soft(sax(note((43, 42, 41, 40)[j % 4] + 12), 0.34, 0), 0.02, 0.1), at, 0.3)


cut(BOLT, run, 0.008)


# ROOF: the surprise, a held breath of a chord
def roof():
    place(music, sfx_stinger((220, 262, 311), 1.2), ROOF, 0.4)
    place(music, soft(strings([note(n) for n in (57, 60, 63, 66)], TELL - ROOF, 1500), 0.02, 0.2), ROOF, 0.55)
    place(music, glock(note(90), 1.0), ROOF + 0.5, 0.12)


cut(TELL, roof)


# TELL: small and fussy
def fussy():
    line = (72, 0, 74, 72, 76, 0, 75, 0, 72, 74, 76, 77, 79, 0, 67, 0)
    for k, at in enumerate(np.arange(TELL, WOB - 0.05, 0.156)):
        if line[k % 16]:
            place(music, pizz(note(line[k % 16]), 0.22), at, 0.4)
        if k % 4 == 0:
            place(music, pizz(note((60, 55)[(k // 4) % 2]), 0.25), at, 0.3)


cut(WOB, fussy, 0.02)
# WOB: one note, wobbling wider and wider
d = TEAR - WOB
tw = t_(d)
kk = tw / d
ph = 2 * np.pi * np.cumsum(note(76) * (1 + (0.006 + 0.03 * kk) * np.sin(2 * np.pi * np.cumsum(4.5 + 4 * kk) / SR))) / SR
place(music, soft((np.sin(ph) + 0.3 * np.sin(2 * ph) + 0.12 * np.sin(3 * ph)) * (0.6 + 0.4 * kk), 0.12, 0.04), WOB, 0.2)
# TEAR: the long fall
d = SPLASH - 0.14 - TEAR
kk = t_(d) / d
ph = 2 * np.pi * np.cumsum(1900 * (380 / 1900) ** (kk ** 1.2) * (1 + 0.012 * np.sin(2 * np.pi * 9 * t_(d)))) / SR
place(music, soft(np.sin(ph) + 0.15 * np.sin(2 * ph), 0.03, 0.05), TEAR, 0.3)


# SPLASH to HOUR: the water slide
def slide():
    seq = ((72, 76, 79), (69, 72, 77), (71, 74, 79), (72, 76, 81))
    step, k, at = 0.11, 0, SPLASH
    while at < HOUR - 0.12:
        ch = seq[(k // 8) % 4]
        place(music, pluck(note(ch[k % 3] + 12 * ((k // 3) % 2)), 0.25, 0.9), at, 0.26)
        if k % 4 == 0:
            place(music, kick(), at, 0.5)
            place(music, bass(note(ch[0] - 24), 0.4), at, 0.45)
        if k % 4 == 2:
            place(music, clap(), at, 0.28)
        place(music, soft(hat(), 0.001, 0.008), at, 0.22 if k % 2 else 0.4)
        at += step
        k += 1
    lull(SPLASH + 0.1, (HOUR - SPLASH - 0.3) / 16, g=0.3, st=0.22, top=0.1, bright=2600, ring=0.8)


cut(HOUR - 0.02, slide, 0.25)


# HOUR to CURL: almost nothing
def alone():
    u = (CURL - HOUR - 0.8) / 8
    lull(HOUR + 0.35, u, (0, 2), g=0.2, ring=2.2)
    place(music, soft(strings([note(n) for n in (48, 55, 64)], CURL - HOUR - 0.1, 700), 0.6, 0.6), HOUR + 0.1, 0.17)


cut(CURL, alone, 0.15)
# CURL to COLD: the peak. two bars up to the shell closing, two bars settling
lull(CURL, UNIT, (0, 2), g=0.55, st=1.25, low=0.7, top=0.26, hum=0.8, bright=3600, ring=2.0)


def settle():
    lull(CLOSE, UNIT, (2, 4), g=0.3, st=0.65, low=0.4, top=0.08, hum=0.3, bright=2200)


cut(COLD + 0.3, settle, 0.45)


# COLD to PAT: one lonely line
def lonely():
    for at, n in ((0.3, 76), (0.75, 79), (1.2, 81)):
        place(music, glock(note(n), 1.6), COLD + at, 0.17)


cut(PAT, lonely, 0.1)


def warm():
    lull(PAT, (MONTH - PAT) / 8.5, (2, 4), g=0.3, st=0.65, low=0.35, hum=0.25)


cut(MONTH + 0.02, warm, 0.2)
# MONTH to the end: light and content, home on C so it loops into the opening
u = (DUR - 0.1 - MONTH) / 16
lull(MONTH, u, g=0.3, st=0.34, low=0.22, top=0.06, bright=2000)
for k, at in enumerate(np.arange(MONTH, DUR - 0.4, 2 * u)):
    place(music, pizz(note((60, 67, 55, 64, 53, 60, 55, 60)[k % 8]), 0.3), at + u, 0.14)

# the silences
hush(BOLT, ROOF)
hush(SPLASH - 0.12, SPLASH - 0.004, 0.004)
music = soft(music, 0.01, 0.002)
duck_under(vo, depth=0.45)
finish(fade_at=DUR - 0.08, drive=1.4)


# ---- effects ----
def fx(name, x, a=0.004, r=0.03):
    write(name + ".wav", soft(x, a, r))


def mix(d, *parts):
    """parts = (sound, at, gain) laid into a buffer d seconds long"""
    b = np.zeros(int(d * SR))
    for x, at, g in parts:
        place(b, soft(x, 0.002, 0.01), at, g)
    return b


burst = lambda d, lo, hi, k: bp(noise(d), lo, hi) * np.exp(-t_(d) * k)
swell = lambda d, lo, hi, p=1.4: bp(noise(d), lo, hi) * np.sin(np.pi * t_(d) / d) ** p
knock = lambda d, f, k=18: np.sin(2 * np.pi * np.cumsum(f * (1 + 0.5 * np.exp(-t_(d) * 40))) / SR) * np.exp(-t_(d) * k)


def baby(d, pts, vowel=(0.2, 0.8), trem=0.0, rate=6.0, breath=0.06, env=None):
    """a giant infant: f0 through (fraction, Hz) points, formants sliding from 'oo' to 'ah', a little echo for size"""
    t = t_(d)
    k = t / d
    f = np.interp(k, [p[0] for p in pts], [p[1] for p in pts])
    f = f * (1 + 0.015 * np.sin(2 * np.pi * 5.5 * t) + trem * np.sin(2 * np.pi * rate * t))
    ph = 2 * np.pi * np.cumsum(f) / SR
    src = sum(np.sin(h * ph) / h ** 1.1 for h in range(1, 16)) + breath * 6 * noise(d)
    oo = bp(src, 230, 480) * 1.3 + bp(src, 650, 950) * 0.5 + bp(src, 2100, 2800) * 0.12
    ah = bp(src, 600, 1050) * 1.2 + bp(src, 1150, 1700) * 0.7 + bp(src, 2500, 3300) * 0.2
    m = np.interp(k, np.linspace(0, 1, len(vowel)), vowel)
    x = oo * (1 - m) + ah * m + np.sin(ph) * 0.25
    e = np.sin(np.pi * np.clip(k, 0, 1) ** 0.75) ** 0.6 if env is None else env(k)
    x = x * e * (1 + 2 * trem * np.sin(2 * np.pi * rate * t + 1.3))
    out = np.pad(x, (0, int(0.18 * SR)))
    for dl, g in ((0.047, 0.22), (0.083, 0.14), (0.137, 0.08)):
        place(out, x, dl, g)
    return out


# the baby
fx("coo", baby(0.75, [(0, 215), (0.35, 195), (0.7, 250), (1, 390)], (0.05, 0.1, 0.5)), 0.04, 0.08)
fx("squeal", baby(0.6, [(0, 360), (0.25, 720), (0.6, 640), (1, 820)], (0.7, 1.0), trem=0.04, rate=11), 0.02, 0.08)
fx("whimper", baby(0.8, [(0, 390), (0.3, 320), (0.55, 370), (1, 250)], (0.1, 0.45, 0.2), trem=0.09, rate=8.5, breath=0.09), 0.03, 0.1)
# starts small under "Bad idea", opens right up after it, and stops short of the splash
fx("wail", baby(SPLASH - TEAR + 0.4 - 0.14, [(0, 300), (0.4, 420), (0.62, 640), (1, 560)], (0.3, 0.9, 1.0), trem=0.05, rate=7, breath=0.1,
                env=lambda k: 0.12 + 0.88 * np.clip((k - 0.3) / 0.35, 0, 1))[: int((SPLASH - TEAR + 0.26) * SR)], 0.08, 0.05)
fx("sigh", baby(0.8, [(0, 310), (1, 170)], (0.7, 0.1), breath=0.3, env=lambda k: np.sin(np.pi * k ** 0.5) ** 1.2), 0.05, 0.12)
tp = t_(0.9)
fx("purr", (baby(0.9, [(0, 190), (0.5, 205), (1, 180)], (0.0, 0.0), breath=0.2)[: len(tp)]) * (0.55 + 0.45 * np.sin(2 * np.pi * 24 * tp)) * np.sin(np.pi * tp / 0.9), 0.06, 0.1)
fx("giggle", mix(0.75, *[(baby(0.12, [(0, 440 + 40 * i), (1, 560 + 40 * i)], (0.6, 0.6), breath=0.1)[: int(0.13 * SR)], 0.14 * i, 1.0 - 0.12 * i) for i in range(4)]), 0.01, 0.08)
fx("happy", baby(0.7, [(0, 290), (0.3, 430), (0.55, 360), (1, 520)], (0.2, 0.7, 0.3, 0.9), trem=0.02), 0.03, 0.1)

# Pip
for nm, text, spd in (("uhoh", "Uh oh.", 1.35), ("phew", "Phew.", 1.2), ("aah", "Aah!", 1.2), ("whoa", "Whoa!", 1.15),
                      ("hey", "Hey!", 1.3), ("aww", "Aww.", 0.95), ("heehee", "Hee hee!", 1.15)):
    x = say(text, PIP, spd)
    loud = np.where(np.abs(x) > np.abs(x).max() * 0.03)[0]
    fx(nm, x[max(0, loud[0] - int(0.01 * SR)):loud[-1] + int(0.04 * SR)], 0.005, 0.03)

# eye and shell
fx("blink", mix(0.25, (pop(800, 300, 0.1), 0.0, 0.6), (swell(0.12, 500, 2600, 1.0), 0.01, 0.35), (pop(350, 900, 0.07), 0.12, 0.5)))
g5 = np.random.default_rng(21)
fx("crack", mix(0.45, *[(burst(0.05, 900, 7000, 130) + tock(g5.uniform(700, 1800), 0.05), a, v) for a, v in ((0, 1), (0.07, 0.4), (0.11, 0.7), (0.23, 0.9), (0.27, 0.35))]))
fx("burst", mix(1.1, (burst(0.4, 700, 7000, 16), 0, 0.9), (knock(0.5, 210, 12), 0, 1.1), (knock(0.4, 340, 14), 0, 0.5), (swell(0.6, 300, 2500, 0.8), 0.02, 0.5),
                *[(tock(g5.uniform(600, 2400), 0.07) + burst(0.07, 1500, 6000, 90), g5.uniform(0.04, 0.9), g5.uniform(0.15, 0.55)) for _ in range(22)]), 0.002, 0.15)

# feet and the giant
fx("feet", mix(1.7, *[(knock(0.09, 260 if i % 2 else 220, 45) + burst(0.09, 700, 3000, 60) * 0.7, i * 0.12, 0.8) for i in range(14)]))
fx("stomp", mix(1.0, (knock(0.6, 170, 9), 0, 1.0), (knock(0.5, 290, 12), 0, 0.7), (burst(0.6, 180, 900, 9), 0, 0.9),
                *[(tock((2900, 3400, 2500)[i % 3], 0.05), 0.08 + 0.045 * i, 0.35 * 0.88 ** i) for i in range(10)],
                *[(knock(0.07, g5.uniform(600, 1100), 60), g5.uniform(0.15, 0.7), 0.3) for i in range(7)]), 0.003, 0.1)

# door and roof
fx("slam", mix(0.55, (knock(0.4, 180, 16), 0, 1.0), (knock(0.3, 330, 22), 0, 0.7), (burst(0.3, 300, 2800, 24), 0, 0.9)), 0.002, 0.06)
fx("bolt", mix(0.3, (burst(0.05, 1200, 5000, 90), 0, 0.5), (tock(900, 0.08), 0.07, 1.0), (knock(0.12, 420, 40), 0.07, 0.8)))
fx("roof", mix(1.35, (creak(0.75, 190, 430), 0, 1.0), (creak(0.5, 300, 210), 0.35, 0.6),
               *[(burst(0.04, 1200, 6000, 140) + tock(g5.uniform(1300, 2600), 0.04), a, 0.8) for a in (0.08, 0.19, 0.25, 0.41, 0.56)],
               (wind(1.0, 250, 1900, True), 0.35, 0.8)), 0.01, 0.12)

# the tear and the flood
tt = t_(0.5)
fx("drip", mix(0.6, (np.sin(2 * np.pi * np.cumsum(420 + 700 * (tt / 0.5) ** 2) / SR) * np.exp(-tt * 14), 0, 0.6), (swell(0.36, 500, 3000, 2.0), 0.0, 0.25)))
fx("splash", mix(1.9, (splash(1.8, 1.0), 0, 1.0), (knock(0.6, 190, 8), 0, 1.0), (burst(0.8, 180, 700, 5), 0, 1.0)), 0.002, 0.25)
dw = HOUR - SPLASH
tt = t_(dw)
fx("rush", (bp(noise(dw), 250, 2400) * (0.75 + 0.25 * np.sin(2 * np.pi * 1.7 * tt)) + gurgle(dw, 22) * 0.5) * np.minimum(1, (dw - tt) / 0.9), 0.15, 0.1)
fx("surf", mix(0.6, (swell(0.55, 500, 4200, 2.0), 0, 1.0), (swell(0.35, 1500, 7000, 1.5), 0.18, 0.4)), 0.02, 0.05)
dl = CURL - HOUR
fx("lap", mix(dl, *[(swell(0.7, 250, 900, 2.0) * 0.8 + gurgle(0.7, 7) * 0.25, a, v) for a, v in zip(np.arange(0.0, dl - 0.7, 0.85), (0.9, 0.6, 1.0, 0.55, 0.8, 0.6, 0.7))]), 0.2, 0.3)

# the quiet part
fx("shiver", mix(1.0, *[(swell(0.11, 700, 2800, 1.3) + baby(0.11, [(0, 330), (1, 310)], (0.1, 0.1), breath=0.2)[: int(0.11 * SR)] * 0.12, 0.13 * i, (1.0, 0.7, 0.85, 0.55, 0.65, 0.4)[i]) for i in range(6)]), 0.02, 0.08)
fx("cloth", mix(0.6, (swell(0.55, 350, 2600, 1.3), 0, 1.0), (swell(0.2, 900, 4000), 0.28, 0.5)), 0.03, 0.06)
fx("land", mix(0.5, (knock(0.25, 230, 24), 0.05, 0.6), (swell(0.4, 250, 1300, 0.9) * np.exp(-t_(0.4) * 6), 0.0, 1.0)), 0.015, 0.08)

# high up and the roof again
tt = t_(1.5)
fx("shut", mix(1.5, (knock(0.9, 175, 5), 0.1, 0.9), (knock(0.8, 262, 6), 0.1, 0.5), (burst(0.6, 160, 500, 7), 0.1, 0.5), (swell(0.3, 300, 1100), 0.0, 0.2)), 0.02, 0.3)
dn = MONTH - COLD
tt = t_(dn)
fx("wind", bp(noise(dn), 250, 1100) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.7 * tt)) , 0.4, 0.5)
fx("teeth", mix(0.75, *[(tock(2100 + 200 * (i % 2), 0.035), 0.062 * i + 0.012 * (i % 3), 0.8 - 0.3 * (i % 2)) for i in range(11)]))
fx("paw", mix(1.0, (swell(1.0, 250, 1500, 1.8), 0, 1.0), (knock(0.3, 190, 16), 0.78, 0.25)), 0.08, 0.1)
fx("pats", mix(0.62, *[(knock(0.18, 240, 30) + burst(0.18, 250, 1100, 30) * 0.8, a, v) for a, v in ((0.0, 1.0), (0.32, 0.85))]), 0.004, 0.05)
fx("puff", mix(0.55, (swell(0.5, 400, 3200, 0.8) * np.exp(-t_(0.5) * 7), 0, 1.0), (pop(300, 520, 0.14), 0.0, 0.25)), 0.01, 0.1)
fx("tick", mix(0.16, (swell(0.09, 1800, 6000, 1.5), 0, 0.7), (tock(1300, 0.06), 0.06, 0.6)))
fx("open", mix(1.1, (creak(0.5, 200, 330), 0, 0.35), (knock(0.25, 260, 20), 0.0, 0.6),
               *[(glock(note(n), 0.8), 0.08 + 0.09 * i, 0.35) for i, n in enumerate((79, 84, 88))]), 0.004, 0.2)
hc = np.sin(2 * np.pi * np.cumsum(330 + 520 * np.clip(t_(0.16) / 0.1, 0, 1)) / SR) * np.sin(np.pi * t_(0.16) / 0.16) ** 0.8 * 0.6
write("hic.wav", hc + bp(noise(0.16), 400, 2200) * np.exp(-t_(0.16) * 30) * 0.25)
