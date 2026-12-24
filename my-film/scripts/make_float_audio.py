"""Float: gravity goes off for one person, and a whole town holds on. Pure story, no facts to check."""
import os

_d = os.path.dirname(os.path.abspath(__file__))
for f in ("audiokit.py", "v2voice.py", "v7kit.py", "v8kit.py", "v9kit.py"):
    exec(open(os.path.join(_d, f)).read())
PIP, LEM = "am_puck", "bm_george"

NAME = "float"
setup(NAME, 113, bpm=112)
LINES = [
    ("hook", "Gravity just switched off. But only for Pip.", 0.1, 1.1),
    ("up", "So he fell. Up.", 0.42, 1.08),
    ("got", "Got you!", 1.0, 1.15, None, LEM),
    ("nope", "Nope.", 0.5, 1.0),
    ("chain", "The baker grabbed Lemon. The postman grabbed the baker. The dog grabbed the postman.", 0.2, 1.27),
    ("town", "And then, the whole town.", 0.28, 1.1),
    ("let", "Let go! You'll fall!", 1.15, 1.05, None, PIP),
    ("nobody", "Nobody let go.", 0.5, 0.95),
    ("never", "Gravity never came back. So somebody always holds on.", 7.35, 1.08),
    ("turn", "Your turn.", 1.1, 0.9),
]
vo, META, TOTAL = voice(NAME, before(LINES, tail=1.4), speed=1.1, lead=0.1)
L = {m["id"]: m for m in META}
DUR = TOTAL
music = np.zeros(int(DUR * SR))
S = lambda k: L[k]["start"]
E = lambda k: L[k]["end"]
W = lambda k, i: L[k]["words"][i]["s"]
print(NAME, "total", round(TOTAL, 2), {k: (round(v["start"], 2), round(v["end"], 2)) for k, v in L.items()})
print({k: [(w["w"], w["s"]) for w in v["words"]] for k, v in L.items()})
if os.environ.get("VO_ONLY"):
    raise SystemExit

# the same clock as src/float/timeline.ts
SLIP = E("hook") - 0.02
POPS = [0.42, 0.98, 1.36, 1.74, SLIP - 0.38]
RISE = SLIP + 0.38
GOT = S("got") - 0.55
CATCH = S("got") + 0.1
NOPE = S("nope") - 0.05
G1, C1 = S("chain") - 0.12, W("chain", 2) + 0.1
G2, C2 = W("chain", 4) - 0.1, W("chain", 6) + 0.1
G3, C3 = W("chain", 9) - 0.1, W("chain", 11) + 0.1
TOWN = E("chain") + 0.06
LETGO = S("let") - 0.2
NOBODY = S("nobody") - 0.14
DIVE = E("nobody") - 0.12
POLE = DIVE + 2.2
TIGHT = POLE + 0.54
HAUL = TIGHT + 0.72
DOWN = HAUL + 1.15
HOME = DOWN + 1.0
S1 = S("never") - 0.12
FINAL = E("never") + 0.22
OPEN = FINAL + 0.95
LEAVE = DUR - 0.62
C, F, G, Am, Em, Dm = (60, 64, 67, 72), (57, 60, 65, 69), (59, 62, 67, 71), (57, 60, 64, 69), (55, 59, 64, 67), (57, 62, 65, 69)


def tune(at, notes, step, g=0.4, up=0, voice="glock"):
    for n, d in notes:
        if n and at < DUR - 0.1:
            place(music, glock(note(n + up), 1.5) if voice == "glock" else strings([note(n + up)], d * step + 0.35, 2600), at, g)
        at += d * step


def swell(ch, a, b, g=0.6, br=1700):
    pad(list(ch), max(0, a - 0.06), b, br, g)


THEME = [(67, 1), (72, 1), (76, 1.5), (74, 0.5), (72, 1), (79, 2), (76, 1), (77, 1), (76, 1), (74, 1), (72, 2)]

