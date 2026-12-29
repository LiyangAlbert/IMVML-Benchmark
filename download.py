#!/usr/bin/env python3
"""Download original iMVML-Bench MAT files from a versioned GitHub release."""

import argparse
import hashlib
import json
import re
import sys
import time
from http.client import HTTPException
from pathlib import Path
from urllib.error import HTTPError
from urllib.parse import urlsplit
from urllib.request import Request, urlopen

MANIFEST = Path(__file__).resolve().parent / "docs" / "datasets.json"
CHUNK = 1024 * 1024
ATTEMPTS = 3


def arguments(argv):
    parser = argparse.ArgumentParser(description=__doc__, allow_abbrev=False)
    selection = parser.add_mutually_exclusive_group(required=True)
    selection.add_argument("--list", action="store_true", help="list available datasets and splits")
    selection.add_argument("--all", action="store_true", help="select all datasets")
    selection.add_argument("--dataset", nargs="+", action="extend", metavar="ID",
                           help="one or more dataset names, e.g. corel5k object")
    parser.add_argument("--seed", nargs="+", type=int, action="extend", metavar="N",
                        help="select split seeds (default: all available)")
    parser.add_argument("--label-missing-rate", type=float, metavar="RATE")
    parser.add_argument("--feature-missing-rate", type=float, metavar="RATE")
    parser.add_argument("--only", choices=("data", "index", "all"), default="all",
                        help="download features, split files, or both (default)")
    parser.add_argument("--output", type=Path, default=Path("."), metavar="DIR",
                        help="parent of data/ and Index/ (default: current directory)")
    parser.add_argument("--dry-run", action="store_true", help="show selection without downloading")
    return parser.parse_args(argv)


def show_catalog(datasets):
    print("Dataset           Samples    Views   Labels    Label / feature missing rates, seeds")
    for d in datasets:
        rates = {}
        for s in d["splits"]:
            rates.setdefault((s["lmr"], s["fmr"]), []).append(s["seed"])
        details = " | ".join(f"{lmr} / {fmr}, {', '.join(map(str, seeds))}"
                             for (lmr, fmr), seeds in rates.items())
        print(f"{d['id']:<16} {d['samples']:>8} {d['views']:>8} {d['labels']:>8}    {details}")


def select(datasets, args):
    aliases = {d[key].lower(): d["id"] for d in datasets for key in ("id", "name", "stem")}
    ids = set()
    for key in args.dataset or []:
        if key.lower() not in aliases:
            raise ValueError(f"Unknown dataset {key!r}. See --list.")
        ids.add(aliases[key.lower()])

    for d in datasets:
        if not args.all and d["id"] not in ids:
            continue
        if args.only != "index":
            yield Path("data"), d["data"]
        if args.only == "data":
            continue
        stem = safe_name(d["stem"])
        splits = [s for s in d["splits"]
                  if (not args.seed or s["seed"] in args.seed)
                  and (args.label_missing_rate is None or args.label_missing_rate == s["lmr"])
                  and (args.feature_missing_rate is None or args.feature_missing_rate == s["fmr"])]
        missing = set(args.seed or []) - {s["seed"] for s in splits}
        if not splits or missing:
            raise ValueError(f"{stem} does not have the requested splits. See --list.")
        for s in splits:
            yield Path("Index", stem), s


def safe_name(name):
    if not re.fullmatch(r"[a-zA-Z0-9][a-zA-Z0-9_.-]*", name) or ".." in name:
        raise ValueError(f"Invalid manifest path component {name!r}.")
    return name


def plan(manifest, args):
    base = manifest["base_url"].rstrip("/") + "/"
    url = urlsplit(base)
    if url.scheme != "https" and not (url.scheme == "http" and url.hostname == "127.0.0.1"):
        raise ValueError("Expected an HTTPS release URL.")
    root = args.output.expanduser().resolve()
    files = []
    for folder, f in select(manifest["datasets"], args):
        name = safe_name(f["file"])
        if not (name.endswith(".mat") and f["bytes"] > 0 and re.fullmatch("[0-9a-f]{64}", f["sha256"])):
            raise ValueError(f"Invalid manifest entry for {name}.")
        path = root / folder / name
        if path.parent.resolve() != path.parent:
            raise ValueError(f"Refusing redirected download path {path.parent}.")
        for dest in (path, path.with_suffix(".mat.part")):
            if dest.is_symlink() or dest.exists() and (not dest.is_file() or dest.stat().st_nlink > 1):
                raise ValueError(f"Unsafe output path {dest}.")
        files.append((base + name, path, f["bytes"], f["sha256"]))
    return files


def valid(path, size, digest):
    if not path.is_file() or path.stat().st_size != size:
        return False
    sha = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(CHUNK), b""):
            sha.update(chunk)
    return sha.hexdigest() == digest


def transfer(url, part, size):
    offset = part.stat().st_size if part.exists() else 0
    if offset >= size:
        return
    headers = {"User-Agent": "iMVML-Bench/1.0", "Accept-Encoding": "identity"}
    if offset:
        headers["Range"] = f"bytes={offset}-"
    with urlopen(Request(url, headers=headers), timeout=60) as response:
        if response.status == 200:
            offset = 0  # Some servers ignore Range and return a complete file.
        elif (response.status != 206 or
              response.headers.get("Content-Range") != f"bytes {offset}-{size - 1}/{size}"):
            raise OSError("Unexpected response range.")
        with part.open("ab" if offset else "wb") as handle:
            for chunk in iter(lambda: response.read(CHUNK), b""):
                offset += len(chunk)
                if offset > size:
                    raise OSError("Response exceeds the published file size.")
                handle.write(chunk)
    if offset != size:
        raise OSError(f"Incomplete transfer ({offset}/{size} bytes).")


def download(url, path, size, digest):
    path.parent.mkdir(exist_ok=True, parents=True)
    part = path.with_suffix(".mat.part")
    for attempt in range(1, ATTEMPTS + 1):
        try:
            transfer(url, part, size)
            if not valid(part, size, digest):
                part.unlink(missing_ok=True)
                raise OSError("SHA-256 mismatch.")
            part.replace(path)
            return
        except (OSError, HTTPException) as exc:
            if isinstance(exc, HTTPError):
                exc.close()
                if exc.code == 416:
                    part.unlink(missing_ok=True)
                elif exc.code < 500 and exc.code not in (408, 429):
                    raise
            if attempt == ATTEMPTS:
                raise
            print(f"  Retrying ({exc})", file=sys.stderr)
            time.sleep(attempt)


def main(argv=None):
    args = arguments(argv)
    try:
        manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
        print(f"iMVML-Bench · {manifest['version']}")
        if args.list:
            show_catalog(manifest["datasets"])
            return 0
        files = plan(manifest, args)
        for i, (url, path, size, digest) in enumerate(files, 1):
            cached = valid(path, size, digest)
            action = "Cached" if cached else "Planned" if args.dry_run else "Downloading"
            print(f"[{i}/{len(files)}] {action} {path.name} ({size / CHUNK:.2f} MiB)", flush=True)
            if not (cached or args.dry_run):
                download(url, path, size, digest)
        if not args.dry_run:
            print(f"Verified {len(files)} files in {args.output.expanduser().resolve()}")
        return 0
    except (OSError, HTTPException, KeyError, TypeError, ValueError) as exc:
        print(f"Error: {exc}", file=sys.stderr)
        return 1
    except KeyboardInterrupt:
        print("Interrupted. Run the same command to resume.", file=sys.stderr)
        return 130


if __name__ == "__main__":
    sys.exit(main())
