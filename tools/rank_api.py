#!/usr/bin/env python3
"""2048 排行榜接口，单文件无依赖。

GET  /rank-api/top?page=1&size=10   榜单，默认前 10
POST /rank-api/score                 {"name": "...", "score": 2048}

数据存在同目录 board.json，服务自身不需要数据库。
规则：>=128 分、<=10000000；昵称 12 字内，只允许中英文数字与空格下划线短横线；
同昵称留最高；同 IP 每分钟 3 次、每小时 20 次；榜保留前 100。
"""
import json
import os
import re
import sys
import time
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

BASE = os.path.dirname(os.path.abspath(__file__))
BOARD_PATH = os.path.join(BASE, "board.json")
NAME_MAX = 12
MIN_SCORE = 128
MAX_SCORE = 10000000
KEEP = 100
PER_MINUTE = 3
PER_HOUR = 20
PAGE_SIZE = 10
NAME_RE = re.compile(r"^[\u4e00-\u9fa5A-Za-z0-9 _\-]+$")

lock = threading.Lock()
hits = {}  # ip -> [提交时间戳]


def load_board():
    try:
        with open(BOARD_PATH, "r", encoding="utf-8") as fh:
            data = json.load(fh)
            return data if isinstance(data, list) else []
    except Exception:
        return []


def save_board(rows):
    tmp = BOARD_PATH + ".tmp"
    with open(tmp, "w", encoding="utf-8") as fh:
        json.dump(rows, fh, ensure_ascii=False)
    os.replace(tmp, BOARD_PATH)


def clean_name(value):
    if not isinstance(value, str):
        return None
    name = re.sub(r"\s+", " ", value).strip()
    if not name or len(name) > NAME_MAX or not NAME_RE.match(name):
        return None
    return name


def clean_score(value):
    try:
        score = int(value)
    except Exception:
        return None
    if score < MIN_SCORE or score > MAX_SCORE:
        return None
    return score


class Handler(BaseHTTPRequestHandler):
    server_version = "rank2048/1.0"

    def _origin(self):
        origin = self.headers.get("Origin", "")
        allowed = {
            "https://waxen233.top",
            "http://127.0.0.1:4194",
            "http://localhost:4000",
        }
        return origin if origin in allowed else "https://waxen233.top"

    def _send(self, body, status=200):
        raw = json.dumps(body, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Access-Control-Allow-Origin", self._origin())
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Vary", "Origin")
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", self._origin())
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()

    def do_GET(self):
        path, _, query = self.path.partition("?")
        if path.rstrip("/").endswith("/top"):
            params = dict(
                part.split("=", 1) for part in query.split("&") if "=" in part
            )
            try:
                page = max(1, int(params.get("page", 1)))
            except Exception:
                page = 1
            try:
                size = int(params.get("size", PAGE_SIZE))
            except Exception:
                size = PAGE_SIZE
            size = max(1, min(size, 20))
            with lock:
                rows = load_board()
            total = len(rows)
            start = (page - 1) * size
            self._send({
                "board": rows[start:start + size],
                "total": total,
                "page": page,
                "size": size,
            })
            return
        self._send({"ok": False, "error": "not_found"}, 404)

    def do_POST(self):
        if not self.path.split("?")[0].rstrip("/").endswith("/score"):
            self._send({"ok": False, "error": "not_found"}, 404)
            return

        ip = self.headers.get("X-Real-IP") or self.headers.get("X-Forwarded-For") or self.client_address[0]
        ip = ip.split(",")[0].strip()
        now = time.time()
        with lock:
            stamps = [t for t in hits.get(ip, []) if now - t < 3600]
            if sum(1 for t in stamps if now - t < 60) >= PER_MINUTE:
                hits[ip] = stamps
                self._send({"ok": False, "error": "rate_limited"}, 429)
                return
            if len(stamps) >= PER_HOUR:
                hits[ip] = stamps
                self._send({"ok": False, "error": "rate_limited_hour"}, 429)
                return
            stamps.append(now)
            hits[ip] = stamps
            if len(hits) > 5000:
                hits.clear()

        length = int(self.headers.get("Content-Length") or 0)
        if length <= 0 or length > 4096:
            self._send({"ok": False, "error": "bad_json"}, 400)
            return
        try:
            payload = json.loads(self.rfile.read(length).decode("utf-8"))
        except Exception:
            self._send({"ok": False, "error": "bad_json"}, 400)
            return

        name = clean_name(payload.get("name"))
        score = clean_score(payload.get("score"))
        if name is None:
            self._send({"ok": False, "error": "bad_name"}, 400)
            return
        if score is None:
            self._send({"ok": False, "error": "bad_score"}, 400)
            return

        at = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
        with lock:
            rows = load_board()
            found = next((r for r in rows if r.get("name", "").lower() == name.lower()), None)
            if found:
                if score > found.get("score", 0):
                    found["score"] = score
                    found["at"] = at
            else:
                rows.append({"name": name, "score": score, "at": at})
            rows.sort(key=lambda r: (-r.get("score", 0), r.get("at", "")))
            rows = rows[:KEEP]
            save_board(rows)
            rank = next((i + 1 for i, r in enumerate(rows) if r.get("name", "").lower() == name.lower()), 0)
            best = found.get("score") if found else score

        self._send({"ok": True, "best": best, "rank": rank})

    def log_message(self, fmt, *args):
        sys.stderr.write("%s %s\n" % (self.address_string(), fmt % args))


def main():
    port = int(os.environ.get("RANK_PORT", "8788"))
    server = ThreadingHTTPServer(("127.0.0.1", port), Handler)
    print(f"rank api on 127.0.0.1:{port}, board={BOARD_PATH}", flush=True)
    server.serve_forever()


if __name__ == "__main__":
    main()
