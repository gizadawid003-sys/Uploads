"""My town is held up by ninety-nine balloons. And a hedgehog just moved in. Voices: one acted take (scripts/ball_take.mp3). Fiction, no facts to check."""
import os
import subprocess

_d = os.path.dirname(os.path.abspath(__file__))
for f in ("audiokit.py", "v2voice.py", "v7kit.py", "v8kit.py", "v9kit.py", "v10kit.py"):
    exec(open(os.path.join(_d, f)).read())
NAME = "ball"
setup(NAME, 9901, bpm=120)
TAKE = os.path.join(_d, "ball_take.mp3")
KID, HOG = "kid", "hog"
# id, text, start on screen, take in, take out, voice, tempo, level dB
P = [
    ("town", "My town is held up by ninety-nine balloons.", 0.08, 0.10, 3.01, KID, 1.06, 0),
    ("hog", "And a hedgehog just moved in.", 3.00, 3.34, 4.93, KID, 1.04, 0),
    ("hello", "Hello!", 4.72, 5.18, 5.94, HOG, 1.0, 0),
    ("gasp", "", 5.84, 6.07, 6.29, KID, 1.0, 0),
    ("sorry", "Sorry.", 6.24, 6.55, 7.28, HOG, 1.0, 0),
    ("norman", "That's Norman.", 7.12, 7.60, 8.56, KID, 1.0, 0),
    ("careful", "He's very careful.", 8.10, 8.81, 10.09, KID, 1.0, 0),
    ("cork", "He put a cork on every spine.", 9.60, 10.42, 12.53, KID, 1.04, 0),
    ("ah1", "Ah...", 11.92, 12.75, 13.48, HOG, 1.0, 0),
    ("ah2", "Ah...", 12.76, 13.71, 15.02, HOG, 1.0, 0),
    ("choo", "CHOO!", 14.24, 15.31, 16.07, HOG, 1.0, 2),
    ("sorry2", "Sorry! Sorry.", 15.90, 16.29, 17.11, HOG, 1.0, 0),
    ("leave", "So they made him leave.", 17.08, 17.43, 18.91, KID, 1.0, 0),
    ("blew", "And I blew up more balloons.", 18.78, 19.36, 20.97, KID, 1.06, 0),
    ("more1", "And more.", 20.48, 21.34, 22.04, KID, 1.0, 0),
    ("more2", "And MORE.", 21.36, 22.32, 23.28, KID, 1.0, 1),
    ("gulp", "", 22.52, 23.53, 23.73, KID, 1.0, 0),
    ("many", "Too many.", 22.92, 24.10, 24.90, KID, 1.0, 0),
    ("shiver", "", 24.10, 25.24, 25.90, KID, 1.0, -2),
    ("sharp", "We needed somebody sharp.", 24.86, 26.05, 27.62, KID, 1.0, 0),
    ("norman2", "NORMAN!", 26.62, 27.87, 28.73, KID, 1.0, 2),
    ("ground", "Turns out... there's a ground.", 33.55, 28.98, 31.14, KID, 1.04, 0),
    ("dont", "So we don't need balloons.", 35.90, 31.35, 32.96, KID, 1.0, 0),
    ("mole", "And a mole just moved in.", 37.80, 33.20, 34.89, KID, 1.0, 0),
]
WORDAT = {}
END = 41.4
PITCH = {KID: 1.17, HOG: 1.12}
HIGH, LOW = {HOG}, set()
exec(open(os.path.join(_d, "v14voice.py")).read())

# ================================================================ music. One tune in C; Norman ends up playing it on the balloons
exec(open(os.path.join(_d, "v14kit.py")).read())
music = np.zeros(int((END + 3) * SR))
T = [(0, 67), (1, 72), (2, 76), (3, 72), (4, 74), (5, 71), (6, 67), (8, 67), (9, 72), (10, 76), (11, 79), (12, 77), (13, 74), (14, 71), (16, 72), (17, 76), (18, 79), (19, 84), (20, 83), (21, 79), (22, 74), (24, 72)]


