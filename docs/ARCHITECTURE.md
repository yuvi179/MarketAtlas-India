# Architecture

## Overview

The site is a single page. `site/index.html` loads five plain scripts in order, and `app.js` fetches `data.json` and draws the page named in the address, such as `#deals`.

| File | Job |
| --- | --- |
| `core.js` | Shared state (`D` for data, `st` for what the visitor typed, `saved` for stored items), escaping, dates and percentages |
| `company.js` | Finds a company, draws its profile, competitors and industry news |
| `signals.js` | Draws announcement readings and runs the three calculators |
| `views.js` | One function per page that returns HTML |
| `app.js` | Routing, clicks, forms, storage and start-up |

The scripts share one global scope, so there is no bundler. Load order matters: a file can use anything declared in the files before it, and functions in later files once the page has started.

## Two places to run

`LIVE` in `core.js` is true only when the page runs inside claude.ai.

| | GitHub Pages | claude.ai |
| --- | --- | --- |
| Company page | Prepared profiles from `companies.json` | Live web search for any listed company |
| Reading a pasted article | Hidden | Available |
| Notes and quiz progress | Browser storage | The viewer's private storage |

Both use the same item ids, so ids must never change once they are published.

## Phones and offline use

`manifest.webmanifest` lets a phone install the site like an app. `sw.js` is a service worker: it asks the network first and keeps a copy of each file, so the last edition still opens without a connection. Neither runs inside claude.ai.

The Android app in `android/` is a small shell around the public site. It holds no content of its own, so the daily update reaches it without a new release.

## Safety

- Every value from the data files is escaped before it is added to the page.
- Links are drawn only when they start with `https://`.
- The site sets no cookies, uses no analytics and sends no visitor data anywhere. Fonts load from Google Fonts.

## Deployment

A push to `main` that changes `site/` runs `pages.yml`. It checks the data, then deploys the folder. `check.yml` runs the data checks and browser tests on every push and pull request. It also runs each morning and fails if the last update is more than two days old.
