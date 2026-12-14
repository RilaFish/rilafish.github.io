#!/usr/bin/env python3
"""Swap the canonical base domain across the static portal and manage CNAME.

Example:
    python scripts/set_domain.py rilafish.dev
    python scripts/set_domain.py rilafish.dev --dry-run
    python scripts/set_domain.py rilafish.github.io --remove-cname
"""

from __future__ import annotations

import argparse
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SKIP_DIRS = {".git", ".github", "node_modules", "__pycache__"}

HOST_RE = re.compile(r"^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$")


def discover_target_files() -> list[Path]:
    """Return every HTML page in the portal plus robots.txt and sitemap.xml."""
    targets: list[Path] = []
    for path in sorted(ROOT.rglob("*.html")):
        if any(part in SKIP_DIRS for part in path.relative_to(ROOT).parts):
            continue
        targets.append(path)
    for extra in (ROOT / "robots.txt", ROOT / "sitemap.xml"):
        if extra.exists():
            targets.append(extra)
    return targets


def detect_current_origin(index_text: str) -> str:
    match = re.search(r'<link\s+rel="canonical"\s+href="(https://[^/"]+)/?"', index_text)
    if not match:
        raise RuntimeError("Could not detect current canonical origin in index.html")
    return match.group(1)


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Update canonical, OpenGraph, JSON-LD, robots.txt, sitemap.xml, and CNAME to a new domain."
    )
    parser.add_argument("domain", help="Target hostname without protocol (for example: rilafish.dev)")
    parser.add_argument(
        "--remove-cname",
        action="store_true",
        help="Remove CNAME file instead of writing it (useful when reverting to github.io)",
    )
    parser.add_argument("--dry-run", action="store_true", help="Preview changes without modifying files")
    args = parser.parse_args()

    domain = args.domain.strip().lower().removeprefix("https://").removeprefix("http://").rstrip("/")
    if not HOST_RE.match(domain):
        print(f"Error: invalid domain '{domain}'", file=sys.stderr)
        return 2

    new_origin = f"https://{domain}"
    old_origin = detect_current_origin((ROOT / "index.html").read_text(encoding="utf-8"))

    changed = 0
    for path in discover_target_files():
        original = path.read_text(encoding="utf-8")
        updated = original.replace(old_origin, new_origin)
        if updated != original:
            changed += 1
            if not args.dry_run:
                path.write_text(updated, encoding="utf-8", newline="\n")
            print(f"Updated: {path.relative_to(ROOT).as_posix()} ({old_origin} -> {new_origin})")

    cname_path = ROOT / "CNAME"
    if args.remove_cname or domain.endswith(".github.io"):
        if cname_path.exists():
            if not args.dry_run:
                cname_path.unlink()
            print("Removed: CNAME")
    else:
        if not args.dry_run:
            cname_path.write_text(f"{domain}\n", encoding="utf-8", newline="\n")
        print(f"Wrote: CNAME ({domain})")

    print(f"Done. Files updated: {changed}. Origin: {new_origin}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
