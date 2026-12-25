// Company search: suggestions while typing, short names, spelling mistakes, and a clear answer when a
// company is not listed in India. The list comes from listed.json, built by scripts/build_listed.py.
let index = null, // one entry for each company, once listed.json has loaded
  listing = null, // the request for it
  asOf = '';
const typed = {}; // short names as people write them, such as l&t
let picks = [], // suggestions on screen
  at = -1; // the highlighted one
const plain = (s) =>
  String(s)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f’'.]/g, '')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
const tight = (s) => s.replace(/ /g, '');
// "MRF Ltd share price" is a search for MRF.
const clean = (q) =>
  plain(q).replace(/( (ltd|limited|pvt|private|shares?|stock|price|india ltd))+$/, '') || plain(q);
function buildIndex(d) {
  asOf = d.asOf;
  const all = [],
    byTicker = {};
  const add = (e, also = []) => {
    e.names = [e.name, ...also].map(plain);
    e.key = tight(plain(e.ticker || ''));
    all.push(e);
    return e;
  };
  for (const [kind, exchange] of [
    ['nse', 'NSE'],
    ['sme', 'NSE SME'],
  ])
    for (const line of d[kind]) {
      const [ticker, name, i, large] = line.split('|');
      byTicker[ticker] = add({
        name,
        ticker,
        exchange,
        page: ticker,
        industry: d.industries[i] || '',
        rank: large ? 9 : i ? 5 : kind === 'sme' ? -2 : 0,
      });
    }
  for (const line of d.bse) {
    const [code, name, ticker] = line.split('|');
    byTicker[code] = add({ name, ticker, exchange: 'BSE', page: code, industry: '', rank: -3 });
  }
  for (const [name, ticker] of Object.entries(d.alias)) {
    (byTicker[ticker].alias ??= []).push(plain(name));
    typed[plain(name)] = name;
  }
  for (const o of d.other)
    add({ ...o, exchange: '', see: arr(o.see).map((t) => byTicker[t]), rank: -1 }, o.also);
  for (const p of profiles) if (byTicker[p.a.ticker]) byTicker[p.a.ticker].rank += 6;
  return (index = all);
}
const loadListed = () =>
  (listing ??= fetch('listed.json')
    .then((r) => (r.ok ? r.json() : Promise.reject()))
    .then(buildIndex)
    .catch(() => (listing = null)));
// Edits needed to turn a into b, counting two swapped letters as one. Stops early above max.
function edits(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let before = [],
    last = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(last[j] + 1, row[j - 1] + 1, last[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1])
        row[j] = Math.min(row[j], before[j - 2] + 1);
    }
    if (Math.min(...row) > max) return max + 1;
    before = last;
    last = row;
  }
  return last[b.length];
}
const EXACT = 100,
  CLOSE = 55; // at or above this the name really matches; below it is a guess
function score(e, q) {
  const t = tight(q);
  if (e.alias?.includes(q)) return EXACT + 4;
  if (e.key === t || e.names.some((n) => n === q || tight(n) === t)) return EXACT;
  if (e.names.some((n) => n.startsWith(q) || tight(n).startsWith(t))) return 80;
  if (t.length > 1 && e.alias?.some((n) => n.startsWith(q))) return 76;
  if (e.key.startsWith(t)) return 70;
  const words = q.split(' ').filter((w) => w !== 'and');
  if (words.some((w) => w.length > 2) && e.names.some((n) => words.every((w) => (' ' + n).includes(' ' + w))))
    return 60;
  // "MRF tyres" or "Infosys Technologies": the full name or ticker with extra words after it.
  const more = (n) => n.length > 2 && q.startsWith(n + ' ');
  if (e.names.some(more) || more(e.key)) return CLOSE + 1;
  return e.alias?.some(more) || (t.length > 3 && e.names.some((n) => tight(n).includes(t))) ? 40 : 0;
}
function guess(e, q) {
  const t = tight(q),
    max = t.length < 3 ? 0 : t.length < 7 ? 1 : t.length < 11 ? 2 : 3;
  if (!max) return 0;
  // A slip in the whole name is a better sign than one in part of it.
  let whole = max + 1,
    part = max + 1;
  const near = (s, best) => (s.length > 2 ? Math.min(best, edits(t, s, max)) : best);
  whole = near(e.key, whole);
  for (const n of [...e.names, ...(e.alias || [])]) {
    const s = tight(n);
    whole = near(s, whole);
    if (t.length > 3) {
      part = near(s.slice(0, t.length), part);
      for (const w of n.split(' ')) if (w.length > 3) part = near(w, part);
    }
  }
  const s = Math.max(whole > max ? 0 : 46 - whole * 8, part > max ? 0 : 34 - part * 8);
  return s && s + (e.names[0][0] === t[0] ? 3 : 0);
}
// The best matches for a search, strongest first. Spelling guesses are added only when little else fits.
function findCos(text, limit = 7) {
  const q = clean(text);
  if (!index || !q) return [];
  const rank = (f, list) =>
    list
      .map((e) => ({ e, s: f(e, q) }))
      .filter((x) => x.s)
      .map((x) => ({ ...x, r: x.s + x.e.rank - x.e.name.length / 50 }))
      .sort((a, b) => b.r - a.r);
  const hits = rank(score, index);
  if (!hits.some((x) => x.s >= EXACT) && hits.filter((x) => x.s >= CLOSE).length < 3) {
    const seen = new Set(hits.map((x) => x.e));
    hits.push(
      ...rank(
        guess,
        index.filter((e) => !seen.has(e)),
      ),
    );
  }
  return hits.sort((a, b) => b.r - a.r).slice(0, limit);
}
// What a typed name means: one company, a few to choose from, or nothing on the lists.
function resolveCo(text) {
  const hits = findCos(text, 8),
    exact = hits.filter((x) => x.s >= EXACT),
    close = hits.filter((x) => x.s >= CLOSE);
  if (exact.length) return { e: exact[0].e };
  if (close.length === 1) return { e: close[0].e };
  return { close: close.map((x) => x.e), maybe: hits.map((x) => x.e) };
}
const profileOf = (e) => e.exchange && profiles.find((p) => p.a.ticker === e.ticker);
const tagOf = (e) => e.status || (!LIVE && profileOf(e) ? 'Full profile' : '');
const lineOf = (e) =>
  [e.exchange ? `${e.exchange}: ${e.ticker}` : e.ticker, e.industry].filter(Boolean).join(', ');
