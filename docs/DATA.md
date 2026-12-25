# Data format

`site/data.json` holds the daily edition. `python3 scripts/validate_data.py` checks it.

## Top level

| Key | Content |
| --- | --- |
| `updated` | When the last update ran, with the time zone |
| `edition` | The date of the last market close shown |
| `headline`, `figures`, `chart`, `flows`, `world` | The market summary on the Today page |
| `top` | Six news ids for "What to know today" |
| `calendar` | `[date, title, note, [source, url]]` |
| `news`, `deals`, `signals`, `reports`, `sectors` | The main lists |
| `cards` | Extra quiz cards |
| `guide` | How common announcements are usually read |
| `archive` | How many older stories each month file holds, such as `{"2026-11": 12}` |

`python3 scripts/archive_news.py` moves stories older than 45 days to `site/archive/<month>.json`. They stay on the News page under Period, and load only when a reader picks the month. No story is deleted.

## Items

**News:** `id`, `date`, `region` (`India` or `Global`), `sector`, `title`, `text`, `so` (why it matters), `source`.

**Deals:** `id`, `date`, `buyer`, `target`, `value`, `usd` (millions, for sorting), `status`, `terms`, `why`, `learn`, `q`, `a`, `source`.

**Signals:** `id`, `date`, `company`, `type`, `title`, `fact`, `move`, `shares`, `deal`, `tilt` (`Supportive`, `Mixed` or `Cautious`), `check` (three things to watch), `sources`, `q`, `a`, `outcome` (filled in later).

**Reports:** `id`, `company`, `year`, `metrics` as `[name, value, change]`, `insights`, `watch`, `q`, `a`, `source`.

A `source` is always `[name, https link]`.

## Company profiles

`site/companies.json` is a list. In each entry, `a` holds the numbers, `b` the news, annual report points, risks and quiz cards, and `c` the competitors. `c.sectors` names the news sectors to show under "Industry news". Each figure carries its own `url`.

## Company list

`site/listed.json` drives the company search:

| Key | Content |
| --- | --- |
| `asOf` | Date of the exchange lists |
| `industries` | Industry names. The lists point to them by position |
| `nse`, `sme` | `ticker\|name\|industry\|1`. The industry is set for Nifty 500 companies and the final `1` marks the Nifty 100 |
| `bse` | `code\|name\|symbol`, for companies listed only on the BSE |
| `alias` | Short names and brands, each with a ticker |
| `other` | Well-known companies that are private, suspended or listed abroad: `name`, `also`, `status`, `ticker`, `about`, `see` (Indian tickers to look at instead) |

`scripts/build_listed.py` builds it from the exchanges' own files. `alias` and `other` come from `scripts/company_names.json`, which is edited by hand. When a company lists between two builds, add its line to `nse`, `sme` or `bse` and remove it from `other` in both files. The data check fails if a company is both listed and "Not listed".
