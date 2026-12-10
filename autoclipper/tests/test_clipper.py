import json
import subprocess
from pathlib import Path

import numpy as np
import pytest

from clipper.captions import ass_time, build_ass, chunk_words, remap_words
from clipper.config import Settings
from clipper.highlights import Clip, clean_clips, format_transcript, pick_heuristic
from clipper.reframe import Plan, compose, plan_layout, smooth_track
from clipper.transcribe import Word
from clipper.upload.tiktok import chunk_plan


def words_every(n, step=0.5, text="word"):
    return [Word(i * step, i * step + step * 0.8, f"{text}{i}") for i in range(n)]


def test_ass_time():
    assert ass_time(0) == "0:00:00.00"
    assert ass_time(3723.456) == "1:02:03.46"


def test_remap_words_with_teaser():
    words = [Word(10.0, 10.5, "a"), Word(20.0, 20.5, "punch"), Word(30, 30.5, "out")]
    out = remap_words(words, [(20.0, 21.0), (10.0, 25.0)])
    assert [w.text for w in out] == ["punch", "a", "punch"]
    assert out[0].start == pytest.approx(0.0)
    assert out[1].start == pytest.approx(1.0)  # main part starts after the 1s teaser
    assert out[2].start == pytest.approx(11.0)


def test_chunks_break_on_punctuation_and_size():
    ws = [Word(0, .2, "Hello,"), Word(.3, .5, "this"), Word(.6, .8, "is"), Word(.9, 1, "wild"), Word(1.1, 1.2, "ok")]
    chunks = chunk_words(ws)
    assert [len(c) for c in chunks] == [1, 3, 1]


def test_build_ass_has_hook_and_highlight():
    ass = build_ass(words_every(6), "You won't believe this", "Arial", 3.0)
    assert "Style: Hook" in ass and "YOU WON'T" not in ass  # hook keeps its case
    assert ass.count("Dialogue: 1,") == 6  # one event per word
    assert "&H0000E5FF" in ass


def test_clean_clips_snaps_and_removes_overlap():
    words = words_every(200)  # 100 seconds
    clips = [
        Clip(10.1, 40.3, "h", "c", ["#a b"], 90, teaser=(30.0, 31.9)),
        Clip(20.0, 50.0, "h2", "c", [], 50),  # overlaps the first -> dropped
        Clip(60.0, 62.0, "short", "c", [], 80),  # too short -> dropped
    ]
    out = clean_clips(clips, words, 15, 60)
    assert len(out) == 1
    c = out[0]
    assert c.hashtags == ["ab"]
    assert c.teaser is not None and c.start <= c.teaser[0] < c.teaser[1] <= c.end
    assert any(abs(w.start - (c.start + .15)) < 1e-6 for w in words)


def test_clean_clips_enforces_max():
    out = clean_clips([Clip(0, 90, "h", "c", [], 50)], words_every(200), 15, 60)
    assert out[0].end - out[0].start <= 60.0 + 1e-6


def test_heuristic_returns_non_overlapping():
    ws = []
    t = 0.0
    for s in range(60):
        for k in range(8):
            ws.append(Word(t, t + .3, f"w{k}" + ("!" if k == 7 and s % 5 == 0 else ".") if k == 7 else f"w{k}"))
            t += .35
        t += .5
    clips = pick_heuristic(ws, 3, 15, 40)
    assert 1 <= len(clips) <= 3
    for a in clips:
        for b in clips:
            if a is not b:
                assert a.end <= b.start or b.end <= a.start


def test_format_transcript():
    txt = format_transcript([Word(0, .5, "Hi."), Word(1, 1.5, "There")])
    assert txt.splitlines() == ["[0.0-0.5] Hi.", "[1.0-1.5] There"]


def test_smooth_track_ignores_jitter():
    t = np.arange(50) / 3
    x = 0.5 + np.random.default_rng(0).normal(0, 0.01, 50)
    assert np.ptp(smooth_track(t, x)) < 0.02


def test_layout_choice():
    big = [(i, [(0.5, 0.4, 0.2, 0.3)]) for i in range(20)]
    cam = [(i, [(0.88, 0.15, 0.05, 0.08)]) for i in range(20)]
    none = [(i, []) for i in range(20)]
    assert plan_layout(big, 1920, 1080).layout == "face"
    assert plan_layout(cam, 1920, 1080).layout == "split"
    assert plan_layout(none, 1920, 1080).layout == "blur"


@pytest.mark.parametrize("plan", [Plan("blur"), Plan("face"), Plan("split", cam_box=(0.7, 0, 1, 0.3))])
def test_compose_output_size(plan):
    frame = np.zeros((1080, 1920, 3), np.uint8)
    assert compose(frame, plan, 0.0).shape == (1920, 1080, 3)


def test_tiktok_chunks():
    assert chunk_plan(3_000_000) == (3_000_000, 1)
    size, n = chunk_plan(150 * 1024 * 1024)
    assert n == 15 and size == 10 * 1024 * 1024


def test_render_end_to_end(tmp_path: Path):
    """Synthetic 16:9 video with audio -> 9:16 mp4 with burned captions and a teaser."""
    from clipper.render import probe, render_clip

    src = tmp_path / "src.mp4"
    subprocess.run(["ffmpeg", "-v", "error", "-f", "lavfi", "-i", "testsrc2=size=1280x720:rate=30:duration=20",
                    "-f", "lavfi", "-i", "sine=frequency=440:duration=20", "-shortest",
                    "-c:v", "libx264", "-c:a", "aac", str(src)], check=True)
    words = words_every(40)
    clip = Clip(2.0, 12.0, "This test clip is wild", "cap", ["test"], 80, teaser=(8.0, 9.5))
    out = tmp_path / "clip.mp4"
    layout = render_clip(src, clip, words, out, Settings(), "auto")
    assert layout == "blur"  # no faces in a test pattern
    info = probe(out)
    assert (info["width"], info["height"]) == (1080, 1920)
    assert info["duration"] == pytest.approx(11.5, abs=0.3)


def test_pick_with_claude_parses_response(monkeypatch):
    import types

    import anthropic

    from clipper import highlights

    captured = {}
    payload = {"clips": [{
        "start": 5.0, "end": 35.0, "title": "t", "hook": "He lost it all", "caption": "c?",
        "hashtags": ["#gaming", "clutch"], "score": 88, "reason": "r",
        "has_teaser": True, "teaser_start": 30.0, "teaser_end": 32.0,
    }]}

    class FakeMessages:
        def create(self, **kw):
            captured.update(kw)
            return types.SimpleNamespace(stop_reason="end_turn",
                                         content=[types.SimpleNamespace(type="text", text=json.dumps(payload))])

    class FakeClient:
        def __init__(self, *a, **k):
            self.beta = types.SimpleNamespace(messages=FakeMessages())

    monkeypatch.setattr(anthropic, "Anthropic", FakeClient)
    clips = highlights.pick_with_claude(words_every(200), 3, 15, 60, "streamer", "claude-opus-5-5")
    assert captured["model"] == "claude-opus-5-5"
    assert captured["output_config"]["format"]["type"] == "json_schema"
    assert "<transcript>" in captured["messages"][0]["content"]
    assert len(clips) == 1 and clips[0].hashtags == ["gaming", "clutch"] and clips[0].teaser