const pickBtn = (e) =>
  `<button class="q" data-co="${esc(e.name)}" data-page="${esc(e.page || '')}">${esc(e.name)}</button>`;
const lists = () =>
  `the NSE and BSE lists of ${date(asOf, { day: 'numeric', month: 'long', year: 'numeric' })}`;

const findForm = () =>
  `<form class="find" data-find><label for="coq">Company name or ticker</label><div class="combo"><input id="coq" type="search" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="colist" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" required maxlength="80" placeholder="Try MRF, Tata Motors or Zomato" value="${esc(st.coq)}"><div id="cobox" hidden><p id="conote" class="s" role="status"></p><ul id="colist" role="listbox" aria-label="Companies"></ul></div></div><button>Get a glimpse</button></form>`;
function closeList() {
  picks = [];
  at = -1;
  const input = document.getElementById('coq');
  if (!input) return;
  document.getElementById('cobox').hidden = true;
  document.getElementById('colist').innerHTML = document.getElementById('conote').textContent = '';
  input.setAttribute('aria-expanded', 'false');
  input.removeAttribute('aria-activedescendant');
}
const option = (e, i, q) => {
  const short = !e.names.some((n) => n.startsWith(q)) && e.alias?.find((n) => n.startsWith(q));
  return `<li id="co-${i}" role="option" aria-selected="false" data-pick="${i}"><span><b>${esc(e.name)}</b>${short ? ` <span class="s">${esc(typed[short])}</span>` : ''}<small>${esc(lineOf(e))}</small></span>${tagOf(e) ? `<em${e.status ? ' class="off"' : ''}>${esc(tagOf(e))}</em>` : ''}</li>`;
};
async function suggest() {
  await loadListed();
  const input = document.getElementById('coq');
  if (!input || document.activeElement !== input) return;
  closeList();
  const text = input.value.trim(),
    q = clean(text),
    hits = findCos(text);
  if (!index || !q) return;
  const none = q.length > 1 && !hits.some((x) => x.s >= CLOSE);
  if (!none && !hits.length) return;
  picks = hits.map((x) => x.e);
  document.getElementById('cobox').hidden = false;
  if (none)
    document.getElementById('conote').textContent =
      `No company called “${text}” is on ${lists()}.${hits.length ? ' Did you mean one of these?' : ' It may be private or listed in another country.'}`;
  document.getElementById('colist').innerHTML = picks.map((e, i) => option(e, i, q)).join('');
  input.setAttribute('aria-expanded', String(!!hits.length));
}
function moveTo(i) {
  at = i;
  const input = document.getElementById('coq');
  document.querySelectorAll('#colist li').forEach((li, n) => li.setAttribute('aria-selected', n === i));
  if (i < 0) return input.removeAttribute('aria-activedescendant');
  input.setAttribute('aria-activedescendant', 'co-' + i);
  document.getElementById('co-' + i).scrollIntoView({ block: 'nearest' });
}
function pickCo(e) {
  closeList();
  document.getElementById('coq')?.blur(); // closes the keyboard on a phone
  lookup(e.name, false, e);
}
app.addEventListener('focusin', (e) => {
  if (e.target.id === 'coq') suggest();
});
app.addEventListener('focusout', (e) => {
  if (e.target.id === 'coq') closeList();
});
app.addEventListener('mousedown', (e) => {
  if (e.target.closest('#cobox')) e.preventDefault(); // keeps the list open until the click
});
app.addEventListener('click', (e) => {
  const li = e.target.closest('[data-pick]');
  if (li) pickCo(picks[li.dataset.pick]);
});
app.addEventListener('keydown', (e) => {
  if (e.target.id !== 'coq' || e.isComposing) return;
  if (e.key === 'Escape' && !document.getElementById('cobox').hidden) {
    e.preventDefault(); // the first press closes the list, the next one clears the box
    closeList();
  } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    if (!picks.length) return suggest();
    const n = picks.length + 1; // one more stop for the box itself
    moveTo(((at + 1 + (e.key === 'ArrowDown' ? 1 : -1) + n) % n) - 1);
  } else if (e.key === 'Enter' && at >= 0) {
    e.preventDefault();
    pickCo(picks[at]);
  }
});

