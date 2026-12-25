"""Pip fell through the floor, and so did his fish. Every floor breaks on the beat (128 bpm). Pure story, no facts to check."""
import os

_d = os.path.dirname(os.path.abspath(__file__))
for f in ("audiokit.py", "v2voice.py", "v7kit.py", "v8kit.py", "v9kit.py", "v10kit.py"):
    exec(open(os.path.join(_d, f)).read())
PIP = "am_puck"

NAME = "fall"
setup(NAME, 631, bpm=128)
LINES = [
    ("hook", "Pip fell through the floor. So did his fish.", 0.1, 1.06),
    ("g1", "Got it.", 0.1, 1.1),
    ("l1", "Lost it.", 0.1, 1.1),
    ("g2", "Got it.", 0.1, 1.12),
    ("l2", "Lost it.", 0.1, 1.12),
    ("g3", "Got it!", 0.1, 1.18),
    ("l3", "Lost it!", 0.1, 1.18),
    ("umb", "Then he found an umbrella.", 0.1, 1.02),
    ("one", "It only holds one.", 0.1, 0.94),
    ("safe", "So the fish was safe.", 0.1, 0.96),
    ("care", "The fish didn't care.", 4.75, 0.98),
]
STARTS = {"g1": 3.2, "l1": 4.42, "g2": 6.75, "l2": 8.1, "g3": 10.1, "l3": 11.42, "umb": 16.05, "one": 18.55, "safe": 23.35, "care": 24.75}
vo, META, TOTAL = voice(NAME, LINES, speed=1.1, lead=0.05, starts=STARTS)
L = {m["id"]: m for m in META}
DUR = TOTAL
music = np.zeros(int(DUR * SR))
S = lambda k: L[k]["start"]
E = lambda k: L[k]["end"]
print(NAME, "total", round(TOTAL, 2), {k: (round(v["start"], 2), round(v["end"], 2)) for k, v in L.items()})
if os.environ.get("VO_ONLY"):
    raise SystemExit

# ---- the same beats as src/fall/path.ts ----
DUR = round(TOTAL * 60) / 60
PLAN = [("tea", 5), ("disco", 4), ("jungle", 4), ("ocean", 4), ("candy", 4), ("ice", 3), ("pinball", 2), ("crayon", 2), ("santa", 1),
        ("monster", 1), ("stone", 1), ("books", 0.5), ("popcorn", 0.5), ("moon", 0.5), ("rain", 0.5)]
ROOMS, _t = [], 0.0
for _n, _b in PLAN:
    ROOMS.append((_n, _t, _t + _b * BEAT))
    _t += _b * BEAT
SKY = _t
R0 = {n: a for n, a, b in ROOMS}
JELLY = R0["candy"] + 0.45 * 4 * BEAT
GRAB = S("umb") + 0.35
FWOOMP = E("umb") - 0.35
CATCH = FWOOMP + 0.75
RIP = S("one") - 0.25
FACE = E("one") + 0.05
HOOK = FACE + 0.95
LETGO = HOOK + 0.95
AWAY = LETGO + 0.75
SAFE = S("safe") - 0.15
CARE = S("care") - 0.12
SHUT = E("care") - 0.1
DIVE = SHUT + 0.4
MEET = DIVE + 4 * BEAT * 0.92
BED = MEET + 1.05
CREAK = DUR - 0.5
STEP = (MEET - DIVE - 0.3) / 4


def soft(x, a=0.004, r=0.02):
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


def cut(a, fn, ramp=0.03):
    """run fn(), then stop whatever it added dead at time a"""
    global music
    keep = music
    music = np.zeros_like(keep)
    fn()
    i, r = int(a * SR), int(ramp * SR)
    music[i - r:i] *= np.linspace(1, 0, r)
    music[i:] = 0
    music += keep


# ---- music: one tune all the way down, new instruments in every room ----
def chip(f, d=0.14):
    t = t_(d)
    return np.sign(np.sin(2 * np.pi * f * t)) * np.exp(-t * 14) * 0.4


def kazoo(f, d=0.22):
    t = t_(d)
    p = 2 * np.pi * f * t + 0.25 * np.sin(2 * np.pi * 6 * t)
    return bp(sum(np.sin(h * p) / h ** 0.5 for h in range(1, 9)), 500, 3500) * np.minimum(1, t / 0.02) * np.exp(-t * 6)


def wet(f, d=0.45):
    return lp(ep([f], d), 900) * 1.5


