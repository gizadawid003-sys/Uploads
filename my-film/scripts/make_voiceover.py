"""Generates a video's narrator voiceover with Kokoro TTS (local, open-source).

Reads scripts/videos/<video>.json and writes public/vo/<video>/*.wav plus
src/glow/timelines/<video>.json (line timings, beat-snapped scene lengths, beats).
A script with "sync": false gets no beat grid: scenes end on voice + tail.

Usage: python make_voiceover.py <kokoro-v1.0.onnx> <voices-v1.0.bin> <project dir> <female|male> <video>
Requires: pip install kokoro-onnx soundfile ; ffmpeg with rubberband.
"""
import json, os, subprocess, sys, tempfile
import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

MODEL, VOICES, PROJECT = sys.argv[1:4]
NARRATOR = sys.argv[4] if len(sys.argv) > 4 else "female"
VIDEO = sys.argv[5] if len(sys.argv) > 5 else "part1"
FPS = 30

spec = json.load(open(os.path.join(PROJECT, "scripts", "videos", f"{VIDEO}.json")))
SPEED = spec.get("speed", 1.1)
# (scene, earliest start frame within the scene, text[, opts])
# opts (optional): {"speed": 1.2, "mix": {"af_bella": 1.0}, "pause": 8}
#   speed/mix override the narrator for that line (tone shifts); pause = extra silent frames before it.
SCRIPT = [tuple(l) for l in spec["lines"]]
GAP = spec.get("gap", 4)  # frames of silence between lines in a scene
WORDS = spec.get("words", False)  # also time every word (for word-synced captions)

# Beat grid of the background sound (public/sound/default-sound.wav): scene cuts land on beats.
BPM_PERIOD = 0.627
FIRST_BEAT = 0.29

k = Kokoro(MODEL, VOICES)
PROFILES = {
    # Calm female narrator, matched to the pitch of the reference videos (~200-230 Hz median)
    "female": {
        "mix": {"af_heart": 0.6, "af_bella": 0.4},
        "chain": [
            "highpass=f=90",
            "rubberband=pitch=1.03:formant=preserved",
            "equalizer=f=220:t=q:w=1:g=1.5",
            "equalizer=f=4200:t=q:w=1.2:g=1.5",
            "treble=g=-3:f=8500",
            "acompressor=threshold=-22dB:ratio=3:attack=4:release=100:makeup=4",
            "aecho=0.85:0.45:32|64:0.08|0.05",
        ],
    },
    # Deep male narrator
    "male": {
        "mix": {"am_michael": 0.65, "am_onyx": 0.35},
        "chain": [
            "highpass=f=70",
            "rubberband=pitch=0.944:formant=preserved",
            "bass=g=4:f=140",
            "equalizer=f=3200:t=q:w=1.2:g=2",
            "treble=g=-2:f=9000",
            "acompressor=threshold=-22dB:ratio=3.5:attack=4:release=90:makeup=5",
            "aecho=0.85:0.5:38|74:0.10|0.06",
        ],
    },
}
profile = PROFILES[NARRATOR]
style = sum(w * k.get_voice_style(v) for v, w in profile["mix"].items())
TRIM = ["silenceremove=start_periods=1:start_threshold=-45dB", "areverse",
        "silenceremove=start_periods=1:start_threshold=-45dB", "areverse"]
CHAIN = ",".join(TRIM + profile["chain"] + ["apad=pad_dur=0.25", "loudnorm=I=-15:TP=-1.5:LRA=7", "aresample=48000"])

out_dir = os.path.join(PROJECT, "public", "vo", VIDEO)
os.makedirs(out_dir, exist_ok=True)
THRESH = 10 ** (-45 / 20)


def voiced_len(samples, sr):
    """Seconds between the first and last sample above -45 dB (what the ffmpeg trim keeps)."""
    idx = np.where(np.abs(samples) > THRESH)[0]
    return 0.0 if len(idx) == 0 else (idx[-1] - idx[0]) / sr


def word_times(text, style_, speed, total):
    """Start offset (s) of each word in the take: word j starts where the prefix of words < j ends.
    Prefixes are spoken with a slightly drawn-out last word, so times run ~0.05 s late: fine for captions."""
    words = text.split()
    starts = [0.0]
    for j in range(1, len(words)):
        smp, sr_ = k.create(" ".join(words[:j]), voice=style_, speed=speed, lang="en-us")
        starts.append(min(voiced_len(smp, sr_), total))
    for j in range(1, len(starts)):  # keep them increasing
        starts[j] = max(starts[j], starts[j - 1] + 0.05)
    return [{"w": w, "t": round(st, 3)} for w, st in zip(words, starts)]


lines, cursor, scene_prev = [], {}, None
for i, entry in enumerate(SCRIPT):
    scene, earliest, text = entry[:3]
    opts = entry[3] if len(entry) > 3 else {}
    speed = opts.get("speed", SPEED)
    style_ = sum(w * k.get_voice_style(v) for v, w in opts["mix"].items()) if "mix" in opts else style
    samples, sr = k.create(text, voice=style_, speed=speed, lang="en-us")
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
        sf.write(tmp.name, samples, sr)
        name = f"vo_{i:02d}.wav"
        dst = os.path.join(out_dir, name)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", tmp.name, "-af", CHAIN, "-ac", "2", dst], check=True)
    os.unlink(tmp.name)
    dur = sf.info(dst).duration
    frames = int(np.ceil(dur * FPS))
    start = max(earliest, cursor.get(scene, 0) + opts.get("pause", 0))
    cursor[scene] = start + frames + GAP
    line = {"scene": scene, "file": f"vo/{VIDEO}/{name}", "from": start, "durationInFrames": frames, "text": text}
    if WORDS:
        line["words"] = word_times(text, style_, speed, voiced_len(samples, sr))
    lines.append(line)
    print(f"{scene:9s} f{start:4d} +{frames:3d}  {text}")

scene_end = {}
for l in lines:
    scene_end[l["scene"]] = max(scene_end.get(l["scene"], 0), l["from"] + l["durationInFrames"])
# Each scene ends on the first beat after its narration + a short tail,
# so every cut lands on the music.
SCENES = spec["scenes"]
TAIL = spec["tail"]
TRANSITION = 4

# Default: voice only, no background sound, cuts follow the narration. "sync": true = cut on the old sound's beats.
SYNC = spec.get("sync", False)

def next_beat_frame(f):
    if not SYNC:
        return int(f)
    t = f / FPS
    n = max(0, int(np.ceil((t - FIRST_BEAT) / BPM_PERIOD)))
    return int(round((FIRST_BEAT + n * BPM_PERIOD) * FPS))

starts, durations, t = {}, {}, 0
for sc in SCENES:
    starts[sc] = t
    cut = next_beat_frame(t + scene_end[sc] + TAIL[sc])
    durations[sc] = cut - t + TRANSITION
    t = cut
total = t + TRANSITION
beats = []
bt = FIRST_BEAT
while SYNC and bt * FPS < total:
    beats.append(int(round(bt * FPS))); bt += BPM_PERIOD
os.makedirs(os.path.join(PROJECT, "src", "glow", "timelines"), exist_ok=True)
with open(os.path.join(PROJECT, "src", "glow", "timelines", f"{VIDEO}.json"), "w") as f:
    json.dump({"fps": FPS, "transition": TRANSITION, "sceneOrder": SCENES,
               "sceneDurations": durations, "sceneStarts": starts,
               "totalFrames": total, "beats": beats, "lines": lines}, f, indent=2)
print(json.dumps(durations), "total", total, "frames =", round(total / FPS, 1), "s")
