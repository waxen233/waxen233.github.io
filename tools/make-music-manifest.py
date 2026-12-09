#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""扫描 source/music/ 里的音频，抽封面、生成 list.json。

用法（在 I:\\blog 下）：
    python tools/make-music-manifest.py

依赖：ffmpeg / ffprobe 在 PATH 里。
"""

import json
import os
import re
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MUSIC = os.path.join(ROOT, "source", "music")
COVERS = os.path.join(MUSIC, "covers")
EXTS = (".mp3", ".flac", ".m4a", ".ogg", ".wav")


def run(cmd):
    return subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace")


def probe(path):
    """读标签和时长。"""
    r = run([
        "ffprobe", "-v", "error", "-show_entries",
        "format=duration:format_tags=title,artist,album",
        "-of", "json", path,
    ])
    tags, dur = {}, 0.0
    try:
        data = json.loads(r.stdout or "{}")
        fmt = data.get("format", {})
        tags = {k.lower(): v for k, v in (fmt.get("tags") or {}).items()}
        dur = float(fmt.get("duration") or 0)
    except Exception:
        pass
    return tags, dur


def guess_from_name(name):
    """没有标签时从「歌手 - 歌名」猜。"""
    stem = os.path.splitext(os.path.basename(name))[0]
    stem = re.sub(r"^\d+[\s._-]*", "", stem)          # 去掉开头的序号
    # 约定：文件名是「歌名 - 歌手」
    for sep in (" - ", "-", "—"):
        if sep in stem:
            a, b = stem.split(sep, 1)
            return a.strip(), b.strip()
    return stem.strip(), ""


def extract_cover(path, out_jpg):
    """把内嵌封面抽成 jpg；没有就返回 False。"""
    r = run(["ffmpeg", "-y", "-loglevel", "error", "-i", path, "-an", "-map", "0:v?", "-vcodec", "copy", out_jpg])
    return r.returncode == 0 and os.path.exists(out_jpg) and os.path.getsize(out_jpg) > 0


def main():
    if not os.path.isdir(MUSIC):
        sys.exit("找不到 source/music/")
    os.makedirs(COVERS, exist_ok=True)

    files = sorted(
        f for f in os.listdir(MUSIC)
        if f.lower().endswith(EXTS) and os.path.isfile(os.path.join(MUSIC, f))
    )
    if not files:
        print("source/music/ 里还没有音频文件")
        return

    songs = []
    for i, fname in enumerate(files, 1):
        path = os.path.join(MUSIC, fname)
        tags, dur = probe(path)
        # 文件名「歌名 - 歌手」优先：这批文件的标签是下载器写的，歌手/歌名经常对调
        name, artist = guess_from_name(fname)
        if not name:
            name = (tags.get("title") or "").strip()
            artist = (tags.get("artist") or "").strip()

        base = os.path.splitext(fname)[0]
        cover_name = re.sub(r"[^\w\-]+", "_", base)[:60] + ".jpg"
        cover_path = os.path.join(COVERS, cover_name)
        has_cover = extract_cover(path, cover_path)
        if not has_cover:
            try:
                os.remove(cover_path)
            except OSError:
                pass
            default = os.path.join(COVERS, "default-cover.jpg")
            if os.path.exists(default):
                cover_name = "default-cover.jpg"
                has_cover = True

        songs.append({
            "name": name,
            "artist": artist,
            "url": "/music/" + fname,
            "pic": ("/music/covers/" + cover_name) if has_cover else "",
            "duration": round(dur, 1),
        })
        print(f"[{i:02d}] {name} — {artist}{'' if has_cover else '  (无封面)'}")

    out = os.path.join(MUSIC, "list.json")
    with open(out, "w", encoding="utf-8", newline="\n") as fh:
        json.dump(songs, fh, ensure_ascii=False, indent=2)
    print(f"\n已生成 {out}（{len(songs)} 首）")


if __name__ == "__main__":
    main()
