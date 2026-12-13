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
SPEED = 0.95

# (scene, earliest start frame matching the visual beat, text)
SCRIPT = [
    ("hook", 6, "Most people quit the gym before week three."),
    ("hook", 150, "So the real question is... will you still be here?"),
    ("graph", 6, "You expect progress to be a straight line."),
    ("graph", 108, "But real progress looks like this. Long, flat plateaus."),
    ("graph", 0, "And that's exactly where most people quit."),
    ("maths", 6, "Here's the maths. Two and a half kilos a month."),
    ("maths", 0, "In under three years... a sixty kilo bench becomes one forty."),
    ("maths", 0, "Boring. Slow. But it works."),
    ("priority", 6, "So what actually builds strength?"),
    ("priority", 0, "Consistency. Sleep. Protein. A real program."),
    ("priority", 0, "Motivation? It comes and goes. Don't rely on it."),
    ("calendar", 6, "You don't need to be perfect."),
    ("calendar", 100, "You need to show up most days. Miss one... get back in the next."),
    ("outro", 12, "The bar doesn't care how you feel."),
    ("outro", 0, "Show up anyway."),
    ("outro", 0, "Follow for part two."),
]
GAP = 8  # minimum frames of silence between lines in a scene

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
CHAIN = ",".join(profile["chain"] + ["apad=pad_dur=0.25", "loudnorm=I=-15:TP=-1.5:LRA=7", "aresample=48000"])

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
# Scene length = voice end + tail, never shorter than the animation needs.
SCENES = ["hook", "graph", "maths", "priority", "calendar", "outro"]
MIN_FRAMES = {"hook": 195, "graph": 225, "maths": 225, "priority": 210, "calendar": 210, "outro": 225}
TAIL = {"hook": 30, "graph": 30, "maths": 30, "priority": 30, "calendar": 34, "outro": 75}
TRANSITION = 12
durations = {sc: max(MIN_FRAMES[sc], scene_end[sc] + TAIL[sc]) for sc in SCENES}
starts, t = {}, 0
for sc in SCENES:
    starts[sc] = t
    t += durations[sc] - TRANSITION
total = t + TRANSITION
with open(os.path.join(PROJECT, "src", "glow", "voiceover.json"), "w") as f:
    json.dump({"fps": FPS, "transition": TRANSITION, "sceneOrder": SCENES,
               "sceneDurations": durations, "sceneStarts": starts,
               "totalFrames": total, "lines": lines}, f, indent=2)
print(json.dumps(durations), "total", total, "frames =", round(total / FPS, 1), "s")
