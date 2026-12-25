// Routing, events, saved items and start-up.
function draw() {
  const v = view();
  app.innerHTML = V[v]() + ask();
  if (v === 'deals') list();
  if (v === 'news') newsList();
  if (v === 'company') fillCo();
  if (v === 'about' && !index)
    loadListed().then((all) => {
      const box = document.getElementById('nlisted');
      if (box && all) box.textContent = all.filter((e) => e.exchange).length.toLocaleString('en-IN');
    });
  if (v === 'signals') {
    sigList();
    fillRun();
    calc();
  }
  document
    .querySelectorAll('nav a')
    .forEach((a) =>
      a.hash === '#' + v ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'),
    );
}
// Counts a page view with GoatCounter, which sets no cookies and stores no personal data. Opening the
// site once with ?count=off keeps that browser out of the figures, so the owner's visits do not count.
const COUNTED = { host: 'yuvi179.github.io', off: 'marketatlas-count-off' };
function countView() {
  if (LIVE || !COUNTER || location.hostname !== COUNTED.host) return;
  try {
    if (new URLSearchParams(location.search).get('count') === 'off') localStorage.setItem(COUNTED.off, '1');
    if (localStorage.getItem(COUNTED.off)) return;
  } catch {}
  new Image().src =
    `https://${COUNTER}.goatcounter.com/count?` +
    new URLSearchParams({
      p: '/' + view(),
      t: document.title,
      r: document.referrer,
      q: location.search,
      s: screen.width,
      b: navigator.webdriver ? 153 : 0,
      rnd: Math.random().toString(36).slice(2),
    });
}
addEventListener('hashchange', () => {
  if (D) {
    countView();
    draw();
    scrollTo(0, 0);
  }
});
app.addEventListener('input', (e) => {
  const t = e.target;
  if (t.id.startsWith('n-')) st.drafts[t.id.slice(2)] = t.value;
  else if (/^[cw]-/.test(t.id)) st.drafts[t.id] = t.value;
  else if (t.id.startsWith('k-')) {
    st.k[t.id.slice(2)] = t.value;
    calc();
  } else if (t.id === 'coq') {
    st.coq = t.value;
    suggest();
  } else if (t.id in st) {
    st[t.id] = t.value;
    list();
    newsList();
  }
});
app.addEventListener(
  'toggle',
  (e) => {
    const id = e.target.dataset?.id;
    if (id) st.open = e.target.open ? [...new Set([...st.open, id])] : st.open.filter((x) => x !== id);
  },
  true,
);
app.addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = e.target;
  if ('find' in f.dataset) return lookup(f.querySelector('input').value);
  if ('askform' in f.dataset) return askCo(f.querySelector('input').value);
  if ('paste' in f.dataset) return readSig(f.querySelector('textarea').value);
  if (f.dataset.call) {
    const id = f.dataset.call,
      b = f.querySelector('button'),
      m = f.querySelector('[role=status]'),
      dir = f.querySelector('select').value,
      text = f.querySelector('textarea').value;
    b.disabled = true;
    m.textContent = 'Saving…';
    try {
      await put('call_' + id, { dir, why: text, at: new Date().toISOString() });
      delete st.drafts['c-' + id];
      if ((st.drafts['w-' + id] ?? text) === text) delete st.drafts['w-' + id];
      m.textContent = 'Saved today';
    } catch {
      m.textContent = 'That did not save. Try again.';
    }
    b.disabled = false;
    return;
  }
  const id = f.dataset.note,
    b = f.querySelector('button'),
    m = f.querySelector('[role=status]'),
    text = f.querySelector('textarea').value;
  b.disabled = true;
  m.textContent = 'Saving…';
  try {
    await put('note_' + id, { text, at: new Date().toISOString() });
    if (st.drafts[id] === text) delete st.drafts[id];
    m.textContent = 'Saved';
  } catch {
    m.textContent = 'That did not save. Try again.';
  }
  b.disabled = false;
});
app.addEventListener('click', async (e) => {
  const t = e.target;
  if (t.dataset.deal) {
    st = { ...st, find: '', region: '', sector: '', status: '', mine: false, open: [t.dataset.deal] };
    const id = t.dataset.deal;
    setTimeout(() => document.querySelector(`[data-id="${CSS.escape(id)}"]`)?.scrollIntoView(), 80);
  }
  if (t.dataset.co)
    lookup(t.dataset.co, false, t.dataset.page && index?.find((x) => x.page === t.dataset.page));
  if ('any' in t.dataset && cur) {
    liveCo(cur.q);
    draw();
  }
  if (t.dataset.open) {
    const c = savedCos().find((x) => x.key === t.dataset.open);
    if (c) {
      openCo(c);
      draw();
    }
  }
  if ('sigstop' in t.dataset) sigRun?.ctl?.abort();
  if (t.dataset.unsig) {
    const k = t.dataset.unsig;
    t.disabled = true;
    try {
      if (store) await store.doc(k).delete();
      delete saved[k];
      sigList();
    } catch {
      t.disabled = false;
      t.textContent = 'Not removed. Try again.';
    }
  }
  if (t.dataset.sigopen) {
    st.open = [...st.open, 'sg-' + t.dataset.sigopen];
    const id = t.dataset.sigopen;
    setTimeout(() => document.querySelector(`[data-id="sg-${CSS.escape(id)}"]`)?.scrollIntoView(), 80);
  }
  if ('stop' in t.dataset) cur?.ctl.abort();
  if (t.dataset.retry && cur) {
    if (cur.ctl.signal.aborted) cur.ctl = new AbortController();
    part(cur, t.dataset.retry);
  }
  if ('fresh' in t.dataset && cur) lookup(cur.a?.name || cur.q, true);
  if ('drop' in t.dataset && cur) {
    const k = 'co_' + cur.key;
    t.disabled = true;
    try {
      await store.doc(k).delete();
      delete saved[k];
      cur = null;
      st.co = '';
      draw();
    } catch {
      t.disabled = false;
      t.textContent = 'Not removed. Try again.';
    }
  }
  if (t.dataset.ask) askCo(t.dataset.ask);
  if ('cocards' in t.dataset && cur) {
    const c = cur,
      cs = arr(c.b.cards).slice(0, 3),
      on = !!saved['keep_co-' + c.key + '-0'];
    t.disabled = true;
    try {
      for (let i = 0; i < cs.length; i++) {
        const k = 'keep_co-' + c.key + '-' + i;
        if (on) {
          await store.doc(k).delete();
          delete saved[k];
        } else await put(k, { q: String(cs[i].q), a: String(cs[i].a), tag: String(c.a.short || c.a.name) });
      }
      t.textContent = on ? `Add ${cs.length} to recall` : 'In your recall cards';
      t.setAttribute('aria-pressed', !on);
    } catch {
      t.textContent = 'Not saved. Try again.';
    }
    t.disabled = false;
  }
  if (t.dataset.keep) {
    const id = t.dataset.keep,
      k = 'keep_' + id,
      n = allNews().find((x) => x.id === id);
    t.disabled = true;
    try {
      if (saved[k]) {
        await store.doc(k).delete();
        delete saved[k];
      } else await put(k, { q: 'What happened, and why does it matter? ' + n.title, a: n.text + ' ' + n.so });
      t.textContent = saved[k] ? 'In your recall cards' : 'Add to recall';
      t.setAttribute('aria-pressed', !!saved[k]);
    } catch {
      t.textContent = 'Not saved. Try again.';
    }
    t.disabled = false;
  }
  if (t.id === 'mine') {
    st.mine = !st.mine;
    draw();
  }
  if (t.id === 'show') {
    st.shown = true;
    draw();
    app.querySelector('[data-grade]')?.focus();
  }
  if (t.dataset.grade) {
    const c = due()[0],
      k = 'card_' + c.id,
      box = (saved[k] || {}).box ?? -1,
      ok = t.dataset.grade === '1',
      nb = ok ? Math.min(box + 1, 4) : -1;
    app.querySelectorAll('[data-grade]').forEach((b) => (b.disabled = true));
    try {
      await put(k, { box: nb, due: ok ? plus(GAPS[nb]) : today() });
      st.skip = st.skip.filter((x) => x !== c.id);
      if (!ok) st.skip.push(c.id);
      st.shown = false;
      draw();
      app.querySelector('#show')?.focus();
    } catch {
      draw();
      document.getElementById('msg').textContent = 'That did not save. Try again.';
    }
  }
});
// Browser storage with the same methods as the claude.ai collection.
function browserStore() {
  const P = 'marketatlas:';
  localStorage.setItem(P + 'test', '1');
  localStorage.removeItem(P + 'test');
  for (const k of Object.keys(localStorage))
    if (k.startsWith(P))
      try {
        saved[k.slice(P.length)] = JSON.parse(localStorage.getItem(k));
      } catch {}
  return {
    doc: (k) => ({
      set: async (v) => localStorage.setItem(P + k, JSON.stringify(v)),
      delete: async () => localStorage.removeItem(P + k),
    }),
  };
}
async function connect() {
  if (!LIVE) {
    try {
      store = browserStore();
      saveState = 'on';
    } catch {
      saveState = 'off';
    }
    return refresh();
  }
  const slow = setTimeout(() => {
    if (saveState === 'wait') {
      saveState = 'off';
      refresh();
    }
  }, 10000);
  try {
    const [db, user] = await Promise.all([window.claude?.use('db'), window.claude?.use('user')]);
    const id = await user?.id();
    if (!db || !id) throw 0;
    const col = db.collection('data/users/' + id),
      snap = await col.get();
    if (snap.metadata?.fromCache) throw 0;
    snap.docs.forEach((d) => (saved[d.id] = d.data()));
    store = col;
    saveState = 'on';
  } catch {
    saveState = 'off';
  }
  clearTimeout(slow);
  refresh();
}
function refresh() {
  if (!D) return;
  const v = view(),
    a = document.activeElement,
    id = a?.id,
    p = a?.selectionStart;
  if (v === 'deals') list();
  else if (v === 'news') newsList();
  else if (v === 'signals') sigList();
  else if (v === 'company') {
    if (!cur && st.co) {
      const c = savedCos().find((x) => x.key === st.co);
      if (c) openCo(c);
    }
    fillCo();
  } else if (v === 'recall' || v === 'today') draw();
  if (id) {
    const n = document.getElementById(id);
    if (n && n !== a) {
      n.focus();
      try {
        n.setSelectionRange(p, p);
      } catch {}
    }
  }
}
async function loadHeads() {
  if (LIVE) return;
  try {
    const r = await fetch('headlines.json');
    if (!r.ok) return;
    heads = await r.json();
    const box = document.getElementById('heads');
    if (box) box.innerHTML = latest();
  } catch {}
}
// An app or tab left open gets the new edition and headlines when the reader returns to it.
let loaded = 0;
document.addEventListener('visibilitychange', async () => {
  if (document.hidden || !D || Date.now() - loaded < 18e5) return;
  loaded = Date.now();
  loadHeads();
  try {
    const next = await (await fetch('data.json')).json();
    if (next.updated === D.updated) return;
    D = next;
    older = {};
    if (['about', 'sectors', 'reports'].includes(view())) draw();
    else refresh();
  } catch {}
});
async function start(h) {
  if (h && h.st) st = { ...st, ...h.st };
  window.claude?.hot?.snapshot?.(() => ({ st }));
  try {
    const r = await fetch('data.json');
    if (!r.ok) throw 0;
    D = await r.json();
    if (!LIVE)
      profiles = await fetch('companies.json')
        .then((x) => (x.ok ? x.json() : []))
        .catch(() => []);
    loaded = Date.now();
    draw();
    countView();
    connect();
    loadHeads();
  } catch {
    app.innerHTML =
      '<h1>The latest edition did not load</h1><p style="margin-top:12px">Reload the page to try again.</p>';
  }
}
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data);
if (!LIVE && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
