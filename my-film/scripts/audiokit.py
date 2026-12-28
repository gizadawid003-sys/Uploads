"""Shared synth kit for the What If soundtracks. Use:  exec(open(<this file>).read())
then set OUT / rs / music and call the helpers. Everything is synthesised; no assets."""
import os

import numpy as np

_here = os.path.dirname(os.path.abspath(globals().get("__file__", "scripts/_")))
__file__ = os.path.join(_here, "make_audio.py")
exec(open(__file__).read().split("# ---------------- music ----------------")[0])
BEAT = 0.5
DUR = 60.0
music = np.zeros(int(DUR * SR))
rs = np.random.default_rng(1)


def setup(name, seed, bpm=120):
    global OUT, rs, music, BEAT
    OUT = os.path.join(_here, "..", "public", name)
    os.makedirs(OUT, exist_ok=True)
    rs = np.random.default_rng(seed)
    music = np.zeros(int(DUR * SR))
    BEAT = 60.0 / bpm
    return music


def noise(dur):
    return rs.standard_normal(int(dur * SR))

def env_ad(t, a, d):
    return np.minimum(1, t / max(a, 1e-4)) * np.exp(-np.maximum(0, t - a) * d)


def glock(freq, dur=1.2):
    t = t_(dur)
    x = np.sin(2 * np.pi * freq * t) + 0.3 * np.sin(2 * np.pi * freq * 2.76 * t) * np.exp(-t * 6) + 0.15 * np.sin(2 * np.pi * freq * 5.4 * t) * np.exp(-t * 12)
    return x * np.exp(-t * 3.2) * (1 - np.exp(-t * 900))


def pizz(freq, dur=0.35):
    t = t_(dur)
    x = np.zeros_like(t)
    for k in range(1, 6):
        x += np.sin(2 * np.pi * freq * k * t) / k ** 1.3 * np.exp(-t * (9 + 4 * k))
    return x * (1 - np.exp(-t * 500))


def strings(freqs, dur, bright=1400):
    t = t_(dur)
    x = np.zeros_like(t)
    for f in freqs:
        for det in (-0.08, 0.0, 0.09):
            ff = f * 2 ** (det / 12) * (1 + 0.003 * np.sin(2 * np.pi * 5.2 * t))
            ph = 2 * np.pi * np.cumsum(ff) / SR
            x += sum(np.sin(k * ph) / k for k in range(1, 10))
    x = lp(x, bright)
    return x * np.minimum(1, t / 0.5) * np.minimum(1, (dur - t) / 0.6) / (len(freqs) * 3)


def sub(freq, dur):
    t = t_(dur)
    return np.sin(2 * np.pi * freq * t) * np.minimum(1, t / 0.4) * np.minimum(1, (dur - t) / 0.6)


def tom(freq=90, dur=0.8):
    t = t_(dur)
    f = freq * (1 + 0.6 * np.exp(-t * 20))
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 5) + lp(noise(dur), 400) * np.exp(-t * 25) * 0.3


def ping_tone(freq=1250, dur=1.6):
    t = t_(dur)
    x = np.sin(2 * np.pi * freq * t) * np.exp(-t * 4.5) * (1 - np.exp(-t * 400))
    echo = np.zeros_like(x)
    d = int(0.32 * SR)
    echo[d:] = x[:-d] * 0.35
    return x + echo


