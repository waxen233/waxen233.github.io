#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""在 B 站搜这些歌，列出候选投稿（优先官方号）。"""
import json
import re
import subprocess
import sys
import urllib.parse

SONGS = [
    ("エガクミライ", "MyGO!!!!!"),
    ("ありがとう", "KOKIA"),
    ("だから僕は音楽を辞めた", "ヨルシカ"),
    ("カタオモイ", "Aimer"),
    ("オレンジ", "7!!"),
    ("何度も", "RAM WIRE"),
    ("ひとひら", "秦基博"),
    ("minamo", "ゆかな"),
    ("朝もお昼も夢の中も", "MACO"),
    ("勾指起誓", "洛天依"),
    ("半岛铁盒", "周杰伦"),
    ("i walk this earth all by myself", "EKKSTACY"),
    ("Maybe", "mixed matches"),
]

OFFICIAL_HINTS = ("官方", "OFFICIAL", "Official", "official", "杰威尔", "环球", "Vsinger", "BanG", "索尼", "SONY")


def search(keyword):
    q = urllib.parse.quote(keyword)
    url = (
        "https://api.bilibili.com/x/web-interface/wbi/search/type"
        f"?search_type=video&keyword={q}&page=1"
    )
    out = subprocess.run(
        [
            "curl", "-s", "-m", "20",
            "-A", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36",
            "-H", "Referer: https://search.bilibili.com/",
            url,
        ],
        capture_output=True,
    )
    try:
        data = json.loads(out.stdout.decode("utf-8", "replace"))
    except Exception:
        return []
    res = (data.get("data") or {}).get("result") or []
    return res


def clean(s):
    return re.sub(r"<[^>]+>", "", s or "")


def main():
    only = sys.argv[1] if len(sys.argv) > 1 else None
    for kw, artist in SONGS:
        if only and only not in kw and only not in artist:
            continue
        print(f"\n=== {kw} / {artist}")
        hits = search(f"{kw} {artist}")
        printed = 0
        for v in hits:
            title = clean(v.get("title"))
            author = clean(v.get("author"))
            play = v.get("play")
            bvid = v.get("bvid")
            mark = "★" if any(h in author for h in OFFICIAL_HINTS) else " "
            print(f" {mark} {bvid} | {author} | {title[:46]} | 播放{play}")
            printed += 1
            if printed >= 6:
                break
        if not printed:
            print("  （没有结果）")


if __name__ == "__main__":
    main()