def theme(at, u, fn, tr=0, lo=0, hi=25, g=1.0, length=1.6):
    for on, n in T:
        if lo <= on < hi:
            pl(fn(note(n + tr), max(0.08, u * length)), at + (on - lo) * u, g)


CH = ((48, (64, 67, 72)), (43, (62, 67, 71)), (45, (60, 64, 69)), (41, (60, 65, 69)))


def bounce(at, u, end, g=1.0, start=0, tr=0):
    """uke and pizzicato: root, chord, fifth, chord"""
    n = 0
    while at + n * u < end - 0.03:
        r_, ch = CH[(start + n // 4) % 4]
        if n % 2 == 0:
            pl(pizz(note(r_ + tr - (5 if n % 4 == 2 else 0)), 0.35), at + n * u, 0.62 * g)
        else:
            for k, q in enumerate(ch):
                pl(uke(note(q + tr), 0.25), at + n * u + 0.008 * k, 0.26 * g)
        n += 1


def hit_(at, ns, g=1.0, d=0.5):
    for n in ns:
        pl(brass(note(n), d), at, 0.5 * g)
    pl(timp(65, 0.9), at, 0.8 * g)


ped = lambda f, d: marimba(f, max(0.25, d))
U = 0.145
# the hook: high up, light, moving at once
pl(airy([84, 88, 91], 1.6, 0.02, 0.5), 0.0, 0.14)
pl(held([48, 55, 64, 72], 1.7, 1900, 0.02, 0.4), 0.0, 0.42)
theme(0.0, U, celesta, 12, 0, 16, 0.34)
bounce(0.0, U * 2, 2.9, 0.9)
theme(0.0, U, ped, 0, 0, 16, 0.42)
pl(pizz(note(43), 0.5), 2.95, 0.9)
# a hedgehog, politely
theme(3.24, 0.21, bassoon, -12, 0, 7, 0.75)
for i in range(5):
    pl(pizz(note((48, 43, 48, 43, 48)[i]), 0.3), 3.24 + 0.42 * i, 0.5)
t = t_(0.5)
pl(soft(strings([note(67), note(72)], 0.8, 1500)[: len(t)] * np.linspace(0.05, 1, len(t)) ** 2, 0.02, 0.01), 5.10, 0.45)
pl(slide(0.45, (0, 74), (1, 58)), 6.02, 0.12)
# careful: tiptoe
for i in range(9):
    pl(pizz(note((48, 52, 55, 57, 58, 57, 55, 52, 48)[i]), 0.25), 7.02 + 0.263 * i, 0.6)
theme(7.55, 0.263, lambda f, d: fife(f, 0.12), 0, 0, 7, 0.20)
# corks: busy, happy
bounce(9.5, 0.13, 11.7, 0.85)
theme(9.5, 0.13, lambda f, d: fife(f, 0.11), 12, 0, 15, 0.22)
theme(9.5, 0.13, ped, 0, 0, 15, 0.35)
# ah... ah...
t = t_(2.4)
trem = strings([note(43), note(55), note(56), note(62)], 2.8, 1600)[: len(t)] * (0.55 + 0.45 * np.sin(2 * np.pi * 12 * t)) * np.linspace(0.06, 1, len(t)) ** 1.6
pl(soft(trem, 0.05, 0.01), 11.8, 0.95)
for i in range(12):
    pl(timp(55 + 1.5 * i, 0.3), 12.8 + 0.115 * i, 0.10 + 0.05 * i)
# CHOO
pl(braam(32.7, 1.2), 14.28, 0.7)
hit_(14.28, (48, 60, 63, 66, 72), 1.0, 0.9)
theme(14.45, 0.055, ped, 12, 0, 25, 0.4)
for i in range(14):
    pl(brass(note(76 - 2 * i), 0.10), 14.7 + 0.075 * i, 0.32)
pl(held([36, 48, 51, 54], 1.0, 900, 0.1, 0.2), 15.75, 0.4)
# he leaves
pl(held([45, 57, 60, 64], 1.7, 1100, 0.25, 0.4), 16.98, 0.42)
theme(17.0, 0.235, boxnote, 0, 0, 7, 0.40)
# more. and more. AND MORE: up a step each time
bounce(18.7, 0.145, 20.4, 0.9)
theme(18.7, 0.145, ped, 0, 0, 12, 0.42)
bounce(20.42, 0.115, 21.3, 1.0, 0, 2)
theme(20.42, 0.115, ped, 2, 0, 8, 0.48)
theme(20.42, 0.115, brass, 2, 0, 8, 0.22)
bounce(21.32, 0.09, 22.4, 1.1, 0, 4)
theme(21.32, 0.082, brass, 4, 0, 14, 0.34)
theme(21.32, 0.082, celesta, 16, 0, 14, 0.30)
pl(held([52, 59, 64, 68], 1.1, 2400, 0.3, 0.02), 21.32, 0.5)
# too many
pl(pizz(note(36), 0.6), 22.5, 0.9)
pl(airy([88, 91, 95], 5.6, 1.0, 0.6), 22.6, 0.10)
pl(held([40, 47, 54, 58], 1.6, 700, 0.3, 0.3), 22.5, 0.34)
theme(24.1, 0.30, boxnote, 12, 0, 7, 0.24)
pl(held([33, 45, 52, 57], 2.5, 600, 0.5, 0.2), 24.0, 0.34)
t = t_(0.55)
pl(soft(strings([note(43), note(55), note(59)], 0.9, 2000)[: len(t)] * np.linspace(0.05, 1, len(t)) ** 2, 0.02, 0.01), 26.05, 0.7)
hit_(26.62, (55, 59, 62, 67), 0.8, 0.7)
pl(held([43, 55, 62, 65], 0.8, 1500, 0.02, 0.1), 26.75, 0.35)
theme(27.5, 0.145, bassoon, -12, 0, 7, 0.75)
for i in range(4):
    pl(pizz(note((48, 43, 48, 55)[i]), 0.3), 27.5 + 0.29 * i, 0.5)
# he plays the balloons. Every note is a pop
B0 = 28.75 + 0.42
pl(timp(65, 0.6), 28.75, 0.5)
bounce(B0, U * 2, B0 + 25 * U, 1.0)
theme(B0, U, ped, 0, 0, 25, 0.75)
theme(B0, U, celesta, 12, 0, 25, 0.35)
theme(B0 + 8 * U, U, brass, 0, 8, 25, 0.25)
theme(B0 + 16 * U, U, fife, 12, 16, 25, 0.25)
pl(held([48, 55, 64, 72], 9 * U, 2200, 0.2, 0.05), B0 + 16 * U, 0.4)
for n in (60, 64, 67, 72):
    pl(brass(note(n), 0.35), B0 + 24 * U + 0.02, 0.35)
hit_(33.0, (36, 48), 0.8, 0.5)
# there's a ground
pl(held([53, 60, 65, 69], 1.3, 1200, 0.4, 0.4), 33.5, 0.40)
pl(held([48, 55, 64, 67], 1.4, 1300, 0.3, 0.3), 34.55, 0.46)
theme(33.8, 0.24, boxnote, 0, 0, 8, 0.36)
# we don't need balloons
bounce(35.8, 0.145, 37.6, 0.9)
theme(35.8, 0.145, ped, 0, 8, 21, 0.42)
theme(35.8, 0.145, fife, 12, 8, 21, 0.24)
for n in (60, 67, 72):
    pl(choir(n, 1.6), 35.9, 0.22)
# a mole. The hedgehog's own entrance again
theme(37.85, 0.21, bassoon, -12, 0, 7, 0.8)
for i in range(5):
    pl(pizz(note((48, 43, 48, 43, 48)[i]), 0.3), 37.85 + 0.42 * i, 0.55)
hit_(39.74, (36, 42, 48), 0.7, 0.4)
for i in range(4):
    pl(pizz(note((48, 47, 46, 45)[i]), 0.25), 40.12 + 0.14 * i, 0.55)
for x in (40.70, 41.20):
    hit_(x, (36, 43), 0.55, 0.25)
for i, n in enumerate((67, 69, 71)):  # runs into the first note of the film
    pl(celesta(note(n + 12), 0.2), 40.98 + U * i, 0.3)
    pl(marimba(note(n), 0.2), 40.98 + U * i, 0.4)
music[int(END * SR):] = 0
i_ = int(0.004 * SR)
music[int(END * SR) - i_: int(END * SR)] *= np.linspace(1, 0, i_)
master(np.pad(vo, (0, max(0, len(music) - len(vo))))[: len(music)], META, END)

# ================================================================ effects
swish = lambda d, lo=500, hi=4000: norm(bp(noise(d), lo, hi) * np.sin(np.pi * t_(d) / d) ** 2)
g_ = np.random.default_rng(9)


def burst(p=1.0):
    """a balloon: a crack, a body, a flap of rubber"""
    return np.tanh(mix(0.22, (norm(bp(noise(0.05), 900, 9000) * np.exp(-t_(0.05) * 90)), 0, 1.0), (norm(np.sin(glide(ramp_(0.09, (0, 520 * p), (1, 130 * p)))) * np.exp(-t_(0.09) * 38)), 0, 0.9), (swish(0.10, 2000, 7000), 0.05, 0.18)) * 1.8)


fx("pop1", mix(0.8, (burst(), 0, 1.0), (verb(burst(), 0.6, 0.6)[: int(0.7 * SR)], 0.0, 0.35)))
fx("sneeze", np.tanh(mix(1.3, (norm(bp(noise(0.5), 300, 5000) * np.exp(-t_(0.5) * 7)), 0, 1.0), (norm(sfx_boom(1.2)), 0, 0.9), (norm(sfx_whip(0.3)), 0.02, 0.7)) * 1.5), 0.002, 0.2)
fx("popstorm", np.tanh(mix(1.7, *[(burst(0.7 + 0.8 * g_.uniform()), 1.15 * (k / 67) ** 0.8, 0.35 + 0.35 * g_.uniform()) for k in range(67)]) * 1.2), 0.002, 0.2)
fx("corkrain", mix(1.8, *[(tock(500 + 900 * g_.uniform(), 0.06), 0.1 + 1.4 * g_.uniform(), 0.2 + 0.4 * g_.uniform()) for _ in range(70)]), 0.01, 0.4)
fx("corkin", mix(0.14, (norm(plop(420, 0.08)), 0, 0.7), (squeak(0.05, 1100, 800, 0.4), 0, 0.35), (tock(620, 0.05), 0.03, 0.6)))
fx("drop", mix(1.4, (slide(1.1, (0, 88), (1, 52)), 0, 0.5), (norm(wind(1.3, 200, 1500, True)), 0, 0.8)), 0.02, 0.2)
fx("creaky", mix(1.3, (norm(creak(1.1, 70, 150)), 0, 0.9), (norm(creak(0.8, 180, 260)), 0.3, 0.4)), 0.03, 0.3)
fx("slidey", mix(0.9, (norm(bp(noise(0.8), 500, 2500) * np.sin(np.pi * t_(0.8) / 0.8)), 0, 0.6), (squeak(0.5, 800, 500, 0.6), 0.1, 0.3)))
fx("tip", mix(0.1, (tock(1250, 0.05), 0, 0.6), (tock(1900, 0.03), 0.0, 0.3)))
fx("rubber", mix(0.4, (squeak(0.28, 500, 760, 0.7), 0, 0.7), (squeak(0.12, 900, 700, 0.6), 0.22, 0.4)))
fx("wavey", swish(0.3, 500, 2500))


def blow(d):
    t = t_(d)
    return mix(d + 0.06, (norm(bp(noise(d), 500, 3000) * np.sin(np.pi * t / d) ** 0.6), 0, 0.6), (soft(np.sin(glide(ramp_(d, (0, 190), (1, 520)))) * 0.5, 0.02, 0.03), 0, 0.4), (squeak(0.06, 900, 1500, 0.5), d - 0.02, 0.6))


fx("blow1", blow(0.24))
fx("blow2", blow(0.12))
fx("pump", mix(0.24, (swish(0.12, 700, 3500), 0, 0.8), (squeak(0.08, 600, 420, 0.5), 0.10, 0.4), (tock(400, 0.05), 0.12, 0.5)))
fx("rise", mix(2.4, (norm(wind(2.3, 200, 2600, True)), 0, 1.0), (slide(2.0, (0, 50), (1, 84)), 0.0, 0.22)), 0.2, 0.3)
fx("crackice", mix(0.6, (bits(0.5, 16, (2300, 3400, 5200), 60), 0, 0.8), (squeak(0.2, 2400, 2900, 0.6), 0.1, 0.15)))
fx("teeth", mix(0.8, *[(tock(2300 + 200 * (i % 2), 0.02), 0.055 * i, 0.5) for i in range(12)]))
fx("space", norm(lp(noise(3.6), 260)) * 0.8 + 0.12 * norm(np.sin(2 * np.pi * 1760 * t_(3.6)) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.7 * t_(3.6)))), 0.4, 0.4)
fx("popin", mix(0.5, (norm(plop(260, 0.16)), 0, 0.8), (swish(0.25, 500, 3000), 0, 0.5)))
fx("bristle", mix(0.4, (bits(0.3, 30, (1800, 2600, 3900), 70), 0, 0.7), (ding(2900, 0.3), 0.12, 0.25)))
fx("poptune", mix(25 * U + 0.4, *[(burst(note(n) / 523.0), on * U, 0.8) for on, n in T], *[(burst(0.6 + 0.9 * g_.uniform()), on * U + 0.01 + 0.10 * g_.uniform(), 0.22) for on, n in T for _ in range(5)]), 0.002, 0.1)
fx("wind", norm(wind(2.6, 200, 1300, False)), 0.5, 0.5)
fx("cloud", swish(0.8, 150, 1500))
fx("land", np.tanh(mix(1.6, (norm(sfx_boom(1.5)), 0, 1.0), (norm(sfx_thud(0.5, 55)), 0, 1.0), (bits(1.2, 34, (500, 800, 1300), 26), 0.05, 0.5), (norm(creak(0.5, 70, 130)), 0.15, 0.4)) * 1.5), 0.002, 0.3)
fx("grass", mix(0.35, (swish(0.18, 2500, 8000), 0, 0.6), (norm(sfx_thud(0.15, 150)), 0.06, 0.5)))
fx("yay", verb(mix(1.2, *[(norm(soft(vox(note(ramp_(0.8, (0, 60 + 2 * k), (0.2, 66 + 2 * k), (1, 63 + 2 * k))), [(850, 160, 1.0), (1500, 200, 0.6), (3000, 400, 0.25)], 0.8, 0.05, 8000), 0.03, 0.2)), 0.03 * k, 0.3) for k in range(6)]), 0.5, 0.25)[: int(1.3 * SR)], 0.01, 0.3)
fx("hugsqueak", mix(0.5, (squeak(0.3, 420, 620, 0.5), 0, 0.6), (norm(sfx_thud(0.2, 120)), 0, 0.5)))
fx("dig", mix(0.6, (bits(0.5, 40, (300, 500, 900), 40), 0, 0.9), (norm(plop(180, 0.2)), 0.22, 0.9), (tock(1500, 0.05), 0.24, 0.3)))
fx("ground", np.tanh(mix(0.9, (norm(sfx_thud(0.5, 62)), 0, 1.0), (bits(0.8, 30, (400, 700, 1100), 30), 0.02, 0.6), (norm(creak(0.3, 90, 150)), 0.05, 0.4)) * 1.4), 0.002, 0.2)
d = 4.0
bird = np.zeros(int(d * SR))
for i in range(9):
    f = rs.uniform(2600, 4200)
    for j in range(int(rs.integers(2, 5))):
        q = t_(0.07)
        place(bird, soft(np.sin(glide(f * (1 + 0.12 * np.sin(np.pi * q / 0.07)))), 0.01, 0.02), 0.42 * i + 0.09 * j, 0.25)
fx("birds", bird + 0.10 * norm(bp(noise(d), 300, 1500)), 0.2, 0.3)
print("effects written", len([f for f in os.listdir(OUT) if f.endswith(".wav")]))
