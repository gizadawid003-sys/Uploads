"""Decode -> reframe (OpenCV) -> burn captions + loudness-normalise (ffmpeg)."""
from __future__ import annotations

import json
import subprocess
from pathlib import Path

import numpy as np

from .captions import build_ass, remap_words
from .config import Settings
from .highlights import Clip
from .reframe import detect_faces, plan_layout, compose
from .transcribe import Word

MAX_DECODE_W = 1920


def probe(video: Path) -> dict:
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
         "stream=width,height:format=duration", "-of", "json", str(video)],
        capture_output=True, text=True, check=True,
    ).stdout
    d = json.loads(out)
    w, h = d["streams"][0]["width"], d["streams"][0]["height"]
    return {"width": w, "height": h, "duration": float(d["format"]["duration"])}


def _decode_size(w: int, h: int) -> tuple[int, int]:
    if w <= MAX_DECODE_W:
        return w - w % 2, h - h % 2
    s = MAX_DECODE_W / w
    return MAX_DECODE_W, int(h * s) // 2 * 2


def read_frames(video: Path, start: float, end: float, fps: float, size: tuple[int, int]):
    """Yield (source_time, BGR frame) between start and end at a constant fps."""
    w, h = size
    proc = subprocess.Popen(
        ["ffmpeg", "-v", "error", "-ss", f"{start:.3f}", "-i", str(video), "-t", f"{end - start:.3f}",
         "-an", "-vf", f"scale={w}:{h},fps={fps}", "-f", "rawvideo", "-pix_fmt", "bgr24", "pipe:1"],
        stdout=subprocess.PIPE,
    )
    n, frame_bytes = 0, w * h * 3
    try:
        while True:
            buf = proc.stdout.read(frame_bytes)
            if len(buf) < frame_bytes:
                break
            yield start + n / fps, np.frombuffer(buf, np.uint8).reshape(h, w, 3)
            n += 1
    finally:
        proc.stdout.close()
        proc.wait()


def analyse(video: Path, segments, size, sample_fps: float = 3.0):
    samples = []
    for s, e in segments:
        for t, frame in read_frames(video, s, e, sample_fps, size):
            samples.append((t, detect_faces(frame)))
    return samples


def render_clip(video: Path, clip: Clip, words: list[Word], out: Path, cfg: Settings, layout: str = "auto") -> str:
    info = probe(video)
    size = _decode_size(info["width"], info["height"])
    segments = clip.segments()

    plan = plan_layout(analyse(video, segments, size), size[0], size[1], layout)
    print(f"[render] {out.name}: layout={plan.layout} duration={clip.duration:.1f}s")

    ass_path = out.with_suffix(".ass")
    ass_path.write_text(
        build_ass(remap_words(words, segments), clip.hook, cfg.caption_font, clip.duration,
                  plan.layout, cfg.hook_seconds, cfg.width, cfg.height),
        encoding="utf-8",
    )

    # Inputs: 0 = raw reframed video on stdin, 1..n = audio for each segment
    cmd = ["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "bgr24",
           "-s", f"{cfg.width}x{cfg.height}", "-r", str(cfg.fps), "-i", "pipe:0"]
    for s, e in segments:
        cmd += ["-ss", f"{s:.3f}", "-t", f"{e - s:.3f}", "-i", str(video)]
    n = len(segments)
    a_in = "".join(f"[{i + 1}:a]" for i in range(n))
    fonts = str(cfg.fonts_dir).replace(":", r"\:")
    ass = str(ass_path).replace("\\", "/").replace(":", r"\:")
    graph = (
        f"[0:v]ass='{ass}':fontsdir='{fonts}',format=yuv420p[v];"
        f"{a_in}concat=n={n}:v=0:a=1,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[a]"
    )
    cmd += ["-filter_complex", graph, "-map", "[v]", "-map", "[a]",
            "-c:v", "libx264", "-preset", "medium", "-crf", "19", "-profile:v", "high",
            "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", "-shortest", str(out)]

    enc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    try:
        for s, e in segments:
            for t, frame in read_frames(video, s, e, cfg.fps, size):
                enc.stdin.write(compose(frame, plan, t, cfg.width, cfg.height).tobytes())
    finally:
        enc.stdin.close()
        if enc.wait() != 0:
            raise RuntimeError(f"ffmpeg failed rendering {out}")
    return plan.layout
