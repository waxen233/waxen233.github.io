#!/usr/bin/env python3
"""A small leaderboard service for browser games.

Single file, standard library only, no database. Scores live in one JSON file.

    GET  /top?page=1&size=10     -> {"board": [...], "total": n, "page": 1, "size": 10}
    POST /score                  -> {"ok": true, "best": 2048, "rank": 3}
    GET  /health                 -> {"ok": true, "entries": n}

Both paths also answer under any proxy prefix, so `/rank-api/top` works
whether or not the reverse proxy strips the prefix.

Configuration is all environment variables, see README.md.
"""
from __future__ import annotations

import json
import os
import re
import sys
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

DEFAULTS = {
    "RANK_HOST": "127.0.0.1",
    "RANK_PORT": "8788",
    "RANK_BOARD": os.path.join(os.path.dirname(os.path.abspath(__file__)), "board.json"),
    "RANK_ORIGINS": "http://localhost:8080",
    "RANK_MIN_SCORE": "128",
    "RANK_MAX_SCORE": "10000000",
    "RANK_NAME_MAX": "12",
    "RANK_NAME_EXTRA": "",
    "RANK_KEEP": "100",
    "RANK_PAGE_SIZE": "10",
    "RANK_MAX_PAGE_SIZE": "20",
    "RANK_PER_MINUTE": "3",
    "RANK_PER_HOUR": "20",
    "RANK_PREFIX": "",
}


def env(key: str) -> str:
    return os.environ.get(key, DEFAULTS[key])


HOST = env("RANK_HOST")
PORT = int(env("RANK_PORT"))
BOARD_PATH = env("RANK_BOARD")
ORIGINS = [o.strip() for o in env("RANK_ORIGINS").split(",") if o.strip()] or ["*"]
MIN_SCORE = int(env("RANK_MIN_SCORE"))
MAX_SCORE = int(env("RANK_MAX_SCORE"))
NAME_MAX = int(env("RANK_NAME_MAX"))
NAME_EXTRA = env("RANK_NAME_EXTRA")
KEEP = int(env("RANK_KEEP"))
PAGE_SIZE = int(env("RANK_PAGE_SIZE"))
MAX_PAGE_SIZE = int(env("RANK_MAX_PAGE_SIZE"))
PER_MINUTE = int(env("RANK_PER_MINUTE"))
PER_HOUR = int(env("RANK_PER_HOUR"))
PREFIX = "/" + env("RANK_PREFIX").strip("/") if env("RANK_PREFIX").strip("/") else ""

EXTRA_CHARS = re.escape(NAME_EXTRA) if NAME_EXTRA else ""
NAME_RE = re.compile(r"^[\u4e00-\u9fa5A-Za-z0-9 _\-" + EXTRA_CHARS + r"]+$")

lock = threading.Lock()
hits: dict[str, list[float]] = {}


def load_board() -> list[dict]:
    try:
        with open(BOARD_PATH, "r", encoding="utf-8") as fh:
            data = json.load(fh)
        if isinstance(data, dict) and isinstance(data.get("board"), list):
            data = data["board"]
        return data if isinstance(data, list) else []
    except FileNotFoundError:
        return []
    except Exception as exc:  # a broken file should not take the service down
        sys.stderr.write("board unreadable: %r\n" % (exc,))
        return []


def save_board(rows: list[dict]) -> None:
    folder = os.path.dirname(os.path.abspath(BOARD_PATH))
    os.makedirs(folder, exist_ok=True)
    tmp = BOARD_PATH + ".tmp"
    with open(tmp, "w", encoding="utf-8") as fh:
        json.dump(rows, fh, ensure_ascii=False)
        fh.flush()
        os.fsync(fh.fileno())
    os.replace(tmp, BOARD_PATH)


def clean_name(value) -> str | None:
    if not isinstance(value, str):
        return None
    name = re.sub(r"\s+", " ", value).strip()
    if not name or len(name) > NAME_MAX or not NAME_RE.match(name):
        return None
    return name


def clean_score(value) -> int | None:
    try:
        score = int(value)
    except Exception:
        return None
    if score < MIN_SCORE or score > MAX_SCORE:
        return None
    return score


def route(path: str) -> str:
    """Return the logical route, tolerating any proxy prefix."""
    path = "/" + path.strip("/")
    if PREFIX and path.startswith(PREFIX):
        path = path[len(PREFIX):] or "/"
    if path in ("/top", "/score", "/health"):
        return path
    tail = path.rsplit("/", 1)[-1]
    return "/" + tail if tail in ("top", "score", "health") else path


