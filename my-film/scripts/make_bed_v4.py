"""Original ambient music bed for a v4 video (generated from scratch: no samples, no copyright).

Usage: python make_bed_v4.py <project dir> <video>
Reads  src/glow/timelines/<video>.json + public/vo/<video>/voice.wav
Writes public/bed/<video>.wav

Why: every reference account runs a quiet, continuous music bed under the voice; it is a big part of why they feel
like a finished human edit (and it hides the seams of a TTS read). Arc follows the script:
  - before the twist: dark minor pads, low-passed, slow (tension)
  - 0.45 s before the twist: the bed drops out (so the twist lands in near-silence)
  - from the twist: brighter filter, 8th-note pulse, soft plucked arpeggio (lift / empowerment)
The bed is ducked under the voice with a sidechain envelope taken from the real voice track.
"""
import json
import os
import subprocess
import sys

import numpy as np
from scipy.signal import butter, lfilter, sosfilt

SR = 48000
BPM = 84
BEAT = 60 / BPM
TWIST_TAGS = {"REALITY", "THE TWIST", "THE TRUTH", "ONE YEAR LATER"}

# A minor: Am - F - C - G, one bar (4 beats) each
CHORDS = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]]


def hz(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def saw(f, n, phase=0.0):
    t = np.arange(n) / SR
    x = (t * f + phase) % 1.0
    return 2 * x - 1


def lowpass(x, fc, order=2):
    sos = butter(order, fc, btype="low", fs=SR, output="sos")
    return sosfilt(sos, x)


def env_adsr(n, a, r):
    e = np.ones(n)
    na, nr = min(int(a * SR), n // 2), min(int(r * SR), n // 2)
    e[:na] = np.linspace(0, 1, na)
    e[n - nr:] *= np.linspace(1, 0, nr)
    return e


def reverb(x, rt=2.6, wet=0.35, seed=1):
    rng = np.random.default_rng(seed)
    n = int(rt * SR)
    ir = rng.standard_normal(n) * np.exp(-6.9 * np.arange(n) / n)
    ir = lowpass(ir, 5000)
    ir /= np.sqrt((ir**2).sum())
    m = len(x) + n
    L = 1 << int(np.ceil(np.log2(m)))
    y = np.fft.irfft(np.fft.rfft(x, L) * np.fft.rfft(ir, L), L)[: len(x)]
    return (1 - wet) * x + wet * y * 0.9


def main():
    root, video = sys.argv[1], sys.argv[2]
    tl = json.load(open(os.path.join(root, "src/glow/timelines", f"{video}.json")))
    fps = tl["fps"]
    total = tl["totalFrames"] / fps
    N = int(total * SR) + SR
    twist = next((l["from"] / fps for l in tl["lines"] if l.get("tag") in TWIST_TAGS), total * 0.45)

    bar = 4 * BEAT
    pad = np.zeros(N)
    bass = np.zeros(N)
    pluck = np.zeros(N)
    pulse_gate = np.ones(N)
    rng = np.random.default_rng(7)
    i = 0
    t0 = 0.0
    while t0 < total + bar:
        ch = CHORDS[i % 4]
        s0 = int(t0 * SR)
        n = int((bar + 0.6) * SR)  # overlap for legato crossfade
        if s0 >= N:
            break
        n = min(n, N - s0)
        seg = np.zeros(n)
        for m in ch + [ch[0] + 12]:
            for det in (-0.006, 0.0, 0.0065):
                seg += saw(hz(m) * (1 + det), n, rng.random()) * 0.22
        seg *= env_adsr(n, 0.5, 0.7)
        pad[s0:s0 + n] += seg
        b = np.sin(2 * np.pi * hz(ch[0] - 24) * np.arange(n) / SR) * env_adsr(n, 0.08, 0.5)
        bass[s0:s0 + n] += b * 0.5
        # plucked arpeggio (8ths) only after the twist
        for k in range(8):
            ts = t0 + k * BEAT / 2
            if ts < twist or ts > total:
                continue
            m = [ch[0] + 12, ch[1] + 12, ch[2] + 12, ch[1] + 12, ch[0] + 24, ch[2] + 12, ch[1] + 12, ch[2] + 12][k]
            ps = int(ts * SR)
            pn = min(int(0.9 * SR), N - ps)
            tt = np.arange(pn) / SR
            p = (np.sin(2 * np.pi * hz(m) * tt) + 0.3 * np.sin(4 * np.pi * hz(m) * tt)) * np.exp(-tt * 5.5) * np.minimum(1, tt / 0.004)
            pluck[ps:ps + pn] += p * (0.16 if k % 2 == 0 else 0.11)
        t0 += bar
        i += 1

    t = np.arange(N) / SR
    # filter opens after the twist (smoothly over 1.5 s)
    after = np.clip((t - twist) / 1.5, 0, 1)
    dark = lowpass(pad, 700)
    bright = lowpass(pad, 2200)
    padf = dark * (1 - after) + bright * after
    # 8th-note pump after the twist (gives it pulse without drums)
    ph = ((t - twist) % (BEAT / 2)) / (BEAT / 2)
    pump = 1 - 0.45 * np.minimum(1, ph * 25) * np.exp(-ph * 5) * (t >= twist)  # ramped dip: no gain steps (clicks)
    padf *= pump
    mix = padf * 0.55 + lowpass(bass, 180) * 0.6 * (0.6 + 0.4 * after) + pluck * 0.5
    mix = reverb(mix, 2.6, 0.32)

    # drop out right before the twist, swell back on it
    drop = np.ones(N)
    a, b = twist - 0.45, twist
    drop[(t >= a) & (t < b)] = np.linspace(1, 0.06, ((t >= a) & (t < b)).sum())
    drop[(t >= b) & (t < b + 0.25)] = np.linspace(0.06, 1, ((t >= b) & (t < b + 0.25)).sum())
    mix *= drop
    # fade in/out
    mix *= np.clip(t / 0.15, 0, 1) * np.clip((total - t) / 0.35, 0, 1)

    # sidechain duck from the real voice
    vp = os.path.join(root, "public", tl["file"])
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", vp, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True).stdout
    v = np.frombuffer(raw, dtype=np.float32)
    v = np.pad(v, (0, max(0, N - len(v))))[:N]
    hop = int(0.01 * SR)
    rms = np.sqrt(np.convolve(v.astype(np.float64) ** 2, np.ones(hop) / hop, mode="same"))
    on = (rms > 0.02).astype(float)
    # attack 15 ms, release 300 ms one-pole smoothing
    env = np.zeros(N)
    aa, rr = np.exp(-1 / (0.015 * SR)), np.exp(-1 / (0.3 * SR))
    e = 0.0
    for idx in range(0, N, 32):  # block-rate smoothing (fast enough, inaudible steps)
        target = on[idx]
        c = (aa if target > e else rr) ** 32
        e = target + (e - target) * c
        env[idx:idx + 32] = e
    duck = 1 - 0.55 * env  # about -7 dB under speech
    mix *= duck

    out_dir = os.path.join(root, "public", "bed")
    os.makedirs(out_dir, exist_ok=True)
    tmp = os.path.join(out_dir, f".{video}.raw.wav")
    pcm = (np.clip(mix / (np.abs(mix).max() + 1e-9) * 0.5, -1, 1) * 32767).astype(np.int16)
    st = np.stack([pcm, pcm], axis=1)
    import wave

    with wave.open(tmp, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(st.tobytes())
    out = os.path.join(out_dir, f"{video}.wav")
    # bed sits ~8-9 dB under the voice (about where the reference accounts put their music)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", tmp, "-af", "loudnorm=I=-25:TP=-5:LRA=11", "-ar", str(SR), out], check=True)
    os.remove(tmp)
    print(f"bed {out}: {total:.1f}s, twist at {twist:.2f}s")


if __name__ == "__main__":
    main()
