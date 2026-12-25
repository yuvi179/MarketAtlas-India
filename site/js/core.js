// Shared state, formatting helpers and saved items.
// The site runs in two places. Inside claude.ai (LIVE) it can search the web and save to the
// viewer's account. Anywhere else, such as GitHub Pages, it uses prepared data and browser storage.
const LIVE = typeof window.claude?.use === 'function';
// The private copy uses neither of these.
const FORM = '', // address of the Google Form for feedback; the feedback links stay hidden while it is empty
  COUNTER = 'yuvrajverma'; // GoatCounter code: the "name" in name.goatcounter.com
const app = document.getElementById('app'),
  VIEWS = ['today', 'company', 'news', 'signals', 'deals', 'sectors', 'reports', 'recall', 'about'];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
const link = (s) => (s && /^https:\/\//.test(s[1]) ? `<a href="${esc(s[1])}">${esc(s[0])}</a>` : '');
const date = (d, o) =>
  new Date(d + 'T12:00').toLocaleDateString(
    'en-GB',
    o || { day: 'numeric', month: 'short', year: 'numeric' },
  );
const clock = (t) =>
  new Date(t).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
const today = () => {
  const d = new Date();
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-');
};
const plus = (n) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-');
};
const pct = (n, d = 1) => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n).toFixed(d) + '%';
const GAPS = [1, 3, 7, 14, 30];
let D,
  store = null,
  saveState = 'wait',
  saved = {},
  st = {
    drafts: {},
    find: '',
    region: '',
    sector: '',
    status: '',
    sort: 'date',
    coq: '',
    askq: '',
    paste: '',
    k: {},
    co: '',
    nfind: '',
    nregion: '',
    nmonth: '',
    nsector: '',
    mine: false,
    open: [],
    shown: false,
    skip: [],
  };
const cards = () => [
  ...D.cards,
  ...D.deals.map((d) => ({ id: 'd-' + d.id, tag: 'Deals', q: d.q, a: d.a })),
  ...D.sectors.map((s) => ({ id: 's-' + s.id, tag: 'Sectors', q: s.q, a: s.a })),
  ...arr(D.signals).map((s) => ({ id: 'g-' + s.id, tag: 'Signals', q: s.q, a: s.a })),
  ...D.reports.map((s) => ({ id: 'r-' + s.id, tag: 'Annual reports', q: s.q, a: s.a })),
  ...Object.entries(saved)
    .filter(([k]) => k.startsWith('keep_'))
    .map(([k, v]) => ({ id: 'n-' + k.slice(5), tag: v.tag || 'News you kept', q: v.q, a: v.a })),
];
const due = () =>
  cards()
    .filter((c) => !((saved['card_' + c.id] || {}).due > today()))
    .sort((a, b) => st.skip.indexOf(a.id) - st.skip.indexOf(b.id));
const saveMsg = () =>
  ({
    wait: 'Connecting to your saved notes…',
    off: LIVE
      ? 'Saving is not available here. Open the page on claude.ai while signed in.'
      : 'Your browser is blocking storage, so nothing can be saved here.',
    on: '',
  })[saveState];
const keepBtn = (x) =>
  `<button class="q" data-keep="${esc(x.id)}" aria-pressed="${!!saved['keep_' + x.id]}"${saveState === 'on' ? '' : ' disabled'}>${saved['keep_' + x.id] ? 'In your recall cards' : 'Add to recall'}</button>`;
const story = (x) =>
  `<article><p class="s">${date(x.date)}, ${esc(x.sector)}${x.region === 'Global' ? ', global' : ''}</p><h3>${esc(x.title)}</h3><p>${esc(x.text)}</p><p class="so">${esc(x.so)}</p><p class="s foot"><span>${link(x.source)}</span>${keepBtn(x)}</p></article>`;
async function put(key, val) {
  const ref = store.doc(key);
  await ref.set(val);
  saved[key] = val;
}
function bars(list, min, max) {
  const z = (-min / (max - min)) * 100;
  return (v) =>
    `<span class="bar" style="--z:${z}%"><i class="${v < 0 ? 'n' : ''}" style="left:${v < 0 ? z + (v / (max - min)) * 100 : z}%;width:${(Math.abs(v) / (max - min)) * 100}%"></i></span>`;
}
