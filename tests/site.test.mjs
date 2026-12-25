// Opens the site in Chrome the way a GitHub Pages visitor would and checks the main features.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { after, before, test } from 'node:test';
import puppeteer from 'puppeteer-core';

const SITE = path.resolve(import.meta.dirname, '../site');
const TYPES = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webmanifest': 'application/manifest+json',
};
const VIEWS = ['today', 'company', 'news', 'signals', 'deals', 'sectors', 'reports', 'recall', 'about'];
let override = {}; // test files served in place of the real ones
let server, browser, base;

before(async () => {
  server = http.createServer(async (req, res) => {
    const file = path.join(
      SITE,
      path.normalize(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'),
    );
    try {
      const body = override[path.relative(SITE, file)] ?? (await readFile(file));
      res.setHeader('content-type', TYPES[path.extname(file)] ?? 'application/octet-stream').end(body);
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise((r) => server.listen(0, r));
  base = `http://localhost:${server.address().port}/`;
  browser = await puppeteer.launch({
    executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome',
    args: ['--no-sandbox'],
  });
});
after(async () => {
  await browser?.close();
  server?.close();
});

async function open(hash = 'today', width = 1200) {
  const context = await browser.createBrowserContext();
  const page = await context.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  await page.setViewport({ width, height: 850 });
  await page.goto(`${base}#${hash}`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#app h1');
  await page.waitForFunction(() => saveState !== 'wait');
  return page;
}
const text = (page, selector) => page.$eval(selector, (e) => e.innerText);

for (const width of [1200, 390])
  test(`every page loads without sideways scroll at ${width}px`, async () => {
    const page = await open('today', width);
    for (const view of VIEWS) {
      await page.evaluate((v) => (location.hash = v), view);
      await page.waitForFunction(
        (v) => document.querySelector('nav [aria-current]')?.hash === '#' + v,
        {},
        view,
      );
      assert.ok((await text(page, 'h1')).length > 5, view);
      assert.ok(
        (await page.evaluate(() => document.documentElement.scrollWidth)) <= width,
        `${view} is too wide`,
      );
    }
    assert.deepEqual(page.errors, []);
  });

test('collected headlines show on the front page and unsafe ones do not run', async () => {
  const time = '2026-12-25T20:00+05:30';
  override['headlines.json'] = JSON.stringify({
    updated: time,
    items: [
      {
        title: 'Nifty <img src=x onerror=alert(1)> rises',
        url: 'https://example.com/a',
        source: 'Mint',
        time,
      },
      { title: 'Bad link', url: 'javascript:alert(1)', source: 'Mint', time },
    ],
  });
  try {
    const page = await open();
    await page.waitForSelector('.heads a');
    assert.match(await text(page, '#heads'), /Nifty <img src=x onerror=alert\(1\)> rises/);
    assert.equal(await page.$$eval('.heads a, .heads img', (x) => x.length), 1);
    assert.deepEqual(page.errors, []);
  } finally {
    delete override['headlines.json'];
  }
});

test('chart bars stay inside their column on any day', async () => {
  for (const view of ['today', 'sectors']) {
    const page = await open(view);
    const outside = await page.evaluate(
      () =>
        [...document.querySelectorAll('.bar i')].filter((bar) => {
          const a = bar.getBoundingClientRect();
          const b = bar.parentElement.getBoundingClientRect();
          return a.left < b.left - 1 || a.right > b.right + 1;
        }).length,
    );
    assert.equal(outside, 0, view);
  }
});

test('a prepared company profile shows numbers and competitors', async () => {
  const page = await open('company');
  await page.type('#coq', 'TCS');
  await page.keyboard.press('Enter');
  await page.waitForSelector('.cohead');
  assert.match(await text(page, '.cohead h2'), /Tata Consultancy/);
  assert.match(await text(page, '#coC'), /Infosys/);
  assert.deepEqual(page.errors, []);
});

test('an unknown company gives a helpful answer', async () => {
  const page = await open('company');
  await page.type('#coq', '<b>Nope</b>');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() =>
    document.querySelector('#coA')?.innerText.includes('nothing about this company'),
  );
  assert.equal(await page.$('#coA h2 b'), null);
});

test('a note on a deal survives a reload', async () => {
  const page = await open('deals');
  await page.evaluate(() => {
    const d = document.querySelector('details.deal');
    d.open = true;
    d.querySelector('textarea').value = 'My view';
    d.querySelector('textarea').dispatchEvent(new Event('input', { bubbles: true }));
    d.querySelector('form').requestSubmit();
  });
  await page.waitForFunction(() => Object.keys(localStorage).some((k) => k.startsWith('marketatlas:note_')));
  await page.reload();
  await page.waitForSelector('details.deal textarea');
  await page.waitForFunction(() => document.querySelector('details.deal textarea').value === 'My view');
});

test('a quiz answer moves the card to a later day', async () => {
  const page = await open('recall');
  await page.click('#show');
  await page.click('[data-grade="1"]');
  await page.waitForFunction(() => Object.keys(localStorage).some((k) => k.startsWith('marketatlas:card_')));
  const due = await page.evaluate(
    () => JSON.parse(localStorage.getItem(Object.keys(localStorage).find((k) => k.includes('card_')))).due,
  );
  assert.ok(due > new Date().toISOString().slice(0, 10));
});

test('the deal calculators give the expected answers', async () => {
  const page = await open('signals');
  assert.match(await text(page, '#o-arb'), /95% chance/);
  assert.match(await text(page, '#o-dil'), /Holders keep 91\.1%/);
});

test('the site opens without a connection after the first visit', async () => {
  const page = await open('today');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForFunction(() => navigator.serviceWorker.controller);
  const client = await page.createCDPSession();
  const worker = await page.browserContext().waitForTarget((t) => t.type() === 'service_worker');
  const offline = { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 };
  for (const c of [client, await worker.createCDPSession()]) {
    await c.send('Network.enable');
    await c.send('Network.emulateNetworkConditions', offline);
  }
  await assert.rejects(page.evaluate(() => fetch('js/not-saved.js')));
  await page.goto(`${base}#company`);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#app h1');
  assert.match(await text(page, 'h1'), /company/);
});

test('the site can be installed as an app', async () => {
  const page = await open('today');
  const client = await page.createCDPSession();
  const { errors, url } = await client.send('Page.getAppManifest');
  assert.match(url, /manifest\.webmanifest$/);
  assert.deepEqual(errors, []);
  const { installabilityErrors } = await client.send('Page.getInstallabilityErrors');
  const known = ['in-incognito']; // each test uses a private window
  assert.deepEqual(
    installabilityErrors.map((e) => e.errorId).filter((e) => !known.includes(e)),
    [],
  );
});

test('older news loads when a month is chosen', async () => {
  const data = JSON.parse(await readFile(path.join(SITE, 'data.json'), 'utf8'));
  const old = { ...data.news[0], id: 'old-story', date: '2025-01-15', title: 'A story from last year' };
  override = {
    'data.json': JSON.stringify({ ...data, archive: { '2025-01': 1 } }),
    'archive/2025-01.json': JSON.stringify([old]),
  };
  try {
    const page = await open('news');
    assert.doesNotMatch(await text(page, '#news'), /A story from last year/);
    await page.select('#nmonth', '2025-01');
    await page.waitForSelector('[data-keep="old-story"]');
    assert.equal((await page.$$('#news article')).length, 1);
    await page.click('[data-keep="old-story"]');
    await page.waitForFunction(() => localStorage.getItem('marketatlas:keep_old-story'));
    await page.select('#nmonth', 'all');
    await page.waitForFunction(() => document.querySelectorAll('#news article').length > 1);
    assert.deepEqual(page.errors, []);
  } finally {
    override = {};
  }
});
