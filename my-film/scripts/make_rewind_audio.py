"""Soundtrack + SFX for "What if you could rewind 10 seconds?" (all synthesised).
The music itself plays backwards during every rewind.

Run: python3 scripts/make_rewind_audio.py   -> writes public/rewind/*.wav
"""
import os

exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "audiokit.py")).read())
setup("rewind", 7210)

C = [[48, 52, 55], [45, 48, 52], [41, 45, 48], [43, 47, 50]]  # C Am F G
MOTIF = [(0.0, 76, 0.2), (0.25, 79, 0.2), (0.5, 84, 0.3), (1.0, 83, 0.2), (1.25, 79, 0.2), (1.5, 76, 0.4), (2.0, 74, 0.2), (2.25, 72, 0.2), (2.5, 74, 0.5)]

# 0-3 bouncy hook (also the end, so the loop is seamless)
groove(0.0, 3.0, C, MOTIF, gain=0.75)
# 3-9 the magic remote: glock arps over a pad, light hats
for i, at in enumerate(np.arange(3.0, 9.0, 2.0)):
    ch = [[53, 57, 60, 64], [55, 59, 62, 65], [52, 55, 59, 64]][i % 3]
    place(music, strings([note(n) for n in ch], 2.1, 1800), at, 0.55)
arp(3.0, 9.0, [[65, 69, 72, 76], [67, 71, 74, 77], [64, 67, 71, 76]], step=0.125, g=0.12)
for at in np.arange(3.0, 9.0, BEAT):
    place(music, hat(), at + BEAT / 2, 0.25)
place(music, glock(note(96), 1.6), 3.5, 0.3)
# 9-18.2 game show groove, with stops on each reveal
GS = [[50, 53, 57], [55, 59, 62], [48, 52, 55], [53, 57, 60]]
groove(9.0, 18.2, GS, [(0.0, 74, 0.15), (0.25, 77, 0.15), (0.5, 81, 0.3), (1.0, 79, 0.15), (1.5, 77, 0.3)] * 1, gain=0.8, swing=0.04)
for at in [10.85, 13.05]:
    gain(at - 0.02, at + 0.35, 0.15)
# 18.2-21 suspicious: low pizz tiptoe + string tremolo
sneak(18.2, 21.0, 0.9)
place(music, strings([note(45), note(52)], 2.8, 900), 18.2, 0.45)
# 21-29 heroic: strings swell + timpani
for i, at in enumerate(np.arange(21.0, 29.0, 2.0)):
    ch = [[48, 55, 64], [53, 60, 65], [55, 62, 67], [48, 55, 64]][i % 4]
    place(music, strings([note(n) for n in ch], 2.1, 2200), at, 0.7)
    place(music, sub(note(ch[0] - 12), 2.0), at, 0.35)
for at in np.arange(21.0, 29.0, 1.0):
    place(music, tom(70, 0.6), at, 0.35)
gain(24.95, 25.15, 0.2)
# 29-33 jaunty again
groove(29.1, 33.0, C, [(0.0, 79, 0.2), (0.5, 84, 0.2), (1.0, 83, 0.2), (1.5, 79, 0.4)], gain=0.7)
# 33-39 the clock: minor pizz ostinato, ticking
for at in np.arange(33.0, 39.0, 0.25):
    k = int(round((at - 33.0) / 0.25))
    place(music, pizz(note([57, 60, 64, 60][k % 4] - 12)), at, 0.5)
    if k % 2 == 0:
        place(music, sfx_tick(), at, 0.35)
for at in np.arange(33.0, 39.0, 2.0):
    place(music, strings([note(57), note(60), note(64)], 2.1, 1200), at, 0.4)
# 39-44 old: slow, detuned music box version of the motif
for at, n, d in MOTIF:
    place(music, glock(note(n - 12) * 0.985, 1.6), 39.4 + at * 1.8, 0.4)
place(music, strings([note(45), note(52), note(57)], 5.0, 800), 39.0, 0.45)
# 44-45 riser into the press
place(music, sfx_riser(1.0, 300, 2400), 43.5, 0.8)
# 50.6-56 stuck: eerie minor music box + drone
for at, n, d in MOTIF:
    place(music, glock(note([75, 79, 84, 83, 79, 75, 74, 72, 74][MOTIF.index((at, n, d))]), 1.8), 50.9 + at * 1.6, 0.42)
