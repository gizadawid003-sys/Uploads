"""Turn 16:9 into 9:16.

Layouts:
  face  - follow the speaker's face with a smoothed crop (podcasts, IRL, interviews)
  split - facecam on top, gameplay below (typical streamer layout with a small facecam)
  blur  - whole frame centred over a blurred copy of itself (fallback, nothing gets cut)
  auto  - choose from face detection
"""
from __future__ import annotations

from dataclasses import dataclass

import cv2
import numpy as np

_CASCADE = None


def _detector():
    global _CASCADE
    if _CASCADE is None:
        _CASCADE = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_frontalface_default.xml")
    return _CASCADE


def detect_faces(frame: np.ndarray) -> list[tuple[float, float, float, float]]:
    """Return faces as normalised (cx, cy, w, h)."""
    h, w = frame.shape[:2]
    scale = 640 / w
    small = cv2.resize(frame, (640, int(h * scale)))
    gray = cv2.equalizeHist(cv2.cvtColor(small, cv2.COLOR_BGR2GRAY))
    faces = _detector().detectMultiScale(gray, scaleFactor=1.1, minNeighbors=6, minSize=(24, 24))
    sh, sw = gray.shape
    return [((x + fw / 2) / sw, (y + fh / 2) / sh, fw / sw, fh / sh) for x, y, fw, fh in faces]


@dataclass
class Plan:
    layout: str
    track_t: np.ndarray | None = None  # sample times (source seconds)
    track_x: np.ndarray | None = None  # smoothed normalised face centre x
    cam_box: tuple[float, float, float, float] | None = None  # normalised x0, y0, x1, y1 for split

    def center_x(self, t: float) -> float:
        if self.track_t is None or len(self.track_t) == 0:
            return 0.5
        return float(np.interp(t, self.track_t, self.track_x))


def smooth_track(t: np.ndarray, x: np.ndarray, deadzone: float = 0.04, alpha: float = 0.25) -> np.ndarray:
    """Median-filter + deadzone + EMA so the virtual camera doesn't jitter."""
    if len(x) == 0:
        return x
    k = 5
    pad = np.pad(x, (k // 2, k // 2), mode="edge")
    med = np.array([np.median(pad[i:i + k]) for i in range(len(x))])
    out = np.empty_like(med)
    target = cur = med[0]
    for i, v in enumerate(med):
        if abs(v - target) > deadzone:  # only re-aim when the subject really moved
            target = v
        cur = cur + alpha * (target - cur)
        out[i] = cur
    return out


def plan_layout(samples: list[tuple[float, list]], frame_w: int, frame_h: int, layout: str = "auto") -> Plan:
    """samples: [(source_time, faces)] from detect_faces."""
    with_face = [(t, f) for t, f in samples if f]
    coverage = len(with_face) / max(1, len(samples))

    if layout == "auto":
        if coverage < 0.3:
            layout = "blur"
        else:
            widths = [max(f, key=lambda b: b[2])[2] for _, f in with_face]
            xs = [max(f, key=lambda b: b[2])[0] for _, f in with_face]
            ys = [max(f, key=lambda b: b[2])[1] for _, f in with_face]
            small_face = np.median(widths) < 0.09
            in_corner = (min(np.median(xs), 1 - np.median(xs)) < 0.3) and np.std(xs) < 0.05
            stable = np.std(ys) < 0.05
            layout = "split" if (small_face and in_corner and stable) else "face"

    if layout == "face":
        if not with_face:
            return Plan("face")
        t = np.array([s for s, _ in with_face])
        x = np.array([max(f, key=lambda b: b[2])[0] for _, f in with_face])
        return Plan("face", t, smooth_track(t, x))

    if layout == "split":
        if not with_face:
            return Plan("blur")
        boxes = np.array([max(f, key=lambda b: b[2]) for _, f in with_face])
        cx, cy, fw, fh = np.median(boxes, axis=0)
        # facecams are usually ~3-4x the face width; keep the top panel's aspect ratio
        bw = min(1.0, fw * 3.6)
        bh = min(1.0, bw * frame_w / frame_h * (768 / 1080))
        x0 = float(np.clip(cx - bw / 2, 0, 1 - bw))
        y0 = float(np.clip(cy - bh / 2, 0, 1 - bh))
        return Plan("split", cam_box=(x0, y0, x0 + bw, y0 + bh))

    return Plan("blur")


def _cover(img: np.ndarray, w: int, h: int) -> np.ndarray:
    ih, iw = img.shape[:2]
    s = max(w / iw, h / ih)
    r = cv2.resize(img, (int(np.ceil(iw * s)), int(np.ceil(ih * s))), interpolation=cv2.INTER_LINEAR)
    y0, x0 = (r.shape[0] - h) // 2, (r.shape[1] - w) // 2
    return r[y0:y0 + h, x0:x0 + w]


def compose(frame: np.ndarray, plan: Plan, t: float, W: int = 1080, H: int = 1920) -> np.ndarray:
    fh, fw = frame.shape[:2]

    if plan.layout == "face":
        cw = min(fw, int(fh * W / H))
        cx = plan.center_x(t) * fw
        x0 = int(np.clip(cx - cw / 2, 0, fw - cw))
        return cv2.resize(frame[:, x0:x0 + cw], (W, H), interpolation=cv2.INTER_LANCZOS4)

    if plan.layout == "split" and plan.cam_box:
        top_h = 768
        x0, y0, x1, y1 = plan.cam_box
        cam = frame[int(y0 * fh):int(y1 * fh), int(x0 * fw):int(x1 * fw)]
        top = _cover(cam, W, top_h)
        # gameplay: crop the centre, excluding nothing - most of the action is central
        bottom = _cover(frame, W, H - top_h)
        out = np.vstack([top, bottom])
        cv2.line(out, (0, top_h), (W, top_h), (0, 0, 0), 6)
        return out

    # blur
    bg = _cover(frame, W // 8, H // 8)
    bg = cv2.GaussianBlur(bg, (0, 0), 6)
    bg = cv2.resize(bg, (W, H), interpolation=cv2.INTER_LINEAR)
    bg = (bg * 0.55).astype(np.uint8)
    s = W / fw
    fg = cv2.resize(frame, (W, int(fh * s)), interpolation=cv2.INTER_LANCZOS4)
    y = (H - fg.shape[0]) // 2
    bg[y:y + fg.shape[0]] = fg
    return bg