# 0. hanging on
mystery(0, SLIP - 0.1, seq=((57, 60, 64, 71), (56, 59, 64, 68)), g=1.05, step=0.17)
place(music, sfx_riser(SLIP - 0.8, 260, 1300), 0.8, 0.3)
# 1. up he goes, cheerfully
comedy(RISE + 0.02, NOPE - 0.02, g=0.95)
place(music, marimba(note(55), 0.5), NOPE + 0.12, 0.9)
place(music, marimba(note(48), 0.7), NOPE + 0.36, 0.9)
# 2. grab, grab, grab: one more layer each time
chase(G1, G2, 48, 0.55, hats=False)
chase(G2, G3, 50, 0.62)
chase(G3, TOWN, 52, 0.7)
for i, c in enumerate((C1, C2, C3)):
    place(music, ep([note(n + 2 * i) for n in (60, 64, 67, 72)], 0.9), c, 0.7)
    tune(c, [(72 + 2 * i, 0.5), (76 + 2 * i, 0.5), (79 + 2 * i, 1)], 0.24, 0.3)
# 3. the whole town
chase(TOWN, LETGO - 0.05, 53, 0.72)
arp(TOWN, LETGO - 0.05, [(65, 69, 72, 77)], step=0.12, g=0.26)
swell((53, 60, 65, 69), TOWN, LETGO, 0.7, 2000)
place(music, sfx_riser(LETGO - TOWN, 200, 2400), TOWN, 0.4)
# 4. the edge of the sky
swell((57, 64, 69, 71), LETGO, NOBODY + 0.1, 0.62, 900)
tune(LETGO + 0.1, [(88, 1), (83, 1), (81, 1)], 0.42, 0.22)
# 5. nobody let go
swell(F, NOBODY, DIVE + 0.15, 0.75, 1300)
tune(NOBODY + 0.05, [(69, 1), (72, 1), (77, 1)], 0.38, 0.34)
# 6. all the way down: the tune arrives
d6 = (POLE - DIVE) / 2
swell(Am, DIVE, DIVE + d6, 0.85, 2100)
swell(G, DIVE + d6, POLE + 0.05, 1.0, 2700)
tune(DIVE, THEME[:7], (POLE - DIVE) / 8.4, 0.5, 0, "strings")
place(music, sfx_riser(POLE - DIVE, 180, 2600), DIVE, 0.5)
at = DIVE
while at < POLE - 0.05:
    k = (at - DIVE) / (POLE - DIVE)
    place(music, tom(74 + 40 * k, 0.5), at, 0.5 + 0.55 * k)
    at += 0.275 if k < 0.6 else 0.1375
place(music, sfx_boom(1.6), POLE, 0.9)
swell((60, 67, 72, 76), POLE, TIGHT + 0.1, 1.0, 2800)
# 7. it holds: one breath
swell((53, 60, 69), TIGHT + 0.02, HAUL + 0.05, 0.5, 1100)
tune(TIGHT + 0.12, [(76, 1), (77, 1)], 0.3, 0.3)
# 8. hand over hand
h = 0.38
for i, ch in enumerate((C, G, Am, F, C, G)):
    a = HAUL - 0.1 + i * h
    if a > HOME - 0.05:
        break
    b = min(HOME + 0.05, a + h)
    swell(ch, a, b + 0.1, 1.05, 3000)
    place(music, kick(), a, 1.0)
    place(music, tom(70, 0.6), a, 0.9)
    place(music, clap(), a + h / 2, 0.5)
    place(music, bass(note(ch[0] - 12), h), a, 0.8)