// News sections on this site that fit each industry on the exchange list.
const INDUSTRY_NEWS = {
  'Automobile and Auto Components': ['Auto'],
  'Capital Goods': ['Defence', 'Infrastructure'],
  Construction: ['Infrastructure'],
  'Construction Materials': ['Infrastructure'],
  'Fast Moving Consumer Goods': ['FMCG'],
  'Financial Services': ['Banks'],
  Healthcare: ['Pharma'],
  'Information Technology': ['IT'],
  'Media Entertainment & Publication': ['Media'],
  'Metals & Mining': ['Metals'],
  'Oil Gas & Consumable Fuels': ['Energy'],
  Power: ['Energy'],
  Realty: ['Real estate'],
  Telecommunication: ['Telecom'],
};
// The page for a company that has no prepared profile, or that is not listed in India.
function localCo(c) {
  const e = c.e,
    l = c.q.toLowerCase(),
    chips = (label, list) =>
      list.length ? `<p class="chips"><span class="s">${label}</span>${list.map(pickBtn).join('')}</p>` : '';
  if (!e && c.close?.length)
    return `<section><h2>Which company do you mean?</h2><p style="margin-top:10px">More than one listed company matches “${esc(c.q)}”.</p>${chips('Choose one', c.close)}</section>`;
  if (!e)
    return `<section><h2>${esc(c.q)}</h2><p class="so" style="margin-top:12px">${
      index
        ? `<strong>No listed company found.</strong> Nothing on ${lists()} matches this name. It may be private, listed in another country or known by a different name.`
        : 'The list of companies did not load. Check your connection and search again.'
    }</p>${chips('Did you mean', arr(c.maybe))}${LIVE && index ? '<p class="chips"><button class="q" data-any>Search the web for it anyway</button></p>' : ''}</section>`;
  const rep = D.reports.filter((r) =>
    [plain(r.company), tight(plain(r.company))].some(
      (n) => n === e.key || e.names.includes(n) || e.alias?.includes(n),
    ),
  );
  if (e.status)
    return `<section><h2>${esc(e.name)}</h2><p class="so" style="margin-top:12px"><strong>${esc(e.status)}.</strong> ${
      e.status === 'Not listed'
        ? `${esc(e.name)} is not on ${lists()}, so it has no share price and publishes fewer numbers.`
        : e.ticker
          ? `Its shares trade there as ${esc(e.ticker)}, not on an Indian exchange.`
          : ''
    } ${esc(e.about || '')}</p>${chips(e.ticker ? 'Listed in India' : 'Listed companies to look at', e.see)}${rep.map((r) => repCard(r)).join('')}</section>`;
  const peers = e.industry
      ? index
          .filter((x) => x !== e && x.industry === e.industry)
          .sort((a, b) => b.rank - a.rank)
          .slice(0, 8)
      : [],
    url = 'https://www.screener.in/company/' + encodeURIComponent(e.page) + '/';
  return `<section><h2>${esc(e.name)}</h2><p class="s" style="margin-top:6px">${esc(lineOf(e))}</p><p style="margin-top:12px">Listed on the ${e.exchange === 'BSE' ? 'BSE' : e.exchange === 'NSE' ? 'NSE' : 'NSE’s exchange for smaller companies'}. This site does not have a full profile of it yet. Here is where to find its numbers, and anything the site already has on it.</p><p class="chips"><a href="${esc(url)}" target="_blank" rel="noopener">Price, results and ratios on Screener</a></p>${chips('Others in this industry', peers)}${rep.map((r) => repCard(r)).join('')}</section>`;
}
const localNews = (c) => (c.e?.industry ? sectorNews(INDUSTRY_NEWS[c.e.industry] || []) : '');