class Handler(BaseHTTPRequestHandler):
    server_version = "rank-api/1.0"

    # ---- helpers -----------------------------------------------------

    def _cors_origin(self) -> str:
        origin = self.headers.get("Origin", "")
        if "*" in ORIGINS:
            return "*"
        if origin in ORIGINS:
            return origin
        return ORIGINS[0]

    def _send(self, body, status: int = 200) -> None:
        raw = json.dumps(body, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Access-Control-Allow-Origin", self._cors_origin())
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Vary", "Origin")
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

    def _client_ip(self) -> str:
        raw = (
            self.headers.get("X-Real-IP")
            or self.headers.get("X-Forwarded-For")
            or self.client_address[0]
        )
        return raw.split(",")[0].strip()

    def _rate_limited(self, ip: str) -> str | None:
        now = time.time()
        with lock:
            stamps = [t for t in hits.get(ip, []) if now - t < 3600]
            if sum(1 for t in stamps if now - t < 60) >= PER_MINUTE:
                hits[ip] = stamps
                return "rate_limited"
            if len(stamps) >= PER_HOUR:
                hits[ip] = stamps
                return "rate_limited_hour"
            stamps.append(now)
            hits[ip] = stamps
            if len(hits) > 5000:
                hits.clear()
        return None

    # ---- verbs -------------------------------------------------------

    def do_OPTIONS(self) -> None:
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", self._cors_origin())
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Access-Control-Max-Age", "600")
        self.end_headers()

    def do_GET(self) -> None:
        path, _, query = self.path.partition("?")
        name = route(path)

        if name == "/health":
            with lock:
                total = len(load_board())
            self._send({"ok": True, "entries": total})
            return

        if name != "/top":
            self._send({"ok": False, "error": "not_found"}, 404)
            return

        params = {}
        for part in query.split("&"):
            if "=" in part:
                key, value = part.split("=", 1)
                params[key] = value
        try:
            page = max(1, int(params.get("page", 1)))
        except Exception:
            page = 1
        try:
            size = int(params.get("size", PAGE_SIZE))
        except Exception:
            size = PAGE_SIZE
        size = max(1, min(size, MAX_PAGE_SIZE))

        with lock:
            rows = load_board()
        start = (page - 1) * size
        self._send({
            "board": rows[start:start + size],
            "total": len(rows),
            "page": page,
            "size": size,
        })

    def do_POST(self) -> None:
        if route(self.path.partition("?")[0]) != "/score":
            self._send({"ok": False, "error": "not_found"}, 404)
            return

        limited = self._rate_limited(self._client_ip())
        if limited:
            self._send({"ok": False, "error": limited}, 429)
            return

        try:
            length = int(self.headers.get("Content-Length") or 0)
        except Exception:
            length = 0
        if length <= 0 or length > 8192:
            self._send({"ok": False, "error": "bad_json"}, 400)
            return
        try:
            payload = json.loads(self.rfile.read(length).decode("utf-8"))
        except Exception:
            self._send({"ok": False, "error": "bad_json"}, 400)
            return
        if not isinstance(payload, dict):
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
            found = next((r for r in rows if str(r.get("name", "")).lower() == name.lower()), None)
            if found:
                if score > int(found.get("score", 0)):
                    found["score"] = score
                    found["at"] = at
                best = int(found.get("score", score))
            else:
                rows.append({"name": name, "score": score, "at": at})
                best = score
            rows.sort(key=lambda r: (-int(r.get("score", 0)), r.get("at", "")))
            rows = rows[:KEEP]
            save_board(rows)
            rank = next(
                (i + 1 for i, r in enumerate(rows) if str(r.get("name", "")).lower() == name.lower()),
                0,
            )

        self._send({"ok": True, "best": best, "rank": rank})

    def log_message(self, fmt, *args) -> None:
        sys.stderr.write("%s %s\n" % (self.address_string(), fmt % args))


def main() -> None:
    server = ThreadingHTTPServer((HOST, PORT), Handler)
    print(
        "rank-api on %s:%s | board=%s | origins=%s | min=%s | prefix=%r"
        % (HOST, PORT, BOARD_PATH, ",".join(ORIGINS), MIN_SCORE, PREFIX or "/"),
        flush=True,
    )
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
