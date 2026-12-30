// Brilla HQ: Avenza's live view of every request, cleaner, chat and payout, with the actions to keep each job moving.
(function () {
  const {$, $$, esc, money, api} = B, app = $('#app');
  B.swPath = '../sw.js'; B.lang = 'en';
  $('#lg').innerHTML = B.logo;
  let PIN = B.get('bra-pin', ''), D = null, v = '', tab = 'board', open = location.hash.slice(1) || null, poller = null, q = '';
  const ST = {review: 'Needs review', price_change: 'Waiting on customer', dispatch: 'Finding cleaner', assigned: 'Booked', on_way: 'On the way', arrived: 'Arrived', in_progress: 'Cleaning', done: 'Done · 24 h window', issue: 'Problem', complete: 'Final', cancelled: 'Cancelled'};
  const CL = id => (D.cleaners.find(c => c.id === id) || {name: id || '—'});
  const mins = ms => Math.round(ms / 60000);
  const dur = ms => { const m = Math.abs(mins(ms)); return m < 60 ? m + ' min' : m < 1440 ? Math.round(m / 6) / 10 + ' h' : Math.round(m / 144) / 10 + ' d'; };

  // ---------- sign in ----------
  async function login(err) {
    const pub = await B.cfg();
    app.innerHTML = `<div class="pin card"><div style="width:56px;margin:0 auto 10px">${B.logo}</div><h2>Brilla HQ</h2><p class="mut">Enter the dashboard PIN.</p>
      <input id="pinIn" type="password" inputmode="numeric" maxlength="12" autocomplete="current-password" aria-label="PIN"><button class="btn pri full" id="pinGo" style="margin-top:12px">Open dashboard</button>
      ${err ? `<p class="err">${esc(err)}</p>` : ''}${pub.pin_demo !== false ? '<p class="mut" style="font-size:13px;margin-top:14px">Preview PIN: <b>2468</b>. Set your own as ADMIN_PIN in the relay\'s Script properties.</p>' : ''}</div>`;
    const go = async () => { PIN = $('#pinIn').value.trim(); const r = await api({a: 'adm', pin: PIN}); if (!r.ok) return login(r.error === 'pin' ? 'Wrong PIN (too many tries locks it for 15 minutes).' : 'Can\'t reach the relay.'); B.put('bra-pin', PIN); start(); };
    $('#pinGo').onclick = go; $('#pinIn').onkeydown = e => e.key === 'Enter' && go(); $('#pinIn').focus();
  }
  function start() { if (poller) poller.stop(); poller = B.poll(load, 5000); }
  let lastOk = 0;
  async function load() {
    const r = await api({a: 'adm', pin: PIN, v});
    const live = $('#live'); if (r.ok || r.same) { lastOk = Date.now(); live.className = 'live'; live.lastChild.textContent = 'Live'; } else { live.className = 'live off'; live.lastChild.textContent = r.error === 'pin' ? 'Signed out' : 'Offline'; }
    if (!r.ok) { if (r.error === 'pin') { B.put('bra-pin', ''); return login(); } return; }
    if (r.same) { paintTimes(); return; }
    const before = D; v = r.v; D = r; D.at = Date.now();
    if (before) { const n0 = new Set(before.jobs.map(j => j.id)); const fresh = D.jobs.filter(j => !n0.has(j.id)); if (fresh.length) { ding(); B.toast('🧽 New request ' + fresh[0].id); } }
    draw();
  }
  function ding() { try { const c = new (window.AudioContext || window.webkitAudioContext)(), o = c.createOscillator(), g = c.createGain(); o.frequency.value = 740; g.gain.value = .06; o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime + .3); } catch (e) {} }
  function paintTimes() { $$('[data-ago]').forEach(el => el.textContent = B.ago(+el.dataset.ago)); }

  // ---------- what needs Avenza now ----------
  function needs() {
    const now = Date.now(), out = [];
    D.jobs.forEach(j => {
      const f = j.flags || {}, add = (lvl, ic, text, k) => out.push({j, lvl, ic, text, k});
      if (j.status === 'review') add(now - j.created > 15 * 60000 ? 'red' : 'amb', '🎥', `Review the video and confirm the price · waiting ${dur(now - j.created)}`);
      if (j.status === 'issue') add('red', '🚩', 'Customer reported a problem: ' + (j.issue.text || '').slice(0, 80));
      if (j.status === 'dispatch' && f.no_cleaner) add('red', '👤', 'No cleaner available nearby · assign one');
      else if (j.status === 'dispatch' && j.start - now < 24 * 3600000) add('amb', '⏳', 'Still no cleaner, starts in ' + dur(j.start - now));
      if (f.late && j.status === 'assigned') add('red', '⏰', CL(j.cleaner).name + ' isn\'t on the way · started ' + dur(now - j.start) + ' ago', 'late');
      else if (f.not_omw && j.status === 'assigned') add('amb', '⏰', CL(j.cleaner).name + ' hasn\'t tapped "On my way" yet', 'not_omw');
      if (j.status === 'in_progress' && now - j.t.started > j.quote.minutes * 60000 * 1.5) add('amb', '⌛', 'Cleaning is taking longer than planned (' + dur(now - j.t.started) + ')');
      if (f.chat) add('amb', '💬', 'Chat needs a look: ' + (f.chat_k || []).join(', '), 'chat');
      ['safety', 'size', 'access', 'other'].forEach(k => { if (f[k]) { const rp = (j.reports || []).filter(x => x.kind === k).pop(); add(k === 'safety' ? 'red' : 'amb', k === 'safety' ? '🆘' : '📣', 'Cleaner report (' + k + '): ' + (rp ? rp.text : '').slice(0, 80), k); } });
      if (f.arrive_far) add('amb', '📍', 'Arrival not confirmed by location', 'arrive_far');
      if (j.status === 'price_change' && now - j.adjust.at > 6 * 3600000) add('amb', '💲', 'Customer hasn\'t answered the price change for ' + dur(now - j.adjust.at));
      if (j.review && j.review.stars <= 2 && now - j.review.at < 3 * 864e5) add('amb', '⭐', j.review.stars + '-star review: ' + (j.review.text || '').slice(0, 60));
    });
    D.cleaners.filter(c => c.status === 'pending').forEach(c => out.push({c, lvl: 'amb', ic: '👋', text: 'New cleaner to approve: ' + c.name + ' · ' + c.area}));
    return out.sort((a, b) => (a.lvl === 'red' ? 0 : 1) - (b.lvl === 'red' ? 0 : 1));
  }

  // ---------- screens ----------
  function draw() {
    if (!D) return;
    const now = Date.now(), wk = B.dateKey(now), jobs = D.jobs, N = needs();
    const today = jobs.filter(j => B.dateKey(j.start) === wk && j.status !== 'cancelled');
    const weekStart = now - ((new Date(now).getDay() + 6) % 7) * 864e5 - 864e5;
    const doneWk = jobs.filter(j => ['complete', 'done', 'issue'].includes(j.status) && (j.t.done || 0) > weekStart);
    const rev = doneWk.reduce((a, j) => a + j.quote.total, 0), pay = doneWk.reduce((a, j) => a + j.quote.cleaner_pay, 0);
    const k = (b, s) => `<div class="kpi"><b>${b}</b><small>${s}</small></div>`;
    const html = `<div class="kpis">${k(today.length, 'cleans today')}${k(N.length, 'need you now')}${k(jobs.filter(j => ['review', 'price_change', 'dispatch'].includes(j.status)).length, 'requests not booked yet')}
      ${k(D.cleaners.filter(c => c.taking && c.status === 'approved').length + ' / ' + D.cleaners.filter(c => c.status === 'approved').length, 'cleaners online')}${k(money(rev), 'cleans this week')}${k(money(rev - pay), 'Avenza share this week')}</div>
      <div class="nav" role="tablist">${[['board', 'Live board', N.length], ['cleaners', 'Cleaners', D.cleaners.filter(c => c.status === 'pending').length], ['pay', 'Payouts', 0], ['reviews', 'Reviews', 0], ['prices', 'Prices', 0]]
        .map(x => `<button data-tab="${x[0]}" ${tab === x[0] ? 'aria-current="page"' : ''}>${x[1]}${x[2] ? `<span class="n">${x[2]}</span>` : ''}</button>`).join('')}
        <input id="q" placeholder="Search job, name, area…" value="${esc(q)}" style="max-width:260px;margin-left:auto;padding:8px 14px;border-radius:999px"></div><div id="body"></div>`;
    const keepQ = document.activeElement && document.activeElement.id === 'q';
    app.innerHTML = html; if (keepQ) { const i = $('#q'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }
    ({board, cleaners, pay: payouts, reviews, prices})[tab]();
    if (open) drawer(open);
  }
  const match = j => !q || (j.id + ' ' + j.customer.name + ' ' + j.area + ' ' + j.address + ' ' + (CL(j.cleaner).name || '')).toLowerCase().includes(q.toLowerCase());
  function card(j) {
    const f = j.flags || {}, now = Date.now(), ch = [];
    if (f.no_cleaner) ch.push('<span class="chip red">no cleaner</span>'); if (f.late) ch.push('<span class="chip red">late</span>'); else if (f.not_omw) ch.push('<span class="chip amb">not on the way</span>');
    if (f.chat) ch.push('<span class="chip amb">💬 ' + esc((f.chat_k || []).join(',')) + '</span>'); if (f.safety) ch.push('<span class="chip red">🆘 safety</span>'); if (f.size) ch.push('<span class="chip amb">size</span>');
    if (f.arrive_far) ch.push('<span class="chip amb">📍 location</span>'); if (j.repeat_of) ch.push('<span class="chip gold">repeat</span>'); if (j.reclean_of) ch.push('<span class="chip gold">re-clean</span>');
    if (j.status === 'dispatch') { const live = j.offers.filter(o => !o.resp).length; ch.push(`<span class="chip gray">${live ? live + ' offered' : 'waiting'} · round ${j.round || 0}</span>`); }
    if (j.status === 'done') ch.push(`<span class="chip gray">final in ${dur(j.t.done + D.cfg.problem_hours * 3600000 - now)}</span>`);
    return `<button class="jc" data-job="${j.id}"><div class="row sp"><b>${j.id}</b><span>${money(j.quote.total)}</span></div><div>${B.dshort(j.start)} · ${B.time(j.start)}</div>
      <div class="mut" style="font-size:13px">${esc(j.area)} · ${B.typeName(j.req)} · ${B.size(j.req)}${j.req.clean !== 'standard' ? ' · ' + B.cleanName(j.req.clean) : ''}</div>
      <div style="font-size:13px;margin-top:2px">${esc(j.customer.name)}${j.cleaner ? ' → <b>' + esc(CL(j.cleaner).name) + '</b>' : ''}</div>${ch.length ? `<div class="fl">${ch.join('')}</div>` : ''}</button>`;
  }
  function board() {
    const N = needs(), J = D.jobs.filter(match).sort((a, b) => a.start - b.start);
    const cols = [['Review', ['review', 'price_change']], ['Finding cleaner', ['dispatch']], ['Booked', ['assigned']], ['Today · live', ['on_way', 'arrived', 'in_progress']], ['Done · 24 h', ['done', 'issue']], ['Final', ['complete', 'cancelled']]];
    $('#body').innerHTML = (N.length ? `<div class="needs"><h3>⚡ Needs you now (${N.length})</h3>${N.map(n => `<div class="need ${n.lvl}" ${n.j ? `data-job="${n.j.id}"` : `data-cl="${n.c.id}"`} role="button" tabindex="0"><span class="ic">${n.ic}</span><div class="grow"><b>${n.j ? n.j.id + ' · ' : ''}</b>${esc(n.text)}</div>${n.j ? `<small class="mut">${esc(n.j.area)}</small>` : ''}${n.k ? `<button class="btn sm" data-ack="${n.j.id}|${n.k}">Checked</button>` : ''}</div>`).join('')}</div>` : `<div class="alert ok">✓ Nothing needs you right now.</div>`)
      + `<div class="board">${cols.map(c => { const L = J.filter(j => c[1].includes(j.status)); const L2 = c[0] === 'Final' ? L.slice(-12).reverse() : L; return `<div class="col"><h4>${c[0]}<span>${L.length}</span></h4>${L2.map(card).join('') || '<p class="mut" style="font-size:13px;margin:4px">—</p>'}</div>`; }).join('')}</div>`;
  }
  function cleaners() {
    const C = D.cleaners.filter(c => !q || (c.name + c.area + c.id).toLowerCase().includes(q.toLowerCase())).sort((a, b) => (a.status === 'pending' ? -1 : 0) - (b.status === 'pending' ? -1 : 0));
    $('#body').innerHTML = `<div class="card" style="overflow-x:auto"><table class="t"><thead><tr><th>Cleaner</th><th>Status</th><th>Area</th><th>Rating</th><th>Jobs</th><th>Accepts</th><th>Due</th><th>Papers</th><th></th></tr></thead><tbody>
      ${C.map(c => { const st = c.stats || {}, due = c.earn.filter(e => !e.paid).reduce((a, e) => a + e.amt, 0);
        return `<tr><td><b>${esc(c.name)}</b><div class="mut" style="font-size:12.5px">${c.id} · ${esc(c.phone)} · ${c.lang === 'es' ? 'Español' : 'English'}</div></td>
        <td>${c.status === 'approved' ? `<span class="dot ${c.taking ? 'on' : ''}"></span>${c.taking ? 'Taking jobs' : 'Offline'}` : `<span class="chip ${c.status === 'pending' ? 'amb' : 'gray'}">${c.status}</span>`}</td>
        <td>${esc(c.area)} · ${c.radius} mi<div class="mut" style="font-size:12.5px">${['standard'].concat(c.services).join(', ')}${c.supplies ? ' · own supplies' : ''}${c.car ? ' · car' : ''}</div></td>
        <td>${st.rn ? (st.rs / st.rn).toFixed(1) + '★ (' + st.rn + ')' : '—'}</td><td>${st.done || 0}</td><td>${st.offers ? Math.round((st.accepts || 0) / st.offers * 100) + '% of ' + st.offers : '—'}</td><td>${due ? money(due) : '—'}</td>
        <td>${c.agreed_at ? '✓ agreement' : ''}<br>${c.w9 === 'received' ? '✓ W-9' : `<button class="btn sm ghost" data-w9="${c.id}">W-9 received?</button>`}${c.id_photo ? `<br><button class="btn sm ghost" data-idv="${c.id_photo}">View ID</button>` : ''}</td>
        <td style="white-space:nowrap">${c.status !== 'approved' ? `<button class="btn sm pri" data-cst="${c.id}|approved">Approve</button>` : `<button class="btn sm" data-cst="${c.id}|paused">Pause</button>`} <button class="btn sm ghost" data-relink="${c.id}">Sign-in link</button></td></tr>`; }).join('') || '<tr><td colspan="9" class="mut">No cleaners yet. Share the sign-up page: ' + esc(location.href.replace(/admin\/.*$/, 'cleaner/')) + '</td></tr>'}</tbody></table></div>
      <p class="mut" style="font-size:13px">Cleaners are independent contractors: they set "Taking jobs" themselves and can turn down any offer. Approve only after checking their ID and a short call.</p>`;
  }
  function payouts() {
    const rows = []; D.cleaners.forEach(c => c.earn.forEach(e => { if (e.amt || e.pending) rows.push({c, e}); }));
    rows.sort((a, b) => b.e.week.localeCompare(a.e.week));
    $('#body').innerHTML = `<div class="card" style="overflow-x:auto"><table class="t"><thead><tr><th>Week of</th><th>Cleaner</th><th>Final jobs</th><th>Amount</th><th>Still in 24 h window</th><th></th></tr></thead><tbody>
      ${rows.map(({c, e}) => `<tr><td>${B.dshort(new Date(e.week + 'T12:00:00').getTime())}</td><td><b>${esc(c.name)}</b> <span class="mut">${c.id}</span>${c.w9 !== 'received' ? ' <span class="chip amb">W-9 missing</span>' : ''}</td><td>${e.jobs}</td><td><b>${money(e.amt)}</b></td><td>${e.pending ? money(e.pending) : '—'}</td>
        <td>${e.amt ? (e.paid ? '<span class="chip ok">Paid</span>' : `<button class="btn sm pri" data-paid="${c.id}|${e.week}">Mark paid</button>`) : ''}</td></tr>`).join('') || '<tr><td colspan="6" class="mut">Payouts show up here once cleans are final.</td></tr>'}</tbody></table></div>
      <p class="mut" style="font-size:13px">Pay cleaners outside the app (bank transfer, Zelle). A clean is final after the customer's 24 hours, or when they tap "Looks great". Cleaners paid over the IRS limit in a year get a 1099-NEC from you.</p>`;
  }
  function reviews() {
    const R = D.jobs.filter(j => j.review).sort((a, b) => b.review.at - a.review.at);
    $('#body').innerHTML = R.length ? R.map(j => `<div class="card row" style="margin-bottom:10px;align-items:flex-start"><div class="grow"><div style="color:var(--gold);font-size:18px">${B.stars(j.review.stars)}</div>${j.review.text ? `<p style="margin:4px 0">“${esc(j.review.text)}”</p>` : ''}
      <small class="mut">${esc(j.customer.name)} · ${j.id} · ${esc(CL(j.cleaner).name)} · ${B.dshort(j.review.at)}${(j.review.tags || []).length ? ' · ' + esc(j.review.tags.join(', ')) : ''}</small></div><button class="btn sm" data-hide="${j.id}|${j.review.hidden ? 0 : 1}">${j.review.hidden ? 'Show on site' : 'Hide from site'}</button></div>`).join('')
      : '<div class="card mut">Reviews show up here after customers rate their clean.</div>';
  }
  function prices() {
    const c = D.cfg, n = (k, v, step) => `<input type="number" min="0" step="${step || 1}" data-cfg="${k}" value="${v}">`;
    const ex = (r) => money(brQuote(r, collect()).total);
    $('#body').innerHTML = `<div class="grid2"><div class="card px"><h3>Rooms</h3><table class="t">
      <tr><td>Bathrooms only: first</td><td>$${n('bath_first', c.bath_first)}</td></tr><tr><td>each extra bathroom</td><td>$${n('bath_add', c.bath_add)}</td></tr><tr><td>Per bedroom (bathrooms + bedrooms)</td><td>$${n('bed', c.bed)}</td></tr>
      <tr><td>Minimum visit</td><td>$${n('min_job', c.min_job)}</td></tr></table>
      <h3 style="margin-top:16px">Complete home</h3><table class="t"><tr><th>Bed \\ Bath</th>${[1, 2, 3, 4].map(b => `<th>${b}</th>`).join('')}</tr>${[0, 1, 2, 3, 4, 5].map(bd => `<tr><td>${bd || 'Studio'}</td>${[1, 2, 3, 4].map(ba => c.house[bd + '-' + ba] != null ? `<td>${n('house.' + bd + '-' + ba, c.house[bd + '-' + ba])}</td>` : '<td class="mut">—</td>').join('')}</tr>`).join('')}</table>
      <table class="t"><tr><td>Beyond the table: per bedroom</td><td>$${n('house_bed_add', c.house_bed_add)}</td></tr><tr><td>per bathroom</td><td>$${n('house_bath_add', c.house_bath_add)}</td></tr></table></div>
      <div class="card px"><h3>Type of clean</h3><table class="t"><tr><td>Deep clean ×</td><td>${n('mult.deep', c.mult.deep, .05)}</td></tr><tr><td>Move-in / move-out ×</td><td>${n('mult.move', c.mult.move, .05)}</td></tr></table>
      <h3 style="margin-top:16px">Extras</h3><table class="t">${Object.keys(c.extras).map(k => `<tr><td>${B.lineName({k: 'x_' + k, n: 1})}${c.per_unit[k] ? ' (per ' + c.per_unit[k] + ')' : ''}</td><td>$${n('extras.' + k, c.extras[k])}</td></tr>`).join('')}</table>
      <h3 style="margin-top:16px">Plans (discount)</h3><table class="t">${['weekly', 'biweekly', 'monthly'].map(f => `<tr><td>${B.freqName(f)}</td><td>${n('freq.' + f, c.freq[f], .01)} <small class="mut">0.10 = 10%</small></td></tr>`).join('')}</table>
      <h3 style="margin-top:16px">Rules</h3><table class="t"><tr><td>Cleaner's share</td><td>${n('cleaner_share', c.cleaner_share, .01)} <small class="mut">0.68 = 68%</small></td></tr><tr><td>Free cancel until (hours before)</td><td>${n('cancel_free_hours', c.cancel_free_hours)}</td></tr>
      <tr><td>Late-cancel fee</td><td>$${n('late_cancel_fee', c.late_cancel_fee)}</td></tr><tr><td>Offer answer time (minutes)</td><td>${n('offer_minutes', c.offer_minutes)}</td></tr></table></div></div>
      <div class="card" style="margin-top:12px"><div class="row sp wrapx"><div id="pxEx" class="mut"></div><button class="btn pri" data-savecfg>Save prices</button></div></div>`;
    const ex2 = () => { const k = collect(); $('#pxEx').innerHTML = 'Examples: 3 bed / 2 bath home <b>' + money(brQuote({type: 'house', beds: 3, baths: 2}, k).total) + '</b> (cleaner ' + money(brQuote({type: 'house', beds: 3, baths: 2}, k).cleaner_pay) + ') · 2 bathrooms <b>' + money(brQuote({type: 'bath', baths: 2}, k).total) + '</b> · deep 2/2 <b>' + money(brQuote({type: 'house', beds: 2, baths: 2, clean: 'deep'}, k).total) + '</b>'; };
    ex2(); $('#body').oninput = ex2;
  }
  function collect() { const c = JSON.parse(JSON.stringify(D.cfg)); $$('[data-cfg]').forEach(i => { const p = i.dataset.cfg.split('.'), v = Number(i.value); if (p.length === 1) c[p[0]] = v; else c[p[0]][p[1]] = v; }); return c; }

  // ---------- one job ----------
  function drawer(id) {
    const j = D.jobs.find(x => x.id === id); let d = $('#drw');
    if (!j) { if (d) d.remove(); open = null; return; }
    const keep = {msg: $('#amsg') ? $('#amsg').value : '', note: $('#anote') ? $('#anote').value : null, scroll: d ? d.firstChild.scrollTop : 0, foc: document.activeElement && document.activeElement.id};
    if (!d) { d = document.createElement('div'); d.className = 'drawer'; d.id = 'drw'; d.innerHTML = '<div role="dialog" aria-modal="true" aria-label="Job"></div>'; document.body.appendChild(d); }
    const q = j.quote, c = j.cleaner && CL(j.cleaner), now = Date.now(), cfg = D.cfg, margin = q.total - q.cleaner_pay;
    const elig = D.cleaners.filter(x => x.status === 'approved').map(x => ({x, km: dist(x.ll, j.ll)})).sort((a, b) => a.km - b.km);
    const pic = (arr, lab) => arr && arr.length ? `<div style="margin-bottom:10px"><b style="font-size:13px">${lab} (${arr.length})</b><div class="thumbs" style="margin-top:6px">${arr.map(m => `<img data-mid="${m}" alt="${lab}">`).join('')}</div></div>` : '';
    const acts = [];
    if (j.status === 'review') acts.push(`<button class="btn pri" data-approve>Approve ${money(q.total)} · find cleaner</button><button class="btn" data-adjust>Change price…</button>`);
    if (['dispatch', 'assigned', 'on_way', 'arrived', 'in_progress'].includes(j.status) && !(j.adjust && j.adjust.state === 'pending')) acts.push('<button class="btn" data-adjust2>Change price…</button>');
    if (['assigned', 'on_way'].includes(j.status)) acts.push('<button class="btn" data-redis>Offer to someone else</button>');
    if (j.status === 'issue') acts.push('<button class="btn pri" data-resolve>Resolve problem…</button>');
    if (!['complete', 'cancelled'].includes(j.status)) acts.push('<button class="btn red" data-acancel>Cancel job</button>');
    d.firstChild.innerHTML = `<button class="x" data-closed aria-label="Close">✕</button>
      <div class="row" style="gap:10px;margin-right:50px"><h2 style="margin:0">${j.id}</h2><span class="chip ${j.status === 'issue' ? 'red' : j.status === 'cancelled' ? 'gray' : ['done', 'complete'].includes(j.status) ? 'ok' : 'amb'}">${ST[j.status]}</span>${j.repeat_of ? `<span class="chip gold">repeat of ${j.repeat_of}</span>` : ''}${j.reclean_of ? `<span class="chip gold">re-clean of ${j.reclean_of}</span>` : ''}</div>
      <p class="mut" style="margin:4px 0 12px">${B.day(j.start)}, ${B.time(j.start)} · ${B.hrs(q.minutes)} · requested <span data-ago="${j.created}">${B.ago(j.created)}</span></p>
      ${acts.length ? `<div class="row wrapx" style="gap:8px;margin-bottom:12px">${acts.join('')}</div>` : ''}
      ${j.adjust ? `<div class="alert ${j.adjust.state === 'declined' ? 'red' : j.adjust.state === 'pending' ? '' : 'ok'}">Price change ${money(j.adjust.from)} → ${money(j.adjust.to)} · <b>${j.adjust.state}</b> · ${esc(j.adjust.reason)}</div>` : ''}
      ${j.issue ? `<div class="alert red"><b>Customer report</b> <span data-ago="${j.issue.at}">${B.ago(j.issue.at)}</span>: ${esc(j.issue.text)}${j.issue.state !== 'open' ? `<br>Resolved: <b>${j.issue.state}</b>${j.issue.refund ? ' ' + money(j.issue.refund) : ''}${j.issue.reclean ? ' → ' + j.issue.reclean : ''}` : ''}</div>` : ''}
      ${(j.reports || []).map(r => `<div class="alert ${r.kind === 'safety' ? 'red' : ''}"><b>Cleaner report · ${r.kind}</b> <span data-ago="${r.at}">${B.ago(r.at)}</span>: ${esc(r.text)}</div>`).join('')}
      <div class="grid2"><div class="card"><h3>Customer</h3><b>${esc(j.customer.name)}</b><div><a href="tel:${esc(j.customer.phone)}">${esc(j.customer.phone)}</a>${j.customer.email ? ` · <a href="mailto:${esc(j.customer.email)}">${esc(j.customer.email)}</a>` : ''}</div>
        <div style="margin-top:6px">${esc(j.address)}${j.unit ? ', ' + esc(j.unit) : ''}, ${j.zip}<div class="mut" style="font-size:13px">${esc(j.area)}${j.exact ? '' : ' · placed by ZIP only'} · <a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(j.address + ' ' + j.zip)}" target="_blank" rel="noopener">map</a></div></div>
        ${j.access ? `<p style="margin:8px 0 0"><b>Access:</b> ${esc(j.access)}</p>` : ''}${j.notes ? `<p style="margin:6px 0 0"><b>Notes:</b> ${esc(j.notes)}</p>` : ''}${(j.tr || {}).notes ? `<p class="mut" style="font-size:13px;margin:4px 0 0">${j.lang === 'en' ? 'Spanish' : 'English'} for the cleaner: ${esc(j.tr.notes)}</p>` : ''}</div>
        <div class="card"><h3>Price</h3><table class="lines">${q.lines.map(l => `<tr><td>${B.lineName(l)}</td><td>${l.amt < 0 ? '−' + money(-l.amt) : money(l.amt)}</td></tr>`).join('')}${q.adjusted ? `<tr><td>Changed after video</td><td>${q.adjusted > 0 ? '+' : '−'}${money(Math.abs(q.adjusted))}</td></tr>` : ''}<tr class="tot"><td>Customer pays</td><td>${money(q.total)}</td></tr>
          <tr><td>Cleaner gets</td><td>${money(q.cleaner_pay)}</td></tr><tr><td><b>Avenza keeps</b></td><td><b>${money(margin)}</b></td></tr></table><p class="mut" style="font-size:13px;margin:6px 0 0">Card: ${j.pay.state}${j.pay.fee ? ' · fee ' + money(j.pay.fee) : ''}${j.pay.refund ? ' · refund ' + money(j.pay.refund) : ''}</p></div></div>
      <div class="card"><h3>What the customer showed</h3>${j.video ? `<button class="btn sm" data-avid>▶ Play video (${j.video.dur || '?'} s, ${(j.video.size || 0) < 1e6 ? Math.max(1, Math.round((j.video.size || 0) / 1e3)) + ' KB' : Math.round(j.video.size / 1e5) / 10 + ' MB'})</button><div id="avbox"></div>` : ''}${pic(j.photos, 'Customer photos')}
        <p style="margin:8px 0 0">${B.typeName(j.req)} · ${B.size(j.req)} · ${B.cleanName(j.req.clean)} · ${B.freqName(j.req.freq)}</p></div>
      <div class="card"><h3>Cleaner</h3>${c ? `<div class="row sp"><div><b>${esc(c.name)}</b> <span class="mut">${c.id} · <a href="tel:${esc(c.phone)}">${esc(c.phone)}</a></span></div>${j.arrive ? `<span class="chip ${j.arrive.ok ? 'ok' : 'amb'}">${j.arrive.ok ? '📍 arrival confirmed' : '📍 ' + (j.arrive.km == null ? 'no location' : B.mi(j.arrive.km) + ' away')}</span>` : ''}</div>` : '<p class="mut" style="margin:0">Not booked yet.</p>'}
        ${['review', 'dispatch', 'assigned'].includes(j.status) ? `<div class="row" style="margin-top:10px"><select id="asel" aria-label="Choose a cleaner"><option value="">Assign directly…</option>${elig.map(e => `<option value="${e.x.id}">${esc(e.x.name)} · ${B.mi(e.km)}${e.x.taking ? ' · online' : ' · offline'}${e.km / 1.609 > e.x.radius ? ' · outside their radius' : ''}</option>`).join('')}</select><button class="btn sm pri" data-assign>Assign</button></div>` : ''}
        ${j.offers.length ? `<details style="margin-top:10px;box-shadow:none;padding:0;background:none"><summary>Offers (${j.offers.length})</summary><table class="t">${j.offers.map(o => `<tr><td>${esc(CL(o.cid).name)}</td><td>round ${o.round}</td><td>${o.km != null ? B.mi(o.km) : ''}</td><td>${o.resp ? `<span class="chip ${o.resp === 'accepted' || o.resp === 'assigned_by_brilla' ? 'ok' : 'gray'}">${o.resp.replace(/_/g, ' ')}</span>${o.why ? ' ' + esc(o.why) : ''}` : `<span class="chip amb">open ${dur(o.exp - now)}</span>`}</td></tr>`).join('')}</table></details>` : ''}
        ${(j.before.length || j.after.length) ? `<div style="margin-top:12px">${pic(j.before, 'Before')}${pic(j.after, 'After')}</div>` : ''}${j.issue ? pic(j.issue.photos, 'Customer problem photos') : ''}
        ${j.cust_rating ? `<p class="mut" style="font-size:13px;margin:6px 0 0">Cleaner rated this home ${j.cust_rating.stars}★ ${esc(j.cust_rating.text || '')}</p>` : ''}${j.review ? `<p style="margin:8px 0 0">Customer review: <span style="color:var(--gold)">${B.stars(j.review.stars)}</span> ${esc(j.review.text || '')}</p>` : ''}</div>
      <div class="card"><div class="row sp"><h3 style="margin:0">Chat (${j.chat.length})</h3><span class="chip gray">you see originals + translations</span></div>
        <div class="chat" id="achat" style="max-height:340px">${j.chat.map(m => `<div class="msg ${m.from === 'brilla' ? 'me' : m.from === 'cleaner' ? 'br' : ''} ${m.flags.filter(x => x !== 'contact').length ? 'flag' : ''}"><span class="who">${m.from === 'brilla' ? 'Brilla' : m.from === 'cleaner' ? esc(CL(m.cid || j.cleaner).name) : esc(j.customer.name.split(' ')[0])} · ${m.lang || ''}${m.vis.includes('cleaner') ? '' : ' · not seen by cleaner'}</span>${esc(m.text)}${m.tr.en && m.lang !== 'en' ? `<span class="orig">EN: ${esc(m.tr.en)}</span>` : ''}${m.tr.es && m.lang !== 'es' ? `<span class="orig">ES: ${esc(m.tr.es)}</span>` : ''}${m.raw ? `<span class="raw">Hidden from the other side: ${esc(m.raw)}</span>` : ''}${m.flags.length ? `<span class="raw">⚑ ${m.flags.join(', ')}</span>` : ''}<time>${B.when(m.at)}</time></div>`).join('') || '<p class="mut">No messages.</p>'}</div>
        <div class="send"><label class="sr" for="amsg">Message as Brilla</label><textarea id="amsg" placeholder="Message as Brilla (both sides see it, translated)…">${esc(keep.msg)}</textarea><button class="btn pri" data-amsg aria-label="Send">➤</button></div></div>
      <div class="card"><h3>Timeline</h3><ol class="tl">${j.log.slice().reverse().map(l => `<li class="on"><i></i><b>${esc(l.what)}</b> <small class="mut">${B.when(l.at)} · ${esc(l.who === 'brilla' ? 'Brilla' : l.who === 'customer' ? 'customer' : CL(l.who).name)}${l.x ? ' · ' + esc(Object.entries(l.x).filter(e => e[1] != null && typeof e[1] !== 'object').map(e => e[0] + ': ' + e[1]).join(', ')) : ''}</small></li>`).join('')}</ol></div>
      <div class="card"><h3>Private note</h3><textarea id="anote" placeholder="Only Avenza sees this">${esc(keep.note != null ? keep.note : j.note || '')}</textarea><button class="btn sm" data-anote style="margin-top:8px">Save note</button></div>`;
    $$('img[data-mid]', d).forEach(async im => { try { im.src = await B.media(im.dataset.mid, {pin: PIN}); } catch (e) {} });
    const ac = $('#achat'); if (ac) ac.scrollTop = ac.scrollHeight; d.firstChild.scrollTop = keep.scroll;
    if (keep.foc && $('#' + keep.foc)) $('#' + keep.foc).focus();
  }
  function dist(a, b) { if (!a || !b) return 99; const r = Math.PI / 180, dl = (b[0] - a[0]) * r, dn = (b[1] - a[1]) * r, h = Math.sin(dl / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dn / 2) ** 2; return 12742 * Math.asin(Math.sqrt(h)); }
  async function A(d, okMsg) { const r = await api(Object.assign({pin: PIN}, d)); if (!r.ok) B.toast('⚠️ ' + r.error); else if (okMsg) B.toast(okMsg); v = ''; await load(); return r; }
  function priceSheet(j, after) {
    const s = B.sheet(`<h3>Change the price of ${j.id}</h3><p class="mut">Now ${money(j.quote.total)}. ${after && 0 ? '' : 'The customer must approve a higher price before it applies; a lower price applies right away.'}</p>
      <label class="field"><span>New total</span><input id="npx" type="number" min="${D.cfg.min_job}" value="${j.quote.total}"></label>
      <div class="row wrapx" style="gap:6px;margin-bottom:10px">${[['+1 bathroom', D.cfg.bath_add], ['+1 bedroom', D.cfg.house_bed_add], ['Heavier than shown', Math.round(j.quote.total * 0.25)]].map(x => `<button class="chip gray" style="border:0;cursor:pointer;min-height:32px" data-plus="${x[1]}|${esc(x[0])}">${esc(x[0])} +${money(x[1])}</button>`).join('')}</div>
      <label class="field"><span>Reason the customer sees</span><input id="nrs" placeholder="e.g. The video shows 3 bathrooms, not 2."></label><p class="mut" style="font-size:13px">Cleaner pay follows: ${Math.round(D.cfg.cleaner_share * 100)}% of the new total.</p><button class="btn pri full" data-npgo>${after ? 'Send price change' : 'Send to customer for approval'}</button>`);
    s.addEventListener('click', async e => { const p = e.target.closest('[data-plus]'); if (p) { const [a, lab] = p.dataset.plus.split('|'); $('#npx', s).value = +$('#npx', s).value + +a; if (!$('#nrs', s).value) $('#nrs', s).value = lab.replace('+1', 'One more').replace('Heavier than shown', 'The home needs more work than the video showed') + '.'; }
      if (e.target.closest('[data-npgo]')) { const total = +$('#npx', s).value, reason = $('#nrs', s).value.trim(); if (!reason) return B.toast('Add a reason for the customer'); s.close(); await A({a: after ? 'a_price' : 'a_approve', id: j.id, total, reason}, 'Price change sent'); } });
  }
  function resolveSheet(j) {
    const days = []; for (let i = 1; i < 8; i++) days.push(B.dateKey(Date.now() + i * 864e5));
    const s = B.sheet(`<h3>Resolve ${j.id}</h3><p>“${esc(j.issue.text)}”</p><div class="opts" style="margin:10px 0"><button class="opt" data-how="reclean" aria-pressed="true"><b>Free re-clean</b><small class="mut">Offered first to ${esc(CL(j.cleaner).name)} at half pay</small></button><button class="opt" data-how="refund" aria-pressed="false"><b>Partial refund</b></button><button class="opt" data-how="close" aria-pressed="false"><b>Close without action</b><small class="mut">e.g. sorted out on the phone</small></button></div>
      <div id="rcx" class="row"><select id="rcd">${days.map(k => `<option value="${k}">${B.dshort(new Date(k + 'T12:00:00').getTime())}</option>`).join('')}</select><select id="rcs">${D.cfg.slots.map(sl => `<option>${sl}</option>`).join('')}</select></div>
      <label class="field hide" id="rfx"><span>Refund amount</span><input id="rfa" type="number" min="0" max="${j.quote.total}" value="${Math.round(j.quote.total * 0.25)}"></label>
      <label class="field"><span>Note to the customer</span><input id="rfn" placeholder="Sorry about that, we'll make it right."></label><button class="btn pri full" data-rgo>Resolve</button>`);
    let how = 'reclean';
    s.addEventListener('click', async e => { const h = e.target.closest('[data-how]'); if (h) { how = h.dataset.how; $$('[data-how]', s).forEach(x => x.setAttribute('aria-pressed', x === h)); $('#rcx', s).classList.toggle('hide', how !== 'reclean'); $('#rfx', s).classList.toggle('hide', how !== 'refund'); }
      if (e.target.closest('[data-rgo]')) { s.close(); await A({a: 'a_resolve', id: j.id, how, date: $('#rcd', s).value, slot: $('#rcs', s).value, amount: +$('#rfa', s).value, note: $('#rfn', s).value}, 'Resolved'); } });
  }

  document.addEventListener('click', async e => {
    const tb = e.target.closest('[data-tab]'); if (tb) { tab = tb.dataset.tab; draw(); return; }
    const ak = e.target.closest('[data-ack]'); if (ak) { e.stopPropagation(); const [id, k] = ak.dataset.ack.split('|'); return A({a: 'a_ack', id, k}); }
    const jb = e.target.closest('[data-job]'); if (jb && !e.target.closest('.drawer')) { open = jb.dataset.job; history.replaceState(null, '', '#' + open); drawer(open); return; }
    const cl = e.target.closest('[data-cl]'); if (cl) { tab = 'cleaners'; draw(); return; }
    if (e.target.closest('[data-closed]') || e.target.id === 'drw') { open = null; history.replaceState(null, '', location.pathname); $('#drw').remove(); return; }
    const j = open && D.jobs.find(x => x.id === open);
    if (j) {
      if (e.target.closest('[data-approve]')) return A({a: 'a_approve', id: j.id}, 'Approved · offering to cleaners');
      if (e.target.closest('[data-adjust]')) return priceSheet(j, false);
      if (e.target.closest('[data-adjust2]')) return priceSheet(j, true);
      if (e.target.closest('[data-redis]')) { if (await B.confirm('Offer ' + j.id + ' to someone else?', CL(j.cleaner).name + ' is taken off the job and gets a notification.', 'Re-offer', 'Keep')) A({a: 'a_redispatch', id: j.id}, 'Offered again'); return; }
      if (e.target.closest('[data-resolve]')) return resolveSheet(j);
      if (e.target.closest('[data-acancel]')) { if (await B.confirm('Cancel ' + j.id + '?', 'The customer and cleaner are told. The card is not charged.', 'Cancel job', 'Keep', true)) A({a: 'a_cancel', id: j.id, reason: 'Cancelled by Brilla'}, 'Cancelled'); return; }
      if (e.target.closest('[data-assign]')) { const cid = $('#asel').value; if (!cid) return B.toast('Choose a cleaner'); return A({a: 'a_assign', id: j.id, cid}, 'Assigned to ' + CL(cid).name); }
      if (e.target.closest('[data-amsg]')) { const t = $('#amsg').value.trim(); if (!t) return; $('#amsg').value = ''; return A({a: 'a_msg', id: j.id, text: t}); }
      if (e.target.closest('[data-anote]')) return A({a: 'a_note', id: j.id, note: $('#anote').value}, 'Saved');
      if (e.target.closest('[data-avid]')) { $('#avbox').innerHTML = '<span class="spin"></span>'; try { $('#avbox').innerHTML = `<video src="${await B.media(j.video.parts, {pin: PIN}, j.video.mime)}" controls autoplay muted playsinline style="width:100%;border-radius:12px;margin-top:10px;background:#000"></video>`; } catch (er) { $('#avbox').textContent = 'Could not load the video.'; } return; }
      const im = e.target.closest('img[data-mid]'); if (im && im.src) return B.sheet(`<img src="${im.src}" alt="" style="width:100%;border-radius:12px;margin-top:30px">`);
    }
    const cs = e.target.closest('[data-cst]'); if (cs) { const [cid, status] = cs.dataset.cst.split('|'); return A({a: 'a_cleaner', cid, status}, status === 'approved' ? 'Approved · they can take jobs now' : 'Paused'); }
    const w9 = e.target.closest('[data-w9]'); if (w9) return A({a: 'a_cleaner', cid: w9.dataset.w9, w9: true}, 'W-9 marked received');
    const idv = e.target.closest('[data-idv]'); if (idv) { try { B.sheet(`<h3>ID photo</h3><img src="${await B.media(idv.dataset.idv, {pin: PIN})}" alt="ID" style="width:100%;border-radius:12px">`); } catch (er) { B.toast('Could not load'); } return; }
    const rl = e.target.closest('[data-relink]'); if (rl) { if (!await B.confirm('New sign-in link for ' + CL(rl.dataset.relink).name + '?', 'Their old phone gets signed out. Send them the link by text.', 'Make link', 'Cancel')) return;
      const r = await A({a: 'a_cleaner', cid: rl.dataset.relink, relink: true}); if (r.link) { const s = B.sheet(`<h3>Sign-in link</h3><p class="mut">Send this to ${esc(CL(rl.dataset.relink).name)}. It works once per phone.</p><input readonly value="${esc(r.link)}" id="lnk"><button class="btn pri full" style="margin-top:10px" data-copy>Copy</button>`); s.querySelector('[data-copy]').onclick = () => { navigator.clipboard && navigator.clipboard.writeText(r.link); B.toast('Copied'); }; } return; }
    const pd = e.target.closest('[data-paid]'); if (pd) { const [cid, week] = pd.dataset.paid.split('|'); if (await B.confirm('Mark as paid?', CL(cid).name + ', week of ' + week + '.', 'Mark paid', 'Cancel')) A({a: 'a_paid', cid, week}, 'Marked paid'); return; }
    const hd = e.target.closest('[data-hide]'); if (hd) { const [id, h] = hd.dataset.hide.split('|'); return A({a: 'a_hide_review', id, hide: h === '1'}); }
    if (e.target.closest('[data-savecfg]')) return A({a: 'a_cfg', cfg: collect()}, 'Prices saved · the site uses them within minutes');
  });
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.closest('.need')) e.target.click(); if (e.key === 'Escape' && $('#drw') && !$('.sheet')) { open = null; $('#drw').remove(); } });
  document.addEventListener('input', e => { if (e.target.id === 'q') { q = e.target.value; ({board, cleaners})[tab] && ({board, cleaners})[tab](); } });
  $('#pushBtn').onclick = async () => { const r = await B.push('admin', {pin: PIN}); B.toast(r.ok ? 'Alerts on this device 🔔' : r.error === 'ios' ? 'On iPhone: add this page to your Home Screen first' : 'Notifications are blocked in this browser'); };
  setInterval(paintTimes, 30000);
  if (PIN) start(); else login();
  B.sw();
})();
