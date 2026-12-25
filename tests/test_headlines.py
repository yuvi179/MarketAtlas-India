"""Run: python3 -m unittest discover tests"""
import sys
import unittest
from datetime import datetime, timedelta
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import fetch_headlines as f

NOW = datetime(2026, 12, 25, 21, 0, tzinfo=f.IST)


def item(title, url="https://www.example.com/a", date="Fri, 25 Dec 2026 10:00:00 +0530"):
    return f"<item><title>{title}</title><link>{url}</link><pubDate>{date}</pubDate></item>"


def read(*items, start="<rss><channel>"):
    raw = f"{start}{''.join(items)}</channel></rss>".encode()
    return f.parse_feed(raw, "Example", "India", "example.com", NOW, 36)


class Feeds(unittest.TestCase):
    def test_keeps_a_recent_story_in_indian_time(self):
        got = read(item("Nifty &amp;amp; Sensex fall", date="Fri, 25 Dec 2026 04:30:00 GMT"))
        self.assertEqual(got[0]["title"], "Nifty & Sensex fall")
        self.assertEqual(got[0]["time"].isoformat(), "2026-12-25T10:00:00+05:30")

    def test_leaves_out_old_future_and_undated_stories(self):
        dates = ["Mon, 21 Dec 2026 10:00:00 +0530", "Sat, 26 Dec 2026 10:00:00 +0530", ""]
        self.assertEqual(read(*[item("x", date=d) for d in dates]), [])

    def test_leaves_out_links_to_other_sites(self):
        urls = ["https://evil.test/a", "https://notexample.com/a", "javascript:alert(1)"]
        self.assertEqual(read(*[item("x", url=u) for u in urls]), [])

    def test_rejects_a_feed_with_entities(self):
        with self.assertRaises(ValueError):
            read(item("x"), start='<!DOCTYPE r [<!ENTITY a "b">]><rss><channel>')

    def test_choice_drops_repeats_and_limits_each_publisher_and_global_news(self):
        def story(n, source, region):
            return {"title": f"{source} {n}", "source": source, "region": region, "time": NOW - timedelta(minutes=n)}

        many = [story(n, f"G{n % 4}", "Global") for n in range(30)] + [story(n, "A", "India") for n in range(9)]
        got = f.choose(many + many)
        self.assertEqual(len({x["title"] for x in got}), len(got))
        self.assertEqual(sum(x["region"] == "Global" for x in got), 4)
        self.assertEqual(sum(x["source"] == "A" for x in got), f.PER_FEED)


if __name__ == "__main__":
    unittest.main()
