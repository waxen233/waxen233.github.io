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

from dataclasses import dataclass
import json
import os
import re
import sys
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs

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

KNOWN_ROUTES = ("/top", "/score", "/health")


@dataclass(frozen=True)
class Config:
    host: str
    port: int
    board_path: str
    origins: tuple[str, ...]
    min_score: int
    max_score: int
    name_max: int
    name_re: re.Pattern[str]
    keep: int
    page_size: int
    max_page_size: int
    per_minute: int
    per_hour: int
    prefix: str

    @classmethod
    def from_env(cls, environ: dict[str, str] | None = None) -> "Config":
        src = os.environ if environ is None else environ
        get = lambda k: src.get(k, DEFAULTS[k])
        origins = tuple(o.strip() for o in get("RANK_ORIGINS").split(",") if o.strip()) or ("*",)
        raw_prefix = get("RANK_PREFIX").strip("/")
        extra = re.escape(get("RANK_NAME_EXTRA")) if get("RANK_NAME_EXTRA") else ""
        return cls(
            host=get("RANK_HOST"),
            port=int(get("RANK_PORT")),
            board_path=get("RANK_BOARD"),
            origins=origins,
            min_score=int(get("RANK_MIN_SCORE")),
            max_score=int(get("RANK_MAX_SCORE")),
            name_max=int(get("RANK_NAME_MAX")),
            name_re=re.compile(r"^[\u4e00-\u9fa5A-Za-z0-9 _\-" + extra + r"]+$"),
            keep=int(get("RANK_KEEP")),
            page_size=int(get("RANK_PAGE_SIZE")),
            max_page_size=int(get("RANK_MAX_PAGE_SIZE")),
            per_minute=int(get("RANK_PER_MINUTE")),
            per_hour=int(get("RANK_PER_HOUR")),
            prefix="/" + raw_prefix if raw_prefix else "",
        )


def clean_name(value, config: Config | None = None) -> str | None:
    cfg = config or DEFAULT_CONFIG
    if not isinstance(value, str):
        return None
    name = re.sub(r"\s+", " ", value).strip()
    if not name or len(name) > cfg.name_max or not cfg.name_re.match(name):
        return None
    return name


def clean_score(value, config: Config | None = None) -> int | None:
    cfg = config or DEFAULT_CONFIG
    if isinstance(value, bool):
        return None
    try:
        score = int(value)
    except (TypeError, ValueError):
        return None
    if isinstance(value, float) and score != value:
        return None
    if score < cfg.min_score or score > cfg.max_score:
        return None
    return score


def clean_extra(payload: dict) -> dict:
    extra: dict = {}
    stage = payload.get("stage")
    if not isinstance(stage, bool):
        try:
            st = int(stage)
            if 1 <= st <= 999:
                extra["stage"] = st
        except (TypeError, ValueError):
            pass
    char_id = payload.get("char")
    if isinstance(char_id, str):
        cid = re.sub(r"[^A-Za-z0-9_\-]", "", char_id.strip())[:24]
        if cid:
            extra["char"] = cid
    char_name = payload.get("charName")
    if isinstance(char_name, str):
        cn = re.sub(r"\s+", " ", char_name).strip()[:16]
        if cn and re.match(r"^[\u4e00-\u9fa5A-Za-z0-9 _\-!]+$", cn):
            extra["charName"] = cn
    mode = payload.get("mode")
    if isinstance(mode, str) and mode in ("normal", "hard", "endless"):
        extra["mode"] = mode
    return extra


def route(path: str, prefix: str = "") -> str:
    """Return the logical route, tolerating any proxy prefix."""
    normalized = "/" + path.strip("/")
    if prefix and normalized.startswith(prefix):
        normalized = normalized[len(prefix):] or "/"
    if normalized in KNOWN_ROUTES:
        return normalized
    tail = normalized.rsplit("/", 1)[-1]
    return "/" + tail if ("/" + tail) in KNOWN_ROUTES else normalized


