"""Voiceover, music and SFX for "What if the Sun vanished?" (V2 format, PLAYBOOK v3: like moment + loop line).

Run: python3 scripts/make_sunout_audio.py -> public/sunout/*.wav and src/sunout/vo.json
Facts:
  sunlight takes ~8 min 20 s to reach Earth; gravity changes also travel at light speed, so Earth keeps
  orbiting for those 8 minutes, then carries on along the tangent of its orbit.
  The Moon only reflects sunlight: it goes dark seconds after the sky does (its extra light-travel time, ~1.3-2.6 s).
  Common estimates: average surface ~ -18 C (0 F) within a week, ~ -73 C (-100 F) within a year.
  Life at hydrothermal vents runs on chemical energy, not sunlight.
"""
import os

_d = os.path.dirname(os.path.abspath(__file__))
exec(open(os.path.join(_d, "audiokit.py")).read())
exec(open(os.path.join(_d, "v2voice.py")).read())
setup("sunout", 5813, bpm=100)

LEM = "bm_george"
LINES = [
    ("hook", "The Sun just vanished. And you have no idea.", 0.2, 1.15),
    ("light", "Its last light is still flying to you. Eight minutes away.", 0.15, 1.2),
    ("normal", "So for eight minutes, nothing changes.", 0.2, 1.2),
    ("lovely", "Lovely day for it.", 0.35, 1.05, None, LEM),
    ("out", "Then. Lights out.", 0.45, 1.1),
    ("moon", "Seconds later, the Moon goes dark too. It never had its own light.", 0.2, 1.2),
    ("fly", "And Earth flies off in a straight line, into the dark.", 0.25, 1.2),
    ("cold", "In a week, it's minus eighteen. In a year, minus seventy three.", 0.3, 1.2),
    ("hug", "Pip. Hug. Now.", 0.45, 1.0, None, LEM),
    ("vents", "But deep-sea life? It wouldn't even notice.", 0.3, 1.2),
    ("creepy", "And here's the creepy part. It could have vanished five minutes ago.", 0.0, 1.15),
]
vo, META, TOTAL = voice("sunout", LINES, speed=1.2)
L = {m["id"]: m for m in META}
DUR = TOTAL + 0.5
music = np.zeros(int(DUR * SR))
print("total", round(TOTAL, 2), {k: (v["start"], v["end"]) for k, v in L.items()})
S = lambda k: L[k]["start"]
LIGHT, NORMAL, LOVELY, OUT_, MOON, FLY, COLD, HUG, VENTS, CREEPY = (S(k) for k in ["light", "normal", "lovely", "out", "moon", "fly", "cold", "hug", "vents", "creepy"])
LIGHTS = [w["s"] for w in L["out"]["words"] if w["w"].lower().startswith("lights")][0]
YOU = [w["s"] for w in L["hook"]["words"] if w["w"].lower().startswith("and")][0]

# hook: cold wind drone on the frozen flash-forward, then the sunny world snaps in
place(music, strings([note(38), note(45), note(48)], YOU, 1100), 0.0, 0.5)
# sunny, carefree: plucky major groove while nobody knows
for i, at in enumerate(np.arange(YOU, LIGHTS, BEAT / 2)):
    if i % 2 == 0:
        place(music, kick(0.3), at, 0.3)
    place(music, pizz(note([67, 71, 74, 71, 69, 72, 76, 72][i % 8])), at, 0.22)
arp(YOU, LIGHTS, [[60, 64, 67], [57, 60, 64], [65, 69, 72], [67, 71, 74]], step=BEAT / 4, octave=12, g=0.06, bright=1.1)
# a ticking clock under the countdown
for at in np.arange(LIGHT, LIGHTS, BEAT):
    place(music, sfx_tick(), at, 0.3)
place(music, sfx_riser(LIGHTS - LOVELY, 200, 2000) * 0.5, LOVELY, 0.3)
# lights out: everything cuts to silence, then a low dark pad
gain(LIGHTS - 0.02, LIGHTS + 0.6, 0.0)
place(music, sfx_boom(2.5) * 0.6, LIGHTS, 0.6)
place(music, strings([note(33), note(40), note(43), note(48)], HUG - LIGHTS, 1600), LIGHTS + 0.3, 0.5)
for i, at in enumerate(np.arange(FLY, HUG, BEAT)):
    place(music, kick(0.4), at, 0.35)
    place(music, sub(note(21), BEAT * 0.9), at, 0.4)
place(music, sfx_stinger((110, 131, 165), 1.4), MOON + 0.4, 0.3)
# the hug: warm music box moment (the like moment)
for i, n in enumerate([72, 76, 79, 84, 79, 76, 74, 79]):
    place(music, glock(note(n), 0.8), HUG + 0.1 + i * BEAT / 2, 0.22)
place(music, strings([note(48), note(55), note(60), note(64)], VENTS - HUG + 0.6, 1400), HUG, 0.35)
# deep sea: bubbly sonar
for i, at in enumerate(np.arange(VENTS, CREEPY, BEAT)):
    place(music, glock(note(57 + (i % 2) * 7), 1.0), at, 0.12)
    place(music, sub(note(33), BEAT * 0.8), at, 0.3)
# creepy: back to the sunny groove, but detuned and thinning, then the loop riser
for i, at in enumerate(np.arange(CREEPY, DUR, BEAT / 2)):
    place(music, pizz(note([67, 66, 67, 63][i % 4])), at, 0.16)
place(music, sfx_riser(DUR - CREEPY, 150, 2500) * 0.55, CREEPY, 0.35)
duck_under(vo, depth=0.55)
finish(fade_at=DUR - 0.05)


def env(t, dur, a=0.05, r=0.3):
    return np.minimum(1, t / a) * np.clip((dur - t) / r, 0, 1)


write("whoosh.wav", sfx_whip(0.45))
# wind: cold hollow howl
d = 3.0
t = t_(d)
write("wind.wav", bp(noise(d), 300, 900) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.7 * t)) * env(t, d, 0.4, 0.8) * 0.9)
# lights-out: a big electrical "thunk"
d = 1.2
t = t_(d)
th = sfx_thud(1.2, 45) + bp(noise(d), 80, 400) * np.exp(-t * 5) * 0.6
write("thunk.wav", th)
write("ding.wav", glock(note(88), 1.2))
write("pop.wav", glock(note(96), 0.3) * 0.7)
write("shiver.wav", bp(noise(0.8), 2000, 6000) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 18 * t_(0.8)))) * env(t_(0.8), 0.8, 0.05, 0.2) * 0.5)
d = 2.0
t = t_(d)
bub = np.zeros(int(d * SR))
for i in range(14):
    f = rs.uniform(500, 1400)
    tt = t_(0.08)
    place(bub, np.sin(2 * np.pi * f * tt * (1 + tt * 6)) * np.exp(-tt * 40) * 0.5, rs.uniform(0, 1.8), rs.uniform(0.3, 1))
write("bubbles.wav", bub)
write("gasp.wav", sfx_gasp(0.6))
print("wrote", sorted(os.listdir(OUT)))
