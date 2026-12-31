// Brilla shared code: relay calls, language, money and dates, photo and video uploads, notifications, small UI pieces.
(function () {
  const RELAY = 'https://script.google.com/macros/s/AKfycbzOriaDl9mRWhRdKAwHyTLXRYxEE-nv1f3y6z02ve2OMhSRyEod7_QaMZ6ImB9wAFARHw/exec';
  const B = window.B = {};
  const get = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
  const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  B.get = get; B.put = put;
  B.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  B.$ = (s, r) => (r || document).querySelector(s); B.$$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  B.sleep = ms => new Promise(r => setTimeout(r, ms));

  // ---- relay ----
  // Instant feedback: the button you tapped shows a spinner (and ignores more taps) while the relay answers.
  let tap = null, inflight = 0;
  document.addEventListener('click', e => { const b = e.target.closest('button,.btn,[role=button]'); if (b) tap = {el: b, at: Date.now()}; }, true);
  function busy(on, el) {
    let bar = document.getElementById('busybar');
    if (!bar) { bar = document.createElement('div'); bar.id = 'busybar'; bar.setAttribute('aria-hidden', 'true'); document.body.appendChild(bar); }
    inflight += on ? 1 : -1; bar.classList.toggle('on', inflight > 0);
    if (el) { el.classList.toggle('busy', on); el.toggleAttribute('aria-busy', on); if (on) el.dataset.wasDis = el.disabled ? 1 : ''; el.disabled = on || el.dataset.wasDis === '1'; }
  }
  B.api = async function (d, opt = {}) {
    const el = tap && Date.now() - tap.at < 700 && tap.el.isConnected ? tap.el : null, user = !!el || opt.busy; tap = null;
    if (user) busy(true, el);
    try { return await api0(d, opt); } finally { if (user) busy(false, el); }
  };
  async function api0(d, opt) {
    let last;
    for (let i = 0; i < (opt.tries || 2); i++) {
      const ac = new AbortController(), t = setTimeout(() => ac.abort(), opt.timeout || 30000);
      try {
        const r = await fetch(RELAY, {method: 'POST', headers: {'Content-Type': 'text/plain;charset=utf-8'}, body: JSON.stringify(d), signal: ac.signal, redirect: 'follow'});
        clearTimeout(t); const j = await r.json(); B.online(true); return j;
      } catch (e) { clearTimeout(t); last = e; await B.sleep(800 * (i + 1)); }
    }
    B.online(false); return {ok: false, error: 'offline', offline: true};
  }
  B.relayURL = RELAY;
  let wasOn = true;
  B.online = function (on) { if (on === wasOn) return; wasOn = on; let el = B.$('#offline');
    if (!el) { el = document.createElement('div'); el.id = 'offline'; el.setAttribute('role', 'status');
      el.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:70;background:#7A1A14;color:#fff;text-align:center;padding:8px;font-weight:600;font-size:14px'; document.body.appendChild(el); }
    el.textContent = B.t('No connection. Retrying…', 'Sin conexión. Reintentando…'); el.hidden = on; };
  // repeats fn while the page is visible; right away when it comes back
  B.poll = function (fn, ms) { let tm = 0, busy = false, dead = false;
    const run = async () => { clearTimeout(tm); if (dead) return; if (!busy && !document.hidden) { busy = true; try { await fn(); } catch (e) { console.error(e); } busy = false; } if (!dead) tm = setTimeout(run, ms); };
    const vis = () => { if (!document.hidden) run(); };
    document.addEventListener('visibilitychange', vis); run();
    return {now: run, stop: () => { dead = true; clearTimeout(tm); document.removeEventListener('visibilitychange', vis); }}; };
  B.cfg = async function () {
    const c = get('br-cfg', null); if (c && c.at > Date.now() - 10 * 60000) return c.d;
    const r = await B.api({a: 'cfg'}); if (r.ok) { put('br-cfg', {at: Date.now(), d: r}); return r; }
    return c ? c.d : {cfg: BR_DEFAULTS, reviews: [], zips: [], rating: null, count: 0};
  };

  // ---- language ----
  const LK = 'br-lang' + (document.documentElement.dataset.app ? '-' + document.documentElement.dataset.app : '');
  B.lang = get(LK, null) || document.documentElement.dataset.lang || ((navigator.language || '').startsWith('es') ? 'es' : 'en');
  B.t = (en, es) => B.lang === 'es' ? es : en;
  B.setLang = l => { B.lang = l; put(LK, l); document.documentElement.lang = l; };
  document.documentElement.lang = B.lang;
  B.money = n => '$' + (Math.round(Number(n) * 100) / 100).toFixed(Number(n) % 1 ? 2 : 0);
  const loc = () => B.lang === 'es' ? 'es-US' : 'en-US', TZ = 'America/New_York';
  B.day = ms => new Date(ms).toLocaleDateString(loc(), {weekday: 'long', month: 'long', day: 'numeric', timeZone: TZ});
  B.dayName = u => new Date(Date.UTC(2024, 0, u, 12)).toLocaleDateString(loc(), {weekday: 'long', timeZone: 'UTC'});   // 1 = Monday (Jan 1 2024 was a Monday)
  B.dshort = ms => new Date(ms).toLocaleDateString(loc(), {weekday: 'short', month: 'short', day: 'numeric', timeZone: TZ});
  B.time = ms => new Date(ms).toLocaleTimeString(loc(), {hour: 'numeric', minute: '2-digit', timeZone: TZ});
  B.when = ms => B.dshort(ms) + ' · ' + B.time(ms);
  B.ago = ms => { const s = Math.round((Date.now() - ms) / 1000); if (s < 60) return B.t('just now', 'ahora');
    const m = Math.round(s / 60); if (m < 60) return B.t(m + ' min ago', 'hace ' + m + ' min'); const h = Math.round(m / 60); if (h < 24) return B.t(h + ' h ago', 'hace ' + h + ' h'); return B.dshort(ms); };
  B.hrs = m => { const h = Math.round(m / 30) / 2; return B.t(h + (h === 1 ? ' hour' : ' hours'), h + (h === 1 ? ' hora' : ' horas')); };
  B.slot = s => { const [h, m] = s.split(':').map(Number); return B.time(Date.UTC(2027, 0, 5, h + 5, m)); };
  B.dateKey = ms => new Date(ms).toLocaleDateString('en-CA', {timeZone: TZ});
  B.mi = km => km == null ? '' : (Math.round(km / 1.609 * 10) / 10) + ' mi';

  // hours: 4.5 -> "4.5 h"; minutes worked -> "4 h 10 m"
  B.hh = h => (Math.round(h * 100) / 100) + ' h';
  B.hm = m => { m = Math.round(m || 0); const h = Math.floor(m / 60), r = m % 60; return (h ? h + ' h' : '') + (h && r ? ' ' : '') + (r || !h ? r + ' m' : ''); };
  const X = {oven: ['Inside the oven', 'Dentro del horno'], fridge: ['Inside the fridge', 'Dentro del refrigerador'], cabinets: ['Inside cabinets', 'Dentro de gabinetes'],
    baseboards: ['Baseboards', 'Zócalos'], laundry: ['Laundry (wash & fold)', 'Lavar y doblar ropa'], windows: ['Inside windows', 'Ventanas por dentro'],
    organize: ['Tidy & organize', 'Ordenar y organizar'], blinds: ['Dust blinds', 'Limpiar persianas']};
  B.X = X; B.xName = k => { const x = X[k] || [k, k]; return B.t(x[0], x[1]); };
  // why the suggested hours are what they are
  B.partName = function (p) {
    const k = p.k;
    if (k === 'house') return B.t('Your home', 'Tu casa'); if (k === 'bath') return B.t('Bathrooms', 'Baños'); if (k === 'bathbed') return B.t('Bathrooms + bedrooms', 'Baños + recámaras');
    if (k === 'clean_deep') return B.t('Deep clean', 'Limpieza profunda'); if (k === 'clean_move') return B.t('Move-in / move-out', 'Mudanza');
    if (k === 'cond') return B.t('Needs extra work', 'Necesita trabajo extra'); if (k === 'pets') return B.t('Pets', 'Mascotas'); if (k === 'first') return B.t('First visit (always slower)', 'Primera visita (siempre más lenta)');
    if (k.startsWith('x_')) return B.xName(k.slice(2)) + (p.n > 1 ? ' ×' + p.n : '');
    return k;
  };
  B.lineName = function (l) {
    const k = l.k;
    if (k === 'hours') return B.t(l.n + ' cleaner-hours × ' + B.money(l.rate), l.n + ' horas × ' + B.money(l.rate));
    if (k.startsWith('freq_')) return B.t({weekly: 'Weekly plan −15%', biweekly: 'Every 2 weeks −10%', monthly: 'Monthly plan −5%'}[k.slice(5)], {weekly: 'Plan semanal −15%', biweekly: 'Cada 2 semanas −10%', monthly: 'Plan mensual −5%'}[k.slice(5)]);
    return k;
  };
  // one line of the cleaning list: bath1, bed2, kitchen, x_oven, w_fridge, t1 (customer's own task), wt1 (own wish)
  B.item = function (k, tasks, viewerLang) {
    let m;
    if ((m = /^bath(\d+)$/.exec(k))) return [B.t('Bathroom ' + m[1], 'Baño ' + m[1]), B.t('Toilet, shower/tub, sink & mirror, floor', 'Inodoro, ducha/tina, lavabo y espejo, piso')];
    if ((m = /^bed(\d+)$/.exec(k))) return [B.t('Bedroom ' + m[1], 'Recámara ' + m[1]), B.t('Dust, make the bed, floor', 'Polvo, tender la cama, piso')];
    if (k === 'kitchen') return [B.t('Kitchen', 'Cocina'), B.t('Counters, stove top, sink, outside of appliances, floor', 'Encimeras, estufa, fregadero, exterior de aparatos, piso')];
    if (k === 'living') return [B.t('Living & dining', 'Sala y comedor'), B.t('Dust, surfaces, cushions', 'Polvo, superficies, cojines')];
    if (k === 'floors') return [B.t('Floors', 'Pisos'), B.t('Vacuum and mop throughout', 'Aspirar y trapear todo')];
    if (k.startsWith('x_') || k.startsWith('w_')) return [B.xName(k.slice(2)), k[0] === 'w' ? B.t('If time allows', 'Si sobra tiempo') : B.t('Add-on', 'Extra')];
    const t = (tasks || {})[k]; if (t) { const mine = !viewerLang || viewerLang === B.lang; return [mine || !t.tr ? t.text : t.tr, k[0] === 'w' ? B.t('If time allows · their words', 'Si sobra tiempo · sus palabras') : B.t('Their own request', 'Pedido del cliente')]; }
    return [k, ''];
  };
  B.typeName = (r) => r.type === 'bath' ? B.t('Bathrooms only', 'Solo baños') : r.type === 'bathbed' ? B.t('Bathrooms + bedrooms', 'Baños + recámaras') : B.t('Complete home', 'Casa completa');
  B.size = r => r.type === 'bath' ? B.t(r.baths + ' bath', r.baths + ' baño' + (r.baths > 1 ? 's' : '')) : B.t(r.beds + ' bed · ' + r.baths + ' bath', r.beds + ' rec. · ' + r.baths + ' baño' + (r.baths > 1 ? 's' : ''));
  B.cleanName = c => ({standard: B.t('Standard clean', 'Limpieza estándar'), deep: B.t('Deep clean', 'Limpieza profunda'), move: B.t('Move-in / move-out', 'Mudanza')})[c] || c;
  B.freqName = f => ({once: B.t('One time', 'Una vez'), weekly: B.t('Weekly', 'Semanal'), biweekly: B.t('Every 2 weeks', 'Cada 2 semanas'), monthly: B.t('Monthly', 'Mensual')})[f] || f;

  // ---- photos & video ----
  B.shrink = function (file, max = 1400, q = 0.82) {
    return new Promise((res, rej) => { const u = URL.createObjectURL(file), im = new Image();
      im.onload = () => { const s = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
        c.width = Math.round(im.naturalWidth * s); c.height = Math.round(im.naturalHeight * s); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
        c.toBlob(b => { URL.revokeObjectURL(u); b ? res(b) : rej(new Error('photo')); }, 'image/jpeg', q); };
      im.onerror = () => { URL.revokeObjectURL(u); rej(new Error('photo')); }; im.src = u; });
  };
  const b64 = blob => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1] || ''); r.onerror = rej; r.readAsDataURL(blob); });
  // uploads in parts of about 4 MB; returns the part ids in order
  B.upload = async function (blob, onp) {
    const PART = 4 * 1024 * 1024, n = Math.max(1, Math.ceil(blob.size / PART)), ids = [];
    if (n > 7) throw new Error('big');
    for (let i = 0; i < n; i++) {
      const r = await B.api({a: 'up', mime: blob.type || 'application/octet-stream', b64: await b64(blob.slice(i * PART, (i + 1) * PART))}, {timeout: 120000, tries: 3});
      if (!r.ok) throw new Error(r.error || 'upload'); ids.push(r.id); onp && onp((i + 1) / n);
    }
    return ids;
  };
  B.uploadPhoto = async (file) => (await B.upload(await B.shrink(file)))[0];
  const mcache = {};
  B.media = async function (ids, auth, mime) {
    ids = [].concat(ids); const key = ids.join(','); if (mcache[key]) return mcache[key];
    const parts = [];
    for (const id of ids) { const r = await B.api(Object.assign({a: 'media', id}, auth), {timeout: 90000}); if (!r.ok) throw new Error(r.error);
      const bin = atob(r.b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); parts.push(u); mime = mime || r.mime; }
    return (mcache[key] = URL.createObjectURL(new Blob(parts, {type: mime})));
  };
  B.videoInfo = file => new Promise(res => { const v = document.createElement('video'), u = URL.createObjectURL(file); v.preload = 'metadata'; v.muted = true;
    v.onloadedmetadata = () => { res({dur: v.duration, w: v.videoWidth, h: v.videoHeight}); URL.revokeObjectURL(u); }; v.onerror = () => res(null); v.src = u; });
  // makes a phone video small enough to send: plays it into a canvas at 640 px and records that at ~0.9 Mbit/s
  B.compress = function (file, onp) {
    return new Promise(async (res, rej) => {
      const types = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp8', 'video/webm'];
      const mt = window.MediaRecorder && types.find(t => MediaRecorder.isTypeSupported(t));
      const cv = document.createElement('canvas'); if (!mt || !cv.captureStream) return res(null);
      const v = document.createElement('video'), u = URL.createObjectURL(file); v.muted = true; v.playsInline = true; v.src = u;
      v.style.cssText = 'position:fixed;left:-9999px;width:2px;height:2px'; document.body.appendChild(v);
      try { await new Promise((ok, no) => { v.onloadedmetadata = ok; v.onerror = no; }); } catch (e) { v.remove(); return res(null); }
      const s = Math.min(1, 640 / Math.max(v.videoWidth, v.videoHeight)); cv.width = Math.round(v.videoWidth * s / 2) * 2; cv.height = Math.round(v.videoHeight * s / 2) * 2;
      const g = cv.getContext('2d'), st = cv.captureStream(24), rec = new MediaRecorder(st, {mimeType: mt, videoBitsPerSecond: 900000}), ch = [];
      rec.ondataavailable = e => e.data.size && ch.push(e.data);
      rec.onstop = () => { v.remove(); URL.revokeObjectURL(u); res(new Blob(ch, {type: mt.split(';')[0]})); };
      let on = true; const draw = () => { if (!on) return; g.drawImage(v, 0, 0, cv.width, cv.height); onp && onp(Math.min(1, v.currentTime / (v.duration || 1))); requestAnimationFrame(draw); };
      v.onended = () => { on = false; setTimeout(() => rec.stop(), 200); };
      rec.start(1000); try { await v.play(); } catch (e) { on = false; rec.stop(); return; } draw();
    });
  };

  // ---- UI pieces ----
  B.toast = function (t, ms = 2800) { const el = document.createElement('div'); el.className = 'toast'; el.setAttribute('role', 'status'); el.textContent = t; document.body.appendChild(el); setTimeout(() => el.remove(), ms); };
  B.sheet = function (html, onClose) {
    const s = document.createElement('div'); s.className = 'sheet'; s.innerHTML = '<div role="dialog" aria-modal="true" style="position:relative"><button class="x" aria-label="' + B.t('Close', 'Cerrar') + '" data-close>✕</button>' + html + '</div>';
    const close = () => { s.remove(); document.removeEventListener('keydown', k); onClose && onClose(); };
    const k = e => { if (e.key === 'Escape') close(); };
    s.addEventListener('click', e => { if (e.target === s || e.target.closest('[data-close]')) close(); }); document.addEventListener('keydown', k);
    document.body.appendChild(s); const f = s.querySelector('input,textarea,select,button:not(.x)'); f && setTimeout(() => f.focus(), 50);
    s.close = close; return s;
  };
  B.confirm = (title, body, yes, no, danger) => new Promise(res => { let done = false;
    const s = B.sheet('<h3 style="margin-right:40px">' + B.esc(title) + '</h3><p class="mut">' + body + '</p><div class="row" style="margin-top:16px"><button class="btn grow" data-n>' + B.esc(no) + '</button><button class="btn grow ' + (danger ? 'red' : 'pri') + '" data-y>' + B.esc(yes) + '</button></div>', () => !done && res(false));
    s.addEventListener('click', e => { if (e.target.closest('[data-y]')) { done = true; s.close(); res(true); } if (e.target.closest('[data-n]')) { done = true; s.close(); res(false); } }); });
  B.maps = function (ll, label) {
    const q = encodeURIComponent(label), apple = 'https://maps.apple.com/?daddr=' + q + (ll ? '&ll=' + ll.join(',') : ''), goog = 'https://www.google.com/maps/dir/?api=1&destination=' + q;
    const s = B.sheet('<h3>' + B.t('Directions', 'Cómo llegar') + '</h3><p class="mut">' + B.esc(label) + '</p><div style="display:grid;gap:10px;margin-top:10px"><a class="btn pri full" target="_blank" rel="noopener" href="' + goog + '">Google Maps</a><a class="btn full" target="_blank" rel="noopener" href="' + apple + '">Apple Maps</a></div>');
    s.addEventListener('click', e => { if (e.target.closest('a')) setTimeout(s.close, 300); });
  };
  B.logo = '<svg viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" rx="11" fill="#0E6B66"/><path d="M20 7c1.2 6.4 4.6 9.8 11 11-6.4 1.2-9.8 4.6-11 11-1.2-6.4-4.6-9.8-11-11 6.4-1.2 9.8-4.6 11-11z" fill="#F2C35B"/><circle cx="30" cy="10" r="2" fill="#F2C35B"/></svg>';
  B.stars = n => '★★★★★'.slice(0, Math.round(n)) + '☆☆☆☆☆'.slice(0, 5 - Math.round(n));
  B.loc = () => new Promise(res => { if (!navigator.geolocation) return res(null);
    navigator.geolocation.getCurrentPosition(p => res([p.coords.latitude, p.coords.longitude]), () => res(null), {enableHighAccuracy: true, timeout: 12000, maximumAge: 60000}); });

  // ---- installable app + notifications ----
  B.sw = async function () { if (!('serviceWorker' in navigator)) return null; try { return await navigator.serviceWorker.register(B.swPath || 'sw.js'); } catch (e) { return null; } };
  B.canPush = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  B.iosNeedsApp = () => /iPhone|iPad|iPod/.test(navigator.userAgent) && !window.navigator.standalone && !B.canPush();
  B.push = async function (kind, auth) {
    if (!B.canPush()) return {ok: false, error: B.iosNeedsApp() ? 'ios' : 'unsupported'};
    if (await Notification.requestPermission() !== 'granted') return {ok: false, error: 'denied'};
    const reg = await (await B.sw(), navigator.serviceWorker.ready);
    let key = get('br-vapid', null); if (!key) { const r = await fetch(RELAY + (RELAY.includes('?') ? '&' : '?') + 'vapid=1').then(x => x.json()).catch(() => ({})); key = r.key; if (!key) return {ok: false, error: 'offline'}; put('br-vapid', key); }
    const raw = atob(key.replace(/-/g, '+').replace(/_/g, '/')), app = Uint8Array.from(raw, c => c.charCodeAt(0));
    let s = await reg.pushManager.getSubscription(); if (!s) s = await reg.pushManager.subscribe({userVisibleOnly: true, applicationServerKey: app});
    const r = await B.api(Object.assign({a: 'sub', kind, sub: s.toJSON()}, auth)); if (r.ok) put('br-push-' + kind, Date.now()); return r;
  };
  B.pushOn = kind => B.canPush() && Notification.permission === 'granted' && !!get('br-push-' + kind, 0);
})();
