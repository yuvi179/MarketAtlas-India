# Architecture

## Overview

The site is a single page. `site/index.html` loads six plain scripts in order, and `app.js` fetches `data.json` and draws the page named in the address, such as `#deals`.

| File | Job |
| --- | --- |
| `core.js` | Shared state (`D` for data, `st` for what the visitor typed, `saved` for stored items), escaping, dates and percentages |
| `company.js` | Opens a company and draws its profile, competitors and industry news |
| `search.js` | Suggests companies while the visitor types, and answers when a company has no profile or is not listed |
| `signals.js` | Draws announcement readings and runs the three calculators |
| `views.js` | One function per page that returns HTML |
| `app.js` | Routing, clicks, forms, storage and start-up |

The scripts share one global scope, so there is no bundler. Load order matters: a file can use anything declared in the files before it, and functions in later files once the page has started.

## Two places to run

`LIVE` in `core.js` is true only when the page runs inside claude.ai.

| | GitHub Pages | claude.ai |
| --- | --- | --- |
| Company page | Prepared profiles from `companies.json`, and a short page for every other listed company | Live web search for any listed company |
| Reading a pasted article | Hidden | Available |
| Notes and quiz progress | Browser storage | The viewer's private storage |

Both use the same item ids, so ids must never change once they are published.

## Company search

`search.js` loads `listed.json` the first time someone uses the search box, then matches in the browser, so no search leaves the device. `findCos` scores every company:

1. A short name in the `alias` list (SBI, L&T, Zomato), or the exact name or ticker.
2. A name, short name or ticker that starts with the typed text, or has words that do.
3. If fewer than three match, spelling guesses. `edits` counts the letters to change, with two swapped letters as one change, and allows one to three depending on length.

Companies with a full profile and those in the Nifty 100 and Nifty 500 move up. When nothing really matches, the list says so and offers the guesses as "Did you mean". The box follows the ARIA combobox pattern, so the arrow keys, Enter, Escape and screen readers work.

## Phones and offline use

`manifest.webmanifest` lets a phone install the site like an app. `sw.js` is a service worker: it asks the network first and keeps a copy of each file, so the last edition still opens without a connection. Neither runs inside claude.ai.

The Android app in `android/` is a small shell around the public site. It holds no content of its own, so the daily update reaches it without a new release.

## Safety

- Every value from the data files is escaped before it is added to the page.
- Links are drawn only when they start with `https://`.
- The site sets no cookies. `countView` in `app.js` sends each page view to GoatCounter, which keeps totals and no personal data. Opening the site once with `?count=off` stops it in that browser. Fonts load from Google Fonts.

## Deployment

A push to `main` that changes `site/` runs `pages.yml`. It checks the data, then deploys the folder. `check.yml` runs the data checks and browser tests on every push and pull request. Once a day, after both daily update times, it also fails if the site was not updated that day, and GitHub then emails the owner.

`pages.yml` also runs every three hours on its own. Before it deploys, `scripts/fetch_headlines.py` collects the latest headlines from public news feeds into `site/headlines.json`. That file is built during the deployment and is never committed. If no feed answers, the site deploys without the headlines section. So the front page keeps moving even when the daily update is late.
