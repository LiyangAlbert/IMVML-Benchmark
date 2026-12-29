#!/usr/bin/env python3
"""Download original iMVML-Bench MAT files from a versioned GitHub release."""

import argparse
import hashlib
import json
import os
import re
import stat
import sys
import time
import zipfile
import zlib
from contextlib import ExitStack
from http.client import HTTPException
from pathlib import Path
from typing import NamedTuple
from urllib.error import HTTPError
from urllib.request import Request, urlopen

MANIFEST = Path(__file__).resolve().parent / "docs" / "datasets.json"
RELEASES = "https://github.com/LiyangAlbert/IMVML-Benchmark/releases/download/"
CHUNK = 1024 * 1024
ATTEMPTS = 3


class Asset(NamedTuple):
    url: str
    path: Path
    size: int
    digest: str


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
            yield Path("data"), d["data"], None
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
            archive = None
            if "archive" in s:
                archive = d["index_zip"]
                if s["archive"] != archive["file"]:
                    raise ValueError(f"Unknown split archive for {stem}.")
            yield Path("Index", stem), s, archive


def safe_name(name):
    if not re.fullmatch(r"[a-zA-Z0-9][a-zA-Z0-9_.-]*", name) or ".." in name:
        raise ValueError(f"Invalid manifest path component {name!r}.")
    return name


def release_url(url, extension):
    # Only literal /tag/filename paths. Reject encoded separators and URL suffixes.
    parts = url.removeprefix(RELEASES).split("/")
    if not url.startswith(RELEASES) or len(parts) != 2 or not url.endswith(extension):
        raise ValueError(f"Invalid release URL: {url!r}")
    for part in parts:
        safe_name(part)
    return url


def check_output(path):
    if path.parent.resolve() != path.parent:
        raise ValueError(f"Refusing redirected download path {path.parent}.")
    for dest in (path, path.with_suffix(path.suffix + ".part")):
        if dest.is_symlink() or dest.exists() and (not dest.is_file() or dest.stat().st_nlink > 1):
            raise ValueError(f"Unsafe output path {dest}.")


def asset(base, folder, entry, extension):
    name = safe_name(entry["file"])
    size, digest = entry["bytes"], entry["sha256"]
    if not (name.endswith(extension) and type(size) is int and size > 0
            and re.fullmatch("[0-9a-f]{64}", digest)):
        raise ValueError(f"Invalid manifest entry for {name}.")
    path = folder / name
    check_output(path)
    url = release_url(entry["url"], extension) if "url" in entry else base + name
    return Asset(url, path, size, digest)


def plan(manifest, args):
    base = manifest["base_url"].rstrip("/") + "/"
    # Support the local HTTP fixture in the offline tests.
    if not re.fullmatch(r"http://127\.0\.0\.1(?::[0-9]+)?/", base):
        release_url(base + "asset.mat", ".mat")
    output = args.output.expanduser()
    if output.is_symlink():
        raise ValueError(f"Unsafe output directory {output}.")
    root = output.resolve()
    files = []
    for folder, entry, archive in select(manifest["datasets"], args):
        target = asset(base, root / folder, entry, ".mat")
        source = asset(base, root / folder, archive, ".zip") if archive is not None else None
        files.append((target, source))
    return files


def valid(path, size, digest):
    if not path.is_file() or path.stat().st_size != size:
        return False
    sha = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(CHUNK), b""):
            sha.update(chunk)
    return sha.hexdigest() == digest


def open_part(path, append=False):
    flags = os.O_WRONLY | os.O_CREAT | getattr(os, "O_NOFOLLOW", 0) | getattr(os, "O_BINARY", 0)
    if append:
        flags |= os.O_APPEND
    fd = os.open(path, flags, 0o666)
    try:
        info = os.fstat(fd)
        if not stat.S_ISREG(info.st_mode) or info.st_nlink != 1 or path.is_symlink():
            raise ValueError(f"Unsafe temporary file {path}.")
        if not append:
            os.ftruncate(fd, 0)
        return os.fdopen(fd, "ab" if append else "wb")
    except BaseException:
        os.close(fd)
        raise


