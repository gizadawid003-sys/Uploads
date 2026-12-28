"""This is my dragon. He's a chicken. The voices are one acted take (scripts/drag_take.mp3). Fiction, no facts to check."""
import os
import subprocess

_d = os.path.dirname(os.path.abspath(__file__))
for f in ("audiokit.py", "v2voice.py", "v7kit.py", "v8kit.py", "v9kit.py", "v10kit.py"):
    exec(open(os.path.join(_d, f)).read())
NAME = "drag"
setup(NAME, 1312, bpm=112)
TAKE = os.path.join(_d, "drag_take.mp3")
KID, HEN, MUM = "kid", "hen", "mum"
# id, text, start on screen, take in, take out, voice, tempo, level dB
P = [
    ("this", "This is my dragon.", 0.10, 0.08, 1.27, KID, 1.0, 0),
    ("chick", "He's a chicken.", 1.66, 1.57, 2.34, KID, 1.0, 0),
    ("nobody", "Nobody tell him.", 2.74, 2.64, 3.54, KID, 1.0, 0),
    ("breathe", "He can't breathe fire.", 4.30, 4.04, 5.20, KID, 1.02, 0),
    ("doit", "So I do it.", 5.62, 5.42, 6.11, KID, 1.0, 0),
    ("fly", "He can't fly.", 7.08, 6.53, 7.34, KID, 1.0, 0),
    ("too", "I do that too.", 8.55, 7.69, 8.50, KID, 1.0, 0),
    ("knights", "He's eaten four knights.", 9.92, 9.00, 10.55, KID, 1.02, 0),
    ("real", "Then a real one turned up.", 14.45, 10.95, 12.29, KID, 1.0, 0),
    ("ran", "Everyone ran.", 17.62, 12.63, 13.56, KID, 1.0, 1),
    ("not", "Not Keith.", 19.25, 14.01, 14.74, KID, 1.0, 0),
    ("keith", "Keith!", 20.45, 15.10, 15.55, KID, 1.0, 1),
    ("youre", "You're not a...", 21.45, 15.83, 16.35, KID, 1.0, 0),
    ("best", "You're the best dragon I know.", 23.38, 16.76, 18.38, KID, 1.0, 0),
    ("buk1", "Buk?", 25.45, 18.67, 18.94, HEN, 1.0, -1),
    ("buk2", "Buk buk.", 26.02, 19.12, 19.50, HEN, 1.0, -1),
    ("buk3", "Bu...", 27.0, 19.94, 20.34, HEN, 1.0, 0),
    ("bukawk", "...KAAAWK!", 27.46, 20.73, 21.43, HEN, 0.62, 2),
    ("empty", "This has been empty since Tuesday.", 31.95, 21.97, 24.00, KID, 1.0, 0),
    ("mum1", "Buk?", 35.62, 18.67, 18.94, MUM, 0.8, 1),
    ("buk4", "Buk!", 36.42, 18.67, 18.94, HEN, 1.0, 0),
    ("mum2", "Buk buk.", 36.98, 19.12, 19.50, MUM, 0.8, 1),
    ("tell", "Nobody tell him he's a chicken.", 38.42, 24.45, 26.08, KID, 1.0, 0),
]
WORDAT = {}
END = 41.4
PITCH = {KID: 1.17, HEN: 1.42, MUM: 0.42}
HIGH, LOW = {HEN}, {MUM}
exec(open(os.path.join(_d, "v14voice.py")).read())

# ================================================================ music. One tune: Keith's fanfare. It is a joke on a bassoon until he earns it
exec(open(os.path.join(_d, "v14kit.py")).read())
music = np.zeros(int((END + 3) * SR))
T = [(0, 62, 1), (1, 69, 1), (2, 74, 3), (5, 73, 1), (6, 71, 1), (7, 69, 1), (8, 67, 2), (10, 71, 1), (11, 69, 1), (12, 66, 1), (13, 64, 1), (14, 62, 2)]


def theme(at, u, fn, tr=0, lo=0, hi=16, g=1.0, length=0.95):
    for on, n, d in T:
        if lo <= on < hi:
            pl(fn(note(n + tr), max(0.06, d * u * length)), at + (on - lo) * u, g)