class RankStore:
    """Thread-safe JSON-backed leaderboard with atomic persistence and mtime cache."""

    def __init__(self, board_path: str, keep: int = 100) -> None:
        self.board_path = board_path
        self.keep = keep
        self._lock = threading.Lock()
        self._cached_mtime: float | None = None
        self._cached_rows: list[dict] | None = None

    def _read_unlocked(self) -> list[dict]:
        try:
            mtime = os.path.getmtime(self.board_path)
        except FileNotFoundError:
            self._cached_mtime = None
            self._cached_rows = []
            return []

        if self._cached_rows is not None and self._cached_mtime == mtime:
            return [dict(r) for r in self._cached_rows]

        try:
            with open(self.board_path, "r", encoding="utf-8") as fh:
                data = json.load(fh)
            if isinstance(data, dict) and isinstance(data.get("board"), list):
                data = data["board"]
            rows = data if isinstance(data, list) else []
            self._cached_mtime = mtime
            self._cached_rows = [dict(r) for r in rows]
            return [dict(r) for r in rows]
        except Exception as exc:
            sys.stderr.write("board unreadable: %r\n" % (exc,))
            return []

    def _write_unlocked(self, rows: list[dict]) -> None:
        folder = os.path.dirname(os.path.abspath(self.board_path))
        os.makedirs(folder, exist_ok=True)
        tmp = self.board_path + ".tmp"
        with open(tmp, "w", encoding="utf-8") as fh:
            json.dump(rows, fh, ensure_ascii=False)
            fh.flush()
            os.fsync(fh.fileno())
        os.replace(tmp, self.board_path)
        self._cached_mtime = os.path.getmtime(self.board_path)
        self._cached_rows = [dict(r) for r in rows]

    def list_rows(self) -> list[dict]:
        with self._lock:
            return self._read_unlocked()

    def count(self) -> int:
        with self._lock:
            return len(self._read_unlocked())

    def upsert(
        self,
        name: str,
        score: int,
        at: str | None = None,
        extra: dict | None = None,
    ) -> tuple[int, int]:
        stamp = at or time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
        key = name.lower()
        clean_meta = {k: v for k, v in (extra or {}).items() if k not in ("name", "score", "at")}
        with self._lock:
            rows = self._read_unlocked()
            found = next((r for r in rows if str(r.get("name", "")).lower() == key), None)
            if found:
                if score > int(found.get("score", 0)):
                    found["score"] = score
                    found["at"] = stamp
                    for k, v in clean_meta.items():
                        found[k] = v
                best = int(found.get("score", score))
            else:
                entry = {"name": name, "score": score, "at": stamp}
                entry.update(clean_meta)
                rows.append(entry)
                best = score
            rows.sort(key=lambda r: (-int(r.get("score", 0)), r.get("at", "")))
            rows = rows[: self.keep]
            self._write_unlocked(rows)
            rank = next(
                (i + 1 for i, r in enumerate(rows) if str(r.get("name", "")).lower() == key),
                0,
            )
            return best, rank


class RateLimiter:
    """Per-IP sliding-window limiter (per-minute and per-hour)."""

    def __init__(self, per_minute: int, per_hour: int, max_keys: int = 5000) -> None:
        self.per_minute = per_minute
        self.per_hour = per_hour
        self.max_keys = max_keys
        self._lock = threading.Lock()
        self._hits: dict[str, list[float]] = {}

    def check(self, ip: str, now: float | None = None) -> str | None:
        ts = time.time() if now is None else now
        with self._lock:
            stamps = [t for t in self._hits.get(ip, []) if ts - t < 3600]
            if sum(1 for t in stamps if ts - t < 60) >= self.per_minute:
                self._hits[ip] = stamps
                return "rate_limited"
            if len(stamps) >= self.per_hour:
                self._hits[ip] = stamps
                return "rate_limited_hour"
            stamps.append(ts)
            self._hits[ip] = stamps
            if len(self._hits) > self.max_keys:
                self._prune_unlocked(ts)
        return None

    def _prune_unlocked(self, now: float) -> None:
        stale = [ip for ip, ts_list in self._hits.items() if not any(now - t < 3600 for t in ts_list)]
        for ip in stale:
            del self._hits[ip]
        if len(self._hits) > self.max_keys:
            # Drop oldest active keys rather than wiping all limits
            oldest = sorted(self._hits.items(), key=lambda kv: kv[1][-1])[: len(self._hits) - self.max_keys]
            for ip, _ in oldest:
                del self._hits[ip]


