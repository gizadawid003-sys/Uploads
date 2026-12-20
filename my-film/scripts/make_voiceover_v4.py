"""v4 narrator: sounds recorded, not stitched (17 Dec 2026 review).

What changed from make_voiceover.py, and why (measured against the reference videos):
- Each paragraph is ONE Kokoro take, so intonation flows across sentences instead of every line
  resetting to the same contour.
- Voice blend af_heart + af_sarah: ~35% more pitch movement than the old heart+bella blend
  (robust pitch SD 3.4-3.9 vs 2.5 semitones), same ~200 Hz register as the references.
- Stressed words ("em") get a short loudness bump, like a speaker leaning on a word.
- No per-line loudness normalising and no pitch-shift/echo: the whole track gets one gentle chain
  (EQ, compressor, small-room convolution reverb) and one two-pass loudness pass, so natural
  dynamics survive. A quiet room-tone floor means there is never digital silence.
- Gaps between paragraphs vary (human pacing), set per paragraph with "gap" (frames).

Script: scripts/videos/<video>.json
  {"voice": {"af_heart": 0.5, "af_sarah": 0.5}, "speed": 1.0, "tail": 10,
   "paras": [{"speed": 0.98, "gap": 8, "lines": [{"text": "...", "em": ["stare"], "tag": "THE FEAR"}]}]}
Writes public/vo/<video>/voice.wav (one file) and src/glow/timelines/<video>.json
(lines with from/durationInFrames/words like v2/v3, plus "file" for the single voice track).

Usage: python make_voiceover_v4.py <kokoro.onnx> <voices.bin> <project dir> <video>
"""
import json, os, re, subprocess, sys, tempfile
import numpy as np
import soundfile as sf
from scipy.signal import lfilter
from kokoro_onnx import Kokoro

MODEL, VOICES, PROJECT, VIDEO = sys.argv[1:5]
FPS = 30
SR = 24000
spec = json.load(open(os.path.join(PROJECT, "scripts", "videos", f"{VIDEO}.json")))
k = Kokoro(MODEL, VOICES)
mixw = spec.get("voice", {"af_heart": 0.5, "af_sarah": 0.5})
STYLE = sum(w * k.get_voice_style(v) for v, w in mixw.items())
BASE_SPEED = spec.get("speed", 1.0)
THRESH = 10 ** (-45 / 20)
rng = np.random.default_rng(3)


def trim(y):
    idx = np.where(np.abs(y) > THRESH)[0]
    return (y[idx[0] : idx[-1] + 1], idx[0]) if len(idx) else (y, 0)


def voiced_len(y):
    idx = np.where(np.abs(y) > THRESH)[0]
    return 0.0 if len(idx) == 0 else (idx[-1] - idx[0]) / SR


def norm_word(w):
    return re.sub(r"[^a-z0-9']", "", w.lower())


def word_starts(words, speed):
    """Start (s) of each word in the take: word j starts where the spoken prefix of words < j ends."""
    starts = [0.0]
    for j in range(1, len(words)):
        y, _ = k.create(" ".join(words[:j]), voice=STYLE, speed=speed, lang="en-us")
        starts.append(voiced_len(y))
    for j in range(1, len(starts)):
        starts[j] = max(starts[j], starts[j - 1] + 0.06)
    return starts


def small_room_ir(sr=48000, rt60=0.32):
    n = int(sr * rt60 * 1.2)
    t = np.arange(n) / sr
    tail = rng.standard_normal((n, 2)) * np.exp(-6.9 * t / rt60)[:, None]
    tail = lfilter([0.35], [1, -0.65], tail, axis=0)  # soften the tail (rooms absorb highs)
    ir = tail * 0.5
    for d, g in [(0.007, 0.5), (0.013, 0.35), (0.019, 0.28), (0.027, 0.2)]:  # early reflections
        ir[int(d * sr), 0] += g
        ir[int((d + 0.002) * sr), 1] += g
    ir[0] = 1.0
    return ir / np.sqrt((ir**2).sum())