def oompah(at, u, end, roots=((38, (62, 66, 69)), (45, (61, 64, 67)), (43, (59, 62, 67)), (45, (61, 64, 67))), g=1.0, tr=0):
    n = 0
    while at + n * u < end - 0.03:
        r_, ch = roots[(n // 4) % len(roots)]
        if n % 2 == 0:
            pl(tuba(note(r_ + tr - (5 if n % 4 == 2 else 0)), u * 1.3), at + n * u, 0.62 * g)
        else:
            for q in ch:
                pl(pizz(note(q + tr), 0.2), at + n * u, 0.20 * g)
            pl(norm(bp(noise(0.05), 2500, 8000)) * np.exp(-t_(0.05) * 60), at + n * u, 0.07 * g)
        n += 1


def snare(g=1.0):
    return soft(bp(noise(0.16), 900, 7000) * np.exp(-t_(0.16) * 24) + 0.6 * np.sin(2 * np.pi * 190 * t_(0.16)) * np.exp(-t_(0.16) * 30), 0.001, 0.02) * g


def hit_(at, ns, g=1.0, d=0.5):
    for n in ns:
        pl(brass(note(n), d), at, 0.5 * g)
    pl(timp(73, 0.9), at, 0.8 * g)
    pl(snare(), at, 0.35 * g)


# the hook: a real fanfare for a real dragon...
for tr, g in ((0, 0.62), (-12, 0.5), (4, 0.22)):
    theme(0.0, 0.155, brass, tr, 0, 3, g)
pl(held([50, 57, 62, 66], 1.42, 2200, 0.02, 0.03), 0.0, 0.5)
pl(timp(73, 1.0), 0.0, 0.9)
pl(timp(73, 0.8), 0.31, 0.8)
for i in range(6):
    pl(snare(), 0.93 + 0.075 * i, 0.12 + 0.05 * i)
# ...who is a chicken
theme(1.66, 0.205, bassoon, -12, 0, 12, 1.0)
for i in range(6):
    pl(pizz(note((38, 45, 43, 45, 38, 33)[i] + 12), 0.3), 1.66 + 0.41 * i, 0.55)
# Tuesday
U = 0.17
oompah(4.2, U, 5.38)
theme(4.2, U, fife, 12, 0, 7, 0.30)
hit_(5.42, (62, 66, 69, 74), 0.8, 0.7)
oompah(5.42 + 2 * U, U, 6.6, g=0.8)
theme(5.42 + 2 * U, U, bassoon, -12, 8, 13, 0.7)
pl(pizz(note(38), 0.4), 6.63, 0.9)
# flying, nobly
pl(held([50, 57, 62, 66, 69], 1.05, 2400, 0.05, 0.03), 6.95, 0.6)
theme(6.95, 0.17, brass, 0, 0, 6, 0.45)
oompah(7.98, 0.125, 9.7, g=0.9)
theme(7.98, 0.125, lambda f, d: marimba(f, max(0.2, d)), 12, 0, 14, 0.5)
# chess: a very small minuet that stops to swallow
for a_, b_, k0 in ((9.75, 10.42, 0), (10.98, 11.5, 4), (11.98, 12.28, 8)):
    n = 0
    while a_ + n * 0.17 < b_:
        q = (74, 73, 74, 69, 71, 69, 67, 66, 64, 62, 64, 66)[(n + k0) % 12]
        pl(uke(note(q), 0.3), a_ + n * 0.17, 0.42)
        if n % 3 == 0:
            pl(pizz(note((50, 45, 43, 45)[((n + k0) // 3) % 4]), 0.3), a_ + n * 0.17, 0.6)
        n += 1
# Wednesday: the same tune as Tuesday
hit_(12.62, (62, 66, 69, 74), 0.7, 0.6)
oompah(12.62 + 2 * U, U, 14.1, g=0.85)
theme(12.62 + 2 * U, U, fife, 12, 8, 16, 0.30)
# it goes dark: the tune falls down the stairs
d = LAND - 14.15 if "LAND" in globals() else 1.75
t = t_(2.2)
trem = strings([note(38), note(39), note(45)], 2.7, 900)[: len(t)] * (0.55 + 0.45 * np.sin(2 * np.pi * 13 * t)) * np.linspace(0.1, 1, len(t)) ** 1.5
pl(soft(trem, 0.05, 0.05), 14.15, 1.0)
for i, x in enumerate((14.3, 15.05, 15.62, 16.02, 16.28)):
    pl(timp(55, 0.9), x, 0.4 + 0.1 * i)
# her
pl(braam(36.7, 1.1), 16.42, 0.95)
pl(timp(49, 1.2), 16.42, 1.1)
for n in (38, 39, 45, 50):
    pl(brass(note(n), 0.9, 1600), 16.72, 0.4)
chase(17.42, 18.75, 38, 0.8)
theme(17.62, 0.10, brass, -12, 0, 11, 0.3)
# one small chicken
pl(airy([81, 86], 1.5, 0.3, 0.4), 18.85, 0.10)
theme(19.1, 0.24, fife, 0, 0, 5, 0.34)
heart(20.25, 22.1, 96, 118, 0.7)
pl(held([38, 45, 50, 53], 1.95, 900, 0.3, 0.1), 20.25, 0.42)
pl(airy([74, 81], 0.9, 0.05, 0.3), 22.2, 0.09)
theme(23.1, 0.25, boxnote, 0, 0, 8, 0.36)
pl(held([50, 57, 62, 66], 1.2, 1300, 0.4, 0.4), 23.1, 0.34)
pl(held([43, 55, 59, 62], 0.95, 1300, 0.2, 0.3), 24.2, 0.34)
# Buk
for i in range(6):
    pl(pizz(note(50 + (i % 2)), 0.2), 25.2 + 0.27 * i, 0.4)
t = t_(0.66)
pl(soft(strings([note(45), note(57), note(64)], 1.2, 1800)[: len(t)] * np.linspace(0.05, 1, len(t)) ** 2, 0.02, 0.01), 26.84, 1.0)
for i in range(9):
    pl(snare(), 26.9 + 0.065 * i, 0.05 + 0.04 * i)
# the same fanfare, and now it is true
for tr, g in ((0, 0.62), (-12, 0.62), (4, 0.3), (12, 0.25)):
    theme(27.5, 0.145, brass, tr, 0, 12, g)
for n in (62, 69, 74):
    pl(choir(n, 1.8), 27.5, 0.5)
pl(held([38, 50, 57, 62, 66], 1.85, 2600, 0.01, 0.05), 27.5, 0.7)
for i, x in enumerate((27.5, 27.79, 28.23, 28.66, 28.95, 29.1)):
    pl(timp(73, 0.9), x, 1.0)
cut(29.40, lambda: pl(sfx_boom(1.9), 27.5, 0.6))
pl(ding(2350, 1.0), 29.62, 0.20)
# he thinks it was him
oompah(31.0, U, 31.66, g=0.8)
theme(31.0, U, fife, 12, 0, 4, 0.25)
pl(held([50, 53, 57], 1.6, 900, 0.3, 0.2), 32.35, 0.34)
clock(32.4, 33.95, 0.38, 0.35)
for x, ns in ((34.0, (50, 57, 62, 65)), (34.55, (53, 60, 65, 69))):
    hit_(x, ns, 0.75, 0.5)
# mum
pl(held([50, 57, 62, 66], 1.5, 1200, 0.3, 0.3), 35.2, 0.40)
pl(held([43, 55, 59, 67], 1.5, 1300, 0.3, 0.4), 36.6, 0.44)
theme(35.9, 0.27, boxnote, 0, 0, 8, 0.34)
theme(37.2, 0.16, celesta, 12, 0, 5, 0.22)
# nobody tell him
for i in range(6):
    pl(pizz(note((38, 45, 43, 45, 38, 33)[i] + 12), 0.3), 38.15 + 0.29 * i, 0.55)
theme(38.15, 0.145, bassoon, -12, 0, 12, 0.6)
pl(bassoon(note(33), 0.35), 40.02, 0.9)
t = t_(0.4)
pl(soft(strings([note(45), note(57)], 1.0, 1600)[: len(t)] * np.linspace(0.05, 1, len(t)) ** 2, 0.02, 0.01), 40.36, 0.7)
for i, n in enumerate((57, 57, 61, 64)):  # it runs straight into the first note of the film
    pl(brass(note(n), 0.15), 40.76 + 0.16 * i, 0.55)
    pl(brass(note(n - 12), 0.15), 40.76 + 0.16 * i, 0.45)
for i in range(9):
    pl(snare(), 40.76 + 0.07 * i, 0.08 + 0.035 * i)
music[int(END * SR):] = 0
i_ = int(0.004 * SR)
music[int(END * SR) - i_: int(END * SR)] *= np.linspace(1, 0, i_)
master(np.pad(vo, (0, max(0, len(music) - len(vo))))[: len(music)], META, END)

# ================================================================ effects
swish = lambda d, lo=500, hi=4000: norm(bp(noise(d), lo, hi) * np.sin(np.pi * t_(d) / d) ** 2)


def torch(d, big=1.0):
    """a jet: a thump, a roar, a flutter"""
    t = t_(d)
    e = np.minimum(1, t / 0.05) * np.minimum(1, (d - t) / 0.18)
    r_ = bp(noise(d), 90, 700) * 1.0 + bp(noise(d), 700, 3800) * 0.40
    r_ = r_ * (0.75 + 0.25 * lp(rs.standard_normal(len(t)), 18) * 12).clip(0.3, 1.4)
    return np.tanh(mix(d, (norm(r_ * e), 0, 1.0), (norm(sfx_boom(0.9)) * np.exp(-t_(0.9) * 4), 0, 0.5 * big)) * 1.4)


fx("jethook", torch(1.6)[: int(1.55 * SR)], 0.002, 0.15)
fx("jet", torch(1.25), 0.002, 0.1)
fx("jetoff", mix(0.4, (swish(0.25, 300, 1800), 0, 0.6), (tock(900, 0.05), 0.1, 0.5)))
fx("click", mix(0.12, (tock(2100, 0.04), 0, 0.9), (tock(1300, 0.05), 0.02, 0.6)))
fx("deadclick", mix(0.2, (tock(1700, 0.04), 0, 0.9), (tock(900, 0.07), 0.03, 0.8), (swish(0.08, 2500, 7000), 0.03, 0.25)))
fx("popout", mix(0.4, (norm(pop(260, 900, 0.14)), 0, 0.8), (squeak(0.08, 900, 1300), 0.1, 0.3), (tock(420, 0.1), 0.02, 0.6)))
fx("clunk", mix(0.5, (tock(300, 0.2), 0, 1.0), (ding(620, 0.4), 0, 0.5), (tock(900, 0.05), 0.06, 0.5)))
fx("candles", mix(0.6, *[(ding(1568 * 2 ** (i * 2 / 12), 0.3), 0.05 * i, 0.35) for i in range(5)]))
fx("sooty", mix(0.7, (swish(0.4, 300, 2500), 0, 0.8), (tock(2300, 0.03), 0.42, 0.5), (tock(2600, 0.03), 0.5, 0.5)))
fx("flap", mix(0.5, *[(swish(0.13, 300, 1800), 0.12 * i, 0.9 - 0.12 * i) for i in range(4)]))
fx("windup", wind(1.1, 250, 1800, True), 0.1, 0.1)
feet = lambda n, st, s=1.0: mix(n * st + 0.2, *[(norm(sfx_thud(0.12, 170 * s * (1.1 if i % 2 else 1))), st * i, 0.7) for i in range(n)], *[(tock(700 * s, 0.05), st * i, 0.35) for i in range(n)])
fx("feet", feet(8, 0.242))
fx("reel", mix(0.7, *[(tock(1700 + 40 * i, 0.03), 0.045 * i, 0.5) for i in range(14)], (creak(0.5, 180, 320), 0.05, 0.4)))
fx("peck", mix(0.2, (tock(950, 0.08), 0, 1.0), (tock(1500, 0.05), 0.01, 0.6), (tock(500, 0.1), 0.0, 0.6)))
t = t_(0.34)
fx("gulp", mix(0.45, (soft(np.sin(glide(190 + 260 * np.sin(np.pi * t / 0.34) ** 2)) * np.sin(np.pi * t / 0.34), 0.02, 0.04), 0, 0.9), (norm(plop(240, 0.14)), 0.24, 0.8)))
fx("sizzle", norm(bp(noise(1.4), 3500, 9000) * (0.5 + 0.5 * lp(rs.standard_normal(int(1.4 * SR)), 30) * 9).clip(0, 1.5)), 0.1, 0.4)
fx("dark", mix(2.0, (norm(wind(1.9, 80, 500, True)), 0, 1.0), (norm(sfx_boom(1.6)), 0.1, 0.5)), 0.2, 0.1)
fx("wings", mix(0.7, (norm(swish(0.35, 60, 500)), 0, 1.0), (norm(swish(0.3, 100, 700)), 0.32, 0.8)))
fx("slam", np.tanh(mix(1.9, (norm(sfx_boom(1.8)), 0, 1.0), (norm(crash(1.2)), 0.0, 0.5), (norm(sfx_thud(0.5, 60)), 0, 1.0), (bits(1.5, 50, (600, 900, 1400), 30), 0.06, 0.6)) * 1.6), 0.002, 0.3)
fx("roar", np.tanh(mix(1.1, (norm(growl(1.0, 58, 1.0)), 0, 1.0), (norm(growl(1.0, 87, 0.8)), 0.02, 0.6), (norm(bp(noise(1.0), 300, 2500) * np.sin(np.pi * t_(1.0)) ** 0.6), 0, 0.35)) * 1.7), 0.03, 0.2)
g_ = np.random.default_rng(4)
fx("stampede", mix(1.7, *[(norm(sfx_thud(0.12, 120 + 90 * g_.uniform())), 1.35 * g_.uniform(), 0.3 + 0.4 * g_.uniform()) for _ in range(46)], *[(tock(500 + 700 * g_.uniform(), 0.05), 1.35 * g_.uniform(), 0.25) for _ in range(40)]), 0.02, 0.3)


def yell_(n, d, size):
    f = note(ramp_(d, (0, n - 3), (0.15, n + 2), (0.6, n + 1), (1, n - 5)))
    return soft(vox(f, [(850 * size, 160, 1.0), (1500 * size, 200, 0.6), (3000 * size, 400, 0.25)], 0.8, 0.05, 8000), 0.02, 0.1)


fx("yells", verb(mix(1.3, *[(norm(yell_(60 + 3 * (i % 7) + g_.uniform(-1, 1), 0.5 + 0.4 * g_.uniform(), 0.9 + 0.35 * g_.uniform())), 0.6 * g_.uniform(), 0.35) for i in range(9)]), 0.5, 0.25)[: int(1.4 * SR)], 0.01, 0.25)
fx("lonely", norm(wind(1.4, 250, 900, False)), 0.3, 0.4)
fx("claw", mix(0.3, (tock(1800, 0.05), 0, 0.5), (tock(1500, 0.05), 0.12, 0.5)))
fx("dbreath", mix(1.2, (norm(bp(noise(1.1), 90, 600) * np.sin(np.pi * t_(1.1) / 1.1) ** 1.5), 0, 0.9), (norm(growl(0.9, 42, 0.0)), 0.1, 0.3)), 0.1, 0.2)
fx("sniff", mix(0.4, (swish(0.13, 900, 4500), 0, 0.5), (swish(0.16, 900, 4500), 0.17, 0.7)))
t = t_(0.66)
fx("inhale", norm(bp(noise(0.66), 500, 3500) * (t / 0.66) ** 1.5 + 0.5 * bp(noise(0.66), 150, 500) * (t / 0.66) ** 2), 0.02, 0.01)
big = torch(2.0, 2.0)
fx("bigfire", np.tanh(mix(2.0, (big, 0, 1.0), (norm(fwoom(1.6)), 0, 0.8), (norm(sfx_boom(1.9)), 0, 0.9), (norm(bp(noise(2.0), 40, 160)), 0, 0.5)) * 1.5), 0.002, 0.12)
fx("silence", mix(1.4, (norm(bp(noise(1.3), 3000, 8000) * np.exp(-t_(1.3) * 3)), 0, 0.3), (bits(1.3, 12, (900, 1500), 60), 0, 0.3)))
fx("blink2", mix(0.35, (tock(420, 0.06), 0, 0.8), (tock(460, 0.06), 0.17, 0.8)))
fx("cough", np.tanh(mix(0.5, (norm(growl(0.22, 90, 0.6)), 0, 1.0), (swish(0.3, 200, 1800), 0.02, 0.8)) * 1.5), 0.005, 0.1)
fx("tap", mix(0.4, (ding(1250, 0.3), 0, 0.5), (tock(1900, 0.05), 0, 0.9)))
fx("swishhit", mix(0.5, (norm(sfx_whip(0.2)), 0, 0.8), (norm(sfx_thud(0.35, 90)), 0.08, 0.9)))
fx("scribble", mix(0.25, (squeak(0.2, 1300, 1700, 0.5), 0, 0.4), (swish(0.22, 3000, 8000), 0, 0.5)))
fx("purrbig", mix(1.4, (soft(bp(noise(1.3), 60, 500) * (0.5 + 0.5 * np.sin(2 * np.pi * 21 * t_(1.3))) ** 2, 0.1, 0.3), 0, 1.0)))
fx("hearts", mix(0.9, *[(boxnote(note(n), 0.7), 0.16 * i, 0.5) for i, n in enumerate((86, 90, 93))]))
fx("eye", mix(0.6, (norm(creak(0.35, 90, 190)), 0, 0.8), (norm(plop(150, 0.16)), 0.22, 0.7)))
fx("gulp2", mix(0.4, (norm(plop(330, 0.16)), 0, 0.8), (squeak(0.06, 700, 900), 0.2, 0.3)))
d = 4.0
bird = np.zeros(int(d * SR))
for i in range(9):
    f = rs.uniform(2600, 4200)
    for j in range(int(rs.integers(2, 5))):
        q = t_(0.07)
        place(bird, soft(np.sin(glide(f * (1 + 0.12 * np.sin(np.pi * q / 0.07)))), 0.01, 0.02), 0.42 * i + 0.09 * j, 0.25)
fx("birds", bird + 0.10 * norm(bp(noise(d), 300, 1500)), 0.2, 0.3)
print("effects written", len([f for f in os.listdir(OUT) if f.endswith(".wav")]))
