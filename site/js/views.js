let heads = null; // headlines.json, which GitHub collects through the day. The private copy has none.
const latest = () =>
  heads?.items?.length
    ? `<section><h2>Latest headlines</h2><p class="s" style="margin-top:8px">Straight from the publishers’ feeds, last collected ${clock(heads.updated)}. They are not checked here.</p><ul class="heads">${heads.items.map((h) => `<li>${link([h.title, h.url])}<span class="s">${esc(h.source)}, ${clock(h.time)}</span></li>`).join('')}</ul></section>`
    : '';
const ask = () =>
  LIVE || !FORM
    ? ''
    : `<div class="note ask-note"><p><strong>Was this useful?</strong> Two minutes of your view decides what gets fixed next. <a href="${esc(FORM)}" target="_blank" rel="noopener">Give feedback</a></p></div>`;
// One function per page. Each returns HTML built from data.json.
const V = {
  about() {
    // Every figure is counted from the site's own files, so it is current whenever the page opens.
    const n = (x, t, id = '') =>
        `<div><b${id && ` id="${id}"`}>${x.toLocaleString('en-IN')}</b><span class="s">${t}</span></div>`,
      older = Object.values(D.archive || {}).reduce((a, b) => a + b, 0),
      sites = new Set(
        JSON.stringify([D, profiles])
          .match(/https:\/\/[^/"]+/g)
          ?.map((u) => u.replace('//www.', '//')),
      ),
      row = (h, t, x) => `<li><strong><a href="#${h}">${t}</a></strong><br>${x}</li>`;
    return `<div class="hero"><div><h1>The Indian market, mapped in one place</h1><p style="margin-top:14px">Financial news is spread across papers, exchange filings, annual reports and deal sites. MarketAtlas India brings it together, explains why each item matters and links to where it came from. About 70 to 80% of it is Indian, and the rest covers the biggest stories elsewhere.</p></div><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" aria-hidden="true"><clipPath id="a"><circle cx="32" cy="32" r="30"/></clipPath><circle cx="32" cy="32" r="30" fill="#0b5d63"/><g clip-path="url(#a)" fill="none" stroke="#faf5e9" stroke-width="1.3" opacity=".4"><ellipse cx="32" cy="32" rx="14" ry="30"/><path d="M0 32h64M0 17h64M0 47h64"/></g><path d="M12 46 23 25l10 13 17-22" fill="none" stroke="#faf5e9" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="50" cy="16" r="5" fill="#faf5e9"/></svg></div>
<section><h2>The project in numbers</h2><div class="kpi co">${n(index?.filter((e) => e.exchange).length || '…', 'listed companies you can look up', 'nlisted')}${n(D.news.length + older, 'news stories')}${n(D.deals.length, 'deals tracked')}${n(arr(D.signals).length, 'announcements explained')}${n(D.reports.length, 'annual reports read')}${n(sites.size, 'websites linked as sources')}</div><p class="s">Counted from the site’s own files. Live since 24 December 2026.</p>${ask()}</section>
<section class="two"><div><h2>What you can do here</h2><ul class="pts">${row('company', 'Look up a company', 'See its numbers, news, annual report and competitors, listed or not.')}${row('signals', 'Read an announcement', 'See what it may mean for the share price or a deal, and test it with calculators.')}${row('deals', 'Follow deals', 'Each entry gives the price, the reasoning and the lesson.')}${row('sectors', 'Compare sectors', 'See what is moving each part of the Indian market.')}${row('reports', 'Learn from annual reports', 'Key figures and insights from large companies worldwide.')}${row('recall', 'Remember it', 'Flashcards bring facts back after 1, 3, 7, 14 and 30 days.')}</ul></div>
<div><h2>How it is made</h2><ol class="pts"><li>Every day at 7:10 AM India time, an automated AI research run searches public news, filings and reports.</li><li>It opens the source of each new item and checks the date and the figures.</li><li>Anything it cannot confirm is left out. Everything else is linked to its source.</li>${LIVE ? '' : '<li>Between updates, the latest headlines come straight from publishers’ feeds through the day. They are not checked here.</li>'}<li>Facts are kept apart from opinions. Words such as “may” mark a judgement.</li></ol><h2 style="margin-top:40px">What to keep in mind</h2><ul class="pts"><li>Prices are the last reported close, not live quotes.</li><li>${LIVE ? 'Company search and pasted articles use live web search, so you need to be signed in to Claude.' : 'Company profiles are prepared in advance and show the date they were compiled. Notes and quiz progress stay in your browser. To keep the site on your phone, choose “Add to Home screen” in the browser menu.'} Check a figure at its source before you quote it.</li><li>Some papers limit automated reading. Their stories appear here through other outlets that report them.</li><li>This is a learning project and is not investment advice.</li></ul></div></section>`;
  },
  signals() {
    return `<h1>What an announcement may signal</h1><p style="margin-top:12px">Each entry keeps the facts apart from the reading. Readings are judgements, so test them with the checks, save your own call and see how it turned out. This is for practice and is not investment advice.</p><div id="sigs" style="margin-top:26px"></div>
${LIVE ? `<section><h2>Read any announcement</h2><p style="margin-top:10px">Paste a story from any paper, a LinkedIn post or a company filing. Claude explains what it may mean and adds it to your list.</p><form data-paste style="display:grid;gap:10px;margin-top:14px;justify-items:start"><label for="paste" style="width:100%">Announcement or article text<textarea id="paste" maxlength="20000" style="min-height:130px">${esc(st.paste)}</textarea></label><button>Read the signal</button></form><div id="sigrun"></div></section>` : ''}
<section><h2>Gauge it with numbers</h2>${calcs()}</section>
<section><h2>Five questions for any announcement</h2><ol class="pts"><li><strong>How big is it?</strong> Compare it with the company’s market value, revenue or profit.</li><li><strong>Was it a surprise?</strong> If the price rose before the news, part of it is already counted.</li><li><strong>Who gets the cash?</strong> New shares fund the company. Existing shares pay the seller.</li><li><strong>What price was agreed?</strong> Informed buyers paying above the market say more than any quote.</li><li><strong>What must happen next?</strong> List the approvals, votes and dates, and who else may respond.</li></ol></section>
<section><h2>How common announcements are usually read</h2><p style="margin-top:10px">${esc(D.guide.evidence)} <span class="s">${link(D.guide.evidenceSource)}</span></p><div style="margin-top:18px">${D.guide.rows.map((g) => `<div class="guide"><h3>${esc(g[0])}</h3><p><span class="s">Share price</span>${esc(g[1])}</p><p><span class="s">Deal meaning</span>${esc(g[2])}</p><p><span class="s">Check</span>${esc(g[3])}</p></div>`).join('')}</div><p class="s" style="margin-top:12px">These are general patterns in summary, apart from the figures above. Indian open offer rules: ${link(D.guide.rules)}</p></section>`;
  },
  company() {
    return `<h1>${LIVE ? 'Get a glimpse of any listed company' : 'Get a glimpse of a company'}</h1><p style="margin-top:12px">${LIVE ? 'Type a name. Claude searches the web for its numbers, news and annual report, then finds its competitors, listed or not, and news from its industry.' : 'Start typing and pick a company. Those with a full profile show numbers, news, the annual report and competitors. The others show what this site has on them and where to find their numbers.'} Each item links to its source.</p>${findForm()}${LIVE ? '' : `<p class="chips"><span class="s">Full profiles</span>${profiles.map((p) => `<button class="q" data-co="${esc(p.a.short || p.a.name)}">${esc(p.a.short || p.a.name)}</button>`).join('')}</p>`}<div id="coR"></div><div id="coA" aria-live="polite"></div><div id="coB"></div><div id="coC"></div><div id="coB2"></div><div id="coL"></div><div id="coQ"></div><div id="coS"></div>`;
  },
  today() {
    const most = Math.max(
        1,
        ...D.chart.rows.map((m) => Math.abs(m[1])),
        ...D.world.map((w) => Math.abs(w[2])),
      ),
      b = bars(0, -most, most),
      old = Math.round((new Date(today()) - new Date((D.updated || D.edition).slice(0, 10))) / 864e5),
      row = (n, sub, v, src, tip) =>
        `<div class="row" title="${esc(n + ' ' + pct(v, 2) + (tip ? ', closed at ' + tip : ''))}"><span>${src ? `<a href="${esc(src[1])}">${esc(n)}</a>` : esc(n)}${sub ? `<small>${esc(sub)}</small>` : ''}</span>${b(v)}<span class="num">${pct(v, 2)}</span></div>`;
    return `<h1>${esc(D.headline)}</h1><p class="s" style="margin-top:12px">Market close, ${date(D.edition, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}${D.updated ? `. Updated ${clock(D.updated)}` : ''}${old > 1 ? `. The last daily update was ${old} days ago.` : ''}</p>${findForm()}
<div class="lead"><div><h3 style="margin-bottom:10px">${esc(D.chart.title)}</h3>${D.chart.rows.map((m) => row(m[0], '', m[1])).join('')}<p class="s" style="margin-top:12px">${esc(D.flows)} Sources: ${link(D.chart.source)}, ${link(D.flowsSource)}</p></div>
<dl>${D.figures.map((f) => `<div><dt>${esc(f.name)}</dt><dd class="v">${esc(f.value)}</dd><dd class="m">${esc(f.move)}${f.note ? '. ' + esc(f.note) : ''} · ${link(f.source)}</dd></div>`).join('')}</dl></div>
<section><h2>What to know today</h2><div class="stories">${D.top
      .map((id) => D.news.find((n) => n.id === id))
      .filter(Boolean)
      .map(story)
      .join(
        '',
      )}</div><p style="margin-top:24px"><a href="#news">See all ${D.news.length} stories</a></p></section><div id="heads">${latest()}</div>
<section><h2>Signals to weigh</h2><div class="sigrow">${[...arr(D.signals)]
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 4)
      .map((x) => `<p>${tilt(x.tilt)}<a href="#signals" data-sigopen="${esc(x.id)}">${esc(x.title)}</a></p>`)
      .join('')}</div></section>
<section class="two"><div><h2>Dates to watch</h2><ul class="cal">${
      D.calendar
        .filter((c) => c[0] >= today())
        .map(
          (c) =>
            `<li><time datetime="${esc(c[0])}">${date(c[0], { day: 'numeric', month: 'short' })}</time><div><strong>${esc(c[1])}</strong><p>${esc(c[2])} <span class="s">${link(c[3])}</span></p></div></li>`,
        )
        .join('') || '<li>No dates are listed after today.</li>'
    }</ul></div>
<div><h2 style="margin-bottom:16px">Markets around the world</h2>${D.world.map((m) => row(m[0], m[1], m[2], m[4], m[3])).join('')}<p class="s" style="margin-top:12px">${esc(D.worldNote)}</p></div></section>${ask()}`;
  },
  news() {
    const sel = (k, f, all) =>
      `<option value="">${all}</option>` +
      [...new Set(D.news.map((d) => d[f]))]
        .sort()
        .map((x) => `<option${st[k] === x ? ' selected' : ''}>${esc(x)}</option>`)
        .join('');
    return `<h1>News across Indian sectors</h1><p style="margin-top:12px">Company announcements, policy and the global stories that affect India. Add a story to recall and it joins your quiz. Older stories stay here, so pick a month to look back.</p><div class="tools"><label>Search<input id="nfind" type="search" placeholder="Company or topic" value="${esc(st.nfind)}"></label><label>Sector<select id="nsector">${sel('nsector', 'sector', 'All sectors')}</select></label><label>Region<select id="nregion">${sel('nregion', 'region', 'India and global')}</select></label><label>Period<select id="nmonth">${months()}</select></label></div><div class="stories" id="news"></div><section><h2>Read more at the source</h2><p class="chips">${arr(
      D.reading,
    )
      .map((x) => `<a href="${esc(x[1])}">${esc(x[0])}</a>`)
      .join('')}</p></section>`;
  },
  deals() {
    const opt = (k, all) =>
      `<option value="">${all}</option>` +
      [...new Set(D.deals.map((d) => d[k]))]
        .sort()
        .map((x) => `<option${st[k] === x ? ' selected' : ''}>${esc(x)}</option>`)
        .join('');
    return `<h1>Deals worth knowing</h1><p style="margin-top:12px">Open a deal for its terms, the logic behind it and one idea to learn. Then write your own view, since interviewers often ask for one.</p>
<div class="tools"><label>Search<input id="find" type="search" placeholder="Company, adviser or term" value="${esc(st.find)}"></label><label>Region<select id="region">${opt('region', 'All regions')}</select></label><label>Sector<select id="sector">${opt('sector', 'All sectors')}</select></label><label>Status<select id="status">${opt('status', 'Any status')}</select></label><label>Order<select id="sort"><option value="date">Latest news</option><option value="usd"${st.sort === 'usd' ? ' selected' : ''}>Largest</option></select></label><button class="q" id="mine" aria-pressed="${st.mine}">${st.mine ? 'Show all deals' : 'Only my notes'}</button></div><div id="list"></div>`;
  },
  sectors() {
    const L = [...D.sectors].sort((a, b) => b.year - a.year),
      b = bars(0, Math.min(0, ...L.map((s) => s.year)), Math.max(1, ...L.map((s) => s.year))),
      top = L[0],
      low = L[L.length - 1];
    return `<h1>${esc(top.name)} lead over one year, and ${esc(low.name)} trail</h1><p style="margin-top:12px">One-year move of each Nifty sector index. Open one to see what moves it, how bankers value it and its latest news.</p><div style="margin-top:24px">${L.map(
      (s) =>
        `<details class="sec"><summary><h3>${esc(s.name)}</h3>${b(s.year)}<span class="num">${pct(s.year)}</span></summary><div class="body"><div><p><strong>What moves it.</strong> ${esc(s.moves)}</p><p><strong>How it is valued.</strong> ${esc(s.value)}</p><p class="s">${esc(s.index)}: ${pct(s.day, 2)} on the day, ${pct(s.month)} in one month.</p></div><div>${D.news
          .filter((n) => s.tags.includes(n.sector) && n.region === 'India')
          .map((n) => `<p><a href="${esc(n.source[1])}">${esc(n.title)}</a></p>`)
          .join('')}${D.deals
          .filter((d) => s.tags.includes(d.sector) && d.region === 'India')
          .map(
            (d) =>
              `<p>Deal: <a href="#deals" data-deal="${esc(d.id)}">${esc(d.buyer)} and ${esc(d.target)}</a></p>`,
          )
          .join('')}</div></div></details>`,
    ).join(
      '',
    )}</div><p class="s" style="margin-top:12px">${esc(D.sectorsNote)} ${D.sectorsSources.map(link).join(', ')}</p>
<section><h2>US sectors for comparison</h2><div class="scroll"><table><thead><tr><th>S&amp;P 500 sector</th><th>Day</th><th>1 month</th><th>2026 so far</th></tr></thead><tbody>${D.us.map((r) => `<tr><td>${esc(r[0])}</td><td>${pct(r[1], 2)}</td><td>${pct(r[2])}</td><td>${pct(r[3])}</td></tr>`).join('')}</tbody></table></div><p class="s" style="margin-top:12px">${esc(D.usNote)} ${link(D.usSource)}</p></section>`;
  },
  reports() {
    return `<h1>What the annual reports say</h1><p style="margin-top:12px">The numbers that matter, what is behind them and what to watch, from the latest annual reports.</p>${[
      'India',
      'Global',
    ]
      .map(
        (g) =>
          `<section><h2>${g === 'India' ? 'Indian companies' : 'Global companies'}</h2>${D.reports
            .filter((r) => r.region === g)
            .map((r) => repCard(r, `<button class="q" data-co="${esc(r.company)}">Company glimpse</button>`))
            .join('')}</section>`,
      )
      .join('')}`;
  },
  recall() {
    const q = due(),
      c = q[0],
      n = cards().length,
      known = cards().filter((c) => saved['card_' + c.id]).length;
    return `<h1>Recall what you read</h1><p style="margin-top:12px">Answer out loud before you look. Cards you know come back after 1, 3, 7, 14 and then 30 days. Cards you miss come back today.</p>
<div class="card" aria-live="polite">${
      c
        ? `<span class="s">${esc(c.tag)}. ${q.length} due out of ${n}.</span><h2>${esc(c.q)}</h2>${st.shown ? `<p>${esc(c.a)}</p><div class="btn"><button data-grade="1"${saveState === 'on' ? '' : ' disabled'}>I knew it</button><button class="q" data-grade="0"${saveState === 'on' ? '' : ' disabled'}>Show it again</button></div>` : '<div class="btn"><button id="show">Show answer</button></div>'}`
        : `<h2>You are done for today</h2><p>The next card is due on ${date(
            cards()
              .map((c) => saved['card_' + c.id].due)
              .sort()[0],
          )}.</p>`
    }</div><p class="s" id="msg" role="status" style="margin-top:12px">${saveMsg() || `${known} of ${n} cards answered at least once.`}</p>`;
  },
};
function list() {
  const el = document.getElementById('list');
  if (!el) return;
  const f = st.find.toLowerCase();
  const r = D.deals
    .filter(
      (d) =>
        (!f || JSON.stringify(d).toLowerCase().includes(f)) &&
        ['region', 'sector', 'status'].every((k) => !st[k] || d[k] === st[k]) &&
        (!st.mine || (saved['note_' + d.id] || {}).text),
    )
    .sort((a, b) => (st.sort === 'usd' ? (b.usd || 0) - (a.usd || 0) : b.date.localeCompare(a.date)));
  el.innerHTML =
    r
      .map((d) => {
        const k = 'note_' + d.id,
          t = st.drafts[d.id] ?? (saved[k] || {}).text ?? '';
        return `<details class="deal" data-id="${esc(d.id)}"${st.open.includes(d.id) ? ' open' : ''}><summary><h3>${esc(d.buyer)} → ${esc(d.target)}</h3><span class="big">${esc(d.value)}</span><span class="s st">${esc(d.status)}</span><span class="s" style="grid-column:1/-1">${d.dateText ? esc(d.dateText) : date(d.date)}, ${esc(d.sector)}, ${esc(d.region)}</span></summary><div class="body"><div><p><strong>Terms.</strong> ${esc(d.terms)}</p><p><strong>Why it matters.</strong> ${esc(d.why)}</p>${d.advisers ? `<p><strong>Financial advisers.</strong> ${esc(d.advisers)}</p>` : ''}<p class="so">${esc(d.learn)}</p><p class="s">Source: ${link(d.source)}</p></div><form data-note="${esc(d.id)}"><label>My view on this deal<textarea id="n-${esc(d.id)}" placeholder="Is the price fair? What could go wrong?">${esc(t)}</textarea></label><button${saveState === 'on' ? '' : ' disabled'}>Save note</button><span class="s" role="status">${saveMsg()}</span></form></div></details>`;
      })
      .join('') ||
    `<p>${st.mine ? 'You have not saved any notes that match.' : 'No deals match. Clear a filter or try another word.'}</p>`;
}
// Older stories sit in archive/<month>.json. A month loads only when the reader asks for it.
let older = {};
const allNews = () => [...D.news, ...Object.values(older).flat()];
const months = () => {
  const list = [...new Set([...D.news.map((n) => n.date.slice(0, 7)), ...Object.keys(D.archive || {})])];
  return [
    ['', 'Recent news'],
    ...list
      .sort()
      .reverse()
      .map((m) => [m, date(m + '-01', { month: 'long', year: 'numeric' })]),
    ['all', 'All news'],
  ]
    .map(([v, t]) => `<option value="${esc(v)}"${st.nmonth === v ? ' selected' : ''}>${esc(t)}</option>`)
    .join('');
};
async function loadOlder(list) {
  await Promise.all(
    list.map(async (m) => {
      const r = await fetch(`archive/${m}.json`);
      if (!r.ok) throw Error(m);
      older[m] = await r.json();
    }),
  );
}
function newsList() {
  const el = document.getElementById('news');
  if (!el) return;
  const need = Object.keys(D.archive || {}).filter(
    (m) => !older[m] && (st.nmonth === 'all' || st.nmonth === m),
  );
  if (need.length) {
    el.innerHTML = '<p role="status">Loading older stories…</p>';
    loadOlder(need).then(newsList, () => {
      el.innerHTML =
        '<p role="alert">The older stories did not load. Check your connection, then choose the period again.</p>';
    });
    return;
  }
  const MOST = 150,
    f = st.nfind.toLowerCase(),
    from = st.nmonth ? allNews().filter((n) => st.nmonth === 'all' || n.date.startsWith(st.nmonth)) : D.news;
  const found = from
    .filter(
      (n) =>
        (!f || JSON.stringify(n).toLowerCase().includes(f)) &&
        (!st.nsector || n.sector === st.nsector) &&
        (!st.nregion || n.region === st.nregion),
    )
    .sort((a, b) => b.date.localeCompare(a.date));
  el.innerHTML =
    (found.length > MOST
      ? `<p class="s" style="grid-column:1/-1">Showing the latest ${MOST} of ${found.length} stories. Search or pick a month to see the others.</p>`
      : '') + found.slice(0, MOST).map(story).join('') ||
    '<p>No stories match. Clear a filter or try another word.</p>';
}
const view = () => (VIEWS.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'today');
