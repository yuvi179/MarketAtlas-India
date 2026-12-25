#!/usr/bin/env python3
"""Check site/data.json, site/companies.json and site/listed.json before they go live.

Run: python3 scripts/validate_data.py [--today]
"""
import argparse
import json
import re
import sys
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

SITE = Path(__file__).resolve().parent.parent / "site"
IST = timezone(timedelta(hours=5, minutes=30))
DATE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
INDIA_SHARE = (0.65, 0.85)

NEEDS = {
    "news": ["id", "date", "region", "sector", "title", "text", "so", "source"],
    "deals": ["id", "date", "region", "sector", "buyer", "target", "value", "status", "terms", "why", "q", "a", "source"],
    "signals": ["id", "date", "region", "sector", "company", "type", "title", "fact", "move", "shares", "deal", "tilt", "check", "sources", "q", "a"],
    "reports": ["id", "company", "region", "sector", "year", "metrics", "insights", "watch", "q", "a", "source"],
}
errors = []


def fail(where, message):
    errors.append(f"{where}: {message}")


def is_link(pair):
    return isinstance(pair, list) and len(pair) == 2 and all(pair) and pair[1].startswith("https://")


def check_date(where, value, today):
    if not DATE.match(value or ""):
        return fail(where, f"bad date {value!r}")
    if date.fromisoformat(value) > today:
        fail(where, f"date {value} is in the future")


def check_items(data, today):
    for kind, fields in NEEDS.items():
        items = data.get(kind, [])
        seen = set()
        for item in items:
            where = f"{kind}/{item.get('id', '?')}"
            for field in fields:
                if not item.get(field):
                    fail(where, f"missing {field}")
            if item.get("id") in seen:
                fail(where, "duplicate id")
            seen.add(item.get("id"))
            if "date" in fields:
                check_date(where, item.get("date"), today)
            links = item.get("sources") if kind == "signals" else [item.get("source")]
            if not links or not all(is_link(x) for x in links):
                fail(where, "every item needs a named https source")
        if kind != "reports" and items:
            share = sum(x.get("region") == "India" for x in items) / len(items)
            print(f"{kind:8} {len(items):3} items, {share:.0%} India")
            if not INDIA_SHARE[0] <= share <= INDIA_SHARE[1]:
                fail(kind, f"India share {share:.0%} is outside {INDIA_SHARE[0]:.0%} to {INDIA_SHARE[1]:.0%}")


def check_archive(data, today):
    """Older stories live in site/archive/<month>.json, and data["archive"] counts them."""
    counts = data.get("archive", {})
    files = {p.stem: json.loads(p.read_text(encoding="utf-8")) for p in (SITE / "archive").glob("*.json")}
    if counts != {month: len(items) for month, items in files.items()}:
        fail("archive", "the counts in data.json do not match the files in site/archive")
    seen = {n["id"] for n in data["news"]}
    for month, items in files.items():
        for item in items:
            where = f"archive/{month}/{item.get('id', '?')}"
            for field in NEEDS["news"]:
                if not item.get(field):
                    fail(where, f"missing {field}")
            check_date(where, item.get("date"), today)
            if not str(item.get("date")).startswith(month):
                fail(where, "is in the wrong month")
            if not is_link(item.get("source")):
                fail(where, "every item needs a named https source")
            if item.get("id") in seen:
                fail(where, "duplicate id")
            seen.add(item.get("id"))
    print(f"archive  {sum(counts.values()):3} older stories")


def check_companies(path, today):
    if not path.exists():
        return
    companies = json.loads(path.read_text(encoding="utf-8"))
    for c in companies:
        a = c.get("a", {})
        where = f"companies/{a.get('ticker', '?')}"
        check_date(where, (c.get("at") or "")[:10], today)
        for field in ["name", "ticker", "exchange", "sector", "about", "quote", "stats", "years"]:
            if not a.get(field):
                fail(where, f"missing {field}")
        for row in [a.get("quote", {}), *a.get("stats", []), *a.get("years", [])]:
            if not str(row.get("url", "")).startswith("https://"):
                fail(where, f"no source for {row}")
    print(f"profiles {len(companies):3} companies")


def check_listed(path, today):
    """The list behind the company search. A company must not be both listed and "Not listed"."""
    listed = json.loads(path.read_text(encoding="utf-8"))
    check_date("listed", listed.get("asOf"), today)
    names, codes = set(), set()
    for kind in ("nse", "sme", "bse"):
        for line in listed[kind]:
            parts = line.split("|")
            if len(parts) < 2 or not all(parts[:2]):
                fail(f"listed/{kind}", f"bad line {line!r}")
                continue
            if parts[0] in codes:
                fail(f"listed/{kind}", f"{parts[0]} appears twice")
            codes.add(parts[0])
            names.add(parts[1].lower())
    for name, ticker in listed["alias"].items():
        if ticker not in codes:
            fail(f"listed/alias/{name}", f"{ticker} is not on the list")
    for item in listed["other"]:
        where = f"listed/other/{item.get('name')}"
        status = item.get("status", "")
        if status not in ("Not listed", "Trading suspended") and not status.startswith("Listed in "):
            fail(where, f"unknown status {status!r}")
        if status == "Not listed" and names & {n.lower() for n in [item["name"], *item.get("also", [])]}:
            fail(where, "is on the exchange list now, so remove it here")
        for ticker in item.get("see", []):
            if ticker not in codes:
                fail(where, f"{ticker} is not on the list")
    print(f"listed {len(codes):5} companies, as of {listed['asOf']}")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--today", action="store_true", help="fail when the site was not updated today, India time")
    args = parser.parse_args()
    now = datetime.now(IST)
    data = json.loads((SITE / "data.json").read_text(encoding="utf-8"))

    check_items(data, now.date())
    check_archive(data, now.date())
    check_companies(SITE / "companies.json", now.date())
    check_listed(SITE / "listed.json", now.date())
    news_ids = {n["id"] for n in data["news"]}
    for top in data["top"]:
        if top not in news_ids:
            fail("top", f"{top} is not a news id")
    check_date("edition", data.get("edition"), now.date())
    print(f"last updated {data['updated']}")
    if args.today and datetime.fromisoformat(data["updated"]).astimezone(IST).date() != now.date():
        fail("updated", "the daily update has not run today")

    for e in errors:
        print("ERROR", e)
    sys.exit(bool(errors))


if __name__ == "__main__":
    main()