def make_handler(config: Config, store: RankStore, limiter: RateLimiter) -> type[BaseHTTPRequestHandler]:
    class Handler(BaseHTTPRequestHandler):
        server_version = "rank-api/1.1"

        def _cors_origin(self) -> str:
            origin = self.headers.get("Origin", "")
            if "*" in config.origins:
                return "*"
            if origin in config.origins:
                return origin
            return config.origins[0]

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

        def do_OPTIONS(self) -> None:
            self.send_response(204)
            self.send_header("Access-Control-Allow-Origin", self._cors_origin())
            self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
            self.send_header("Access-Control-Allow-Headers", "Content-Type")
            self.send_header("Access-Control-Max-Age", "600")
            self.end_headers()

        def do_GET(self) -> None:
            path, _, query = self.path.partition("?")
            name = route(path, config.prefix)

            if name == "/health":
                self._send({"ok": True, "entries": store.count()})
                return
            if name != "/top":
                self._send({"ok": False, "error": "not_found"}, 404)
                return

            params = parse_qs(query, keep_blank_values=False)
            try:
                page = max(1, int(params.get("page", ["1"])[0]))
            except ValueError:
                page = 1
            try:
                size = int(params.get("size", [str(config.page_size)])[0])
            except ValueError:
                size = config.page_size
            size = max(1, min(size, config.max_page_size))

            rows = store.list_rows()
            start = (page - 1) * size
            self._send({
                "board": rows[start : start + size],
                "total": len(rows),
                "page": page,
                "size": size,
            })

        def do_POST(self) -> None:
            if route(self.path.partition("?")[0], config.prefix) != "/score":
                self._send({"ok": False, "error": "not_found"}, 404)
                return

            limited = limiter.check(self._client_ip())
            if limited:
                self._send({"ok": False, "error": limited}, 429)
                return

            try:
                length = int(self.headers.get("Content-Length") or 0)
            except ValueError:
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

            name = clean_name(payload.get("name"), config)
            score = clean_score(payload.get("score"), config)
            if name is None:
                self._send({"ok": False, "error": "bad_name"}, 400)
                return
            if score is None:
                self._send({"ok": False, "error": "bad_score"}, 400)
                return

            extra = clean_extra(payload)
            best, rank = store.upsert(name, score, extra=extra)
            self._send({"ok": True, "best": best, "rank": rank})

        def log_message(self, fmt, *args) -> None:
            sys.stderr.write("%s %s\n" % (self.address_string(), fmt % args))

    return Handler


DEFAULT_CONFIG = Config.from_env()


def create_server(config: Config | None = None) -> ThreadingHTTPServer:
    cfg = config or Config.from_env()
    store = RankStore(cfg.board_path, keep=cfg.keep)
    limiter = RateLimiter(cfg.per_minute, cfg.per_hour)
    return ThreadingHTTPServer((cfg.host, cfg.port), make_handler(cfg, store, limiter))


def main() -> None:
    cfg = Config.from_env()
    server = create_server(cfg)
    print(
        "rank-api on %s:%s | board=%s | origins=%s | min=%s | prefix=%r"
        % (cfg.host, cfg.port, cfg.board_path, ",".join(cfg.origins), cfg.min_score, cfg.prefix or "/"),
        flush=True,
    )
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
