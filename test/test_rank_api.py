import contextlib
import importlib.util
import io
import json
import os
import sys
import tempfile
import threading
import unittest
import urllib.error
import urllib.request
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def load_module(name: str, rel_path: str):
    spec = importlib.util.spec_from_file_location(name, ROOT / rel_path)
    mod = importlib.util.module_from_spec(spec)
    assert spec and spec.loader
    sys.modules[name] = mod
    spec.loader.exec_module(mod)
    return mod


rank_api = load_module("rank_api", "tools/rank-api/rank_api.py")
ncm_patch = load_module("halo_ncm_add_tab", "tools/halo-ncm-add-tab.py")


class RankApiUnitTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.board = os.path.join(self.tmp.name, "board.json")
        self.cfg = rank_api.Config.from_env({
            "RANK_HOST": "127.0.0.1",
            "RANK_PORT": "0",
            "RANK_BOARD": self.board,
            "RANK_ORIGINS": "https://waxen233.top",
            "RANK_MIN_SCORE": "128",
            "RANK_KEEP": "3",
            "RANK_PER_MINUTE": "2",
            "RANK_PER_HOUR": "5",
            "RANK_PREFIX": "/rank-api",
        })

    def tearDown(self):
        self.tmp.cleanup()

    def test_clean_name_and_score(self):
        self.assertEqual(rank_api.clean_name("  Waxen_1  ", self.cfg), "Waxen_1")
        self.assertIsNone(rank_api.clean_name("", self.cfg))
        self.assertIsNone(rank_api.clean_name("a" * 13, self.cfg))
        self.assertIsNone(rank_api.clean_name("<script>", self.cfg))

        self.assertEqual(rank_api.clean_score(256, self.cfg), 256)
        self.assertEqual(rank_api.clean_score("512", self.cfg), 512)
        self.assertIsNone(rank_api.clean_score(True, self.cfg))
        self.assertIsNone(rank_api.clean_score(128.5, self.cfg))
        self.assertIsNone(rank_api.clean_score(64, self.cfg))
        # 不设最高分上限：合法的大整数成绩必须原样通过
        self.assertEqual(rank_api.clean_score(1000001, self.cfg), 1000001)
        self.assertEqual(rank_api.clean_score(223372036854775807, self.cfg), 223372036854775807)
        self.assertIsNone(rank_api.clean_score(float("inf"), self.cfg))

    def test_route_tolerates_proxy_prefix(self):
        self.assertEqual(rank_api.route("/top", "/rank-api"), "/top")
        self.assertEqual(rank_api.route("/rank-api/top", "/rank-api"), "/top")
        self.assertEqual(rank_api.route("/other/proxy/score", ""), "/score")
        self.assertEqual(rank_api.route("/unknown", ""), "/unknown")

    def test_store_upsert_keeps_highest_and_caps_entries(self):
        store = rank_api.RankStore(self.board, keep=3)
        self.assertEqual(store.upsert("Alice", 256), (256, 1))
        self.assertEqual(store.upsert("alice", 128), (256, 1))  # case-insensitive keep best
        self.assertEqual(store.upsert("Bob", 512), (512, 1))
        self.assertEqual(store.upsert("Carol", 1024), (1024, 1))
        self.assertEqual(store.upsert("Dave", 2048), (2048, 1))
        rows = store.list_rows()
        self.assertEqual([r["name"] for r in rows], ["Dave", "Carol", "Bob"])

    def test_store_upsert_persists_optional_game_metadata(self):
        store = rank_api.RankStore(self.board, keep=5)
        extra = rank_api.clean_extra({
            "stage": 15,
            "char": "anon",
            "charName": "千早爱音",
            "mode": "normal",
        })
        self.assertEqual(store.upsert("Waxen", 12800, extra=extra), (12800, 1))
        row = store.list_rows()[0]
        self.assertEqual(row["stage"], 15)
        self.assertEqual(row["char"], "anon")
        self.assertEqual(row["charName"], "千早爱音")
        self.assertEqual(row["mode"], "normal")

    def test_rate_limiter_minute_hour_and_pruning(self):
        limiter = rank_api.RateLimiter(per_minute=2, per_hour=3, max_keys=2)
        self.assertIsNone(limiter.check("1.1.1.1", now=1000.0))
        self.assertIsNone(limiter.check("1.1.1.1", now=1010.0))
        self.assertEqual(limiter.check("1.1.1.1", now=1020.0), "rate_limited")
        self.assertIsNone(limiter.check("1.1.1.1", now=1070.0))
        self.assertEqual(limiter.check("1.1.1.1", now=1140.0), "rate_limited_hour")
        # Trigger pruning with expired keys
        self.assertIsNone(limiter.check("2.2.2.2", now=6000.0))
        self.assertIsNone(limiter.check("3.3.3.3", now=6001.0))
        self.assertNotIn("1.1.1.1", limiter._hits)

    def test_http_end_to_end(self):
        server = rank_api.create_server(self.cfg)
        port = server.server_address[1]
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        base = f"http://127.0.0.1:{port}"
        try:
            with urllib.request.urlopen(f"{base}/rank-api/health") as resp:
                self.assertEqual(resp.status, 200)
                self.assertEqual(json.loads(resp.read()), {"ok": True, "entries": 0})

            req = urllib.request.Request(
                f"{base}/rank-api/score",
                data=json.dumps({"name": "Waxen", "score": 2048}).encode(),
                headers={"Content-Type": "application/json", "Origin": "https://waxen233.top"},
                method="POST",
            )
            with urllib.request.urlopen(req) as resp:
                self.assertEqual(resp.status, 200)
                self.assertEqual(resp.headers.get("Access-Control-Allow-Origin"), "https://waxen233.top")
                self.assertEqual(json.loads(resp.read()), {"ok": True, "best": 2048, "rank": 1})

            with urllib.request.urlopen(f"{base}/top?page=1&size=10") as resp:
                body = json.loads(resp.read())
                self.assertEqual(body["total"], 1)
                self.assertEqual(body["board"][0]["name"], "Waxen")

            # Bad score returns 400
            bad_req = urllib.request.Request(
                f"{base}/score",
                data=json.dumps({"name": "Waxen", "score": 64}).encode(),
                headers={"Content-Type": "application/json"},
                method="POST",
            )
            with self.assertRaises(urllib.error.HTTPError) as ctx:
                urllib.request.urlopen(bad_req)
            self.assertEqual(ctx.exception.code, 400)
            ctx.exception.close()

            # 3rd POST within a minute hits 429
            third_req = urllib.request.Request(
                f"{base}/score",
                data=json.dumps({"name": "Waxen", "score": 4096}).encode(),
                headers={"Content-Type": "application/json"},
                method="POST",
            )
            with self.assertRaises(urllib.error.HTTPError) as ctx:
                urllib.request.urlopen(third_req)
            self.assertEqual(ctx.exception.code, 429)
            ctx.exception.close()
        finally:
            server.shutdown()
            server.server_close()
            thread.join(timeout=2)


class NcmJarPatchTests(unittest.TestCase):
    def test_patch_idempotent_and_restore(self):
        with tempfile.TemporaryDirectory() as tmp:
            jar = os.path.join(tmp, "plugin-ncm-0.1.1.jar")
            with zipfile.ZipFile(jar, "w") as zf:
                zf.writestr("folia/index.html", "<html><body><div id='app'></div></body></html>")

            with contextlib.redirect_stdout(io.StringIO()):
                self.assertTrue(ncm_patch.patch(jar))
            with zipfile.ZipFile(jar) as zf:
                html = zf.read("folia/index.html").decode("utf-8")
            self.assertIn(ncm_patch.SCRIPT_URL, html)

            # Second patch with same version is a no-op
            with contextlib.redirect_stdout(io.StringIO()):
                self.assertFalse(ncm_patch.patch(jar))

            # Restore brings back original unpatched html
            with contextlib.redirect_stdout(io.StringIO()):
                ncm_patch.restore(jar)
            with zipfile.ZipFile(jar) as zf:
                restored = zf.read("folia/index.html").decode("utf-8")
            self.assertNotIn(ncm_patch.MARK, restored)


if __name__ == "__main__":
    unittest.main()