place(music, strings([note(36), note(43), note(51)], 5.4, 600), 50.6, 0.5)
# 56-60 back to the hook groove (the video loops into its own start)
groove(56.0, 60.0, C, MOTIF + [(a + 2.0 + 1.0, n, d) for a, n, d in MOTIF[:3]], gain=0.75)

# ---- the music runs backwards during every rewind ----
RWS = [(1.45, 2.15)] + [(11.6, 12.2)] + [(14.8 + i * 0.68 + 0.5, 14.8 + i * 0.68 + 0.68) for i in range(5)] + [(23.4, 24.0), (28.5, 29.1), (34.0, 34.25), (35.2, 35.45), (36.4, 36.65), (37.6, 37.85), (59.42, 59.72)]
dry = music.copy()


def reverse_into(a, b, src_a, src_b):
    i0, i1 = int(a * SR), int(b * SR)
    s0, s1 = int(src_a * SR), int(src_b * SR)
    seg = dry[s0:s1][::-1]
    x = np.interp(np.linspace(0, len(seg) - 1, i1 - i0), np.arange(len(seg)), seg)
    ramp = int(0.01 * SR)
    x[:ramp] *= np.linspace(0, 1, ramp)
    x[-ramp:] *= np.linspace(1, 0, ramp)
    music[i0:i1] = x * 0.9


for a, b in RWS:
    L = (b - a) * 2.2
    reverse_into(a, b, max(0, a - L), a)
# the uncontrolled rewind: 44 seconds of music, backwards, in 5 seconds, accelerating
i0, i1 = int(45.0 * SR), int(50.0 * SR)
n = i1 - i0
u = np.linspace(0, 1, n)
pos = (44.4 - 43.5 * (u * u * (3 - 2 * u))) * SR
music[i0:i1] = np.interp(pos, np.arange(len(dry)), dry) * 0.8
gain(50.0, 50.6, 0.0)
gain(44.45, 45.0, 0.3)
finish(fade_at=59.95, drive=2.3)

# ---------------- sfx ----------------
t = t_(3.2)
amb = lp(noise(3.2), 450) * 0.35 * np.minimum(1, t / 0.3) * np.minimum(1, (3.2 - t) / 0.8)
for at in [0.4, 1.6, 2.5]:
    tt = t_(0.14)
    f = rs.uniform(2800, 3800) * (1 + 0.3 * np.sin(np.pi * tt / 0.14))
    place(amb, np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * tt / 0.14), at, 0.2)
write("street.wav", amb)
write("step.wav", sfx_step())
t = t_(0.5)
write("slip.wav", np.sin(2 * np.pi * np.cumsum(1800 - 1400 * t / 0.5) / SR) * np.exp(-t * 4) * 0.4 + bp(noise(0.5), 1500, 6000) * np.exp(-t * 10) * 0.2)
write("thud.wav", sfx_thud())
t = t_(0.4)
write("splat.wav", lp(noise(0.4), 900) * np.exp(-t * 14) * 1.2 + np.sin(2 * np.pi * 90 * t) * np.exp(-t * 20) * 0.6)
write("rw_long.wav", sfx_rewind(0.7))
write("rw_short.wav", sfx_rewind(0.3))
t = t_(0.06)
write("click.wav", bp(noise(0.06), 2000, 7000) * np.exp(-t * 90) + np.sin(2 * np.pi * 1800 * t) * np.exp(-t * 120) * 0.5)
t = t_(0.5)
write("boing.wav", np.sin(2 * np.pi * np.cumsum(220 + 300 * np.sin(np.pi * t / 0.5) * np.exp(-t * 3)) / SR) * np.exp(-t * 4) * 0.6)
ch = np.zeros(int(1.6 * SR))
for i, nn in enumerate([84, 88, 91, 96]):
    place(ch, glock(note(nn), 1.2), i * 0.07, 0.3)