def mar(f, d=0.3):
    t = t_(d)
    return (np.sin(2 * np.pi * f * t) * np.exp(-t * 15) + 0.4 * np.sin(2 * np.pi * f * 3.9 * t) * np.exp(-t * 40))


CH = {"tea": (60, 64, 67, 72), "disco": (57, 60, 64, 69), "jungle": (53, 57, 60, 65), "ocean": (55, 59, 62, 67), "candy": (60, 64, 67, 72), "ice": (57, 60, 64, 69),
      "pinball": (53, 57, 60, 65), "crayon": (55, 59, 62, 67), "santa": (60, 64, 67, 72), "monster": (57, 60, 63, 69), "stone": (53, 57, 60, 65), "books": (55, 59, 62, 67),
      "popcorn": (56, 60, 63, 68), "moon": (58, 62, 65, 70), "rain": (59, 62, 65, 71)}
VOICE = {"tea": (glock, 12, 0.34), "disco": (chip, 12, 0.3), "jungle": (mar, 12, 0.6), "ocean": (wet, 12, 0.7), "candy": (glock, 24, 0.3), "ice": (glock, 19, 0.3), "pinball": (chip, 24, 0.32),
         "crayon": (kazoo, 12, 0.5), "santa": (glock, 24, 0.34), "monster": (pizz, 0, 0.8), "stone": (pizz, 12, 0.7), "books": (chip, 12, 0.3), "popcorn": (chip, 12, 0.32), "moon": (chip, 12, 0.34), "rain": (chip, 12, 0.36)}
PAT = (3, 2, 1, 2, 3, 3, 2, 1, 0, 1, 2, 3, 2, 1, 2, 3)


def ride(a, b, ch, voice, tr, g, k0, drums=1.0, sub=0.5):
    """the engine: kick, bass on the off beat, hats, claps, and the tune on eighths"""
    at, n = a, 0
    while at < b - 0.02:
        e = n % 2 == 0
        if e:
            place(music, kick(), at, 0.85 * drums)
            place(music, hat(), at, 0.2 * drums)
        else:
            place(music, bass(note(ch[0] - 24), BEAT * 0.5), at, 0.75)
            place(music, hat(0.06, True), at, 0.35 * drums)
        if n % 4 == 2:
            place(music, clap(), at, 0.42 * drums)
        place(music, voice(note(ch[PAT[(n + k0) % 16]] + tr)), at, g)
        if voice in (glock, mar, chip):
            place(music, voice(note(ch[PAT[(n + k0 + 3) % 16]] + tr)), at + BEAT / 4, g * 0.45)
        at += BEAT * sub
        n += 1
    place(music, strings([note(m) for m in ch[:3]], b - a + 0.1, 1500), a, 0.34)


def down():
    for i, (n, a, b) in enumerate(ROOMS):
        v, tr, g = VOICE[n]
        ride(a, b, CH[n], v, tr, g, (0, 0, 4, 0, 8, 0, 0, 4, 0, 0, 8, 0, 1, 2, 3)[i], 0.7 if n == "ocean" else 1.0)
        place(music, bass(note(CH[n][0] - 24), min(1.0, b - a)), a, 0.9)
        place(music, crash(0.9), a, 0.1)
    for r in range(8):
        place(music, tom(100 + 24 * (r % 3), 0.3), R0["jungle"] + r * BEAT / 2 + (BEAT / 4 if r % 2 else 0), 0.55)
    a = R0["santa"]
    for r in range(4):
        place(music, bells(0.09), a + r * BEAT / 4, 0.4)
    # the last eight floors climb
    place(music, soft(sfx_riser(SKY - a, 260, 2400), 0.05, 0.01), a, 0.6)
    k, at = 0, R0["books"] - 2 * BEAT
    while at < SKY - 0.02:
        place(music, clap(0.12), at, 0.16 + 0.03 * k)
        at += BEAT / 4 if at < R0["books"] else BEAT / 8
        k += 1


cut(SKY, down, 0.015)


# the open sky: hold your breath, then float
def air():
    place(music, soft(strings([note(n) for n in (43, 50, 55)], FWOOMP - SKY, 700), 0.1, 0.05), SKY, 0.3)


cut(FWOOMP, air)


