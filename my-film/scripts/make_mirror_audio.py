"""Soundtrack + SFX for "What if mirrors showed 5 seconds into the future?" (all synthesised).

Run: python3 scripts/make_mirror_audio.py   -> writes public/mirror/*.wav
"""
import os

exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "audiokit.py")).read())
setup("mirror", 5205)

BOOP = [[50, 53, 57, 60], [55, 59, 62, 65], [52, 55, 59, 62], [57, 60, 64, 67]]  # Dm7 G7 Em7 Am7
MEL = [(0.0, 74, 0.2), (0.25, 77, 0.2), (0.5, 81, 0.35), (1.0, 79, 0.2), (1.5, 76, 0.4), (2.25, 74, 0.2), (2.5, 72, 0.4)]
# 0-12.8 bathroom bop: plucks + glock, light hats
groove(0.0, 12.8, [c[:3] for c in BOOP], MEL, gain=0.62, kicks=False)
arp(3.2, 12.8, BOOP, step=0.25, octave=12, g=0.08)
for at in [1.25, SQUIRT := 5.8]:
    pass
# 12.8-17.2 sneaky
sneak(12.8, 17.2, 0.9)
# 17.2-21.2 punchline groove
groove(17.4, 21.2, [[48, 52, 55], [53, 57, 60]], [(0.0, 79, 0.2), (0.5, 84, 0.3)], gain=0.6)
# 21.2-26.4 tension under the "watch me": ticking strings rising
for i, at in enumerate(np.arange(21.2, 26.4, 1.3)):
    place(music, strings([note(57 + i), note(64 + i)], 1.4, 1500), at, 0.4)
# 26.4-29.8 the dance: silly kazoo-ish groove
groove(26.4, 29.8, [[53, 57, 60], [55, 59, 62]], [(0.0, 77, 0.15), (0.25, 81, 0.15), (0.5, 84, 0.15), (0.75, 81, 0.15), (1.0, 77, 0.3)], gain=0.7, swing=0.05)
# 29.8-33.2 calm bop again
groove(29.8, 33.2, [c[:3] for c in BOOP], MEL, gain=0.5, kicks=False)
# 33.2-38.4 dread: drone, heartbeat, rising cluster
place(music, strings([note(38), note(45), note(46)], 5.3, 700), 33.2, 0.6)
for i, at in enumerate(np.arange(33.6, 38.4, 0.8 - 0.0)):
    place(music, tom(55, 0.5), at, 0.45)
    place(music, tom(55, 0.5), at + 0.22, 0.3)
place(music, sfx_riser(2.5, 200, 1200), 35.9, 0.6)
# 38.4-42 hit then a held, eerie chord
place(music, strings([note(49), note(56), note(61)], 3.6, 900), 38.6, 0.55)
# 42-46.5 the mirror's view: music box
for i, n in enumerate([81, 77, 74, 72, 74, 77, 81, 76]):
    place(music, glock(note(n), 1.6), 42.2 + i * 0.5, 0.35)
place(music, strings([note(45), note(52)], 4.3, 700), 42.0, 0.4)
# 46.5-54.6 awkward hello: soft lounge, then it degrades
sultry(46.5, 54.6, 0.75)
i0, i1 = int(52.4 * SR), int(54.6 * SR)
crush = np.linspace(1, 0.15, i1 - i0)
seg = music[i0:i1]
music[i0:i1] = np.round(seg * 6) / 6 * crush
gain(54.6, 56.1, 0.0)
# 56.1-60 outro: soft glock motif
for at, n, d in MEL:
    place(music, glock(note(n + 12), 1.4), 56.3 + at, 0.35)
place(music, strings([note(50), note(57), note(62)], 3.6, 1200), 56.2, 0.4)
for d in [8.6, 13.2]:
    gain(d, d + 0.35, 0.2)
gain(BOO := 17.2, BOO + 0.2, 0.3)
finish(fade_at=59.0)

# ---------------- sfx ----------------
t = t_(4.0)
write("room.wav", lp(noise(4.0), 300) * 0.25 * np.minimum(1, t / 0.4) * np.minimum(1, (4.0 - t) / 1.0) + bp(noise(4.0), 3000, 6000) * 0.01)
br = np.zeros(int(1.3 * SR))
for i in range(10):
    tt = t_(0.09)
    place(br, bp(noise(0.09), 2500, 8000) * np.sin(np.pi * tt / 0.09), i * 0.12, 0.35)
