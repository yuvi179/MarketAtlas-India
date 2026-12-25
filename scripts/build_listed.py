#!/usr/bin/env python3
"""Build site/listed.json, the list behind the company search, from the exchanges' own files.

Run: python3 scripts/build_listed.py --as-of 2026-12-24 --nse EQUITY_L.csv --sme SME_EQUITY_L.csv \
         --bse bse_equity.csv --nifty500 ind_nifty500list.csv --nifty100 ind_nifty100list.csv

Each line of the result is "ticker|name|industry number|1 if in the Nifty 100" for NSE companies and
"BSE code|name|BSE symbol" for companies listed only on the BSE.

- NSE publishes EQUITY_L.csv (main board) and SME_EQUITY_L.csv (smaller companies).
- The BSE file needs the columns Security Code, Issuer Name, Security Id and ISIN No.
- The Nifty 500 file gives the industry of the larger companies, and the Nifty 100 file the largest ones.
Short names and companies that are private, suspended or listed abroad come from scripts/company_names.json.
"""
import argparse
import csv
import json
import re
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE.parent / "site" / "listed.json"
SMALL = {"and", "of", "the", "for", "in", "on"}


def rows(path):
    with open(path, encoding="utf-8-sig", errors="replace") as f:
        for row in csv.DictReader(f):
            # The SME file uses NAME_OF_COMPANY and the main file NAME OF COMPANY.
            yield {k.strip().replace("_", " "): (v or "").strip() for k, v in row.items() if k}


def tidy(name):
    """MRF LIMITED -> MRF, GOODYEAR INDIA LTD. -> Goodyear India."""
    name = re.sub(r"\s+", " ", name).strip()
    name = re.sub(r"[\s,.]*\b(limited|ltd|limite|limit)\b\.?(?=\s*(\(|$))", "", name, flags=re.I).strip(" -,")
    if name.isupper() and max(map(len, name.split())) > 4:
        words = [w if len(w) <= 3 and w.lower() not in SMALL else w.capitalize() for w in name.split()]
        name = " ".join(w.lower() if i and w.lower() in SMALL else w for i, w in enumerate(words))
    return name.replace("|", " ")


def build(args, extra):
    industry = {r["Symbol"]: r["Industry"] for r in rows(args.nifty500)}
    large = {r["Symbol"] for r in rows(args.nifty100)}
    names = sorted(set(industry.values()))
    seen, out = set(), {"nse": [], "sme": [], "bse": []}
    for kind, path in (("nse", args.nse), ("sme", args.sme)):
        for r in rows(path):
            isin, ticker = r["ISIN NUMBER"], r["SYMBOL"]
            if isin in seen or re.search(r"-(RE|PP)\d*$", ticker):  # temporary rights shares
                continue
            seen.add(isin)
            line = [ticker, tidy(r["NAME OF COMPANY"])]
            if ticker in industry:
                line.append(str(names.index(industry[ticker])))
            if ticker in large:
                line.append("1")
            out[kind].append("|".join(line))
    for r in rows(args.bse):
        isin = r["ISIN No"]
        if isin in seen or not isin.startswith("INE"):  # INF codes are funds
            continue
        seen.add(isin)
        out["bse"].append("|".join([r["Security Code"], tidy(r["Issuer Name"]), r["Security Id"]]))
    return {"asOf": args.as_of, "industries": names, **{k: sorted(v) for k, v in out.items()}, **extra}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--as-of", required=True, help="date of the exchange files, YYYY-MM-DD")
    for name in ("nse", "sme", "bse", "nifty500", "nifty100"):
        parser.add_argument(f"--{name}", type=Path, required=True)
    args = parser.parse_args()
    extra = json.loads((HERE / "company_names.json").read_text(encoding="utf-8"))
    result = build(args, extra)
    OUT.write_text(json.dumps(result, ensure_ascii=False, indent=0) + "\n", encoding="utf-8")
    print({k: len(result[k]) for k in ("nse", "sme", "bse")}, f"{OUT.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main()