def floaty():
    u = 0.21
    for i, n in enumerate((72, 76, 79, 84, 83, 79, 76)):
        place(music, glock(note(n), 1.2), FWOOMP + 0.06 + i * u, 0.3)
        if i % 2 == 0:
            place(music, pizz(note((48, 55, 52, 55)[i // 2]), 0.4), FWOOMP + 0.06 + i * u, 0.5)
    place(music, strings([note(n) for n in (60, 64, 67, 71)], RIP - FWOOMP + 0.2, 1700), FWOOMP, 0.4)


cut(RIP, floaty, 0.05)


def worry():
    place(music, soft(strings([note(n) for n in (57, 60, 63)], FACE - RIP + 0.1, 1100), 0.1, 0.1), RIP, 0.5)
    for i in range(4):
        place(music, pizz(note((69, 68, 66, 65)[i]), 0.3), RIP + 0.2 + i * 0.32, 0.5)


cut(FACE + 0.05, worry, 0.08)

# the goodbye: the same tune, slowly. Nobody talks until it has finished
u = (SAFE - FACE - 0.1) / 8
SLOW = [(0, 72, 1.4), (1, 71, 1), (2, 69, 1.4), (3, 67, 1), (4, 76, 1.6), (5, 74, 1), (6, 72, 1), (7, 71, 1.6)]
for i, n, d in SLOW:
    x = FACE + 0.1 + i * u
    place(music, glock(note(n + 12), 1.8), x, 0.4)
    place(music, ep([note(n)], 1.4), x, 0.5)
for i, ch in enumerate(((45, 57, 60, 64), (41, 53, 57, 60), (48, 55, 60, 64), (43, 55, 59, 62))):
    x = FACE + 0.1 + i * 2 * u
    place(music, strings([note(n) for n in ch], 2 * u + 0.5, 1500 + 700 * (i == 2)), max(0, x - 0.12), 0.62 + 0.3 * (i == 2))
    place(music, bass(note(ch[0] - (12 if i != 2 else 0)), 1.2), x, 0.4)
for i, n in enumerate((69, 64, 60)):
    place(music, glock(note(n + 12), 1.8), SAFE + 0.2 + i * 0.5, 0.26)
place(music, soft(strings([note(n) for n in (45, 57, 64)], CARE - SAFE, 900), 0.2, 0.1), SAFE, 0.34)


def brave():
    at, k = CARE + 0.4, 0
    while at < SHUT - 0.02:
        place(music, clap(0.1), at, 0.1 + 0.03 * k)
        at += BEAT / 8
        k += 1
    place(music, soft(strings([note(n) for n in (43, 50, 55, 62)], SHUT - CARE - 0.3, 2400) * np.linspace(0.1, 1, int((SHUT - CARE - 0.3) * SR)) ** 1.5, 0.05, 0.01), CARE + 0.3, 0.8)


cut(SHUT, brave, 0.01)


# her dive: everything at once
def dive():
    e = BEAT * 0.46
    for i, ch in enumerate(((53, 57, 60, 65), (55, 59, 62, 67), (57, 60, 64, 69), (55, 59, 62, 67))):
        a = DIVE + i * BEAT * 0.92
        for k in range(4):
            x = a + k * e / 2
            if k % 2 == 0:
                place(music, kick(), x, 0.9)
            else:
                place(music, hat(0.06, True), x, 0.35)
            place(music, bass(note(ch[0] - 24), e / 2), x, 0.7)
            place(music, chip(note(ch[(3, 2, 1, 3)[k]] + 12)), x, 0.32)
            place(music, glock(note(ch[(3, 2, 1, 3)[k]] + 24), 0.5), x, 0.3)
        place(music, clap(), a + e, 0.5)
        place(music, strings([note(n) for n in ch], BEAT, 3200), a, 0.8)
        place(music, crash(0.8), a, 0.12)


cut(MEET, dive, 0.02)
# caught: the big warm chord, then home
place(music, strings([note(n) for n in (48, 55, 60, 64, 67)], BED - MEET + 0.5, 3000), MEET, 1.1)
place(music, bass(note(36), 1.2), MEET, 0.8)
place(music, crash(1.6), MEET, 0.16)
for i, n in enumerate((84, 88, 91, 96, 91, 88)):
    place(music, glock(note(n), 1.2), MEET + 0.04 + i * 0.16, 0.36)


def home():
    for i, n in enumerate((79, 76, 72, 74, 72)):
        place(music, glock(note(n), 1.1), BED + 0.12 + i * 0.22, 0.3)
        place(music, pizz(note((48, 55, 52, 55, 48)[i]), 0.35), BED + 0.12 + i * 0.22, 0.5)
    place(music, strings([note(n) for n in (60, 64, 67)], CREAK - BED, 1500), BED, 0.36)


cut(CREAK, home, 0.02)

LEVELS = [(0, -16), (R0["ocean"], -21), (R0["candy"], -16), (SKY, -31), (FWOOMP, -22), (RIP, -27), (FACE, -24), (LETGO - 0.05, -20.5), (SAFE, -28), (CARE + 0.3, -21), (SHUT, None), (DIVE, -13.5), (MEET, -14), (BED, -20), (CREAK, None), (DUR, None)]
gains = np.ones_like(music)
for (a, lv), (b, _) in zip(LEVELS, LEVELS[1:]):
    i, j = int(a * SR), int(b * SR)
    if lv is not None:
        gains[i:j] = 10 ** ((lv + 4) / 20) / np.sqrt(np.mean(music[i:j] ** 2))
r = int(0.02 * SR)
gains = np.convolve(np.pad(gains, r, mode="edge"), np.ones(r) / r, mode="same")[r:-r]
music *= gains
over = np.abs(music) > 0.7
music[over] = np.sign(music[over]) * (0.7 + 0.3 * np.tanh((np.abs(music[over]) - 0.7) / 0.3))
finish(fade_at=DUR - 0.05)


# ---- effects ----
def fx(name, x, a=0.002, r=0.03):
    write(f"{name}.wav", soft(x, a, r))


def smash(bits, d=1.1, low=62, body=(250, 2600), g=1.0):
    """a floor going: weight, crunch, then bits"""
    t = t_(d)
    x = np.sin(2 * np.pi * np.cumsum(low * (1 + 1.6 * np.exp(-t * 30))) / SR) * np.exp(-t * 9) * 1.1
    x += bp(noise(d), *body) * np.exp(-t * 16) * 1.3 * g
    for k in range(9):
        at = 0.02 + 0.3 * rs.uniform(0, 1) ** 1.6
        x += np.where(t > at, 1, 0) * bp(noise(d), body[0], body[1]) * np.exp(-np.maximum(0, t - at) * 45) * rs.uniform(0.2, 0.6) * g
    for f, n, dec, amp in bits:
        for _ in range(n):
            at = rs.uniform(0.02, 0.6)
            m = f * rs.uniform(0.75, 1.4)
            q = np.maximum(0, t - at)
            x += (t > at) * np.sin(2 * np.pi * m * q) * np.exp(-q * dec) * amp * rs.uniform(0.3, 1)
    return x


wood = [(420, 10, 40, 0.3)]
fx("fbed", smash(wood, body=(200, 2200)))
fx("ftea", smash(wood + [(2900, 14, 22, 0.22), (4300, 10, 30, 0.14)]))
fx("fdisco", smash([(3800, 26, 26, 0.18), (5600, 18, 30, 0.12), (900, 6, 14, 0.12)], body=(700, 6000)))
fx("fjungle", smash([(300, 12, 30, 0.35)], body=(150, 1500)) + 0.5 * bp(noise(1.1), 2500, 8000) * np.exp(-t_(1.1) * 6))
fx("focean", mix(1.0, (splash(1.0, 1.2) * np.exp(-t_(1.0) * 4.5), 0, 1.6), (smash([], body=(120, 900)), 0, 0.8)), r=0.2)
fx("splatcake", mix(0.6, (lp(noise(0.5), 1400) * np.exp(-t_(0.5) * 14), 0, 1.0), (pop(700, 160, 0.16), 0, 0.8), (sfx_thud(0.25, 120), 0, 0.8), *[(pop(900, 1500, 0.05), 0.12 + 0.05 * i, 0.25) for i in range(6)]))
fx("fcandy", smash([(1700, 26, 40, 0.24), (2500, 22, 45, 0.2)], body=(500, 4200)))
fx("fice", smash([(4600, 34, 16, 0.2), (6800, 24, 22, 0.13), (3100, 12, 14, 0.18)], body=(1500, 9000)))
fx("fpin", mix(1.1, (smash([(1200, 10, 12, 0.2)], body=(300, 5000)), 0, 1.0), (chip(1568, 0.3), 0.02, 0.8), (chip(2093, 0.4), 0.09, 0.8)))
fx("fpaper", smash([], body=(900, 7000)))
fx("fbox", smash(wood, body=(250, 3000)))
fx("fsoft", smash([(180, 6, 18, 0.4)], body=(120, 900)))
fx("fstone", smash([(700, 16, 50, 0.4)], low=48, body=(180, 3000)))
fx("fquick", smash([(1500, 12, 40, 0.25)], d=0.6, body=(300, 5000)))
t = t_(0.7)
fx("jelly", np.sin(2 * np.pi * np.cumsum(150 + 210 * t / 0.7 + 60 * np.exp(-t * 3) * np.sin(2 * np.pi * 9 * t)) / SR) * np.exp(-t * 4) * (1 + 0.4 * np.sin(2 * np.pi * 18 * t)) + 0.4 * lp(noise(0.7), 700) * np.exp(-t * 20))
for i, f in enumerate((988, 1175, 1319, 1568)):
    fx(f"ping{i}", mix(0.5, (chip(f, 0.3), 0, 0.8), (ding(f * 2, 0.45), 0, 0.6), (sfx_thud(0.12, 160), 0, 0.7)))
fx("got", mix(0.6, (pop(400, 1500, 0.12), 0, 0.7), (glock(note(88), 0.5), 0.02, 0.7), (glock(note(95), 0.5), 0.08, 0.7)))
fx("lost", mix(0.45, (stretch(0.4, 900, 240), 0, 0.8), (pop(1300, 300, 0.14), 0, 0.5)))
d = SKY + 0.1
t = t_(d)
fx("rush", bp(noise(d), 300, 2600) * (0.25 + 0.75 * (t / d) ** 1.4) * (0.75 + 0.25 * np.sin(2 * np.pi * 1.1 * t)), 0.05, 0.05)
d = FWOOMP - SKY + 0.06
t = t_(d)
fx("air", (bp(noise(d), 250, 1500) + 0.5 * bp(noise(d), 1500, 5000)) * (0.8 + 0.2 * np.sin(2 * np.pi * 3 * t)), 0.03, 0.04)
d = SAFE + 2.4 - FWOOMP
t = t_(d)
fx("breeze", bp(noise(d), 300, 1100) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.35 * t + 1)), 0.4, 0.5)
fx("fwoomp", mix(0.9, (fwoom(0.7), 0, 0.9), (sfx_thud(0.3, 95), 0.02, 1.0), (bp(noise(0.25), 400, 3000) * np.exp(-t_(0.25) * 22), 0, 1.2)))
fx("plunk", mix(1.0, (splash(0.9, 0.5), 0.02, 0.8), (sfx_thud(0.25, 150), 0, 1.0), (ding(1760, 0.6), 0, 0.35)))
fx("ribs", mix(1.2, (creak(0.6, 260, 700), 0, 0.8), (ding(2400, 0.2), 0.22, 0.4), (ding(2900, 0.2), 0.48, 0.4), (creak(0.5, 320, 900), 0.6, 0.8), (ding(3300, 0.2), 0.86, 0.4)))
fx("clink", mix(0.6, (ding(2093, 0.5), 0, 0.6), (ding(3136, 0.4), 0.03, 0.3), (tock(1200), 0, 0.7)))
t = t_(1.5)
fx("away", bp(noise(1.5), 500, 3000) * np.exp(-t * 1.7) * np.minimum(1, t / 0.12) + 0.12 * np.sin(2 * np.pi * np.cumsum(1300 * np.exp(-t * 0.8)) / SR) * np.exp(-t * 1.6) * np.minimum(1, t / 0.1))
fx("shut", mix(0.5, (bp(noise(0.16), 600, 5000) * np.linspace(0.2, 1, int(0.16 * SR)), 0, 0.8), (tock(900), 0.12, 1.0), (sfx_thud(0.16, 210), 0.12, 0.7)))
fx("squeak", mix(0.3, (stretch(0.14, 1400, 2000), 0, 0.5), (stretch(0.12, 2000, 1500), 0.14, 0.5)))
t = t_(1.9)
fx("divew", (bp(noise(1.9), 400, 4500) * (0.4 + 0.6 * t / 1.9) + 0.25 * np.sin(2 * np.pi * np.cumsum(500 + 900 * t / 1.9) / SR)) * np.minimum(1, t / 0.05), 0.01, 0.08)
fx("bed", mix(1.3, (sfx_thud(0.5, 75), 0, 1.0), (creak(0.35, 500, 900), 0.05, 0.35), (lp(noise(0.5), 1500) * np.exp(-t_(0.5) * 12), 0, 0.8), (creak(0.3, 600, 800), 0.42, 0.25), (splash(0.7, 0.4), 0.05, 0.4)))
fx("crk", mix(0.5, *[(bp(noise(0.08), 400, 4500) * np.exp(-t_(0.08) * 60), 0.02 + 0.055 * i + 0.02 * rs.uniform(), 0.5 + 0.1 * i) for i in range(8)], (creak(0.45, 120, 260), 0, 0.7)))
print("effects written")