write("brush.wav", br)
t = t_(0.35)
write("squirt.wav", np.sin(2 * np.pi * np.cumsum(700 + 900 * t) / SR) * np.exp(-t * 6) * 0.3 + bp(noise(0.35), 800, 4000) * np.exp(-t * 9) * 0.4)
write("sting.wav", sfx_stinger((392, 466, 587), 1.2))
t = t_(0.4)
write("splat.wav", lp(noise(0.4), 900) * np.exp(-t * 14) * 1.2 + np.sin(2 * np.pi * 90 * t) * np.exp(-t * 20) * 0.6)
t = t_(1.0)
sh = bp(noise(1.0), 2500, 10000) * np.exp(-t * 7) * 0.7
for i in range(12):
    place(sh, glock(note(96 + (i * 5) % 12), 0.3), 0.02 + rs.uniform(0, 0.4), 0.12)
write("shatter.wav", sh)
t = t_(0.5)
gl = np.sign(np.sin(2 * np.pi * np.cumsum(200 + 2000 * (np.floor(t * 30) % 3)) / SR)) * 0.25 * (np.floor(t * 40) % 2)
write("glitch.wav", gl * np.exp(-t * 3) + bp(noise(0.5), 3000, 9000) * 0.15 * np.exp(-t * 6))
t = t_(0.35)
write("slide.wav", bp(noise(0.35), 400, 2000) * np.sin(np.pi * t / 0.35) * 0.4)
write("whoosh.wav", sfx_whip(0.3) * 0.7)
t = t_(0.8)
write("door.wav", np.sin(2 * np.pi * np.cumsum(300 + 80 * np.sin(2 * np.pi * 3 * t)) / SR) * np.sin(np.pi * t / 0.8) * 0.15)
t = t_(0.08)
write("tiptoe.wav", bp(noise(0.08), 1500, 5000) * np.exp(-t * 60) * 0.6 + pizz(note(76), 0.08) * 0.3)
t = t_(0.5)
f = 180 + 60 * np.sin(np.pi * t / 0.5)
ph = 2 * np.pi * np.cumsum(f) / SR
v = sum(np.sin(k * ph) / k for k in range(1, 10))
write("boo.wav", bp(v, 300, 1500) * np.sin(np.pi * np.clip(t / 0.45, 0, 1)) * 0.5)
write("scream.wav", sfx_scream(0.9, 520))
write("thud.wav", sfx_thud())
t = t_(0.15)
write("poke.wav", np.sin(2 * np.pi * np.cumsum(900 - 600 * t / 0.15) / SR) * np.exp(-t * 18) * 0.6)
kz = np.zeros(int(1.8 * SR))
for i, nn in enumerate([65, 69, 72, 69, 65, 72, 77]):
    place(kz, sax(note(nn), 0.22, vib=11) * (1 + 0.6 * np.sign(np.sin(np.arange(int(0.22 * SR)) * 0.3))), i * 0.24, 0.3)
write("kazoo.wav", lp(kz, 2500))
lg = np.zeros(int(1.8 * SR))
for i in range(7):
    tt = t_(0.16)
    ff = 330 - i * 12
    ph = 2 * np.pi * np.cumsum(ff * (1 + 0.1 * tt)) / SR
    vv = sum(np.sin(k * ph) / k for k in range(1, 8))
    place(lg, bp(vv, 500, 2500) * np.sin(np.pi * tt / 0.16), i * 0.2, 0.45)
write("laugh.wav", lg)
write("dread.wav", strings([note(37), note(38)], 4.0, 400) * 0.9 + sub(36, 4.0) * 0.4)
write("turn.wav", sfx_riser(0.9, 300, 900) * 1.2)
write("hit.wav", sfx_boom(1.8) * 0.8 + sfx_stinger((277, 330, 415), 1.8) * 0.6)
t = t_(1.2)
write("rec.wav", np.sin(2 * np.pi * 1000 * t) * 0.25 * ((t % 0.6) < 0.08))
t = t_(2.6)
write("static.wav", bp(noise(2.6), 1000, 9000) * 0.3 * np.minimum(1, t / 2.0))
t = t_(0.5)
write("off.wav", np.sin(2 * np.pi * np.cumsum(800 * np.exp(-t * 8) + 40) / SR) * np.exp(-t * 6) * 0.6)
write("tick.wav", sfx_tick() * 1.2)
print("wrote", sorted(os.listdir(OUT)))