def groove(t0, t1, chords, mel=None, gain=1.0, hats=True, kicks=True, bass_on=True, swing=0.0):
    buf = np.zeros(int((t1 - t0 + 2) * SR))
    nb = int(round((t1 - t0) / BEAT))
    for b in range(nb):
        at = b * BEAT
        ch = chords[(b // 4) % len(chords)]
        if kicks and b % 2 == 0:
            place(buf, kick(), at, 0.9)
        if kicks and b % 4 == 2:
            place(buf, clap(), at, 0.55)
        if hats:
            place(buf, hat(), at + BEAT / 2 + swing, 0.5)
            place(buf, hat(), at, 0.25)
        if bass_on:
            n = ch[0] - 12 if b % 4 != 3 else ch[2] - 12
            place(buf, bass(note(n), BEAT * 0.9), at, 0.55)
        if b % 2 == 1:
            for n in ch:
                place(buf, marimba(note(n + 12), 0.35), at, 0.14)
    if mel:
        for at, n, d in mel:
            if at < t1 - t0:
                place(buf, pluck(note(n), d, 0.8), at, 0.32)
    place(music, buf[: int((t1 - t0) * SR)], t0, gain)








def sax(freq, dur, vib=5.5):
    t = t_(dur)
    f = freq * (1 + 0.012 * np.sin(2 * np.pi * vib * t) * np.clip(t / 0.25, 0, 1))
    ph = np.cumsum(f) / SR
    saw = 2 * (ph % 1) - 1
    x = lp(saw, 1700) * 0.7 + lp(bp(noise(dur), 1500, 4000), 4000) * 0.05
    env = np.minimum(1, t / 0.06) * np.minimum(1, (dur - t) / 0.12)
    return x * env


def ep(freqs, dur):
    t = t_(dur)
    x = np.zeros_like(t)
    for f in freqs:
        x += (np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t * 3)) * np.exp(-t * 1.2)
    trem = 1 + 0.15 * np.sin(2 * np.pi * 4.5 * t)
    return x * trem / len(freqs) * np.minimum(1, t / 0.01)


def sneak(t0, t1, gain=1.0):
    """tiptoe pizzicato: staccato bass line + off-beat plucks"""
    line = [45, 48, 50, 51, 52, 51, 50, 48]
    k = 0
    at = t0
    while at < t1:
        place(music, pizz(note(line[k % 8] - 12)), at, 0.55 * gain)
        if k % 2 == 1:
            place(music, pizz(note(line[k % 8] + 12)), at, 0.3 * gain)
        k += 1
        at += 0.25


def sultry(t0, t1, gain=1.0):
    """lounge: Rhodes chords + a breathy sax line"""
    chords = [[53, 57, 60, 64, 67], [52, 55, 59, 62, 65]]
    for i, at in enumerate(np.arange(t0, t1, 1.2)):
        place(music, ep([note(n) for n in chords[i % 2]], 1.3), at, 0.45 * gain)
        place(music, bass(note(chords[i % 2][0] - 12), 1.0), at, 0.45 * gain)
        place(music, hat(), at + 0.6, 0.12 * gain)
    for at, n, d in [(0.15, 72, 0.5), (0.7, 69, 0.3), (1.05, 67, 0.9), (2.05, 64, 0.35), (2.45, 67, 0.4), (2.9, 72, 0.9)]:
        if t0 + at < t1:
            place(music, sax(note(n), min(d, t1 - t0 - at)), t0 + at, 0.42 * gain)



def gain(a, b, g):
    music[int(a * SR):int(b * SR)] *= g


def duck(a, b, g, ramp=0.08):
    """smooth dip to g between a and b"""
    i0, i1 = int(a * SR), int(b * SR)
    r = int(ramp * SR)
    env = np.ones(i1 - i0) * g
    env[:r] = np.linspace(1, g, r)
    env[-r:] = np.linspace(g, 1, r)
    music[i0:i1] *= env


def arp(t0, t1, chords, step=0.125, octave=12, g=0.18, bright=0.8):
    k = 0
    at = t0
    while at < t1:
        ch = chords[int((at - t0) // (BEAT * 4)) % len(chords)]
        n = ch[k % len(ch)] + octave * ((k // len(ch)) % 2)
        place(music, pluck(note(n), step * 1.6, bright), at, g)
        k += 1
        at += step


def finish(fade_at=58.8, drive=2.5):
    global music
    fade = np.ones_like(music)
    fi = int(fade_at * SR)
    fade[fi:] = np.linspace(1, 0, len(fade) - fi)
    music *= fade
    music /= np.max(np.abs(music))
    music = 0.97 * np.tanh(music * drive) / np.tanh(drive)
    write("music.wav", music)


# ---- generic sfx ----
def sfx_rewind(dur=1.2):
    t = t_(dur)
    rw = np.sin(2 * np.pi * np.cumsum(1500 + 1200 * np.sin(2 * np.pi * 9 * t)) / SR) * 0.15 + bp(noise(dur), 2000, 9000) * 0.12
    return rw * np.minimum(1, t / 0.05) * np.minimum(1, (dur - t) / 0.2)


def sfx_whip(dur=0.35):
    t = t_(dur)
    return bp(noise(dur), 600, 5000) * np.sin(np.pi * t / dur) ** 2 * 0.8


def sfx_thud(dur=0.4, f=70):
    t = t_(dur)
    return lp(noise(dur), 400) * np.exp(-t * 25) + np.sin(2 * np.pi * f * t) * np.exp(-t * 14) * 0.8


def sfx_boom(dur=2.5):
    t = t_(dur)
    f = 55 * (1 + 0.8 * np.exp(-t * 6))
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 1.6) + lp(noise(dur), 250) * np.exp(-t * 2.2) * 0.8) * 0.9


def sfx_riser(dur=2.0, f0=200, f1=1600):
    t = t_(dur)
    f = f0 * (f1 / f0) ** (t / dur)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.2 + bp(noise(dur), 1500, 8000) * 0.08 * (t / dur)
    return x * (t / dur) ** 1.5


def sfx_stinger(freqs=(233, 277, 349), dur=1.4):
    t = t_(dur)
    return (sum(np.sin(2 * np.pi * f * t) for f in freqs) / len(freqs) * np.exp(-t * 2) + lp(noise(dur), 300) * np.exp(-t * 5)) * 0.8


def sfx_tick():
    t = t_(0.05)
    return np.sin(2 * np.pi * 3200 * t) * np.exp(-t * 120) * 0.5 + bp(noise(0.05), 3000, 8000) * np.exp(-t * 150) * 0.3


def sfx_gasp(dur=0.6):
    t = t_(dur)
    return bp(noise(dur), 700, 3500) * np.sin(np.pi * np.clip(t / 0.35, 0, 1)) ** 0.6 * 0.7


def sfx_step():
    tt = t_(0.12)
    return lp(noise(0.12), 1500) * np.exp(-tt * 45)


def sfx_scream(dur=1.2, f0=420):
    t = t_(dur)
    f = f0 + 260 * np.minimum(1, t / 0.2) + 25 * np.sin(2 * np.pi * 7 * t)
    ph = 2 * np.pi * np.cumsum(f) / SR
    v = sum(np.sin(k * ph) / k for k in range(1, 12))
    v = bp(v, 700, 1300) * 0.8 + bp(v, 1100, 2600) * 0.5
    return v * np.minimum(1, t / 0.05) * np.minimum(1, (dur - t) / 0.3) * 0.6