write("chime.wav", ch)
t = t_(0.15)
write("shake.wav", lp(noise(0.15), 900) * np.exp(-t * 30) + np.sin(2 * np.pi * 110 * t) * np.exp(-t * 30) * 0.5)
t = t_(0.3)
write("hit.wav", np.sin(2 * np.pi * 160 * t) * np.exp(-t * 15) * 0.8 + bp(noise(0.3), 1000, 5000) * np.exp(-t * 25) * 0.5)
t = t_(0.6)
saw = 2 * ((t * 110) % 1) - 1
write("buzz.wav", lp(saw, 1200) * np.minimum(1, (0.6 - t) / 0.05) * 0.5)
dg = np.zeros(int(1.0 * SR))
place(dg, glock(note(88), 0.8), 0, 0.5)
place(dg, glock(note(95), 0.8), 0.09, 0.5)
write("ding.wav", dg)
t = t_(2.6)
write("suspense.wav", strings([note(44), note(45)], 2.6, 700) * 0.9 + sub(55, 2.6) * 0.3)
t = t_(0.7)
coo = sum(np.sin(2 * np.pi * f * t * (1 + 0.03 * np.sin(2 * np.pi * 7 * t))) for f in [380, 760]) * np.sin(np.pi * np.clip(t / 0.35, 0, 1)) ** 2
write("coo.wav", coo * 0.25)
fl = np.zeros(int(1.2 * SR))
for i in range(8):
    tt = t_(0.08)
    place(fl, bp(noise(0.08), 300, 2500) * np.sin(np.pi * tt / 0.08), i * 0.12, 0.5)
write("flap.wav", fl)
t = t_(0.35)
write("plop.wav", np.sin(2 * np.pi * np.cumsum(500 - 900 * t) / SR) * np.exp(-t * 12) * 0.5 + lp(noise(0.35), 1200) * np.exp(-t * 20) * 0.6)
write("whip.wav", sfx_whip())
fa = np.zeros(int(1.6 * SR))
for i, nn in enumerate([67, 72, 76, 79]):
    place(fa, sax(note(nn), 0.5 if i < 3 else 1.0), i * 0.13, 0.35)
write("fanfare.wav", fa)
st = np.zeros(int(2.2 * SR))
for i, nn in enumerate([62, 61, 60]):
    place(st, sax(note(nn - 12), 0.42, vib=3), i * 0.45, 0.5)
place(st, sax(note(59 - 12), 0.9, vib=7), 1.35, 0.5)
write("sadtrombone.wav", st)
sp = np.zeros(int(1.2 * SR))
for i, nn in enumerate([88, 91, 95, 100]):
    place(sp, glock(note(nn), 0.6), i * 0.06, 0.25)
write("sparkle.wav", sp)
# sneeze: "ah... CHOO"
t = t_(0.9)
ah = bp(noise(0.9), 600, 2400) * np.sin(np.pi * np.clip(t / 0.5, 0, 1)) * 0.3 * (t < 0.5)
choo = bp(noise(0.9), 1500, 7000) * np.exp(-np.maximum(0, t - 0.55) * 14) * (t >= 0.55) * 1.0
write("sneeze.wav", ah + choo)
kn = np.zeros(int(0.6 * SR))
for at in [0.0, 0.18]:
    place(kn, sfx_thud(0.15, 180), at, 0.7)
write("knock.wav", kn)
t = t_(0.2)
write("shutter.wav", bp(noise(0.2), 1500, 7000) * (np.exp(-t * 60) + 0.6 * np.exp(-np.maximum(0, t - 0.08) * 60) * (t > 0.08)))
t = t_(0.3)
write("stamp.wav", lp(noise(0.3), 700) * np.exp(-t * 30) * 1.2 + np.sin(2 * np.pi * 80 * t) * np.exp(-t * 25) * 0.7)
cn = np.zeros(int(1.3 * SR))
for i in range(22):
    place(cn, sfx_tick(), 1.1 * (i / 22) ** 0.7, 0.5)
write("counter.wav", cn)
ck = np.zeros(int(5.0 * SR))
for i in range(10):
    place(ck, sfx_tick(), i * 0.5, 0.5 if i % 2 == 0 else 0.3)
write("clock.wav", ck)
t = t_(0.6)
zp = bp(noise(0.6), 2000, 9000) * (np.abs(np.sin(2 * np.pi * 37 * t)) > 0.6) * np.exp(-t * 4) * 0.8
write("zap.wav", zp + np.sin(2 * np.pi * 60 * t) * np.exp(-t * 5) * 0.3)
write("scrub.wav", sfx_rewind(5.0) * 0.9 + sfx_riser(5.0, 400, 3000) * 0.6)
t = t_(0.5)
write("clunk.wav", sfx_thud(0.5, 55) * 1.1 + bp(noise(0.5), 300, 2000) * np.exp(-t * 40) * 0.5)
write("drone.wav", strings([note(36), note(37)], 3.4, 500) + sub(41, 3.4) * 0.3)
t = t_(1.1)
write("sigh.wav", bp(noise(1.1), 400, 1800) * np.sin(np.pi * t / 1.1) ** 1.5 * 0.6)
print("wrote", sorted(os.listdir(OUT)))
