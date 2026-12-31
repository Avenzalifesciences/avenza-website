// Brilla HQ: Avenza's live view. Jobs book themselves from cleaner schedules, so this shows only what needs a person:
// exceptions, who is active in each area right now and this week, timesheets, and payouts (cash weekly on payday; Zelle or bank cash-outs from the wallet).
(function () {
  const {$, $$, esc, money, api} = B, app = $('#app');
  B.swPath = '../sw.js'; B.lang = 'en';
  $('#lg').innerHTML = B.logo;
  let PIN = B.get('bra-pin', ''), D = null, v = '', tab = 'board', open = location.hash.slice(1) || null, poller = null, q = '';
  const ST = {booked: 'Booked', on_way: 'On the way', working: 'Cleaning', done: 'Done · 24 h window', issue: 'Problem', complete: 'Final', cancelled: 'Cancelled'};
  const NOW = {working: 'Cleaning', on_way: 'On the way', free: 'Free now', booked: 'Between jobs', off: 'Off'};
  const CL = id => (D.cleaners.find(c => c.id === id) || {name: id || '—', earn: []});
  const crewN = j => j.crew.length ? j.crew.map(x => CL(x).name.split(' ')[0]).join(' + ') : '—';
  const mins = ms => Math.round(ms / 60000);
  const dur = ms => { const m = Math.abs(mins(ms)); return m < 60 ? m + ' min' : m < 1440 ? Math.round(m / 6) / 10 + ' h' : Math.round(m / 144) / 10 + ' d'; };
  const dms = k => new Date(k + 'T12:00:00').getTime();
  const hm = ms => { const d = new Date(ms); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
  const toM = s => s.split(':').reduce((p, n, k) => p + n * (k ? 1 : 60), 0);
  const weekH = c => [1, 2, 3, 4, 5, 6, 7].reduce((a, i) => a + ((c.week || {})[i] || []).reduce((x, b) => x + (toM(b[1]) - toM(b[0])) / 60, 0), 0);
  const HOW = (m, c) => m === 'cash' ? '💵 Cash' : m === 'bank' ? '🏦 Bank deposit' + (c.bank ? ' · ' + esc(c.bank.bank || '') + ' ····' + esc(c.bank.acct.slice(-4)) : ' (no account saved!)') : 'Zelle' + (c.zelle ? ' · ' + esc(c.zelle) : '');
  const PS = p => p ? p.state : 'due', paidSt = p => ['sent', 'confirmed'].includes(PS(p));

  // ---------- sign in ----------
  async function login(err) {
    const pub = await B.cfg();
    app.innerHTML = `<div class="pin card"><div style="width:56px;margin:0 auto 10px">${B.logo}</div><h2>Brilla HQ</h2><p class="mut">Enter the dashboard PIN.</p>
      <div style="position:relative"><input id="pinIn" type="password" inputmode="numeric" maxlength="12" autocomplete="off" aria-label="PIN" style="padding:0 78px"><button type="button" id="pinEye" class="btn sm ghost" style="position:absolute;right:6px;top:50%;transform:translateY(-50%)" aria-label="Show PIN">👁 Show</button></div>
      <button class="btn pri full" id="pinGo" style="margin-top:12px">Open dashboard</button>
      ${err ? `<p class="err">${esc(err)}</p>` : ''}${pub.pin_demo !== false ? '<p class="mut" style="font-size:13px;margin-top:14px">Preview PIN: <b>2468</b>. Set your own as ADMIN_PIN in the relay\'s Script properties.</p>' : ''}</div>`;
    $('#pinEye').onclick = () => { const i = $('#pinIn'), show = i.type === 'password'; i.type = show ? 'text' : 'password'; $('#pinEye').textContent = show ? '🙈 Hide' : '👁 Show'; i.focus(); };
    const go = async () => { PIN = $('#pinIn').value.replace(/\s/g, ''); if (!PIN) return $('#pinIn').focus(); const g = $('#pinGo'); g.disabled = true; g.innerHTML = '<span class="spin"></span> Opening… (a few seconds)'; const r = await api({a: 'adm', pin: PIN}); if (!r.ok) return login(r.error === 'pin' ? 'Wrong PIN. After 12 wrong tries it locks for 15 minutes, even with the right PIN.' : 'Can\'t reach the relay.'); B.put('bra-pin', PIN); start(); };
    $('#pinGo').onclick = go; $('#pinIn').onkeydown = e => { if (e.key === 'Enter') go(); }; $('#pinIn').focus();
  }
  function start() { if (poller) poller.stop();
    const c = B.get('bra-last', null); if (!D && c && c.jobs) { D = c; draw(); }   // open instantly from the last copy; fresh data follows
    poller = B.poll(load, 5000); }
  async function load() {
    const r = await api({a: 'adm', pin: PIN, v});
    const live = $('#live'); if (r.ok || r.same) { live.className = 'live'; live.lastChild.textContent = 'Live'; } else { live.className = 'live off'; live.lastChild.textContent = r.error === 'pin' ? 'Signed out' : 'Offline'; }
    if (!r.ok) { if (r.error === 'pin') { B.put('bra-pin', ''); B.put('bra-last', null); D = null; return login(); } return; }
    if (r.same) { paintTimes(); return; }
    const before = D; v = r.v; D = r;
    try { const keep = JSON.parse(JSON.stringify(r)); keep.cleaners.forEach(c => { if (c.bank) c.bank = {bank: c.bank.bank, holder: c.bank.holder, type: c.bank.type, acct: '····' + c.bank.acct.slice(-4), routing: '(loading)', at: c.bank.at}; }); B.put('bra-last', keep); } catch (e) {}
    if (before) { const n0 = new Set(before.jobs.map(j => j.id)); const fresh = D.jobs.filter(j => !n0.has(j.id)); if (fresh.length) { ding(); B.toast('🧽 New booking ' + fresh[0].id + ' · ' + crewN(fresh[0])); } }
    draw();
  }
  function ding() { try { const c = new (window.AudioContext || window.webkitAudioContext)(), o = c.createOscillator(), g = c.createGain(); o.frequency.value = 740; g.gain.value = .06; o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime + .3); } catch (e) {} }
  function paintTimes() { $$('[data-ago]').forEach(el => el.textContent = B.ago(+el.dataset.ago)); }

  // ---------- only what needs a person ----------
  function needs() {
    const now = Date.now(), out = [];
    D.jobs.forEach(j => {
      const f = j.flags || {}, add = (lvl, ic, text, k) => out.push({j, lvl, ic, text, k});
      if (['booked', 'on_way'].includes(j.status) && j.crew.length < j.quote.crew) add(j.start - now < 24 * 3600000 ? 'red' : 'amb', '👤', (j.crew.length ? 'Needs a 2nd cleaner' : 'No cleaner') + ' · starts in ' + dur(j.start - now) + ' · assign one');
      if (j.status === 'issue') add('red', '🚩', 'Customer reported a problem: ' + ((j.issue || {}).text || '').slice(0, 80));
      if (f.late && ['booked', 'on_way'].includes(j.status)) add('red', '⏰', 'Nobody clocked in · started ' + dur(now - j.start) + ' ago · ' + crewN(j), 'late');
      if (f.over && j.status === 'working') add('amb', '⌛', 'Still clocked in ' + dur(now - j.end) + ' after the booked end', 'over');
      if (f.clock_far) { const t = Object.values(j.ts || {}).find(x => x.in && !x.in_ok); add('amb', '📍', 'Clocked in away from the home' + (t && t.in_km != null ? ' (' + B.mi(t.in_km) + ')' : ' (location off)'), 'clock_far'); }
      if (j.ext && j.ext.state === 'no_answer' && j.status === 'working') add('amb', '⏱️', 'Customer didn\'t answer the +' + j.ext.mins + ' min request');
      if (f.chat) add('amb', '💬', 'Chat needs a look: ' + (f.chat_k || []).join(', '), 'chat');
      ['safety', 'size', 'access', 'other'].forEach(k => { if (f[k]) { const rp = (j.reports || []).filter(x => x.kind === k).pop(); add(k === 'safety' ? 'red' : 'amb', k === 'safety' ? '🆘' : '📣', 'Cleaner report (' + k + '): ' + (rp ? rp.text : '').slice(0, 80), k); } });
      if (j.review && j.review.stars <= 2 && now - j.review.at < 3 * 864e5) add('amb', '⭐', j.review.stars + '-star review: ' + (j.review.text || '').slice(0, 60));
    });
    D.cleaners.filter(c => c.status === 'pending').forEach(c => out.push({c, lvl: 'amb', ic: '👋', text: 'New cleaner to approve: ' + c.name + ' · ' + c.area}));
    const today = B.ymd ? B.ymd(Date.now()) : new Date().toLocaleDateString('en-CA', {timeZone: 'America/New_York'});
    D.cleaners.forEach(c => (c.outs || []).forEach(o => {
      if (PS(o.payout) === 'due') out.push({c, pay: 1, lvl: o.eta && o.eta <= today ? 'red' : 'amb', ic: '💸', text: `Cash-out: ${c.name} ${money(o.amt)} by ${o.method === 'bank' ? 'bank deposit' : 'Zelle' + (c.zelle ? ' (' + c.zelle + ')' : '')} · send by ${o.eta ? B.dshort(dms(o.eta)) : 'soon'}`});
      if (PS(o.payout) === 'disputed') out.push({c, pay: 1, lvl: 'red', ic: '💵', text: `${c.name} says the ${money(o.amt)} cash-out didn't arrive`}); }));
    D.cleaners.forEach(c => (c.earn || []).forEach(e => {
      if (e.week_amt && e.method === 'cash' && PS(e.payout) === 'due' && e.payday <= today) out.push({c, pay: 1, lvl: 'amb', ic: '💵', text: `Cash payday: ${c.name} ${money(e.week_amt)} for the week of ${B.dshort(dms(e.week))}`});
      (e.inst || []).filter(i => PS(i.payout) === 'due').forEach(i => out.push({c, pay: 1, lvl: 'amb', ic: '⚡', text: `Instant pay: ${c.name} ${money(i.amt)} by ${i.method === 'cash' ? 'cash' : i.method === 'bank' ? 'bank deposit' : 'Zelle' + (c.zelle ? ' (' + c.zelle + ')' : '')} · ${i.id}`}));
      [e.payout].concat((e.inst || []).map(i => i.payout)).filter(p => p && p.state === 'disputed').forEach(p => out.push({c, pay: 1, lvl: 'red', ic: '💵', text: `${c.name} says ${money(p.amt)} didn't arrive`}));
    }));
    const un = D.cover.unconfirmed.length, dw = (new Date().getDay() + 6) % 7;
    if (un && dw >= 3) out.push({cov: 1, lvl: dw >= 5 ? 'red' : 'amb', ic: '📅', text: un + ' cleaner' + (un > 1 ? 's haven\'t' : ' hasn\'t') + ' confirmed next week: ' + D.cover.unconfirmed.map(id => CL(id).name.split(' ')[0]).join(', ')});
    return out.sort((a, b) => (a.lvl === 'red' ? 0 : 1) - (b.lvl === 'red' ? 0 : 1));
  }

  // ---------- screens ----------
  function draw() {
    if (!D) return;
    const now = Date.now(), wk = B.dateKey(now), jobs = D.jobs, N = needs(), S = D.cover.state;
    const today = jobs.filter(j => j.date === wk && j.status !== 'cancelled');
    const w0 = B.dateKey(now - ((new Date(now).getDay() + 6) % 7) * 864e5), inWk = j => j.date >= w0 && j.date < D.cover.next_week;
    const billed = jobs.filter(j => j.bill && inWk(j) && j.status !== 'cancelled'), rev = billed.reduce((a, j) => a + j.bill.total, 0);
    const pay = billed.reduce((a, j) => a + Object.values(j.bill.by || {}).reduce((x, y) => x + y.amt, 0), 0);
    const bookedH = jobs.filter(j => inWk(j) && ['booked', 'on_way', 'working'].includes(j.status)).reduce((a, j) => a + (j.quote.hours + (j.ext_h || 0)) * j.quote.crew, 0);
    const cnt = s => Object.values(S).filter(x => x.s === s).length, appr = D.cleaners.filter(c => c.status === 'approved').length;
    const k = (b, s) => `<div class="kpi"><b>${b}</b><small>${s}</small></div>`;
    const html = `<div class="kpis">${k(today.length, 'cleans today')}${k(N.length, 'need you now')}${k((cnt('working') + cnt('on_way')) + ' / ' + cnt('free'), 'active now / free now')}
      ${k(appr, 'cleaners on the schedule')}${k(B.hh(bookedH), 'booked still to do this week')}${k(money(rev) + ' · ' + money(rev - pay), 'billed this week · Avenza keeps')}</div>
      <div class="nav">${[['board', 'Live board', N.filter(n => !n.pay).length], ['cover', 'Coverage', 0], ['cleaners', 'Cleaners', D.cleaners.filter(c => c.status === 'pending').length], ['pay', 'Payouts', N.filter(n => n.pay).length], ['reviews', 'Reviews', 0], ['prices', 'Prices', 0]]
        .map(x => `<button data-tab="${x[0]}" ${tab === x[0] ? 'aria-current="page"' : ''}>${x[1]}${x[2] ? `<span class="n">${x[2]}</span>` : ''}</button>`).join('')}
        <input id="q" placeholder="Search job, name, area…" value="${esc(q)}" style="max-width:260px;margin-left:auto;padding:8px 14px;border-radius:999px"></div><div id="body"></div>`;
    const keepQ = document.activeElement && document.activeElement.id === 'q';
    app.innerHTML = html; if (keepQ) { const i = $('#q'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }
    ({board, cover, cleaners, pay: payouts, reviews, prices})[tab]();
    if (open) drawer(open);
  }
  const match = j => !q || (j.id + ' ' + j.customer.name + ' ' + j.area + ' ' + j.address + ' ' + crewN(j)).toLowerCase().includes(q.toLowerCase());
  function card(j) {
    const f = j.flags || {}, now = Date.now(), ch = [];
    if (['booked', 'on_way'].includes(j.status) && j.crew.length < j.quote.crew) ch.push('<span class="chip red">needs cleaner</span>');
    if (f.late) ch.push('<span class="chip red">late</span>'); if (f.over) ch.push('<span class="chip amb">over time</span>'); if (f.clock_far) ch.push('<span class="chip amb">📍 far</span>');
    if (f.chat) ch.push('<span class="chip amb">💬</span>'); if (f.safety) ch.push('<span class="chip red">🆘 safety</span>'); if (f.size) ch.push('<span class="chip amb">size</span>');
    if (j.ext && j.ext.state === 'pending') ch.push('<span class="chip">+' + j.ext.mins + ' min asked</span>'); if (j.ext_h) ch.push('<span class="chip gray">+' + B.hh(j.ext_h) + '</span>');
    if (j.repeat_of) ch.push('<span class="chip gold">repeat</span>'); if (j.reclean_of) ch.push('<span class="chip gold">re-clean</span>');
    if (j.status === 'working') { const d = (j.order || []).filter(x => (j.check || {})[x]).length; ch.push(`<span class="chip gray">list ${d}/${(j.order || []).length}</span>`); }
    if (j.status === 'done') ch.push(`<span class="chip gray">final in ${dur(j.t.done + D.cfg.problem_hours * 3600000 - now)}</span>`);
    const amt = j.bill ? money(j.bill.total) : money(j.quote.total) + '<small class="mut"> max</small>';
    return `<button class="jc" data-job="${j.id}"><div class="row sp"><b>${j.id}</b><span>${amt}</span></div><div>${B.dshort(j.start)} · ${B.time(j.start)}–${B.time(j.end)}</div>
      <div class="mut" style="font-size:13px">${esc(j.area)} · ${B.size(j.req)} · ${j.quote.crew > 1 ? '2 × ' : ''}${B.hh(j.quote.hours + (j.ext_h || 0))}${j.req.clean !== 'standard' ? ' · ' + B.cleanName(j.req.clean) : ''}</div>
      <div style="font-size:13px;margin-top:2px">${esc(j.customer.name)} → <b>${esc(crewN(j))}</b></div>${ch.length ? `<div class="fl">${ch.join('')}</div>` : ''}</button>`;
  }
  function board() {
    const N = needs().filter(n => !n.pay), J = D.jobs.filter(match).sort((a, b) => a.start - b.start);
    const cols = [['Booked', ['booked']], ['Today · live', ['on_way', 'working']], ['Done · 24 h', ['done', 'issue']], ['Final', ['complete', 'cancelled']]];
    $('#body').innerHTML = (N.length ? `<div class="needs"><h3>⚡ Needs you now (${N.length})</h3>${N.map(n => `<div class="need ${n.lvl}" ${n.j ? `data-job="${n.j.id}"` : n.cov ? 'data-tab="cover"' : 'data-tab="cleaners"'}${n.k ? '' : ' role="button" tabindex="0"'}><span class="ic">${n.ic}</span><div class="grow"><b>${n.j ? n.j.id + ' · ' : ''}</b>${esc(n.text)}</div>${n.j ? `<small class="mut">${esc(n.j.area)}</small>` : ''}${n.k ? `<button class="btn sm" data-ack="${n.j.id}|${n.k}">Checked</button>` : ''}</div>`).join('')}</div>`
      : `<div class="needs"><h3>✓ Nothing needs you right now. Bookings, crews and reminders are running on their own.</h3></div>`)
      + `<div class="board">${cols.map(c => { const L = J.filter(j => c[1].includes(j.status)); const L2 = c[0] === 'Final' ? L.slice(-12).reverse() : L; return `<div class="col"><h4>${c[0]}<span>${L.length}</span></h4>${L2.map(card).join('') || '<p class="mut" style="font-size:13px;margin:4px">—</p>'}</div>`; }).join('')}</div>`;
  }

  // ---------- coverage: who can work where, now and this week ----------
  const RAMP = ['#EEF4F3', '#CFE6E2', '#A3D1C9', '#6BB3A7', '#2F8C80', '#0E6B66'];
  function cover() {
    const C = D.cover, S = C.state, A = C.areas.filter(a => a.serve || a.cells.some(x => x.jobs));
    const L = C.areas.map(a => a.ll), la = L.map(x => x[0]), lo = L.map(x => x[1]), W = 520, Hh = 360, pad = 34;
    const minA = Math.min(...la), maxA = Math.max(...la), minO = Math.min(...lo), maxO = Math.max(...lo), kx = Math.cos(34 * Math.PI / 180);
    const sc = Math.min((W - 2 * pad) / ((maxO - minO) * kx || 1), (Hh - 2 * pad) / ((maxA - minA) || 1));
    const ox = (W - 2 * pad - (maxO - minO) * kx * sc) / 2, oy = (Hh - 2 * pad - (maxA - minA) * sc) / 2;
    const X = o => pad + ox + (o - minO) * kx * sc, Y = a => Hh - pad - oy - (a - minA) * sc;
    const act = a => a.now.free + a.now.working + a.now.on_way;
    const fillOf = a => a.now.free ? '#1E7A46' : a.now.working || a.now.on_way ? '#B7791F' : a.serve ? '#A3D1C9' : '#E4E1DA';
    const maxH = Math.max(1, ...A.flatMap(a => a.cells.map(x => x.open_h)));
    const cell = x => { if (!x.n) return `<td class="c" style="background:#F6F1EA;color:#9A5B13" title="Nobody on the schedule"><b>0</b><small>no one</small></td>`;
      const i = Math.min(5, 1 + Math.floor(x.open_h / maxH * 4.999)), dark = i >= 4; return `<td class="c" style="background:${RAMP[i]};color:${dark ? '#fff' : '#10283A'}" title="${x.n} cleaners on the schedule · ${x.open_h} h still open · ${x.jobs} jobs"><b>${x.n}</b><small>${x.open_h} h open</small>${x.jobs ? `<small> · ${x.jobs}🧽</small>` : ''}</td>`; };
    const cls = D.cleaners.filter(c => c.status === 'approved');
    $('#body').innerHTML = `<div class="cov"><div class="card map"><div class="row sp"><h3 style="margin:0">Right now by area</h3><small class="mut">${B.time(Date.now())}</small></div>
      <svg viewBox="0 0 ${W} ${Hh}" role="img" aria-label="Map of service ZIPs with cleaners active now">${C.areas.slice().sort((a, b) => a.serve - b.serve).map(a => { const r = 7 + 4 * Math.sqrt(a.serve), x = X(a.ll[1]), y = Y(a.ll[0]);
        return `<g data-area="${a.zip}"><title>${a.zip} ${esc(a.name)}: ${a.serve} cleaners serve it · ${a.now.free} free · ${a.now.working} cleaning · ${a.now.on_way} on the way</title><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="${fillOf(a)}" stroke="#fff" stroke-width="2" opacity=".92"></circle>
          ${a.serve ? `<text x="${x.toFixed(1)}" y="${(y + 4).toFixed(1)}" text-anchor="middle" style="fill:${act(a) ? '#fff' : '#10283A'}">${act(a) || a.serve}</text>` : ''}${a.now.working || a.now.on_way ? `<text class="lab" x="${x.toFixed(1)}" y="${(y + r + 11).toFixed(1)}" text-anchor="middle">${a.zip}</text>` : ''}</g>`; }).join('')}</svg>
      <div class="lg"><span><span class="st free"><i></i></span>someone free now</span><span><span class="st working"><i></i></span>all cleaning / on the way</span><span><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:#A3D1C9"></span> covered, nobody on now</span><span><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:#E4E1DA"></span> no cleaner</span><span>Number = cleaners free or working there now (or who serve it) · size = how many serve it · hover for the ZIP</span></div></div>
      <div class="card"><h3 style="margin-top:0">Cleaners now</h3><table class="t"><thead><tr><th>Cleaner</th><th>Now</th><th>Next job</th><th>Week</th></tr></thead><tbody>
        ${cls.map(c => { const s = S[c.id] || {s: 'off'}; return `<tr><td><b>${esc(c.name)}</b><div class="mut" style="font-size:12.5px">${esc(c.area)} · ${c.radius} mi</div></td><td><span class="st ${s.s}"><i></i>${NOW[s.s]}</span>${s.job ? ` <button class="btn sm ghost" data-job="${s.job}">${s.job}</button>` : ''}</td><td>${s.next ? B.when(s.next) : '—'}</td>
          <td>${B.hh(weekH(c))}${C.unconfirmed.includes(c.id) ? ' <span class="chip amb">next week not confirmed</span>' : ' <span class="chip ok">✓</span>'}</td></tr>`; }).join('') || '<tr><td colspan="4" class="mut">No approved cleaners yet.</td></tr>'}</tbody></table></div></div>
      <div class="card" style="margin-top:12px;overflow-x:auto"><div class="row sp"><h3 style="margin:0">Next 7 days by area</h3><small class="mut">cleaners on the schedule · hours still open for new bookings · 🧽 jobs</small></div>
        <table class="heat" style="width:100%;margin-top:8px;border-collapse:separate"><thead><tr><th>Area</th>${C.days.map(d => `<th>${B.dshort(dms(d))}</th>`).join('')}</tr></thead><tbody>
        ${A.map(a => `<tr><td><b>${a.zip}</b> <span class="mut" style="font-size:12.5px">${esc(a.name)}</span></td>${a.cells.map(cell).join('')}</tr>`).join('') || `<tr><td colspan="8" class="mut">No cleaners on the schedule yet.</td></tr>`}</tbody></table></div>`;
  }

  function cleaners() {
    const C = D.cleaners.filter(c => !q || (c.name + c.area + c.id).toLowerCase().includes(q.toLowerCase())).sort((a, b) => (a.status === 'pending' ? -1 : 0) - (b.status === 'pending' ? -1 : 0)), S = D.cover.state;
    $('#body').innerHTML = `<div class="card" style="overflow-x:auto"><table class="t"><thead><tr><th>Cleaner</th><th>Status</th><th>Area</th><th>Schedule</th><th>Rating</th><th>Jobs</th><th>Reliability</th><th>Pay</th><th>Papers</th><th><span class="sr">Actions</span></th></tr></thead><tbody>
      ${C.map(c => { const st = c.stats || {}, s = S[c.id];
        return `<tr><td><b>${esc(c.name)}</b><div class="mut" style="font-size:12.5px">${c.id} · ${esc(c.phone)} · ${c.lang === 'es' ? 'Español' : 'English'}</div></td>
        <td>${c.status === 'approved' ? `<span class="st ${s ? s.s : 'off'}"><i></i>${NOW[s ? s.s : 'off']}</span>` : `<span class="chip ${c.status === 'pending' ? 'amb' : 'gray'}">${c.status}</span>`}</td>
        <td>${esc(c.area)} · ${c.radius} mi<div class="mut" style="font-size:12.5px">${['standard'].concat(c.services || []).join(', ')}${c.supplies ? ' · own supplies' : ''}${c.car ? ' · car' : ''}</div></td>
        <td>${B.hh(weekH(c))} / week${c.status !== 'approved' ? '' : D.cover.unconfirmed.includes(c.id) ? '<div><span class="chip amb">next week?</span></div>' : '<div><span class="chip ok">next week ✓</span></div>'}</td>
        <td>${st.rn ? (st.rs / st.rn).toFixed(1) + '★ (' + st.rn + ')' : '—'}</td><td>${st.done || 0}</td><td>${[st.late ? st.late + ' late' : '', st.hb ? st.hb + ' handed back' : '', st.sick ? st.sick + ' sick days' : ''].filter(Boolean).join(' · ') || '—'}</td>
        <td>${HOW(c.pay_method, c)}<div class="mut" style="font-size:12.5px">${c.pay_method === 'cash' ? 'weekly cash' : 'wallet ' + money(c.wallet || 0)}</div></td>
        <td>${c.agreed_at ? '✓ agreement' : ''}<br>${c.w9 === 'received' ? '✓ W-9' : `<button class="btn sm ghost" data-w9="${c.id}">W-9 received?</button>`}${c.id_photo ? `<br><button class="btn sm ghost" data-idv="${c.id_photo}">View ID</button>` : ''}</td>
        <td style="white-space:nowrap">${c.status !== 'approved' ? `<button class="btn sm pri" data-cst="${c.id}|approved">Approve</button>` : `<button class="btn sm" data-cst="${c.id}|paused">Pause</button>`} <button class="btn sm ghost" data-relink="${c.id}">Sign-in link</button></td></tr>`; }).join('') || '<tr><td colspan="10" class="mut">No cleaners yet. Share the sign-up page: ' + esc(location.href.replace(/admin\/.*$/, 'cleaner/')) + '</td></tr>'}</tbody></table></div>
      <p class="mut" style="font-size:13px">Cleaners are independent contractors: they set their own weekly hours and customers book inside them. Pausing a cleaner moves their booked jobs to someone else automatically.</p>`;
  }

  // ---------- payouts: weekly cash, and wallet cash-outs ----------
  function payouts() {
    const rows = [];
    D.cleaners.forEach(c => (c.earn || []).forEach(e => {
      (e.inst || []).forEach(i => rows.push({c, key: i.key, what: '⚡ ' + i.id + (i.fee ? ' (late-cancel fee)' : '') + ' · ' + B.dshort(dms(i.date)), wk: e.week, h: i.h, amt: i.amt, p: i.payout, m: (i.payout && i.payout.method) || i.method, pending: 0}));
      const cashWk = e.method === 'cash' || e.payout;
      if (e.week_amt || e.pending) rows.push({c, key: e.week, what: 'Week of ' + B.dshort(dms(e.week)) + ' · ' + e.lines.filter(l => l.key === e.week && !l.fee).length + ' jobs' + (cashWk && e.week_amt && !paidSt(e.payout) ? ' · payday ' + B.dshort(dms(e.payday)) : ''), wk: e.week, h: e.week_h, amt: e.week_amt, p: e.payout, m: (e.payout && e.payout.method) || e.method, pending: e.pending, week: 1, wallet: !cashWk});
    }));
    D.cleaners.forEach(c => (c.outs || []).forEach(o => rows.push({c, key: o.key, what: '💸 Cash-out · ' + o.ids.length + ' job' + (o.ids.length === 1 ? '' : 's') + (o.payout && o.payout.asked ? ' · asked ' + B.dshort(o.payout.asked) : '') + (o.eta && !paidSt(o.payout) ? ' · send by ' + B.dshort(dms(o.eta)) : ''), wk: o.payout && o.payout.asked ? new Date(o.payout.asked).toISOString().slice(0, 10) : '', h: o.h, amt: o.amt, p: o.payout, m: o.method, pending: 0})));
    const rank = r => ({disputed: 0, due: 1, ready: 2, sent: 3, confirmed: 4})[PS(r.p)];
    rows.sort((a, b) => rank(a) - rank(b) || b.wk.localeCompare(a.wk));
    const open2 = rows.filter(r => !paidSt(r.p) && r.amt && !r.wallet), due = open2.reduce((a, r) => a + r.amt, 0);
    const stc = r => { const p = r.p, on = p && p.at ? B.dshort(p.at) : ''; return ({due: '<span class="chip amb">due</span>', ready: '<span class="chip gold">cash ready</span>' + (p && p.note ? '<div class="mut" style="font-size:12.5px">' + esc(p.note) + '</div>' : ''), sent: `<span class="chip">${r.m === 'cash' ? 'Paid in cash' : r.m === 'bank' ? 'Deposited' : 'Zelled'} ${on}</span><div class="mut" style="font-size:12.5px">waiting for them to confirm</div>`, confirmed: `<span class="chip ok">✓ received · ${on}</span>`, disputed: '<span class="chip red">says it didn\'t arrive</span>'})[PS(p)]; };
    $('#body').innerHTML = `<div class="needs"><h3>💵 Still to pay: ${money(due)} · ${open2.length} payout${open2.length === 1 ? '' : 's'}</h3></div><div class="card" style="overflow-x:auto"><table class="t"><thead><tr><th>Cleaner</th><th>For</th><th>Hours</th><th>Amount</th><th>How</th><th>Status</th><th><span class="sr">Actions</span></th></tr></thead><tbody>
      ${rows.map(r => `<tr ${r.week ? '' : 'class="inst"'}><td><b>${esc(r.c.name)}</b> <span class="mut">${r.c.id}</span>${r.c.w9 !== 'received' ? ' <span class="chip amb">W-9 missing</span>' : ''}</td><td>${esc(r.what)}${r.pending ? `<div class="mut" style="font-size:12.5px">+ ${money(r.pending)} still in the 24 h window</div>` : ''}</td><td>${B.hh(r.h)}</td><td><b>${money(r.amt)}</b></td>
        <td>${HOW(r.m, r.c)}${r.m === 'bank' && r.c.bank && !paidSt(r.p) ? ` <button class="btn sm ghost" data-bankv="${r.c.id}">Show details</button>` : ''}</td><td>${r.wallet ? `<span class="chip gray">in wallet</span><div class="mut" style="font-size:12.5px">paid when they cash out</div>` : r.amt ? stc(r) : '<span class="chip gray">not final yet</span>'}</td>
        <td style="white-space:nowrap">${!paidSt(r.p) && r.amt && !r.wallet ? `${r.m === 'cash' && PS(r.p) === 'due' ? `<button class="btn sm" data-pready="${r.c.id}|${r.key}">Cash ready…</button> ` : ''}<button class="btn sm pri" data-psent="${r.c.id}|${r.key}|${r.m}">${r.m === 'cash' ? 'Handed over' : r.m === 'bank' ? 'Mark deposited' : 'Mark Zelled'}</button>` : ''}</td></tr>`).join('') || '<tr><td colspan="7" class="mut">Payouts show up here once cleans are final.</td></tr>'}</tbody></table></div>
      <p class="mut" style="font-size:13px">Pay by hand (cash, your Zelle, or a deposit from your bank) and mark it here: the cleaner sees the date and confirms they got it. Cash cleaners are paid weekly on payday (the Friday after the week). Zelle and bank cleaners collect pay in their wallet and cash out when they want: send each cash-out by its date (1–2 days). Cleaners paid over the IRS limit in a year get a 1099-NEC.</p>`;
  }
  function reviews() {
    const R = D.jobs.filter(j => j.review).sort((a, b) => b.review.at - a.review.at);
    $('#body').innerHTML = R.length ? R.map(j => `<div class="card row" style="margin-bottom:10px;align-items:flex-start"><div class="grow"><div style="color:var(--gold);font-size:18px">${B.stars(j.review.stars)}</div>${j.review.text ? `<p style="margin:4px 0">“${esc(j.review.text)}”</p>` : ''}
      <small class="mut">${esc(j.customer.name)} · ${j.id} · ${esc(crewN(j))} · ${B.dshort(j.review.at)}${(j.review.tags || []).length ? ' · ' + esc(j.review.tags.join(', ')) : ''}</small></div><button class="btn sm" data-hide="${j.id}|${j.review.hidden ? 0 : 1}">${j.review.hidden ? 'Show on site' : 'Hide from site'}</button></div>`).join('')
      : '<div class="card mut">Reviews show up here after customers rate their clean.</div>';
  }
  function prices() {
    const c = D.cfg, n = (k, val, step) => `<input type="number" inputmode="decimal" min="0" step="${step || 0.5}" data-cfg="${k}" value="${val}" aria-label="${k.replace(/[._]/g, ' ')}">`;
    $('#body').innerHTML = `<div class="grid2"><div class="card px"><h3>Rates</h3><table class="t">
      <tr><td>Customer pays per cleaner-hour</td><td>$${n('rate', c.rate, 1)}</td></tr><tr><td>Cleaner earns per hour</td><td>$${n('cleaner_rate', c.cleaner_rate, 1)}</td></tr>
      <tr><td>Minimum hours</td><td>${n('min_hours', c.min_hours)}</td></tr><tr><td>Most hours in one booking</td><td>${n('max_hours', c.max_hours)}</td></tr><tr><td>Offer 2 cleaners from (hours of work)</td><td>${n('two_from', c.two_from)}</td></tr></table>
      <h3 style="margin-top:16px">Suggested hours · complete home</h3><table class="t"><tr><th>Bed \\ Bath</th>${[1, 2, 3, 4].map(b => `<th>${b}</th>`).join('')}</tr>${[0, 1, 2, 3, 4, 5].map(bd => `<tr><td>${bd || 'Studio'}</td>${[1, 2, 3, 4].map(ba => c.hours[bd + '-' + ba] != null ? `<td>${n('hours.' + bd + '-' + ba, c.hours[bd + '-' + ba])}</td>` : '<td class="mut">—</td>').join('')}</tr>`).join('')}</table>
      <table class="t"><tr><td>Beyond the table: per bedroom</td><td>${n('more_bed_h', c.more_bed_h, .25)} h</td></tr><tr><td>per bathroom</td><td>${n('more_bath_h', c.more_bath_h, .25)} h</td></tr>
      <tr><td>Bathrooms / bedrooms only: per bathroom</td><td>${n('bath_h', c.bath_h, .25)} h</td></tr><tr><td>per bedroom</td><td>${n('bed_h', c.bed_h, .25)} h</td></tr></table></div>
      <div class="card px"><h3>Time added</h3><table class="t"><tr><td>Deep clean ×</td><td>${n('mult.deep', c.mult.deep, .05)}</td></tr><tr><td>Move-in / move-out ×</td><td>${n('mult.move', c.mult.move, .05)}</td></tr>
      <tr><td>Needs extra work</td><td>${n('extra_h', c.extra_h, .25)} h</td></tr><tr><td>Pets</td><td>${n('pets_h', c.pets_h, .25)} h</td></tr><tr><td>First visit</td><td>${n('first_h', c.first_h, .25)} h</td></tr>
      ${Object.keys(c.addons).map(k => `<tr><td>${B.xName(k)}${k === 'laundry' ? ' (per load)' : ''}</td><td>${n('addons.' + k, c.addons[k], .25)} h</td></tr>`).join('')}</table>
      <h3 style="margin-top:16px">Plans (discount)</h3><table class="t">${['weekly', 'biweekly', 'monthly'].map(f => `<tr><td>${B.freqName(f)}</td><td>${n('freq.' + f, c.freq[f], .01)} <small class="mut">0.10 = 10%</small></td></tr>`).join('')}</table>
      <h3 style="margin-top:16px">Rules</h3><table class="t"><tr><td>Free cancel until (hours before)</td><td>${n('cancel_free_hours', c.cancel_free_hours, 1)}</td></tr><tr><td>Late-cancel fee</td><td>$${n('late_cancel_fee', c.late_cancel_fee, 1)}</td></tr>
      <tr><td>Booking notice (hours)</td><td>${n('notice_hours', c.notice_hours, 1)}</td></tr><tr><td>Days ahead customers can book</td><td>${n('days_ahead', c.days_ahead, 1)}</td></tr><tr><td>Minutes between a cleaner's jobs</td><td>${n('buffer_min', c.buffer_min, 5)}</td></tr>
      <tr><td>Most hours a cleaner works in a day</td><td>${n('max_day_hours', c.max_day_hours, 1)}</td></tr><tr><td>Minutes the customer has to OK more time</td><td>${n('ext_wait_min', c.ext_wait_min, 1)}</td></tr></table></div></div>
      <div class="card" style="margin-top:12px"><div class="row sp wrapx"><div id="pxEx" class="mut"></div><button class="btn pri" data-savecfg>Save prices</button></div></div>`;
    const ex2 = () => { const k = collect(), a = brQuote({type: 'house', beds: 3, baths: 2}, k), b2 = brQuote({type: 'bath', baths: 2}, k), d = brQuote({type: 'house', beds: 2, baths: 2, clean: 'deep'}, k);
      $('#pxEx').innerHTML = `Examples: 3 bed / 2 bath <b>${B.hh(a.hours * a.crew)} · ${money(a.total)}</b> (cleaners ${money(a.cleaner_pay * a.crew)}, Avenza ${money(a.total - a.cleaner_pay * a.crew)}) · 2 bathrooms <b>${B.hh(b2.hours)} · ${money(b2.total)}</b> · deep 2/2 <b>${B.hh(d.hours * d.crew)} · ${money(d.total)}</b>`; };
    ex2(); $('#body').oninput = ex2;
  }
  function collect() { const c = JSON.parse(JSON.stringify(D.cfg)); $$('[data-cfg]').forEach(i => { const p = i.dataset.cfg.split('.'), val = Number(i.value); if (p.length === 1) c[p[0]] = val; else c[p[0]][p[1]] = val; }); return c; }

  // ---------- one job ----------
  function drawer(id) {
    const j = D.jobs.find(x => x.id === id); let d = $('#drw');
    if (!j) { if (d) d.remove(); open = null; return; }
    const keep = {msg: $('#amsg') ? $('#amsg').value : '', note: $('#anote') ? $('#anote').value : null, scroll: d ? d.firstChild.scrollTop : 0, foc: document.activeElement && document.activeElement.id};
    if (keep.foc && /^t(in|out)/.test(keep.foc)) return;   // don't redraw while a time is being typed
    if (!d) { d = document.createElement('div'); d.className = 'drawer'; d.id = 'drw'; d.innerHTML = '<div role="dialog" aria-modal="true" aria-label="Job"></div>'; document.body.appendChild(d); }
    const q = j.quote, b = j.bill, pays = b ? Object.values(b.by || {}).reduce((a, x) => a + x.amt, 0) : q.cleaner_pay * q.crew;
    const elig = D.cleaners.filter(x => x.status === 'approved').map(x => ({x, km: dist(x.ll, j.zll || j.ll), s: D.cover.state[x.id]})).sort((a, b2) => a.km - b2.km);
    const pic = (arr, lab) => arr && arr.length ? `<div style="margin-bottom:10px"><b style="font-size:13px">${lab} (${arr.length})</b><div class="thumbs" style="margin-top:6px">${arr.map(m => `<img data-mid="${m}" alt="${lab}">`).join('')}</div></div>` : '';
    const acts = [];
    if (j.status === 'issue') acts.push('<button class="btn pri" data-resolve>Resolve problem…</button>');
    if (!['complete', 'cancelled'].includes(j.status)) acts.push('<button class="btn red" data-acancel>Cancel job</button>');
    const after = ['done', 'issue', 'complete'].includes(j.status);
    const ts = j.crew.concat(Object.keys(j.ts || {}).filter(x => !j.crew.includes(x))).map(cid => { const t = (j.ts || {})[cid] || {}, by = b && (b.by || {})[cid], c = CL(cid);
      return `<tr class="ts"><td><b>${esc(c.name)}</b><div class="mut" style="font-size:12.5px"><a href="tel:${esc(c.phone || '')}">${esc(c.phone || '')}</a></div></td>
        <td>${t.omw ? hm(t.omw) : '—'}</td><td>${after ? `<input id="tin${cid}" data-tin="${cid}" value="${t.in ? hm(t.in) : ''}" aria-label="Clock in">` : t.in ? hm(t.in) : '—'}${t.in ? `<div><span class="chip ${t.in_ok ? 'ok' : 'amb'}" style="font-size:11px">${t.in_ok ? '📍 at the home' : '📍 ' + (t.in_km == null ? 'no location' : B.mi(t.in_km) + ' away')}</span></div>` : ''}</td>
        <td>${after ? `<input id="tout${cid}" data-tout="${cid}" value="${t.out ? hm(t.out) : ''}" aria-label="Clock out">` : t.out ? hm(t.out) : '—'}</td><td>${by ? B.hm(by.min) + ' → <b>' + B.hh(by.h) + '</b> · ' + money(by.amt) : '—'}${t.edited ? `<div class="mut" style="font-size:12px">fixed: ${esc(t.edited.reason)}</div>` : ''}</td>
        <td>${after ? `<button class="btn sm" data-tfix="${cid}">Fix times</button>` : ''}</td></tr>`; }).join('');
    d.firstChild.innerHTML = `<button class="x" data-closed aria-label="Close">✕</button>
      <div class="row" style="gap:10px;margin-right:50px"><h2 style="margin:0">${j.id}</h2><span class="chip ${j.status === 'issue' ? 'red' : j.status === 'cancelled' ? 'gray' : ['done', 'complete'].includes(j.status) ? 'ok' : 'amb'}">${ST[j.status]}</span>${j.repeat_of ? `<span class="chip gold">repeat of ${j.repeat_of}</span>` : ''}${j.reclean_of ? `<span class="chip gold">re-clean of ${j.reclean_of}</span>` : ''}</div>
      <p class="mut" style="margin:4px 0 12px">${B.day(j.start)}, ${B.time(j.start)}–${B.time(j.end)} · ${q.crew > 1 ? '2 cleaners × ' : ''}${B.hh(q.hours)}${j.ext_h ? ' + ' + B.hh(j.ext_h) + ' approved' : ''} · booked <span data-ago="${j.created}">${B.ago(j.created)}</span></p>
      ${acts.length ? `<div class="row wrapx" style="gap:8px;margin-bottom:12px">${acts.join('')}</div>` : ''}
      ${j.issue ? `<div class="alert red"><b>Customer report</b> <span data-ago="${j.issue.at}">${B.ago(j.issue.at)}</span>: ${esc(j.issue.text)}${j.issue.state !== 'open' ? `<br>Resolved: <b>${j.issue.state}</b>${j.issue.refund ? ' ' + money(j.issue.refund) : ''}${j.issue.reclean ? ' → ' + j.issue.reclean : ''}` : ''}</div>` : ''}
      ${(j.reports || []).map(r => `<div class="alert ${r.kind === 'safety' ? 'red' : ''}"><b>Cleaner report · ${r.kind}</b> <span data-ago="${r.at}">${B.ago(r.at)}</span>: ${esc(r.text)}</div>`).join('')}
      ${j.ext ? `<div class="alert">⏱️ +${j.ext.mins} min asked by ${esc(CL(j.ext.by).name)}${j.ext.why ? ': “' + esc(j.ext.why) + '”' : ''} · <b>${String(j.ext.state).replace('_', ' ')}</b></div>` : ''}
      <div class="card"><h3>Crew & timesheet</h3>
        ${['booked', 'on_way', 'working'].includes(j.status) ? `<div class="row wrapx" style="gap:8px;margin-bottom:10px">${[0, 1].slice(0, q.crew).map(i => `<select data-asel="${i}" aria-label="Cleaner ${i + 1}" style="max-width:300px"><option value="">${i ? 'Second cleaner…' : 'Cleaner…'}</option>${elig.map(e => `<option value="${e.x.id}" ${j.crew[i] === e.x.id ? 'selected' : ''}>${esc(e.x.name)} · ${B.mi(e.km)} · ${NOW[e.s ? e.s.s : 'off']}</option>`).join('')}</select>`).join('')}<button class="btn sm pri" data-assign>Set crew</button></div>` : ''}
        <table class="t"><thead><tr><th>Cleaner</th><th>On the way</th><th>In</th><th>Out</th><th>Paid time</th><th><span class="sr">Actions</span></th></tr></thead><tbody>${ts || '<tr><td colspan="6" class="mut">No cleaner yet.</td></tr>'}</tbody></table>
        ${after ? '<p class="mut" style="font-size:13px;margin:8px 0 0">Fix a forgotten clock-out with the 24-hour clock (e.g. 15:40). Bill and pay are worked out again; locked once that pay is sent.</p>' : ''}</div>
      <div class="grid2"><div class="card"><h3>Customer</h3><b>${esc(j.customer.name)}</b><div><a href="tel:${esc(j.customer.phone)}">${esc(j.customer.phone)}</a>${j.customer.email ? ` · <a href="mailto:${esc(j.customer.email)}">${esc(j.customer.email)}</a>` : ''}</div>
        <div style="margin-top:6px">${esc(j.address)}${j.unit ? ', ' + esc(j.unit) : ''}, ${j.zip}<div class="mut" style="font-size:13px">${esc(j.area)}${j.exact ? '' : ' · placed by ZIP only'} · <a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(j.address + ' ' + j.zip)}" target="_blank" rel="noopener">map</a></div></div>
        ${j.access ? `<p style="margin:8px 0 0"><b>Access:</b> ${esc(j.access)}</p>` : ''}${j.notes ? `<p style="margin:6px 0 0"><b>Notes:</b> ${esc(j.notes)}</p>` : ''}
        <p style="margin:8px 0 0">${B.typeName(j.req)} · ${B.size(j.req)} · ${B.cleanName(j.req.clean)} · ${B.freqName(q.freq)}${j.req.pets ? ' · pets' : ''}${j.req.cond === 'extra' ? ' · needs extra work' : ''}</p></div>
        <div class="card"><h3>Money</h3><table class="lines">${b ? `<tr><td>Worked (billed)</td><td>${B.hh(b.ch)} of ${B.hh(b.cap)}</td></tr><tr><td>${B.hh(b.ch)} × ${money(q.rate)}</td><td>${money(b.subtotal)}</td></tr>${b.discount ? `<tr><td>Plan discount</td><td>−${money(b.discount)}</td></tr>` : ''}${b.fee ? `<tr><td>Late-cancel fee</td><td>${money(b.fee)}</td></tr>` : ''}<tr class="tot"><td>Customer pays</td><td>${money(b.total)}</td></tr>${b.saved > 0 ? `<tr><td class="mut">Saved vs booked</td><td class="mut">${money(b.saved)}</td></tr>` : ''}`
          : q.lines.map(l => `<tr><td>${B.lineName(l)}</td><td>${l.amt < 0 ? '−' + money(-l.amt) : money(l.amt)}</td></tr>`).join('') + `<tr class="tot"><td>Most the customer pays</td><td>${money(q.total)}</td></tr>`}
          <tr><td>Cleaners get</td><td>${money(pays)}</td></tr><tr><td><b>Avenza keeps</b></td><td><b>${money((b ? b.total : q.total) - pays)}</b></td></tr></table><p class="mut" style="font-size:13px;margin:6px 0 0">Card: ${j.pay.state}${j.pay.refund ? ' · refund ' + money(j.pay.refund) : ''}</p></div></div>
      <div class="card"><h3>The customer's list</h3><ol class="prio">${(j.order || []).concat(j.wish || []).map(k => { const [a, s2] = B.item(k, j.tasks, 'en'), c2 = (j.check || {})[k]; return `<li class="${c2 ? c2.s : ''}"><div class="grow"><b>${esc(a)}${(j.wish || []).includes(k) ? ' <span class="chip gray" style="font-size:11px">if time</span>' : ''}</b><small>${c2 ? (c2.s === 'done' ? '✓ ' + B.time(c2.at) : 'not reached') : esc(s2 || '')}</small></div></li>`; }).join('')}</ol>
        ${j.video ? `<button class="btn sm" data-avid>▶ Play customer video</button><div id="avbox"></div>` : ''}${pic(j.photos, 'Customer photos')}${pic(j.before, 'Before')}${pic(j.after, 'After')}${j.issue ? pic(j.issue.photos, 'Customer problem photos') : ''}
        ${j.cust_rating ? `<p class="mut" style="font-size:13px;margin:6px 0 0">Cleaner rated this home ${j.cust_rating.stars}★</p>` : ''}${j.review ? `<p style="margin:8px 0 0">Customer review: <span style="color:var(--gold)">${B.stars(j.review.stars)}</span> ${esc(j.review.text || '')}</p>` : ''}</div>
      <div class="card"><div class="row sp"><h3 style="margin:0">Chat (${j.chat.length})</h3><span class="chip gray">you see originals + translations</span></div>
        <div class="chat" id="achat" style="max-height:340px">${j.chat.map(m => `<div class="msg ${m.from === 'brilla' ? 'me' : m.from === 'cleaner' ? 'br' : ''} ${(m.flags || []).filter(x => x !== 'contact').length ? 'flag' : ''}"><span class="who">${m.from === 'brilla' ? 'Brilla' : m.from === 'cleaner' ? esc(CL(m.cid).name) : esc(j.customer.name.split(' ')[0])} · ${m.lang || ''}</span>${esc(m.text)}${m.tr && m.tr.en && m.lang !== 'en' ? `<span class="orig">EN: ${esc(m.tr.en)}</span>` : ''}${m.raw ? `<span class="raw">Before hiding: ${esc(m.raw)}</span>` : ''}<time>${B.time(m.at)}</time></div>`).join('') || '<p class="mut">No messages.</p>'}</div>
        <div class="send"><label class="sr" for="amsg">Message as Brilla</label><textarea id="amsg" placeholder="Message as Brilla (everyone sees it, translated)…">${esc(keep.msg)}</textarea><button class="btn pri" data-amsg aria-label="Send">➤</button></div></div>
      <div class="card"><h3>Timeline</h3><ol class="tl">${j.log.slice().reverse().map(l => `<li class="on"><i></i><b>${esc(l.what)}</b> <small class="mut">${B.when(l.at)} · ${esc(l.who === 'brilla' ? 'Brilla' : l.who === 'customer' ? 'customer' : CL(l.who).name)}${l.x ? ' · ' + esc(Object.entries(l.x).filter(e => e[1] != null && typeof e[1] !== 'object').map(e => e[0] + ': ' + e[1]).join(', ')) : ''}</small></li>`).join('')}</ol></div>
      <div class="card"><h3>Private note</h3><textarea id="anote" placeholder="Only Avenza sees this">${esc(keep.note != null ? keep.note : j.note || '')}</textarea><button class="btn sm" data-anote style="margin-top:8px">Save note</button></div>`;
    $$('img[data-mid]', d).forEach(async im => { try { im.src = await B.media(im.dataset.mid, {pin: PIN}); } catch (e) {} });
    const ac = $('#achat'); if (ac) ac.scrollTop = ac.scrollHeight; d.firstChild.scrollTop = keep.scroll;
    if (keep.foc && $('#' + keep.foc)) $('#' + keep.foc).focus();
  }
  function dist(a, b) { if (!a || !b) return 99; const r = Math.PI / 180, dl = (b[0] - a[0]) * r, dn = (b[1] - a[1]) * r, h = Math.sin(dl / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dn / 2) ** 2; return 12742 * Math.asin(Math.sqrt(h)); }
  async function A(d, okMsg) { const r = await api(Object.assign({pin: PIN}, d)); if (!r.ok) { if (r.error !== 'busy') B.toast('⚠️ ' + r.error); } else if (okMsg) B.toast(okMsg); v = ''; await load(); return r; }
  function resolveSheet(j) {
    const days = [], sl = []; for (let i = 1; i < 8; i++) days.push(B.dateKey(Date.now() + i * 864e5)); for (let m = 480; m <= 1020; m += 30) sl.push(String(Math.floor(m / 60)).padStart(2, '0') + ':' + (m % 60 ? '30' : '00'));
    const s = B.sheet(`<h3>Resolve ${j.id}</h3><p>“${esc(j.issue.text)}”</p><div class="opts" style="margin:10px 0"><button class="opt" data-how="reclean" aria-pressed="true"><b>Free re-clean</b><small class="mut">Same crew first, inside their schedule; they're paid for the time</small></button><button class="opt" data-how="refund" aria-pressed="false"><b>Partial refund</b></button><button class="opt" data-how="close" aria-pressed="false"><b>Close without action</b><small class="mut">e.g. sorted out on the phone</small></button></div>
      <div id="rcx" class="row"><select id="rcd">${days.map(k => `<option value="${k}">${B.dshort(dms(k))}</option>`).join('')}</select><select id="rcs">${sl.map(x => `<option value="${x}" ${x === j.slot ? 'selected' : ''}>${B.slot(x)}</option>`).join('')}</select></div>
      <label class="field hide" id="rfx"><span>Refund amount</span><input id="rfa" type="number" min="0" max="${(j.bill || j.quote).total}" value="${Math.round((j.bill || j.quote).total * 0.25)}"></label>
      <label class="field"><span>Note to the customer</span><input id="rfn" placeholder="Sorry about that, we'll make it right."></label><button class="btn pri full" data-rgo>Resolve</button>`);
    let how = 'reclean';
    s.addEventListener('click', async e => { const h = e.target.closest('[data-how]'); if (h) { how = h.dataset.how; $$('[data-how]', s).forEach(x => x.setAttribute('aria-pressed', x === h)); $('#rcx', s).classList.toggle('hide', how !== 'reclean'); $('#rfx', s).classList.toggle('hide', how !== 'refund'); }
      if (e.target.closest('[data-rgo]')) { s.close(); await A({a: 'a_resolve', id: j.id, how, date: $('#rcd', s).value, slot: $('#rcs', s).value, amount: +$('#rfa', s).value, note: $('#rfn', s).value}, 'Resolved'); } });
  }
  function readySheet(cid, key) {
    const s = B.sheet(`<h3>Cash ready for ${esc(CL(cid).name)}</h3><p class="mut">They get a notification with where and when to pick it up.</p><label class="field"><span>Where and when</span><input id="prn" placeholder="e.g. Friday 5 pm at the office"></label><button class="btn pri full" data-prgo>Tell them</button>`);
    s.addEventListener('click', async e => { if (e.target.closest('[data-prgo]')) { const note = $('#prn', s).value; s.close(); await A({a: 'a_payout', cid, week: key, state: 'ready', method: 'cash', note}, 'They\'ve been told'); } });
  }

  document.addEventListener('click', async e => {
    const tb = e.target.closest('[data-tab]'); if (tb && !e.target.closest('.drawer')) { tab = tb.dataset.tab; draw(); return; }
    const ak = e.target.closest('[data-ack]'); if (ak) { e.stopPropagation(); const [id, k] = ak.dataset.ack.split('|'); return A({a: 'a_ack', id, k}); }
    const jb = e.target.closest('[data-job]'); if (jb && !e.target.closest('.drawer')) { open = jb.dataset.job; history.replaceState(null, '', '#' + open); drawer(open); return; }
    if (e.target.closest('[data-closed]') || e.target.id === 'drw') { open = null; history.replaceState(null, '', location.pathname); $('#drw').remove(); return; }
    const j = open && D.jobs.find(x => x.id === open);
    if (j && e.target.closest('.drawer')) {
      if (e.target.closest('[data-resolve]')) return resolveSheet(j);
      if (e.target.closest('[data-acancel]')) { if (await B.confirm('Cancel ' + j.id + '?', 'The customer and cleaners are told. The card is not charged.', 'Cancel job', 'Keep', true)) A({a: 'a_cancel', id: j.id, reason: 'Cancelled by Brilla'}, 'Cancelled'); return; }
      if (e.target.closest('[data-assign]')) { const crew = $$('[data-asel]').map(s => s.value).filter(Boolean); if (!crew.length) return B.toast('Choose a cleaner');
        const r = await A({a: 'a_assign', id: j.id, crew}, 'Crew set');
        if (!r.ok && r.error === 'busy') { if (await B.confirm('Outside their schedule', r.busy.map(x => CL(x).name).join(', ') + ' isn\'t free then (schedule, another job, or day limit). Book anyway? Call them first.', 'Book anyway', 'Cancel')) await A({a: 'a_assign', id: j.id, crew, force: true}, 'Crew set'); } return; }
      const tf = e.target.closest('[data-tfix]'); if (tf) { const cid = tf.dataset.tfix, tin = $(`[data-tin="${cid}"]`).value.trim(), tout = $(`[data-tout="${cid}"]`).value.trim();
        if (!/^\d{1,2}:\d{2}$/.test(tin) || !/^\d{1,2}:\d{2}$/.test(tout)) return B.toast('Use the 24-hour clock, e.g. 09:00 and 15:40');
        const s = B.sheet(`<h3>Fix ${esc(CL(cid).name)}'s times</h3><p>${esc(tin)} → ${esc(tout)}</p><label class="field"><span>Why (they see it on their pay)</span><input id="tfr" placeholder="e.g. Forgot to clock out, confirmed by phone"></label><button class="btn pri full" data-tgo>Save times</button>`);
        s.addEventListener('click', async ev => { if (!ev.target.closest('[data-tgo]')) return; const reason = $('#tfr', s).value.trim(); if (!reason) return B.toast('Add a reason'); s.close(); await A({a: 'a_time', id: j.id, cid, in: tin, out: tout, reason}, 'Times fixed · bill and pay updated'); }); return; }
      if (e.target.closest('[data-amsg]')) { const t = $('#amsg').value.trim(); if (!t) return; $('#amsg').value = ''; return A({a: 'a_msg', id: j.id, text: t}); }
      if (e.target.closest('[data-anote]')) return A({a: 'a_note', id: j.id, note: $('#anote').value}, 'Saved');
      if (e.target.closest('[data-avid]')) { $('#avbox').innerHTML = '<span class="spin"></span>'; try { $('#avbox').innerHTML = `<video src="${await B.media(j.video.parts, {pin: PIN}, j.video.mime)}" controls autoplay muted playsinline style="width:100%;border-radius:12px;margin-top:10px;background:#000"></video>`; } catch (er) { $('#avbox').textContent = 'Could not load the video.'; } return; }
      const im = e.target.closest('img[data-mid]'); if (im && im.src) return B.sheet(`<img src="${im.src}" alt="" style="width:100%;border-radius:12px;margin-top:30px">`);
    }
    const cs = e.target.closest('[data-cst]'); if (cs) { const [cid, status] = cs.dataset.cst.split('|'); if (status === 'paused' && !await B.confirm('Pause ' + CL(cid).name + '?', 'Their booked jobs move to other cleaners automatically.', 'Pause', 'Cancel', true)) return; return A({a: 'a_cleaner', cid, status}, status === 'approved' ? 'Approved · they can set their hours now' : 'Paused'); }
    const w9 = e.target.closest('[data-w9]'); if (w9) return A({a: 'a_cleaner', cid: w9.dataset.w9, w9: true}, 'W-9 marked received');
    const idv = e.target.closest('[data-idv]'); if (idv) { try { B.sheet(`<h3>ID photo</h3><img src="${await B.media(idv.dataset.idv, {pin: PIN})}" alt="ID" style="width:100%;border-radius:12px">`); } catch (er) { B.toast('Could not load'); } return; }
    const rl = e.target.closest('[data-relink]'); if (rl) { if (!await B.confirm('New sign-in link for ' + CL(rl.dataset.relink).name + '?', 'Their old phone gets signed out. Send them the link by text.', 'Make link', 'Cancel')) return;
      const r = await A({a: 'a_cleaner', cid: rl.dataset.relink, relink: true}); if (r.link) { const s = B.sheet(`<h3>Sign-in link</h3><p class="mut">Send this to ${esc(CL(rl.dataset.relink).name)}. It works once per phone.</p><input readonly value="${esc(r.link)}" id="lnk"><button class="btn pri full" style="margin-top:10px" data-copy>Copy</button>`); s.querySelector('[data-copy]').onclick = () => { navigator.clipboard && navigator.clipboard.writeText(r.link); B.toast('Copied'); }; } return; }
    const pr = e.target.closest('[data-pready]'); if (pr) { const [cid, key] = pr.dataset.pready.split('|'); return readySheet(cid, key); }
    const bv = e.target.closest('[data-bankv]'); if (bv) { const c = CL(bv.dataset.bankv), k = c.bank; B.sheet(`<h3>🏦 ${esc(c.name)}'s bank account</h3><table class="t"><tr><td>Name on account</td><td><b>${esc(k.holder)}</b></td></tr><tr><td>Bank</td><td>${esc(k.bank || '—')}</td></tr><tr><td>Routing</td><td><b style="font-family:monospace;font-size:16px">${esc(k.routing)}</b></td></tr><tr><td>Account</td><td><b style="font-family:monospace;font-size:16px">${esc(k.acct)}</b></td></tr><tr><td>Type</td><td>${k.type}</td></tr></table><p class="mut" style="font-size:13px">Send the deposit from your bank (ACH / bill pay), then tap "Mark deposited". Saved ${B.dshort(k.at)}.</p>`); return; }
    const ps = e.target.closest('[data-psent]'); if (ps) { const [cid, key, m] = ps.dataset.psent.split('|'); if (await B.confirm(m === 'cash' ? 'Cash handed over?' : m === 'bank' ? 'Deposit sent?' : 'Zelle sent?', CL(cid).name + ' sees today\'s date and confirms they got it.', m === 'cash' ? 'Yes, handed over' : m === 'bank' ? 'Yes, deposit sent' : 'Yes, Zelle sent', 'Cancel')) A({a: 'a_payout', cid, week: key, state: 'sent', method: m}, 'Marked · ' + CL(cid).name + ' is notified'); return; }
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
