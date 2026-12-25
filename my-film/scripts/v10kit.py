"""v10: sleigh bells, a bouncy music-box tune and its warm version. Needs `music` to exist when called."""


def bells(d=0.09, g=1.0):
    """one shake of a string of sleigh bells"""
    t = t_(d + 0.12)
    x = sum(np.sin(2 * np.pi * f * t + i) * np.exp(-t * (26 + 5 * i)) for i, f in enumerate((4180, 5230, 6120, 7340, 8410)))
    return (x * 0.22 + hp(noise(d + 0.12), 6000) * np.exp(-t * 38) * 0.35) * g


def jingle(a, b, beat=0.268, g=0.3):
    at, k = a, 0
    while at < b - 0.05:
        place(music, bells(), at, g * (1.0 if k % 2 == 0 else 0.55))
        at += beat
        k += 1


def tune(a, b, seq, beat=0.268, g=0.24, low=True):
    """bouncy music-box tune. seq = (chord, four notes); an original melody"""
    at, k = a, 0
    while at < b - 0.05:
        ch, ns = seq[(k // 4) % len(seq)]
        n = ns[k % 4]
        if n:
            place(music, glock(note(n), 0.8), at, g)
            place(music, pizz(note(n - 12), 0.3), at, g * 0.8)
        if low and k % 2 == 0:
            place(music, bass(note(ch[0] - (12 if k % 4 == 0 else 5)), beat * 1.3), at, 0.36)
        elif low:
            for m in ch[1:]:
                place(music, pizz(note(m), 0.22), at, 0.13)
        at += beat
        k += 1


def carol(a, b, seq, step=0.42, g=1.0, st=0.5, bright=1900):
    """the warm version of the same tune: strings underneath, bells on top"""
    at, k = a, 0
    while at < b - 0.05:
        ch, ns = seq[(k // 4) % len(seq)]
        if k % 4 == 0:
            d = min(step * 4, b - at)
            place(music, strings([note(n) for n in ch], d + 0.6, bright), max(0, at - 0.08), st * g)
            place(music, bass(note(ch[0] - 12), min(d, step * 3.5)), at, 0.36 * g)
        n = ns[k % 4]
        if n:
            place(music, glock(note(n), 1.5), at, 0.27 * g)
        at += step
        k += 1