tune(HAUL - 0.1, [(72, 1), (74, 1), (76, 1), (77, 1), (79, 1), (83, 1)], h, 0.62, 0, "strings")
tune(HAUL - 0.1, [(84, 1), (86, 1), (88, 1), (89, 1), (91, 1), (95, 1)], h, 0.34)
# 9. home
place(music, sfx_boom(1.4), HOME + 0.34, 0.5)
swell((60, 64, 67, 72), HOME + 0.1, S1 + 0.1, 1.25, 2600)
swell((72, 76, 79, 84), HOME + 0.1, S1 + 0.1, 0.6, 3200)
tune(HOME + 0.34, [(84, 1), (88, 1), (91, 1), (96, 2)], 0.26, 0.42)
# 10. somebody always holds on
seq = [C, Am, F, G]
at, k = S1, 0
st = (FINAL - S1) / 24
while at < FINAL - 0.02:
    ch = seq[(k // 6) % 4]
    place(music, marimba(note(ch[(0, 2, 1, 3, 2, 1)[k % 6]] + 12), 0.4), at, 0.42)
    if k % 6 == 0:
        place(music, bass(note(ch[0] - 12), st * 5), at, 0.5)
        swell(ch, at, at + st * 6, 0.45, 1500)
    if k % 6 == 3:
        place(music, hat(), at, 0.25)
    at += st
    k += 1
# 11. your turn
swell(F, FINAL, OPEN + 0.2, 0.7, 1500)
swell((60, 64, 67, 74), OPEN + 0.15, LEAVE + 0.1, 0.85, 1700)
swell((57, 60, 64, 71), LEAVE, DUR, 0.6, 1800)
tune(FINAL + 0.05, [(67, 1), (72, 1), (76, 1.5), (74, 0.5), (72, 1), (79, 2.4), (76, 1)], 0.36, 0.42)
place(music, sfx_riser(0.6, 400, 1800), LEAVE, 0.3)
duck_under(vo, depth=0.45)
finish(fade_at=DUR - 0.04)
# the wordless part gets the whole room (+4.4 dB), everything with a voice over it stays back
tt_ = np.arange(len(music)) / SR
env_ = np.interp(tt_, [0, DIVE - 0.1, DIVE + 0.5, S1 - 0.35, S1 + 0.1, DUR], [0.6, 0.6, 1, 1, 0.6, 0.6])
music = music * (env_ if music.ndim == 1 else env_[:, None] if music.shape[0] == len(env_) else env_[None])
write("music.wav", music)

# ---------------- effects ----------------
write("pop.wav", pop(520, 1900, 0.12))
write("squeak.wav", bp(np.sin(2 * np.pi * np.cumsum(900 + 700 * t_(0.22) / 0.22 + 60 * np.sin(2 * np.pi * 38 * t_(0.22))) / SR), 500, 4000) * np.sin(np.pi * t_(0.22) / 0.22) * 0.5)
write("strain.wav", creak(0.8, 210, 330) * 0.8)
write("clang.wav", ding(740, 1.0) * 0.8 + sfx_thud(1.0, 160) * 0.7)
write("up.wav", wind(0.9, 300, 3200, True) * 0.9 + np.sin(2 * np.pi * np.cumsum(260 + 900 * (t_(0.9) / 0.9) ** 1.5) / SR) * np.sin(np.pi * t_(0.9) / 0.9) * 0.35)
write("aah.wav", say("Waaaah!", PIP, 1.0))
write("whoosh.wav", sfx_whip(0.42))
w_ = t_(1.6)
write("pour.wav", hp(noise(1.6), 2500) * 0.16 * np.sin(np.pi * w_ / 1.6) ** 0.5 + gurgle(1.6, 26) * 0.25)
c_ = t_(0.42)
write("coo.wav", np.sin(2 * np.pi * np.cumsum(430 + 60 * np.sin(2 * np.pi * 2.4 * c_)) / SR) * (0.6 + 0.4 * np.sin(2 * np.pi * 27 * c_)) * np.sin(np.pi * c_ / 0.42) ** 0.8)
write("step.wav", sfx_step())
write("grab.wav", sfx_thud(0.35, 150) * 1.1 + bp(noise(0.35), 500, 3800) * np.exp(-t_(0.35) * 26) * 0.8 + np.sin(2 * np.pi * np.cumsum(420 - 700 * t_(0.35)) / SR) * np.exp(-t_(0.35) * 11) * 0.5)
write("boing.wav", np.sin(2 * np.pi * np.cumsum(190 + 60 * np.sin(2 * np.pi * 9 * t_(0.7)) * np.exp(-t_(0.7) * 4)) / SR) * np.exp(-t_(0.7) * 5) * 0.8 + np.sin(4 * np.pi * np.cumsum(190 + 60 * np.sin(2 * np.pi * 9 * t_(0.7)) * np.exp(-t_(0.7) * 4)) / SR) * np.exp(-t_(0.7) * 7) * 0.35)
write("poof.wav", lp(noise(0.5), 1400) * np.exp(-t_(0.5) * 9) * 1.2)
fl = np.zeros(int(1.0 * SR))
for i in range(12):
    n0 = int(rs.uniform(0, 0.8) * SR)
    q = hp(noise(0.06), 1800) * np.sin(np.pi * t_(0.06) / 0.06) * rs.uniform(0.3, 0.8)
    fl[n0:n0 + len(q)] += q
write("paper.wav", fl)
b_ = t_(0.17)
bark = bp(np.tanh(4 * np.sin(2 * np.pi * np.cumsum(330 + 240 * np.sin(np.pi * b_ / 0.17)) / SR)) + noise(0.17) * 0.35, 300, 2600) * np.sin(np.pi * b_ / 0.17) ** 0.6
wf = np.zeros(int(0.5 * SR)); wf[:len(bark)] += bark; wf[int(0.24 * SR):int(0.24 * SR) + len(bark)] += bark * 0.85
write("bark.wav", wf)
write("chomp.wav", chomp())
write("wind.wav", bp(noise(2.6), 250, 1500) * (0.55 + 0.45 * np.sin(2 * np.pi * 0.7 * t_(2.6) + 1)) * np.minimum(1, t_(2.6) / 0.4) * np.minimum(1, (2.6 - t_(2.6)) / 0.5))
write("dive.wav", wind(2.3, 200, 4200, True) * 1.1)
write("twang.wav", sum(np.sin(2 * np.pi * f * t_(1.3)) * np.exp(-t_(1.3) * k) * a for f, k, a in ((196, 4, 0.8), (392, 5, 0.5), (590, 7, 0.35), (787, 9, 0.2))) + sfx_thud(1.3, 130) * 0.9 + ding(988, 1.3) * 0.25)
write("rope.wav", creak(0.6, 150, 260) * 0.9 + sfx_thud(0.6, 120) * 0.6)
ho = say("Heave!", "bm_george", 1.15); hp2 = say("Heave!", "am_michael", 1.1); hp3 = say("Heave!", "af_bella", 1.15)
mx = max(len(ho), len(hp2), len(hp3)); hv = np.zeros(mx)
for q in (ho, hp2, hp3):
    hv[: len(q)] += q * 0.8
write("heave.wav", hv)
ch_ = np.zeros(int(2.4 * SR))
for i in range(150):
    q = bp(noise(0.05), 900, 5500) * np.exp(-t_(0.05) * 90) * rs.uniform(0.2, 0.7); n0 = int(rs.uniform(0, 2.2) * SR); ch_[n0:n0 + len(q)] += q
for i in range(22):
    d = rs.uniform(0.5, 1.2); tt = t_(d); f = rs.uniform(260, 640); v = np.tanh(2 * np.sin(2 * np.pi * np.cumsum(f * (1 + 0.25 * np.sin(np.pi * tt / d)) + 8 * np.sin(2 * np.pi * 6 * tt)) / SR)); n0 = int(rs.uniform(0, 1.1) * SR); q = bp(v, 500, 2800) * np.sin(np.pi * tt / d) * 0.16; ch_[n0:n0 + len(q)] += q
write("cheer.wav", ch_ * np.minimum(1, (2.4 - t_(2.4)) / 0.8))
write("hug.wav", sfx_thud(0.5, 110) + bp(noise(0.5), 400, 2400) * np.sin(np.pi * t_(0.5) / 0.5) ** 2 * 0.6)
write("sniff.wav", bp(noise(0.28), 1200, 5200) * np.sin(np.pi * t_(0.28) / 0.28) ** 1.5 * 0.7)
write("bell.wav", ding(1318, 1.0) + ding(1760, 1.0) * 0.6)
write("tie.wav", bp(noise(0.25), 900, 4200) * np.sin(np.pi * t_(0.25) / 0.25) ** 2 * 0.7 + sfx_thud(0.25, 180) * 0.4)
sn = t_(1.0)
write("snore.wav", bp(np.tanh(3 * np.sin(2 * np.pi * 88 * sn)) * (0.5 + 0.5 * np.sin(2 * np.pi * 26 * sn)), 200, 1200) * np.sin(np.pi * sn) ** 1.2 * 0.6)
write("swish.wav", bp(noise(0.6), 600, 2800) * np.sin(np.pi * t_(0.6) / 0.6) ** 2 * 0.6)
write("gasp.wav", say("Oh!", PIP, 1.1))
