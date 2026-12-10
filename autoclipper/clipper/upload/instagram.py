"""Instagram Reels via the Instagram Graph API (resumable upload of a local file).

Needs a Professional (Business or Creator) Instagram account and a long-lived access
token with instagram_business_content_publish (Instagram Login) or
instagram_content_publish (Facebook Login).
  Instagram Login tokens -> IG_GRAPH_HOST=graph.instagram.com (default)
  Facebook Login tokens  -> IG_GRAPH_HOST=graph.facebook.com
Docs: https://developers.facebook.com/docs/instagram-platform/content-publishing
"""
from __future__ import annotations

import time
from pathlib import Path

import requests

from ..config import Settings


def _check(r: requests.Response) -> dict:
    body = r.json()
    if r.status_code >= 400 or "error" in body:
        raise RuntimeError(f"Instagram API error {r.status_code}: {body.get('error', body)}")
    return body


def upload(cfg: Settings, video: Path, caption: str, share_to_feed: bool = True) -> str:
    if not (cfg.ig_user_id and cfg.ig_access_token):
        raise RuntimeError("Set IG_USER_ID and IG_ACCESS_TOKEN in .env")
    base = f"https://{cfg.ig_graph_host}/{cfg.ig_graph_version}"
    auth = {"access_token": cfg.ig_access_token}

    # 1. create a resumable Reels container
    c = _check(requests.post(f"{base}/{cfg.ig_user_id}/media", timeout=30, data={
        **auth, "media_type": "REELS", "upload_type": "resumable",
        "caption": caption[:2200], "share_to_feed": str(share_to_feed).lower(),
    }))
    container, upload_uri = c["id"], c["uri"]

    # 2. upload the bytes
    size = video.stat().st_size
    with video.open("rb") as fh:
        r = requests.post(upload_uri, data=fh, timeout=600, headers={
            "Authorization": f"OAuth {cfg.ig_access_token}",
            "offset": "0",
            "file_size": str(size),
        })
    if r.status_code >= 400:
        raise RuntimeError(f"Instagram upload failed: {r.status_code} {r.text[:300]}")

    # 3. wait for processing
    for _ in range(120):
        st = _check(requests.get(f"{base}/{container}", timeout=30,
                                 params={**auth, "fields": "status_code,status"}))
        if st.get("status_code") == "FINISHED":
            break
        if st.get("status_code") in ("ERROR", "EXPIRED"):
            raise RuntimeError(f"Instagram processing failed: {st}")
        time.sleep(5)
    else:
        raise RuntimeError("Instagram processing timed out")

    # 4. publish
    p = _check(requests.post(f"{base}/{cfg.ig_user_id}/media_publish", timeout=60,
                             data={**auth, "creation_id": container}))
    return f"PUBLISHED (media id {p['id']})"
