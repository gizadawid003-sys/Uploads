"""Generates the narrator voiceover with Kokoro TTS (local, open-source) and writes
public/vo/*.wav plus src/glow/voiceover.json with each line's start frame and length.

Usage: python make_voiceover.py <kokoro-v1.0.onnx> <voices-v1.0.bin> <project dir> [female|male]
Requires: pip install kokoro-onnx soundfile ; ffmpeg with rubberband.
"""
import json, os, subprocess, sys, tempfile
import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

MODEL, VOICES, PROJECT = sys.argv[1:4]
NARRATOR = sys.argv[4] if len(sys.argv) > 4 else "female"
FPS = 30
SPEED = 1.1

# Fast, hook-first script. (scene, earliest start frame within the scene, text)
SCRIPT = [
    ("hook", 1, "You're going to quit the gym."),
    ("hook", 0, "Most people do, in the first month."),
    ("hook", 0, "Here's how you won't."),
    ("graph", 3, "You expect a straight line."),
    ("graph", 0, "You get plateaus."),
    ("graph", 0, "That's where everyone quits."),
    ("maths", 3, "Two and a half kilos a month."),
    ("maths", 0, "Sixty kilos becomes one forty."),
    ("priority", 3, "Consistency. Sleep. Protein."),
    ("priority", 0, "Not motivation. Motivation lies."),
    ("calendar", 3, "You don't need perfect."),
    ("calendar", 0, "You need most days."),
    ("outro", 3, "The bar doesn't care how you feel."),
    ("outro", 0, "Show up anyway."),
]
GAP = 4  # frames of silence between lines in a scene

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

out_dir = os.path.join(PROJECT, "public", "vo")
os.makedirs(out_dir, exist_ok=True)
lines, cursor, scene_prev = [], {}, None
for i, (scene, earliest, text) in enumerate(SCRIPT):
    samples, sr = k.create(text, voice=style, speed=SPEED, lang="en-us")
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
        sf.write(tmp.name, samples, sr)
        name = f"vo_{i:02d}.wav"
        dst = os.path.join(out_dir, name)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", tmp.name, "-af", CHAIN, "-ac", "2", dst], check=True)
    os.unlink(tmp.name)
    dur = sf.info(dst).duration
    frames = int(np.ceil(dur * FPS))
    start = max(earliest, cursor.get(scene, 0))
    cursor[scene] = start + frames + GAP
    lines.append({"scene": scene, "file": f"vo/{name}", "from": start, "durationInFrames": frames, "text": text})
    print(f"{scene:9s} f{start:4d} +{frames:3d}  {text}")

scene_end = {}
for l in lines:
    scene_end[l["scene"]] = max(scene_end.get(l["scene"], 0), l["from"] + l["durationInFrames"])
# Each scene ends on the first beat after its narration + a short tail,
# so every cut lands on the music.
SCENES = ["hook", "graph", "maths", "priority", "calendar", "outro"]
TAIL = {"hook": 6, "graph": 6, "maths": 10, "priority": 8, "calendar": 6, "outro": 40}
TRANSITION = 4

def next_beat_frame(f):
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
while bt * FPS < total:
    beats.append(int(round(bt * FPS))); bt += BPM_PERIOD
with open(os.path.join(PROJECT, "src", "glow", "voiceover.json"), "w") as f:
    json.dump({"fps": FPS, "transition": TRANSITION, "sceneOrder": SCENES,
               "sceneDurations": durations, "sceneStarts": starts,
               "totalFrames": total, "beats": beats, "lines": lines}, f, indent=2)
print(json.dumps(durations), "total", total, "frames =", round(total / FPS, 1), "s")
