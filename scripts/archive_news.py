#!/usr/bin/env python3
"""Move older stories from site/data.json to site/archive/<month>.json. No story is lost.

Run: python3 scripts/archive_news.py [--days 45]
"""
import argparse
import json
from datetime import date, timedelta
from pathlib import Path

SITE = Path(__file__).resolve().parent.parent / "site"


def load(path):
    return json.loads(path.read_text(encoding="utf-8"))


def save(path, value):
    path.write_text(json.dumps(value, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--days", type=int, default=45, help="keep this many days in data.json")
    parser.add_argument("--site", type=Path, default=SITE)
    args = parser.parse_args()
    data = load(args.site / "data.json")
    cutoff = (date.fromisoformat(data["edition"]) - timedelta(days=args.days)).isoformat()
    old = [n for n in data["news"] if n["date"] < cutoff and n["id"] not in data["top"]]

    folder = args.site / "archive"
    folder.mkdir(exist_ok=True)
    for month in sorted({n["date"][:7] for n in old}):
        path = folder / f"{month}.json"
        items = load(path) if path.exists() else []
        known = {n["id"] for n in items}
        items += [n for n in old if n["date"].startswith(month) and n["id"] not in known]
        save(path, sorted(items, key=lambda n: n["date"], reverse=True))

    moved = {n["id"] for n in old}
    data["news"] = [n for n in data["news"] if n["id"] not in moved]
    data["archive"] = {p.stem: len(load(p)) for p in sorted(folder.glob("*.json"))}
    save(args.site / "data.json", data)
    print(f"moved {len(moved)} stories, {sum(data['archive'].values())} in the archive")


if __name__ == "__main__":
    main()
