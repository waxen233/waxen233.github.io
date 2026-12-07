#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""给 source/music/list.json 里的歌抓专辑封面。

数据源：
  1. QQ 音乐歌单元数据（Meting 代理）→ 拿 album mid → y.gtimg.cn 500x500
  2. iTunes Search API → artworkUrl100 换成 600x600（补 QQ 歌单里没有的歌）
  3. 都没有就留空，运行时用 covers/_default.jpg

用法（在 I:\\blog 下）：
    python tools/fetch-covers.py
"""

import json
import os
import re
import subprocess
import sys
import urllib.parse
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MUSIC = os.path.join(ROOT, "source", "music")
COVERS = os.path.join(MUSIC, "covers")
PLAYLIST = "9812067108"          # QQ 音乐歌单 id
METING = "https://api.injahow.cn/meting/"
UA = {"User-Agent": "Mozilla/5.0"}


def get(url, timeout=15, referer=None):
    h = dict(UA)
    if referer:
        h["Referer"] = referer
    req = urllib.request.Request(url, headers=h)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read()


def norm(s):
    """把歌名/歌手归一化，方便写松散匹配。"""
    s = (s or "").lower()
    s = re.sub(r"[（(].*?[)）]", " ", s)        # 去掉括号里的版本说明
    s = re.sub(r"\b(feat|ft|prod|explicit|cover|ver|version)\b.*$", " ", s)
    s = re.sub(r"[^0-9a-z\u3040-\u30ff\u4e00-\u9fff]+", "", s)
    return s


def qq_playlist():
    """返回 [(归一化歌名, album_mid)]。"""
    try:
        data = json.loads(get(METING + "?server=tencent&type=playlist&id=" + PLAYLIST).decode("utf-8"))
    except Exception as e:
        print("拉歌单失败：", e)
        return []
    out = []
    for it in data if isinstance(data, list) else data.get("data", []):
        pic = it.get("pic") or ""
        m = re.search(r"[?&]id=([A-Za-z0-9]+)", pic)
        if m:
            out.append((norm(it.get("name", "")), m.group(1)))
    return out


def itunes_cover(name, artist):
    """iTunes 搜封面，返回 600x600 的 URL 或 None。"""
    q = urllib.parse.quote(f"{artist} {name}".strip())
    try:
        data = json.loads(get(f"https://itunes.apple.com/search?term={q}&entity=song&limit=5").decode("utf-8"))
    except Exception:
        return None
    want_n, want_a = norm(name), norm(artist)
    best = None
    for r in data.get("results", []):
        n = norm(r.get("trackName", ""))
        a = norm(r.get("artistName", ""))
        if want_n and (want_n in n or n in want_n) and (not want_a or want_a in a or a in want_a):
            best = r.get("artworkUrl100")
            break
    if not best:
        # 退一步：只按歌手搜，取第一首歌手对得上的（日文曲在 iTunes 上常被改成英文名）
        if want_a:
            q2 = urllib.parse.quote(artist)
            try:
                data = json.loads(get(f"https://itunes.apple.com/search?term={q2}&entity=song&limit=15").decode("utf-8"))
            except Exception:
                data = {}
            for r in data.get("results", []):
                if want_a in norm(r.get("artistName", "")):
                    best = r.get("artworkUrl100")
                    break
    if not best:
        return None
    return best.replace("100x100bb", "600x600bb").replace("100x100", "600x600")


def netease_cover(name, artist):
    """网易云兜底：搜歌 → 歌手匹配 → 歌曲详情拿专辑图。"""
    try:
        q = urllib.parse.quote(f"{name} {artist}")
        d = json.loads(get(f"https://music.163.com/api/search/get/web?type=1&limit=10&s={q}",
                           timeout=15, referer="https://music.163.com/").decode("utf-8"))
    except Exception:
        return None
    want_n, want_a = norm(name), norm(artist)
    sid = None
    for s in (d.get("result") or {}).get("songs", []):
        n = norm(s.get("name", ""))
        a = norm((s.get("artists") or [{}])[0].get("name", ""))
        if want_a and want_a not in a:
            continue
        if want_n and not (want_n in n or n in want_n):
            continue
        sid = s["id"]
        break
    if not sid:
        return None
    try:
        det = json.loads(get(f"https://music.163.com/api/song/detail/?ids=[{sid}]",
                             timeout=15, referer="https://music.163.com/").decode("utf-8"))
        return ((det.get("songs") or [{}])[0].get("album") or {}).get("picUrl") or None
    except Exception:
        return None


def save(url, path):
    try:
        blob = get(url, timeout=20)
        if len(blob) < 2000:
            return False
        with open(path, "wb") as fh:
            fh.write(blob)
        return True
    except Exception:
        return False


def cover_name(fname):
    base = os.path.splitext(fname)[0]
    return re.sub(r"[^\w\-]+", "_", base)[:60] + ".jpg"


def main():
    with open(os.path.join(MUSIC, "list.json"), encoding="utf-8") as fh:
        songs = json.load(fh)
    os.makedirs(COVERS, exist_ok=True)

    qq = qq_playlist()
    print(f"QQ 歌单拿到 {len(qq)} 条封面 id\n")

    ok = miss = 0
    for s in songs:
        fname = s["url"].rsplit("/", 1)[-1]
        out = os.path.join(COVERS, cover_name(fname))
        got = None

        n = norm(s["name"])
        for qn, mid in qq:
            if qn and (qn == n or qn in n or n in qn):
                got = f"https://y.gtimg.cn/music/photo_new/T002R500x500M000{mid}.jpg"
                break

        if not got:
            got = itunes_cover(s["name"], s["artist"])
        if not got:
            got = netease_cover(s["name"], s["artist"])

        if got and save(got, out):
            s["pic"] = "/music/covers/" + os.path.basename(out)
            ok += 1
            print(f"[OK]   {s['name']} — {s['artist']}")
        else:
            s["pic"] = ""
            miss += 1
            print(f"[MISS] {s['name']} — {s['artist']}")

    with open(os.path.join(MUSIC, "list.json"), "w", encoding="utf-8", newline="\n") as fh:
        json.dump(songs, fh, ensure_ascii=False, indent=2)
    print(f"\n封面 {ok} 张，缺 {miss} 张（缺的运行时用默认图）")


if __name__ == "__main__":
    main()
