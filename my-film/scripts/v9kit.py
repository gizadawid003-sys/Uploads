"""Shared bits for the v9 batch (blink, deep, shade, think, doors): weird-rule stories. exec() after v8kit.py."""


def tock(f=1900, dur=0.09):
    t = t_(dur)
    return np.sin(2 * np.pi * f * t) * np.exp(-t * 90) + bp(noise(dur), 2500, 7000) * np.exp(-t * 160) * 0.5


def clock(a, b, step=0.5, g=0.5, speed_up=1.0):
    at, n = a, 0
    while at < b:
        place(music, tock(1900 if n % 2 else 1500), at, g)
        at += step * (1 - (1 - 1 / speed_up) * (at - a) / max(0.1, b - a))
        n += 1


def mystery(a, b, seq=((57, 60, 64, 71), (53, 57, 60, 67), (50, 57, 62, 65), (52, 56, 59, 64)), g=1.0, step=0.26):
    """plucked, slightly wrong arpeggio over a soft low note: a rule you don't trust yet"""
    at, k = a, 0
    while at < b - 0.05:
        ch = seq[(k // 8) % len(seq)]
        place(music, pizz(note(ch[(0, 2, 1, 3, 2, 1, 3, 2)[k % 8]] + 12), 0.4), at, 0.42 * g)
        if k % 8 == 0:
            place(music, bass(note(ch[0] - 24), step * 6), at, 0.6 * g)
        at += step
        k += 1


def lid(dur=0.22):
    """an eyelid: a soft shut-open swish with a low thump"""
    t = t_(dur)
    return bp(noise(dur), 300, 1900) * np.sin(np.pi * t / dur) ** 2 * 0.7 + np.sin(2 * np.pi * 85 * t) * np.exp(-t * 26) * 0.9


def ding(f=1318, dur=0.9):
    t = t_(dur)
    return sum(np.sin(2 * np.pi * f * m * t) * np.exp(-t * k) * a for m, k, a in ((1, 5, 0.6), (2.76, 8, 0.25), (5.4, 13, 0.12)))


def creak(dur=0.7, f0=180, f1=420):
    t = t_(dur)
    f = f0 + (f1 - f0) * (t / dur) + 25 * np.sin(2 * np.pi * 7 * t)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return bp(np.tanh(5 * np.sin(ph)) * (np.sin(2 * np.pi * 31 * t) > -0.2), 250, 3000) * np.sin(np.pi * t / dur) * 0.5


def sneeze_noise(dur=0.7):
    t = t_(dur)
    e = np.where(t < 0.05, t / 0.05, np.exp(-(t - 0.05) * 9))
    return bp(noise(dur), 700, 6500) * e * 1.4 + lp(noise(dur), 300) * e


def coin(dur=0.35):
    t = t_(dur)
    return sum(np.sin(2 * np.pi * f * t) * np.exp(-t * k) for f, k in ((2637, 11), (3951, 14), (5274, 20))) * 0.3


def chomp(dur=0.35):
    t = t_(dur)
    return sfx_thud(dur, 85) * 1.2 + bp(noise(dur), 500, 3500) * np.exp(-t * 34)


def burp(dur=0.8):
    t = t_(dur)
    f = 95 - 30 * t / dur + 9 * np.sin(2 * np.pi * 11 * t)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return bp(np.tanh(3 * np.sin(ph)), 90, 900) * np.sin(np.pi * (t / dur) ** 0.6)


def before(lines, tail=0.5):
    """scripts list the gap BEFORE each line; voice() wants the gap after"""
    g = [ln[2] for ln in lines[1:]] + [tail]
    return [(ln[0], ln[1], g[i]) + tuple(ln[3:]) for i, ln in enumerate(lines)]
