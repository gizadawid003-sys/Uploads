"""Voiceover, music and SFX for "This bubble doubles every second" (PLAYBOOK v7: a promise with a clock on it).

Run: python3 scripts/make_gum_audio.py -> public/gum/*.wav and src/gum/vo.json
Maths (the clock is real time; the bubble is 10 cm wide at second 0, diameter x2 each second):
  s2.35 = 51 cm (hands-free world record, Guinness: 50.8 cm); s5 = 3.2 m; s7 = 12.8 m; s13 = 819 m (Burj Khalifa 828 m)
  s16.4 = 8.8 km (Everest); s19.93 = 100 km (the Karman line)
  Film: ~4 cm3 of gum over pi*d^2 -> 0.13 mm at s0, /4 every second -> under 0.1 nm (one atom) just after s10
"""
import os

_d = os.path.dirname(os.path.abspath(__file__))
for f in ("audiokit.py", "v2voice.py", "v7kit.py"):
    exec(open(os.path.join(_d, f)).read())
setup("gum", 2020, bpm=120)
LEM = "bm_george"
LINES = [
    ("hook", "This bubble doubles every second.", 0.1, 1.2),
    ("rec", "That's the world record gone.", 0.1, 1.22),
    ("room", "Bigger than your bedroom.", 0.1, 1.2),
    ("house", "Your house.", 0.1, 1.12),
    ("atom", "At ten, the gum's thinner than an atom.", 0.1, 1.2),
    ("tower", "Taller than any building on Earth.", 0.1, 1.2),
    ("ever", "Everest.", 0.1, 1.05),
    ("space", "And at twenty? Space.", 0.1, 1.12),
    ("dont", "Lemon. Don't.", 0.1, 1.12),
    ("more", "Got any more?", 0.45, 1.05, None, LEM),
]
vo, META, TOTAL = voice("gum", LINES, speed=1.2, lead=0.1,
                        starts={"rec": 2.45, "room": 4.75, "house": 7.0, "atom": 9.3, "tower": 12.5, "ever": 16.35, "space": 18.45, "dont": 20.75, "more": 23.0})
L = {m["id"]: m for m in META}
DUR = TOTAL
music = np.zeros(int(DUR * SR))
S = lambda k: L[k]["start"]
E = lambda k: L[k]["end"]
print("gum total", round(TOTAL, 2), {k: (round(v["start"], 2), round(v["end"], 2)) for k, v in L.items()})
POP = E("dont") + 0.3

# the key climbs a semitone every two seconds, so the tension never settles
at = 0.0
while at < POP - 0.35:
    k = int(at // 2)
    root = 45 + k
    place(music, kick(), at, 0.8)
    place(music, hat(), at + BEAT / 2, 0.35)
    place(music, bass(note(root - 12 + (7 if int(at / BEAT) % 4 == 3 else 0)), BEAT * 0.9), at, 0.6)
    if int(at / BEAT) % 2 == 1:
        place(music, clap(), at, 0.4)
        for n in (0, 4, 7):
            place(music, marimba(note(root + 12 + n), 0.35), at, 0.2)
    at += BEAT
for k in range(int(POP // 2)):
    a = 2.0 * k
    arp(a, min(a + 2, POP - 0.35), [[57 + k, 61 + k, 64 + k, 69 + k]], step=BEAT / 4, g=0.09)
pad([45, 57, 64], S("tower"), POP - 0.3, 1500, 0.4)
place(music, sfx_riser(2.2, 200, 3000), POP - 2.5, 0.6)
music[int((POP - 0.3) * SR):] = 0  # one breath of silence before it goes
place(music, ep([note(n) for n in (57, 61, 64)], 1.6), S("more") - 0.25, 0.5)
place(music, pizz(note(69)), E("more") + 0.05, 0.6)
duck_under(vo, depth=0.5)
finish(fade_at=DUR - 0.05)

write("stretch.wav", stretch(0.55))
write("pump.wav", stretch(0.7, 90, 260) + sfx_thud(0.7, 60) * 0.7)
write("ding.wav", glock(note(88), 1.0))
write("whoosh.wav", sfx_whip(0.5))
write("wind.wav", wind(2.0, 150, 1400, False) * np.minimum(1, t_(2.0) / 0.4))
write("bang.wav", np.concatenate([bp(noise(0.05), 400, 9000) * 2.2, np.zeros(int(2.95 * SR))]) + sfx_boom(3.0) * 0.9)
d = 1.4
write("splat.wav", bp(noise(d), 200, 2400) * np.exp(-t_(d) * 6) * (0.6 + 0.4 * np.sign(np.sin(2 * np.pi * 19 * t_(d)))) + sfx_thud(d, 90))
write("tick.wav", sfx_tick())
write("sniff.wav", pop(500, 1300, 0.12))
print("POP", round(POP, 3))
