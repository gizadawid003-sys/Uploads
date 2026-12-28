"""Voiceover, music and SFX for "What if your 2.5 million ants came for you?" (V2 format, PLAYBOOK rules).

Run: python3 scripts/make_ants_audio.py -> public/ants/*.wav and src/ants/vo.json
Facts:
  ~20 quadrillion (2e16) ants on Earth (Schultheiss et al. 2022, PNAS) / 8.1e9 people ~ 2.5 million each.
  Ant biomass ~12 Mt of carbon: more than wild birds and wild mammals combined (same paper).
  Many ants carry 10-50x their body weight (weaver ants far more). Typical ant ~3 mg:
  2.5e6 x 3 mg ~ 7.5 kg of ants x 50 ~ 375 kg ~ a grand piano.
  Fungus-farming (attine) ants began farming ~55-65 million years ago; Homo sapiens ~300,000 years.
  "If humans vanished the world would be fine; if ants vanished ecosystems would collapse" (E. O. Wilson's argument).
"""
import os

_d = os.path.dirname(os.path.abspath(__file__))
exec(open(os.path.join(_d, "audiokit.py")).read())
exec(open(os.path.join(_d, "v2voice.py")).read())
setup("ants", 9127, bpm=118)

LEM = "bm_george"
LINES = [
    ("hook", "Two and a half million ants want your sandwich.", 0.25, 1.15),
    ("each", "That's how many ants there are for every human on Earth.", 0.3, 1.22),
    ("weigh", "Together, they outweigh every wild bird and mammal.", 0.35, 1.2),
    ("mate", "They're just ants, mate.", 0.3, 1.05, None, LEM),
    ("lift", "One ant can lift fifty times its own weight.", 0.25, 1.2),
    ("carry", "So your ants could carry 375 kilos. A grand piano...", 0.15, 1.2,
     "So your ants could carry three hundred and seventy-five kilos. A grand piano..."),
    ("you", "or you.", 0.5, 1.0),
    ("not", "Okay. Not just ants.", 0.35, 1.05, None, LEM),
    ("farm", "They were farming 50 million years before humans existed.", 0.4, 1.18,
     "They were farming fifty million years before humans existed."),
    ("vanish", "If every human vanished, ants wouldn't even notice.", 0.3, 1.18),
    ("trouble", "If every ant vanished... we'd be in big trouble.", 0.0, 1.12),
]
vo, META, TOTAL = voice("ants", LINES, speed=1.2)
L = {m["id"]: m for m in META}
DUR = TOTAL + 0.6
music = np.zeros(int(DUR * SR))
print("total", round(TOTAL, 2), {k: (v["start"], v["end"]) for k, v in L.items()})
S = lambda k: L[k]["start"]
EACH, WEIGH, MATE, LIFT, CARRY, YOU, NOT, FARM, VANISH, TROUBLE = (S(k) for k in ["each", "weigh", "mate", "lift", "carry", "you", "not", "farm", "vanish", "trouble"])

# hook: skittering swarm pulse from frame 0 (busy staccato, low drone)
place(music, sfx_boom(1.6) * 0.5, 0.0, 0.45)
place(music, strings([note(40), note(47), note(52), note(55)], EACH + 0.2, 1300), 0.0, 0.45)
for i, at in enumerate(np.arange(0, MATE, BEAT / 4)):
    place(music, pizz(note([64, 67, 71, 67][i % 4] - (5 if at > EACH else 0))), at, 0.13)
for i, at in enumerate(np.arange(EACH, MATE, BEAT)):
    place(music, kick(0.35), at, 0.35)
    place(music, sub(note(28), BEAT * 0.9), at, 0.35)
place(music, sfx_stinger((165, 196, 247), 1.4), WEIGH, 0.3)
# Lemon: cocky little swing
for i, n in enumerate([67, 71, 74, 71]):
    place(music, pizz(note(n)), MATE + 0.05 + i * BEAT / 2, 0.28)
# strength: marching tuba-ish bass + snare-ish taps, building to "or you"
for i, at in enumerate(np.arange(LIFT, YOU, BEAT / 2)):
    place(music, sub(note([28, 35, 31, 35][i % 4]), BEAT * 0.4), at, 0.45)
    if i % 2:
        place(music, tom(160, 0.12), at, 0.2)
arp(LIFT, YOU, [[52, 55, 59], [52, 55, 60], [50, 54, 57], [47, 50, 55]], step=BEAT / 4, octave=12, g=0.08, bright=0.8)
place(music, sfx_riser(YOU - CARRY, 200, 2000) * 0.6, CARRY, 0.3)
place(music, sfx_boom(1.4) * 0.5, YOU, 0.4)
place(music, strings([note(40), note(47), note(52), note(55), note(59)], NOT - YOU, 2000), YOU, 0.5)
gain(NOT - 0.05, FARM - 0.1, 0.15)
# farming: warm, wondrous, slow pad + glock
place(music, strings([note(48), note(55), note(60), note(64)], VANISH - FARM + 0.3, 1800), FARM - 0.1, 0.5)
for i, n in enumerate([72, 76, 79, 84, 79, 76]):
    place(music, glock(note(n), 1.2), FARM + 0.1 + i * 0.4, 0.2)
# ending: sparse, ominous, back into the loop pulse
place(music, strings([note(40), note(47), note(52)], DUR - VANISH, 1000), VANISH, 0.45)
for i, at in enumerate(np.arange(TROUBLE, DUR, BEAT / 4)):
    place(music, pizz(note([64, 67, 71, 67][i % 4])), at, 0.1 + 0.08 * (at - TROUBLE))
duck_under(vo, depth=0.55)
finish(fade_at=DUR - 0.05)


# ---------------- sfx ----------------
def env(t, dur, a=0.05, r=0.3):
    return np.minimum(1, t / a) * np.clip((dur - t) / r, 0, 1)


write("whoosh.wav", sfx_whip(0.45))
# swarm: thousands of tiny clicks (rain-on-paper skitter)
d = 4.0
t = t_(d)
sw = bp(noise(d), 2500, 9000) * 0.2 * (0.6 + 0.4 * np.sin(2 * np.pi * 7 * t) ** 2)
for i in range(900):
    place(sw, bp(noise(0.004), 3000, 9000) * 1.2, rs.uniform(0, d - 0.01), rs.uniform(0.2, 0.7))
write("swarm.wav", sw * env(t, d, 0.2, 0.6))
write("scream.wav", sfx_scream(1.0, 520))
write("gasp.wav", sfx_gasp(0.6))
write("thud.wav", sfx_thud(0.5, 60))
# piano clunk: a big chord when the piano lands
d = 2.0
pc = np.zeros(int(d * SR))
for f in [note(40), note(47), note(52), note(56), note(59)]:
    place(pc, pizz(f, 1.6) * 0.5, 0.0, 0.6)
place(pc, sfx_thud(0.5, 60), 0, 0.8)
write("piano.wav", pc)
write("ding.wav", glock(note(88), 1.2))
write("pop.wav", sfx_thud(0.25, 180))
print("wrote", sorted(os.listdir(OUT)))