def transfer(url, part, size):
    offset = part.stat().st_size if part.exists() else 0
    if offset >= size:
        return
    headers = {"User-Agent": "iMVML-Bench/1.1", "Accept-Encoding": "identity"}
    if offset:
        headers["Range"] = f"bytes={offset}-"
    with urlopen(Request(url, headers=headers), timeout=60) as response:
        if response.status == 200:
            offset = 0  # Some servers ignore Range and return a complete file.
        elif (response.status != 206 or
              response.headers.get("Content-Range") != f"bytes {offset}-{size - 1}/{size}"):
            raise OSError("Unexpected response range.")
        with open_part(part, append=bool(offset)) as handle:
            for chunk in iter(lambda: response.read(CHUNK), b""):
                offset += len(chunk)
                if offset > size:
                    raise OSError("Response exceeds the published file size.")
                handle.write(chunk)
    if offset != size:
        raise OSError(f"Incomplete transfer ({offset}/{size} bytes).")


def download(url, path, size, digest):
    path.parent.mkdir(exist_ok=True, parents=True)
    part = path.with_suffix(path.suffix + ".part")
    for attempt in range(1, ATTEMPTS + 1):
        try:
            check_output(path)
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


def extract_split(archive, target):
    path = target.path
    member = f"Index/{path.parent.name}/{path.name}"
    # Never use archive paths as filesystem destinations.
    matches = [item for item in archive.infolist() if item.orig_filename == member]
    if len(matches) != 1:
        raise ValueError(f"Expected one ZIP member named {member}.")
    info = matches[0]
    mode = stat.S_IFMT(info.external_attr >> 16)
    if mode not in (0, stat.S_IFREG) or info.file_size != target.size:
        raise ValueError(f"Invalid ZIP member type or size for {member}.")
    check_output(path)
    part = path.with_suffix(".mat.part")
    digest = hashlib.sha256()
    total = 0
    try:
        with archive.open(info) as source, open_part(part) as dest:
            for chunk in iter(lambda: source.read(CHUNK), b""):
                total += len(chunk)
                if total > target.size:
                    raise ValueError(f"ZIP member exceeds the expected size for {member}.")
                digest.update(chunk)
                dest.write(chunk)
        if total != target.size or digest.hexdigest() != target.digest:
            raise ValueError(f"Size or SHA-256 mismatch for {member}.")
        part.replace(path)
    finally:
        part.unlink(missing_ok=True)


def run(files, dry_run):
    archives = {}
    with ExitStack() as stack:
        for i, (target, source) in enumerate(files, 1):
            cached = valid(target.path, target.size, target.digest)
            action = "Cached" if cached else "Planned" if dry_run else "Downloading"
            via = f" via {source.path.name}" if source and not cached else ""
            print(f"[{i}/{len(files)}] {action} {target.path.name} "
                  f"({target.size / CHUNK:.2f} MiB){via}", flush=True)
            if cached or dry_run:
                continue
            if source is None:
                download(*target)
                continue
            if source not in archives:
                if not valid(source.path, source.size, source.digest):
                    download(*source)
                archives[source] = stack.enter_context(zipfile.ZipFile(source.path))
            extract_split(archives[source], target)


def main(argv=None):
    args = arguments(argv)
    try:
        manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
        print(f"iMVML-Bench · {manifest['version']}")
        if args.list:
            show_catalog(manifest["datasets"])
            return 0
        files = plan(manifest, args)
        run(files, args.dry_run)
        if not args.dry_run:
            print(f"Verified {len(files)} files in {args.output.expanduser().resolve()}")
        return 0
    except (OSError, HTTPException, KeyError, TypeError, ValueError, AttributeError,
            RuntimeError, zipfile.BadZipFile, EOFError, zlib.error) as exc:
        print(f"Error: {exc}", file=sys.stderr)
        return 1
    except KeyboardInterrupt:
        print("Interrupted. Run the same command to resume.", file=sys.stderr)
        return 130


if __name__ == "__main__":
    sys.exit(main())
