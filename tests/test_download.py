"""Offline tests. Run from the repository root with python -m unittest discover -s tests."""

import hashlib
import io
import json
import tempfile
import threading
import unittest
from contextlib import redirect_stderr, redirect_stdout
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
from unittest.mock import patch

import download


CONTENT = b"Local MAT fixture" * 100


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def do_GET(self):
        header = self.headers.get("Range")
        self.server.log.append((self.path, header))
        body = CONTENT
        start = 0
        mode = self.server.mode
        if mode == "missing":
            self.send_error(404)
            return
        if mode == "corrupt":
            body = b"?" * len(CONTENT)
        if mode == "interrupt" and len(self.server.log) == 1:
            body = body[:40]
        if header and mode != "ignore":
            start = int(header.removeprefix("bytes=").rstrip("-"))
            self.send_response(206)
            self.send_header("Content-Range", f"bytes {start}-{len(body)-1}/{len(body)}")
        else:
            self.send_response(200)
        self.send_header("Content-Length", str(len(body) - start))
        self.end_headers()
        self.wfile.write(body[start:])


def asset(name):
    return {"file": name, "bytes": len(CONTENT), "sha256": hashlib.sha256(CONTENT).hexdigest()}


def dataset(key):
    stem = key + "_six_view"
    splits = [dict(asset(f"{stem}_{lmr}_{fmr}_{seed}.mat"), seed=seed, lmr=lmr, fmr=fmr)
              for lmr, fmr, seed in [(0.5, 0.5, 1), (0.5, 0.5, 2), (0.0, 0.3, 1)]]
    return dict(id=key, name=key.title(), stem=stem, samples=12, labels=7, views=6,
                data=asset(stem + ".mat"), splits=splits)


class DownloadTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = HTTPServer(("127.0.0.1", 0), Handler)
        threading.Thread(target=cls.server.serve_forever, daemon=True).start()

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.server.server_close()

    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.root = Path(folder.name)
        self.server.log = []
        self.server.mode = "normal"
        self.manifest = {
            "base_url": f"http://127.0.0.1:{self.server.server_port}/",
            "version": "test",
            "datasets": [dataset("alpha"), dataset("beta")],
        }
        self.data = self.root / "data" / "alpha_six_view.mat"
        self.part = self.data.with_suffix(".mat.part")

    def invoke(self, *args, status=0):
        manifest = self.root / "datasets.json"
        manifest.write_text(json.dumps(self.manifest), encoding="utf-8")
        output = io.StringIO()
        with patch.object(download, "MANIFEST", manifest), patch.object(download.time, "sleep"), \
                redirect_stdout(output), redirect_stderr(output):
            result = download.main(["--output", str(self.root), *args])
        self.assertEqual(result, status, output.getvalue())
        return output.getvalue()

    def test_catalog_and_dry_run(self):
        self.assertIn("alpha", self.invoke("--list"))
        self.assertIn("[8/8]", self.invoke("--all", "--dry-run"))
        self.assertFalse((self.root / "data").exists())
        self.assertFalse(self.server.log)

    def test_precise_split_and_cache(self):
        cmd = ("--dataset", "Alpha_six_view", "--seed", "1", "--feature-missing-rate",
               "0.5", "--label-missing-rate", "0.50")
        self.invoke(*cmd)
        self.assertEqual(len(self.server.log), 2)
        self.assertEqual(self.data.read_bytes(), CONTENT)
        split = self.root / "Index" / "alpha_six_view" / "alpha_six_view_0.5_0.5_1.mat"
        self.assertEqual(split.read_bytes(), CONTENT)
        self.assertEqual(self.invoke(*cmd).count("Cached"), 2)
        self.assertEqual(len(self.server.log), 2)

    def test_index_only(self):
        self.invoke("--dataset", "ALPHA", "beta", "--dataset", "alpha",
                    "--only", "index", "--label-missing-rate", "0")
        self.assertEqual(len(self.server.log), 2)
        self.assertFalse(self.data.exists())
        self.assertTrue(all("0.0_0.3_1" in url for url, _ in self.server.log))

    def test_bad_request_never_starts(self):
        self.invoke("--dataset", "unknown", status=1)
        self.invoke("--dataset", "alpha", "--seed", "1", "77", status=1)
        self.manifest["datasets"][1]["splits"][0]["file"] = "../other.mat"
        self.invoke("--all", status=1)
        self.assertFalse(self.server.log)

    def test_interrupted_request_resumes(self):
        self.server.mode = "interrupt"
        self.invoke("--dataset", "alpha", "--only", "data")
        self.assertEqual([r for _, r in self.server.log], [None, "bytes=40-"])
        self.assertEqual(self.data.read_bytes(), CONTENT)
        self.assertFalse(self.part.exists())

    def test_server_ignores_resume(self):
        self.server.mode = "ignore"
        self.data.parent.mkdir()
        self.part.write_bytes(b"partial")
        self.invoke("--dataset", "alpha", "--only", "data")
        self.assertEqual(self.server.log[0][1], "bytes=7-")
        self.assertEqual(self.data.read_bytes(), CONTENT)

    def test_corrupt_response_preserves_original(self):
        self.server.mode = "corrupt"
        self.data.parent.mkdir()
        old = b"x" * len(CONTENT)
        self.data.write_bytes(old)
        self.assertIn("SHA-256", self.invoke("--dataset", "alpha", "--only", "data", status=1))
        self.assertEqual(len(self.server.log), download.ATTEMPTS)
        self.assertEqual(self.data.read_bytes(), old)
        self.assertFalse(self.part.exists())

    def test_permanent_error(self):
        self.server.mode = "missing"
        self.invoke("--dataset", "alpha", status=1)
        self.assertEqual(len(self.server.log), 1)
        self.assertFalse(self.data.exists())