lines_out, chunks = [], []
cursor = 0  # samples at 24 kHz
for pi, para in enumerate(spec["paras"]):
    speed = para.get("speed", BASE_SPEED)
    text = " ".join(l["text"] for l in para["lines"])
    pstyle = sum(w * k.get_voice_style(v) for v, w in para["voice"].items()) if "voice" in para else STYLE
    raw, _ = k.create(text, voice=pstyle, speed=speed, lang="en-us")
    y, lead = trim(raw)
    words = text.split()
    starts = word_starts(words, speed)
    # gap before this paragraph (first paragraph starts at 0)
    gap_f = 0 if pi == 0 else para.get("gap", int(rng.integers(5, 10)))
    cursor += int(gap_f / FPS * SR)
    # stress bumps on emphasised words
    env = np.ones_like(y)
    wi = 0
    for li, line in enumerate(para["lines"]):
        n = len(line["text"].split())
        em = {norm_word(e) for e in line.get("em", [])}
        for j in range(wi, wi + n):
            if norm_word(words[j]) in em:
                a = int(starts[j] * SR)
                b = int((starts[j + 1] if j + 1 < len(words) else len(y) / SR) * SR)
                r = int(0.03 * SR)
                bump = np.full(b - a, 10 ** (4 / 20))
                bump[:r] = np.linspace(1, bump[0], r)[: len(bump[:r])]
                bump[-r:] = np.linspace(bump[0], 1, r)[: len(bump[-r:])]
                env[a:b] = bump[: len(env[a:b])]
        wi += n
    y = y * env
    chunks.append((cursor, y))
    # line timing
    wi = 0
    for line in para["lines"]:
        n = len(line["text"].split())
        ws = words[wi : wi + n]
        st = starts[wi : wi + n]
        end = starts[wi + n] if wi + n < len(words) else len(y) / SR
        t0 = cursor / SR + st[0]
        lines_out.append(
            {
                "scene": "main",
                "file": None,
                "from": int(round(t0 * FPS)),
                "durationInFrames": int(np.ceil((end - st[0]) * FPS)),
                "text": line["text"],
                "words": [{"w": w, "t": round(s - st[0], 3)} for w, s in zip(ws, st)],
                "tag": line.get("tag"),
                "em": line.get("em", []),
                "big": line.get("big", []),
                "it": line.get("it", []),
                "para": pi,
            }
        )
        wi += n
    cursor += len(y)
    print(f"para {pi}: f{int(round(chunks[-1][0] / SR * FPS)):4d} +{len(y) / SR:4.1f}s  {text}")

tail_f = spec.get("tail", 10)
total_samples = cursor + int(tail_f / FPS * SR)
track = np.zeros(total_samples)
for at, y in chunks:
    track[at : at + len(y)] += y

# upsample to 48 kHz, reverb, room tone (numpy), then EQ / compression / loudness (ffmpeg)
with tempfile.TemporaryDirectory() as td:
    sf.write(f"{td}/dry24.wav", track, SR)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f"{td}/dry24.wav", "-ar", "48000", f"{td}/dry48.wav"], check=True)
    dry, sr = sf.read(f"{td}/dry48.wav")
    ir = small_room_ir(sr)
    nfft = 1 << int(np.ceil(np.log2(len(dry) + len(ir))))
    D = np.fft.rfft(dry, nfft)
    wet = np.stack([np.fft.irfft(D * np.fft.rfft(ir[:, c], nfft), nfft)[: len(dry)] for c in range(2)], axis=1)
    wet *= np.abs(dry).max() / (np.abs(wet).max() + 1e-9)
    st = np.stack([dry, dry], axis=1) * 0.9 + wet * 0.16
    # room tone: soft pink-ish noise, about -62 dBFS
    pink = lfilter([0.015], [1, -0.985], rng.standard_normal((len(st), 2)), axis=0)
    pink = pink / (np.abs(pink).max() + 1e-9) * 10 ** (-58 / 20)
    st = st + pink
    sf.write(f"{td}/mix.wav", st, sr)
    chain = "highpass=f=75,equalizer=f=180:t=q:w=1:g=1.2,equalizer=f=3600:t=q:w=1.3:g=1.6,deesser=i=0.35,acompressor=threshold=-21dB:ratio=2.6:attack=6:release=140:makeup=2.5"
    meas = subprocess.run(
        ["ffmpeg", "-hide_banner", "-i", f"{td}/mix.wav", "-af", chain + ",loudnorm=I=-15:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"],
        capture_output=True, text=True,
    ).stderr
    m = json.loads(meas[meas.rindex("{") : meas.rindex("}") + 1])
    ln = (
        f"loudnorm=I=-15:TP=-1.5:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:"
        f"measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true"
    )
    out_dir = os.path.join(PROJECT, "public", "vo", VIDEO)
    os.makedirs(out_dir, exist_ok=True)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f"{td}/mix.wav", "-af", chain + "," + ln, "-ar", "48000", os.path.join(out_dir, "voice.wav")], check=True)

total = int(np.ceil(total_samples / SR * FPS))
tl = {
    "fps": FPS,
    "transition": 0,
    "sceneOrder": ["main"],
    "sceneDurations": {"main": total},
    "sceneStarts": {"main": 0},
    "totalFrames": total,
    "beats": [],
    "file": f"vo/{VIDEO}/voice.wav",
    "lines": lines_out,
}
with open(os.path.join(PROJECT, "src", "glow", "timelines", f"{VIDEO}.json"), "w") as f:
    json.dump(tl, f, indent=2)
print("total", total, "frames =", round(total / FPS, 1), "s")
