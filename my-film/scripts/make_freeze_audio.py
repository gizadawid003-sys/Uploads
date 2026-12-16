"""Voiceover, music and SFX for "What if you stopped time?" (V2 format, PLAYBOOK v3: like moment + loop line).

Run: python3 scripts/make_freeze_audio.py -> public/freeze/*.wav and src/freeze/vo.json
The physics joke: if everything but you stops, photons stop too, so none reach your retina (blind);
air molecules stop, so they don't flow out of your way or into your lungs (a wall you can't breathe).
"""
import os

_d = os.path.dirname(os.path.abspath(__file__))
exec(open(os.path.join(_d, "audiokit.py")).read())
exec(open(os.path.join(_d, "v2voice.py")).read())
setup("freeze", 9127, bpm=118)

LEM = "bm_george"
LINES = [
    ("hook", "Never stop time. You'd go blind.", 0.25, 1.1),
    ("snap", "Snap. The whole world freezes.", 0.2, 1.15),
    ("first", "And obviously, you'd do this first.", 1.15, 1.2),
    ("but", "But light freezes too.", 0.15, 1.15),
    ("blind", "No light reaches your eyes. Total darkness.", 0.3, 1.2),
    ("air", "And the air is frozen solid. Every step is like walking into a wall.", 0.2, 1.2),
    ("breathe", "You can't even breathe it in.", 0.35, 1.2),
    ("most", "Most people think stopping time makes you a god. You'd be a statue in the dark.", 0.3, 1.2),
    ("back", "So you snap back.", 0.1, 1.2),
    ("achoo", "CHOO!", 0.6, 1.0, None, LEM),
    ("tache", "Why have I got a moustache?", 0.0, 1.05, None, LEM),
]
vo, META, TOTAL = voice("freeze", LINES, speed=1.2)
L = {m["id"]: m for m in META}
DUR = TOTAL + 0.5
music = np.zeros(int(DUR * SR))
print("total", round(TOTAL, 2), {k: (v["start"], v["end"]) for k, v in L.items()})
S = lambda k: L[k]["start"]
SNAP, FIRST, BUT, BLIND, AIR, BREATHE, MOST, BACK, ACHOO, TACHE = (S(k) for k in ["snap", "first", "but", "blind", "air", "breathe", "most", "back", "achoo", "tache"])

# hook: low drone + heartbeat
place(music, strings([note(38), note(44), note(49)], SNAP, 1000), 0.0, 0.5)
for at in np.arange(0.0, SNAP, 0.55):
    place(music, sfx_thud(0.25, 55), at, 0.5)
# frozen world: crystalline music box, no drums (time has stopped)
arp(SNAP + 0.3, BUT, [[72, 76, 79], [71, 74, 79], [69, 72, 76], [71, 74, 77]], step=BEAT / 4, octave=12, g=0.07, bright=1.2)
# the moustache: sneaky pizzicato
for i, n in enumerate([60, 63, 67, 63, 60, 67, 66, 63]):
    place(music, pizz(note(n)), FIRST + 0.2 + i * BEAT / 2, 0.3)
# light freezes: the music box slows and dies
place(music, sfx_stinger((147, 175, 208), 1.6), BUT, 0.35)
place(music, strings([note(34), note(41), note(46)], MOST - BLIND, 900), BLIND, 0.5)
for at in np.arange(BLIND, MOST, 0.7):
    place(music, sfx_thud(0.25, 50), at, 0.55)
place(music, sfx_riser(MOST - AIR, 120, 1200) * 0.4, AIR, 0.3)
# statue: hollow bell
place(music, glock(note(45), 2.5), MOST + 0.2, 0.4)
place(music, strings([note(33), note(40), note(45), note(48)], BACK - MOST, 700), MOST, 0.4)
# snap back: everything rushes in, upbeat bounce
gain(BACK + 0.55, BACK + 0.6, 1.0)
for i, at in enumerate(np.arange(BACK + 0.6, DUR, BEAT / 2)):
    if i % 2 == 0:
        place(music, kick(0.3), at, 0.35)
    else:
        place(music, tom(160, 0.15), at, 0.12)
    place(music, pizz(note([67, 71, 74, 71, 72, 76, 79, 76][i % 8])), at, 0.2)
duck_under(vo, depth=0.55)
finish(fade_at=DUR - 0.05)


def env(t, dur, a=0.05, r=0.3):
    return np.minimum(1, t / a) * np.clip((dur - t) / r, 0, 1)


write("whoosh.wav", sfx_whip(0.45))
# finger snap: a sharp bright click
d = 0.25
t = t_(d)
write("snap.wav", (bp(noise(d), 1800, 7000) * np.exp(-t * 60) * 1.6 + np.sin(2 * np.pi * 2600 * t) * np.exp(-t * 90) * 0.4))
# time stopping: reverse-swell into a glassy "ting" + low suck
d = 1.4
t = t_(d)
sw = np.flip(bp(noise(d), 400, 4000) * np.exp(-t * 3)) * 0.6
place(sw, glock(note(96), 1.0) * 0.8, d - 0.05 if d - 0.05 < d else 0, 1.0)
write("freeze.wav", sw[: int(d * SR)])
# time restarting: forward whoosh + rumble
d = 1.0
t = t_(d)
write("unfreeze.wav", bp(noise(d), 300, 5000) * np.exp(-t * 4) * 0.9 + sfx_thud(1.0, 60) * 0.6)
# marker squeak
d = 0.9
t = t_(d)
f = 2200 + 500 * np.sin(2 * np.pi * 5 * t)
write("squeak.wav", np.sin(2 * np.pi * np.cumsum(f) / SR) * (0.5 + 0.5 * np.sin(2 * np.pi * 7 * t) ** 2) * env(t, d, 0.03, 0.1) * 0.18)
write("thud.wav", sfx_thud(0.4, 90))
write("ding.wav", glock(note(88), 1.2))
write("gasp.wav", sfx_gasp(0.6))
write("splash.wav", bp(noise(0.6), 800, 6000) * np.exp(-t_(0.6) * 7) * 0.9)
write("buzz.wav", bp(np.sign(np.sin(2 * np.pi * 190 * t_(0.8))) * 0.3, 150, 2000) * env(t_(0.8), 0.8, 0.05, 0.2))
print("wrote", sorted(os.listdir(OUT)))
