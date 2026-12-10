"""TikTok Content Posting API.

Two modes:
  draft  - (scope video.upload) video lands in your TikTok inbox; you add sound/edit and
           tap post in the app. Works with an UNAUDITED developer app. Recommended.
  direct - (scope video.publish) posts straight to the profile. Until TikTok audits your
           app, direct posts are forced to private (SELF_ONLY).

Docs: https://developers.tiktok.com/doc/content-posting-api-get-started
"""
from __future__ import annotations

import base64
import hashlib
import json
import secrets
import time
import urllib.parse
from pathlib import Path

import requests

from ..config import Settings

API = "https://open.tiktokapis.com/v2"
AUTH_URL = "https://www.tiktok.com/v2/auth/authorize/"
MAX_SINGLE_CHUNK = 64 * 1024 * 1024
CHUNK = 10 * 1024 * 1024


# ------------------------------------------------------------------ auth

def _token_file(cfg: Settings) -> Path:
    return cfg.tokens_dir / "tiktok.json"


def auth_url(cfg: Settings) -> tuple[str, str]:
    verifier = secrets.token_urlsafe(64)[:96]
    challenge = base64.urlsafe_b64encode(hashlib.sha256(verifier.encode()).digest()).rstrip(b"=").decode()
    q = {
        "client_key": cfg.tiktok_client_key,
        "scope": "user.info.basic,video.upload,video.publish",
        "response_type": "code",
        "redirect_uri": cfg.tiktok_redirect_uri,
        "state": secrets.token_urlsafe(16),
        "code_challenge": challenge,
        "code_challenge_method": "S256",
    }
    return AUTH_URL + "?" + urllib.parse.urlencode(q), verifier


def _save(cfg: Settings, tok: dict) -> dict:
    if "access_token" not in tok:
        raise RuntimeError(f"TikTok token error: {tok}")
    tok["expires_at"] = time.time() + int(tok.get("expires_in", 0)) - 60
    cfg.tokens_dir.mkdir(parents=True, exist_ok=True)
    _token_file(cfg).write_text(json.dumps(tok, indent=2))
    return tok


def exchange_code(cfg: Settings, code_or_url: str, verifier: str) -> dict:
    code = code_or_url
    if code_or_url.startswith("http"):
        code = urllib.parse.parse_qs(urllib.parse.urlparse(code_or_url).query)["code"][0]
    r = requests.post(f"{API}/oauth/token/", data={
        "client_key": cfg.tiktok_client_key,
        "client_secret": cfg.tiktok_client_secret,
        "code": code,
        "grant_type": "authorization_code",
        "redirect_uri": cfg.tiktok_redirect_uri,
        "code_verifier": verifier,
    }, timeout=30)
    return _save(cfg, r.json())


def access_token(cfg: Settings) -> str:
    f = _token_file(cfg)
    if not f.exists():
        raise RuntimeError("Not logged in to TikTok. Run: python -m clipper tiktok-auth")
    tok = json.loads(f.read_text())
    if time.time() > tok.get("expires_at", 0):
        r = requests.post(f"{API}/oauth/token/", data={
            "client_key": cfg.tiktok_client_key,
            "client_secret": cfg.tiktok_client_secret,
            "grant_type": "refresh_token",
            "refresh_token": tok["refresh_token"],
        }, timeout=30)
        tok = _save(cfg, r.json())
    return tok["access_token"]


# ------------------------------------------------------------------ upload

def chunk_plan(size: int) -> tuple[int, int]:
    """(chunk_size, total_chunk_count) per TikTok's rules (5-64MB chunks, last absorbs remainder)."""
    if size <= MAX_SINGLE_CHUNK:
        return size, 1
    return CHUNK, size // CHUNK


def _check(r: requests.Response) -> dict:
    body = r.json()
    err = body.get("error", {})
    if r.status_code >= 400 or err.get("code") not in (None, "ok"):
        raise RuntimeError(f"TikTok API error {r.status_code}: {err or body}")
    return body.get("data", {})


def upload(cfg: Settings, video: Path, caption: str, mode: str = "draft") -> str:
    token = access_token(cfg)
    hdr = {"Authorization": f"Bearer {token}", "Content-Type": "application/json; charset=UTF-8"}
    size = video.stat().st_size
    chunk_size, count = chunk_plan(size)
    source = {"source": "FILE_UPLOAD", "video_size": size, "chunk_size": chunk_size, "total_chunk_count": count}

    if mode == "direct":
        creator = _check(requests.post(f"{API}/post/publish/creator_info/query/", headers=hdr, timeout=30))
        options = creator.get("privacy_level_options", ["SELF_ONLY"])
        privacy = "PUBLIC_TO_EVERYONE" if "PUBLIC_TO_EVERYONE" in options else options[0]
        body = {"post_info": {"title": caption[:2200], "privacy_level": privacy,
                              "disable_comment": False, "disable_duet": False, "disable_stitch": False},
                "source_info": source}
        data = _check(requests.post(f"{API}/post/publish/video/init/", headers=hdr, json=body, timeout=30))
    else:
        data = _check(requests.post(f"{API}/post/publish/inbox/video/init/", headers=hdr,
                                    json={"source_info": source}, timeout=30))

    publish_id, upload_url = data["publish_id"], data["upload_url"]
    with video.open("rb") as fh:
        for i in range(count):
            first = i * chunk_size
            last = size - 1 if i == count - 1 else first + chunk_size - 1
            fh.seek(first)
            blob = fh.read(last - first + 1)
            r = requests.put(upload_url, data=blob, timeout=300, headers={
                "Content-Type": "video/mp4",
                "Content-Length": str(len(blob)),
                "Content-Range": f"bytes {first}-{last}/{size}",
            })
            if r.status_code not in (200, 201, 206):
                raise RuntimeError(f"TikTok chunk upload failed: {r.status_code} {r.text[:300]}")

    for _ in range(60):
        st = _check(requests.post(f"{API}/post/publish/status/fetch/", headers=hdr,
                                  json={"publish_id": publish_id}, timeout=30))
        status = st.get("status")
        if status in ("SEND_TO_USER_INBOX", "PUBLISH_COMPLETE"):
            return f"{status} ({publish_id})"
        if status == "FAILED":
            raise RuntimeError(f"TikTok processing failed: {st.get('fail_reason')}")
        time.sleep(5)
    return f"PROCESSING ({publish_id})"
