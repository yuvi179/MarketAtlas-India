#!/usr/bin/env python3
"""Collect the latest headlines from public news feeds into site/headlines.json.

Run: python3 scripts/fetch_headlines.py [--hours 36] [--out PATH]

GitHub runs this several times a day, so the site stays fresh between the daily editions. Only the
headline, link, publisher and time are kept, and every headline links to the publisher's own page.
"""
import argparse
import json
import re
import sys
import urllib.request
import xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from html import unescape
from pathlib import Path
from urllib.parse import urlsplit

OUT = Path(__file__).resolve().parent.parent / "site" / "headlines.json"
IST = timezone(timedelta(hours=5, minutes=30))
MAX_BYTES = 3_000_000
PER_FEED = 5
TOTAL = 16
GLOBAL_SHARE = 0.25

# publisher, region, feed address, domain that its links must belong to
FEEDS = [
    ("Business Standard", "India", "https://www.business-standard.com/rss/markets-106.rss", "business-standard.com"),
    ("Business Standard", "India", "https://www.business-standard.com/rss/companies-101.rss", "business-standard.com"),
    ("Mint", "India", "https://www.livemint.com/rss/markets", "livemint.com"),
    ("Mint", "India", "https://www.livemint.com/rss/companies", "livemint.com"),
    ("BusinessLine", "India", "https://www.thehindubusinessline.com/markets/feeder/default.rss", "thehindubusinessline.com"),
    ("BusinessLine", "India", "https://www.thehindubusinessline.com/companies/feeder/default.rss", "thehindubusinessline.com"),
    ("Economic Times", "India", "https://economictimes.indiatimes.com/markets/rssfeeds/1977021501.cms", "economictimes.indiatimes.com"),
    ("Reserve Bank of India", "India", "https://rbi.org.in/pressreleases_rss.xml", "rbi.org.in"),
    ("SEBI", "India", "https://www.sebi.gov.in/sebirss.xml", "sebi.gov.in"),
    ("BBC", "Global", "https://feeds.bbci.co.uk/news/business/rss.xml", "bbc.co.uk"),
    ("CNBC", "Global", "https://www.cnbc.com/id/10001147/device/rss/rss.html", "cnbc.com"),
]


def words(text):
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", unescape(text or ""))).strip()


def when(text):
    """Feeds write dates as RFC 822 or ISO. One without a time zone is Indian time."""
    text = (text or "").strip()
    for parse in (parsedate_to_datetime, datetime.fromisoformat):
        try:
            t = parse(text)
            return t if t.tzinfo else t.replace(tzinfo=IST)
        except (TypeError, ValueError):
            pass
    return None


def is_from(url, domain):
    parts = urlsplit(url)
    host = parts.hostname or ""
    return parts.scheme == "https" and (host == domain or host.endswith("." + domain))


def parse_feed(raw, source, region, domain, now, hours):
    if b"<!DOCTYPE" in raw[:2000].upper() or b"<!ENTITY" in raw.upper():
        raise ValueError("not a plain feed")
    items = []
    for node in ET.fromstring(raw.lstrip()).iter("item"):
        title = words(node.findtext("title"))
        url = (node.findtext("link") or "").strip().replace("http://", "https://", 1)
        time = when(node.findtext("pubDate"))
        if not title or not time or not is_from(url, domain):
            continue
        if timedelta(0) <= now - time <= timedelta(hours=hours):
            items.append(
                {"title": title[:200], "url": url, "source": source, "region": region, "time": time.astimezone(IST)}
            )
    return items


def read_feed(feed, now, hours):
    source, region, address, domain = feed
    try:
        request = urllib.request.Request(address, headers={"User-Agent": "MarketAtlasIndia-headlines/1.0"})
        with urllib.request.urlopen(request, timeout=20) as reply:
            items = parse_feed(reply.read(MAX_BYTES), source, region, domain, now, hours)
        print(f"{source:22} {len(items):3} recent  {address}")
        return items
    except Exception as error:  # one broken feed must not stop the others
        print(f"{source:22} failed      {address}  {error}")
        return []


def choose(items):
    """Newest first, without repeats, at most PER_FEED from a publisher and a quarter global."""
    seen, count, chosen = set(), {}, []
    room = {"Global": round(TOTAL * GLOBAL_SHARE), "India": TOTAL}
    for item in sorted(items, key=lambda x: x["time"], reverse=True):
        key = re.sub(r"\W+", "", item["title"].lower())
        if key in seen or count.get(item["source"], 0) >= PER_FEED or room[item["region"]] == 0:
            continue
        seen.add(key)
        count[item["source"]] = count.get(item["source"], 0) + 1
        room[item["region"]] -= 1
        chosen.append(item)
    return chosen[:TOTAL]


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--hours", type=int, default=36, help="leave out anything older")
    parser.add_argument("--out", type=Path, default=OUT)
    args = parser.parse_args()
    now = datetime.now(IST)
    with ThreadPoolExecutor(8) as pool:
        found = [x for items in pool.map(lambda f: read_feed(f, now, args.hours), FEEDS) for x in items]
    chosen = choose(found)
    if not chosen:
        sys.exit("no feed gave a recent headline")
    for item in chosen:
        item["time"] = item["time"].isoformat(timespec="minutes")
    result = {"updated": now.isoformat(timespec="minutes"), "items": chosen}
    args.out.write_text(json.dumps(result, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"{len(chosen)} headlines from {len({x['source'] for x in chosen})} publishers")


if __name__ == "__main__":
    main()
