"""Shared bits for the v8 batch (car, bear, zap, tide, pan): the chase bed and extra effects. exec() after v7kit.py."""


def chase(a, b, root=40, g=1.0, hats=True, half=False):
    """driving pulse from a to b: the 'something is coming' bed, louder and brighter as it goes"""
    at, n = a, 0
    while at < b - 0.05:
        k = (at - a) / max(0.1, b - a)
        r = root + (0, 0, 3, 1)[(n // 8) % 4]
        if not half or n % 2 == 0:
            place(music, kick(), at, 0.75 * g)
        place(music, bass(note(r - 12), BEAT * 0.45), at, 0.7 * g)
        place(music, bass(note(r - 12 + (1 if n % 8 > 5 else 0)), BEAT * 0.45), at + BEAT / 2, 0.55 * g)
        if hats:
            place(music, hat(), at + BEAT / 2, (0.25 + 0.3 * k) * g)
            if k > 0.5:
                place(music, hat(), at + BEAT / 4, 0.2 * g)
        if n % 2:
            place(music, clap(), at, 0.38 * g)
        at += BEAT
        n += 1


def comedy(a, b, seq=((60, 64, 67, 71), (57, 60, 64, 67), (62, 65, 69, 72), (55, 59, 62, 65)), g=1.0):
    at, k = a, 0
    while at < b - 0.2:
        ch = seq[k % len(seq)]
        place(music, ep([note(m) for m in ch], BEAT * 2.4), at, 0.55 * g)
        place(music, bass(note(ch[0] - 24), BEAT * 0.9), at, 0.5 * g)
        place(music, marimba(note(ch[2] + 12), 0.4), at + BEAT, 0.3 * g)
        place(music, marimba(note(ch[3] + 12), 0.4), at + BEAT * 1.5, 0.3 * g)
        at += BEAT * 2
        k += 1


def heart(a, b, bpm0=80, bpm1=130, g=0.8):
    at = a
    while at < b:
        k = (at - a) / (b - a)
        d = 60 / (bpm0 + (bpm1 - bpm0) * k)
        place(music, sfx_thud(0.25, 55), at, g)
        place(music, sfx_thud(0.2, 48), at + d * 0.32, g * 0.7)
        at += d


def splash(dur=1.6, deep=1.0):
    t = t_(dur)
    x = bp(noise(dur), 250, 6000) * np.minimum(1, t / 0.015) * np.exp(-t * 3.2) + lp(noise(dur), 180) * np.exp(-t * 5) * 1.6 * deep
    for i in range(22):
        at = rs.uniform(0.15, dur - 0.2)
        d = 0.05
        f = rs.uniform(500, 1600)
        n0 = int(at * SR)
        b = np.sin(2 * np.pi * (f + 5000 * t_(d)) * t_(d)) * np.exp(-t_(d) * 70) * np.exp(-at * 1.6) * 0.35
        x[n0:n0 + len(b)] += b
    return x


def gurgle(dur=3.0, dens=16):
    """water filling something: rising bubbles over a low wash"""
    t = t_(dur)
    x = lp(noise(dur), 420) * 0.7
    for i in range(int(dur * dens)):
        at = rs.uniform(0, dur - 0.16)
        d = rs.uniform(0.04, 0.13)
        f = rs.uniform(180, 900)
        tt = t_(d)
        b = np.sin(2 * np.pi * (f * tt + f * 2.2 * tt ** 2)) * np.sin(np.pi * tt / d) * rs.uniform(0.2, 0.7)
        n0 = int(at * SR)
        x[n0:n0 + len(b)] += b
    return x * np.minimum(1, t / 0.1) * np.minimum(1, (dur - t) / 0.2)


def growl(dur=1.4, f0=62, roar=0.0):
    t = t_(dur)
    k = t / dur
    f = f0 * (1 + 0.35 * np.sin(np.pi * k)) * (1 + 0.05 * np.sin(2 * np.pi * 5.3 * t))
    ph = 2 * np.pi * np.cumsum(f) / SR
    src = np.tanh(4 * np.sin(ph) + 2 * np.sin(0.5 * ph + 1)) * (0.55 + 0.45 * np.sin(2 * np.pi * 27 * t + 3 * np.sin(2 * np.pi * 9 * t)))
    x = bp(src, 90, 480) + 0.7 * bp(src, 500, 1100) + (0.35 + roar) * bp(noise(dur) * (0.5 + 0.5 * np.sin(ph)), 300, 2600)
    return x * np.sin(np.pi * k ** 0.7) ** 0.8


def zap(dur=1.5):
    """a very close strike: crack, tearing fizz, then the boom"""
    t = t_(dur)
    crack = hp(noise(dur), 1500) * np.exp(-t * 26) * 2
    tear = bp(noise(dur), 900, 7000) * (np.sin(2 * np.pi * 60 * t) > 0.1) * np.exp(-t * 9)
    return crack + tear * 0.9 + lp(noise(dur), 190) * np.minimum(1, t / 0.02) * np.exp(-t * 2.6) * 2.4 + sfx_boom(dur) * 0.9


def fire(dur=4.0, big=0.5):
    t = t_(dur)
    x = lp(noise(dur), 260 + 500 * big) * (0.7 + 0.3 * np.sin(2 * np.pi * 3.1 * t + 2 * np.sin(2 * np.pi * 1.3 * t)))
    for i in range(int(dur * 22)):
        at = rs.uniform(0, dur - 0.05)
        n0 = int(at * SR)
        c = hp(noise(0.02), 1500) * np.exp(-t_(0.02) * 260) * rs.uniform(0.2, 0.9)
        x[n0:n0 + len(c)] += c
    return x * np.minimum(1, t / 0.08) * np.minimum(1, (dur - t) / 0.3)


def fwoom(dur=1.8):
    t = t_(dur)
    e = np.minimum(1, t / 0.09) * np.exp(-t * 2.3)
    return (lp(noise(dur), 900) * 1.5 + bp(noise(dur), 900, 4500) * 0.5) * e + np.sin(2 * np.pi * np.cumsum(38 + 50 * np.exp(-t * 6)) / SR) * e * 1.1
