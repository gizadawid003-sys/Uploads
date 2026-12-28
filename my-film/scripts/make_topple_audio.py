"""Voiceover, music and SFX for "This domino is smaller than a pea" (PLAYBOOK v7: impossible claim + tension).

Run: python3 scripts/make_topple_audio.py -> public/topple/*.wav and src/topple/vo.json
Maths: a domino can knock over one about 1.5x its size (Whitehead 1983; Stephen Morris' demo and 29-domino claim).
  height(n) = 5 mm x 1.5^(n-1): n16 = 2.19 m, n20 = 11.1 m, n26 = 126 m (Elizabeth Tower 96 m), n29 = 426 m (Empire State roof 381 m)
"""
import os

_d = os.path.dirname(os.path.abspath(__file__))
for f in ("audiokit.py", "v2voice.py", "v7kit.py"):
    exec(open(os.path.join(_d, f)).read())
setup("topple", 1983, bpm=126)
LEM = "bm_george"
LINES = [
    ("hook", "This domino's smaller than a pea.", 0.1, 1.2),
    ("sneeze", "And Pip's about to sneeze.", 1.0, 1.2),
    ("rule", "Each one knocks over something one and a half times bigger.", 0.12, 1.25),
    ("guess", "How many to flatten a skyscraper?", 0.45, 1.22),
    ("you", "Sixteen's taller than you.", 0.3, 1.2),
    ("house", "Twenty, your house.", 0.35, 1.2),
    ("ben", "Twenty six? Big Ben.", 0.4, 1.18),
    ("dark", "Did it just get dark?", 0.3, 1.1, None, LEM),
    ("n29", "Twenty nine.", 1.9, 1.02),
    ("bless", "Bless you.", 0.55, 1.0, None, LEM),
]
vo, META, TOTAL = voice("topple", LINES, speed=1.2, lead=0.08)
L = {m["id"]: m for m in META}
DUR = TOTAL
music = np.zeros(int(DUR * SR))
S = lambda k: L[k]["start"]
E = lambda k: L[k]["end"]
print("topple total", round(TOTAL, 2), {k: (round(v["start"], 2), round(v["end"], 2)) for k, v in L.items()})
CHOO = E("sneeze") + 0.42
HIT = E("n29") + 0.62
# held breath, then it runs
pad([57, 58, 64], 0.0, CHOO - 0.1, 2200, 0.45)
at, step = 0.0, 0.42
while at < CHOO - 0.12:
    place(music, pizz(note(57 + (int(at * 3) % 3))), at, 0.6)
    at += step
    step = max(0.09, step * 0.9)
groove(CHOO, S("dark") - 0.15, [[50, 53, 57, 60], [46, 50, 53, 57], [48, 52, 55, 58], [45, 49, 52, 55]], gain=0.8, hats=True, kicks=True)
arp(S("guess"), S("dark") - 0.15, [[74, 77, 81], [70, 74, 77], [72, 76, 79], [69, 73, 76]], step=BEAT / 4, g=0.09)
pad([38, 45, 50, 57], S("ben") - 0.2, HIT - 0.2, 1400, 0.5)
place(music, braam(36.7, 2.0), S("n29") - 0.1, 0.9)
place(music, sfx_riser(HIT - S("dark"), 120, 1900), S("dark"), 0.5)
music[int((HIT - 0.12) * SR):] = 0
place(music, braam(32.7, 2.2), HIT, 0.8)
place(music, pizz(note(57)), S("bless") - 0.3, 0.5)
place(music, pizz(note(64)), E("bless") + 0.1, 0.5)
duck_under(vo, depth=0.5)
finish(fade_at=DUR - 0.05)

for i, f in enumerate((1900, 1300, 850, 520, 300)):
    d = 0.16 + 0.05 * i
    t = t_(d)
    write(f"clack{i}.wav", np.sin(2 * np.pi * f * t) * np.exp(-t * (60 - 9 * i)) + bp(noise(d), f, min(9000, f * 4)) * np.exp(-t * (70 - 9 * i)) * 0.8)
write("slab.wav", sfx_boom(1.6) * 0.8 + np.pad(crash(1.2), (0, int(1.6 * SR) - int(1.2 * SR))) * 0.4)
write("groan.wav", lp(stretch(1.8, 60, 38), 500) + rumble(1.8, 120) * 0.6)
write("crash.wav", crash(3.0) + sfx_boom(3.0) * 0.9)
write("rumble.wav", rumble(3.0))
x = say("Ah, choo!", "am_puck", 1.05)
write("choo.wav", x / np.max(np.abs(x)) + np.pad(wind(0.5, 600, 5000, False) * np.exp(-t_(0.5) * 7) * 0.4, (0, max(0, len(x) - int(0.5 * SR))))[: len(x)])
write("inhale.wav", wind(0.9, 700, 3000))
write("gust.wav", wind(0.7, 500, 6000, False) * np.exp(-t_(0.7) * 5))
write("tick.wav", sfx_tick())
write("whoosh.wav", sfx_whip(0.5))
print("CHOO", round(CHOO, 3), "HIT", round(HIT, 3), "choo len", round(len(x) / SR, 2))
