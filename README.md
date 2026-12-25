<p align="center"><img src="site/img/cover.png" alt="MarketAtlas India: markets, companies, deals and annual reports in one place" width="720"></p>

# MarketAtlas India

[![Checks](https://github.com/yuvi179/MarketAtlas-India/actions/workflows/check.yml/badge.svg)](https://github.com/yuvi179/MarketAtlas-India/actions/workflows/check.yml)
[![Deploy](https://github.com/yuvi179/MarketAtlas-India/actions/workflows/pages.yml/badge.svg)](https://github.com/yuvi179/MarketAtlas-India/actions/workflows/pages.yml)

**Live site: https://yuvi179.github.io/MarketAtlas-India/**

Financial news is spread across papers, exchange filings, annual reports and deal sites. MarketAtlas India puts it in one place, says why each item matters and links to where it came from. About 70 to 80% of the coverage is Indian. The rest is the biggest news elsewhere.

![Today page](docs/images/today.png)

## What it does

| Page | What you get |
| --- | --- |
| **Today** | The market close, sector moves, six stories to know and dates to watch |
| **Company** | Search 5,580 companies listed in India, with suggestions as you type and a clear answer when a company is not listed. Full profiles show valuation, five years of results, competitors, news and annual report points |
| **News** | Stories across Indian sectors, with search, filters and an archive by month |
| **Signals** | What an announcement may mean for the share price or a deal, and three calculators |
| **Deals** | A tracker with terms, the logic of each deal and space for your own view |
| **Sectors** | What moves each sector and how bankers value it |
| **Annual reports** | Key figures and insights from large Indian and global companies |
| **Recall** | Flashcards that return after 1, 3, 7, 14 and 30 days |

![Company page](docs/images/company.png)

### Calculators

- **Will the deal close?** Turns the gap between the share price and the offer into an implied chance of completion and a yearly return.
- **Is a buyback worth it?** Finds the return for a holder after allowing for how many shares are accepted.
- **How much dilution?** Works out the stake existing holders keep and the expected price after new shares are issued.

![Signals page](docs/images/signals.png)

## How it works

```mermaid
flowchart LR
  A[Public news, filings<br>and annual reports] --> B[Daily AI research run<br>7:10 AM India time]
  B --> C[data.json]
  C --> D{Checks: sources, dates,<br>duplicates, India share}
  D -->|pass| E[GitHub Pages]
  D -->|fail| F[Not deployed]
```

- The site is plain HTML, CSS and JavaScript. It has no framework or build step. Page views are counted without cookies or personal data.
- All content sits in [`site/data.json`](site/data.json) and [`site/companies.json`](site/companies.json). [`site/listed.json`](site/listed.json) is the list behind the company search.
- Notes and quiz progress stay in the visitor's own browser.
- A failed data check stops the deployment.
- A daily check fails on any day without an update.
- Between updates, a script collects the latest headlines from public feeds every few hours.

More detail: [architecture](docs/ARCHITECTURE.md), [data format](docs/DATA.md), [research method](docs/METHOD.md).

## On a phone

- **Android or iPhone:** open the site in the browser and choose "Add to Home screen". It then opens like an app and keeps the last edition for use without a connection.
- **Android app:** the source is in [`android/`](android/README.md).

## Run it yourself

```bash
git clone https://github.com/yuvi179/MarketAtlas-India.git
cd MarketAtlas-India
npm start          # http://localhost:8080
npm run check      # check the data
npm ci && npm test # open every page in Chrome
```

`npm start` and `npm run check` need Python 3.9 or later. The tests need Node 22 and Google Chrome. Set `CHROME_PATH` if Chrome is not at `/usr/bin/google-chrome`.

## Project layout

```
site/            The website, deployed as it is
  js/core.js       Shared state and formatting
  js/company.js    Company profiles and competitors
  js/search.js     Company suggestions and matching
  js/signals.js    Announcement readings and calculators
  js/views.js      One function per page
  js/app.js        Routing, events and saved items
  sw.js            Keeps a copy for use without a connection
android/         The Android app
scripts/         Data checks, news archive, company list and headline collector
tests/           Browser tests
docs/            Architecture, data format and method
.github/         Checks and deployment
```

## Feedback

Tried the site? [Tell me what to fix first](https://forms.gle/eAj5c8JBu5F255yu5). It takes about two minutes.

## Good to know

- Prices are the last reported close, not live quotes.
- The code and the daily updates are AI-assisted, following the rules in [the method](docs/METHOD.md).
- The information comes from public sources, linked beside each item. It is for learning purposes and is not investment advice.
