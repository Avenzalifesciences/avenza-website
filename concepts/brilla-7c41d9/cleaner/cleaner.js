// Brilla Pro: the cleaner's app. Spanish first. Sign up, "Taking jobs", offers, the job step by step, chat, earnings.
(function () {
  const {$, $$, esc, t, money, api} = B, app = $('#app'), tabs = $('#tabs');
  B.swPath = '../sw.js';
  $('#lg').innerHTML = B.logo;
  let A = B.get('brk-auth', null), S = null, v = '', tab = 'offers', openJob = null, seenOffers = new Set(B.get('brk-seen', [])), chatN = {}, poller = null;
  const auth = () => ({cid: A.cid, ck: A.ck});
  // a sign-in link from Brilla (#login=CL-01.key) moves the account to this phone
  const lm = location.hash.match(/login=(CL-\d+)\.(\w+)/);
  if (lm) { A = {cid: lm[1], ck: lm[2]}; B.put('brk-auth', A); history.replaceState(null, '', location.pathname); }
  const paintTop = () => { $('#langBtn').textContent = B.lang === 'es' ? 'EN' : 'ES'; $('#sub').textContent = t('For cleaners', 'Para limpiadoras'); };
  $('#langBtn').onclick = async () => { B.setLang(B.lang === 'es' ? 'en' : 'es'); paintTop(); if (A && S) api(Object.assign({a: 'k_prefs', lang: B.lang}, auth())); draw(); };
  paintTop();

  const ROOM = (x) => {
    const n = x.n, M = {bath: [`Bathroom ${n}`, `Baño ${n}`, 'Toilet, shower/tub, sink & mirror, floor', 'Inodoro, ducha/tina, lavabo y espejo, piso'],
      bed: [`Bedroom ${n}`, `Recámara ${n}`, 'Dust, make the bed, floor', 'Polvo, tender la cama, piso'],
      kitchen: ['Kitchen', 'Cocina', 'Counters, stovetop, sink, outside of appliances, floor', 'Encimeras, estufa, fregadero, exterior de aparatos, piso'],
      living: ['Living & dining', 'Sala y comedor', 'Dust, surfaces, cushions', 'Polvo, superficies, cojines'], floors: ['Floors', 'Pisos', 'Vacuum and mop everywhere', 'Aspirar y trapear todo'],
      trash: ['Trash', 'Basura', 'Empty bins, new bags', 'Vaciar botes, bolsas nuevas'], x_oven: ['Extra: oven', 'Extra: horno', 'Inside the oven', 'Dentro del horno'],
      x_fridge: ['Extra: fridge', 'Extra: refrigerador', 'Inside, shelves out', 'Por dentro, repisas'], x_cabinets: ['Extra: cabinets', 'Extra: gabinetes', 'Inside the cabinets', 'Dentro de los gabinetes'],
      x_baseboards: ['Extra: baseboards', 'Extra: zócalos', 'All rooms', 'Todas las áreas'], x_laundry: ['Extra: laundry', 'Extra: lavandería', n + ' load(s): wash, dry, fold', n + ' carga(s): lavar, secar, doblar'],
      x_windows: ['Extra: windows', 'Extra: ventanas', n + ' windows, inside', n + ' ventanas por dentro']}[x.room] || [x.k, x.k, '', ''];
    return [t(M[0], M[1]), t(M[2], M[3])];
  };
  const inMine = (o, text, tr) => tr && o.lang !== B.lang ? tr : text;   // the customer wrote in the other language: show the translation
  const reqLine = r => B.typeName(r) + ' · ' + B.size(r) + ' · ' + B.cleanName(r.clean);
  const extrasLine = ex => Object.keys(ex || {}).filter(k => k !== 'pets').map(k => B.lineName({k: 'x_' + k, n: ex[k]})).join(', ');

  // ============ not signed in ============
  function welcome() {
    tabs.classList.add('hide');
    app.innerHTML = `<div class="bigstep"><h2>${t('Clean with Brilla', 'Trabaja con Brilla')}</h2><p class="mut" style="margin:0">${t('Independent work, on your schedule, in the Columbia area.', 'Trabajo independiente, a tu horario, en el área de Columbia.')}</p></div>
      <div class="card"><ul class="pitch" style="padding-left:20px;margin:0">
        <li><b>${t('You decide', 'Tú decides')}</b>: ${t('turn on "Taking jobs" when you want work. Say no to any job, no penalty.', 'activa "Tomando trabajos" cuando quieras trabajar. Puedes decir que no a cualquier trabajo.')}</li>
        <li><b>${t('Paid per job, every week', 'Pago por trabajo, cada semana')}</b>: ${t('you see the pay before you accept.', 'ves el pago antes de aceptar.')}</li>
        <li><b>${t('Jobs near you', 'Trabajos cerca de ti')}</b>: ${t('choose how far you go.', 'eliges qué tan lejos vas.')}</li>
        <li><b>${t('Chat in Spanish', 'Chat en español')}</b>: ${t('we translate to and from English automatically.', 'traducimos al inglés y del inglés automáticamente.')}</li></ul></div>
      <div class="act"><button class="btn pri" data-go="signup">${t('Sign up', 'Registrarme')}</button><p class="mut center" style="font-size:14px">${t('Already signed up on another phone? Ask Brilla for a sign-in link.', '¿Ya te registraste en otro teléfono? Pídele a Brilla un enlace para entrar.')}</p></div>`;
  }
  let F = {name: '', phone: '', email: '', lang: B.lang, zip: '', ll: null, radius: 15, services: [], supplies: true, car: true, id_photo: null, agree: false, w9: false};
  function signup(err) {
    const r = (k, v, lab) => `<button class="opt" data-sf="${k}" data-v="${v}" aria-pressed="${String(F[k]) === String(v)}">${lab}</button>`;
    app.innerHTML = `<h2>${t('Sign up', 'Registro')}</h2><p class="mut">${t('Takes 3 minutes. Brilla reviews it and lets you know.', 'Toma 3 minutos. Brilla lo revisa y te avisa.')}</p>
      <label class="field"><span>${t('Full name', 'Nombre completo')}</span><input data-f="name" autocomplete="name" value="${esc(F.name)}"></label>
      <label class="field"><span>${t('Mobile phone', 'Celular')}</span><input data-f="phone" type="tel" autocomplete="tel" value="${esc(F.phone)}"></label>
      <label class="field"><span>${t('Email (optional)', 'Correo (opcional)')}</span><input data-f="email" type="email" value="${esc(F.email)}"></label>
      <div class="field"><span>${t('Language for the app and texts', 'Idioma de la app')}</span><div class="radios">${r('lang', 'es', 'Español')}${r('lang', 'en', 'English')}</div></div>
      <div class="field"><span>${t('Where do you start from?', '¿Desde dónde sales?')}</span><div class="row"><input data-f="zip" inputmode="numeric" maxlength="5" placeholder="ZIP" style="width:120px" value="${esc(F.zip)}"><button class="btn sm" data-loc>📍 ${F.ll ? t('Location saved ✓', 'Ubicación guardada ✓') : t('Use my location', 'Usar mi ubicación')}</button></div></div>
      <div class="field"><span>${t('How far will you go?', '¿Qué tan lejos vas?')}</span><div class="radios">${[5, 10, 15, 25].map(x => r('radius', x, x + ' mi')).join('')}</div></div>
      <div class="field"><span>${t('Besides standard cleans, I also do', 'Además de limpieza estándar, también hago')}</span><div class="radios"><button class="opt" data-svc="deep" aria-pressed="${F.services.includes('deep')}">${t('Deep cleans', 'Limpieza profunda')}</button><button class="opt" data-svc="move" aria-pressed="${F.services.includes('move')}">${t('Move-in / move-out', 'Mudanzas')}</button></div></div>
      <div class="field"><span>${t('I bring my own supplies', 'Traigo mis propios productos')}</span><div class="radios">${r('supplies', true, t('Yes', 'Sí'))}${r('supplies', false, 'No')}</div></div>
      <div class="field"><span>${t('I have a car', 'Tengo carro')}</span><div class="radios">${r('car', true, t('Yes', 'Sí'))}${r('car', false, 'No')}</div></div>
      <div class="field"><span>${t('Photo of your ID (only Brilla sees it)', 'Foto de tu identificación (solo la ve Brilla)')}</span><label class="btn sm">${F.id_photo ? '✓ ' + t('Photo added', 'Foto agregada') : '📷 ' + t('Add photo', 'Agregar foto')}<input type="file" accept="image/*" hidden data-idp></label></div>
      <div class="card" style="font-size:14.5px;margin:16px 0"><b>${t('Independent contractor agreement (summary)', 'Acuerdo de contratista independiente (resumen)')}</b><ul style="padding-left:18px;margin:8px 0">
        <li>${t('You are not an employee. You choose when you work and which jobs you take, and you can work for others.', 'No eres empleada. Tú eliges cuándo trabajas y qué trabajos tomas, y puedes trabajar para otros.')}</li>
        <li>${t('You are paid a set amount per job, shown before you accept, paid weekly.', 'Recibes un pago fijo por trabajo, que ves antes de aceptar, cada semana.')}</li>
        <li>${t('You bring your own supplies and transportation.', 'Traes tus propios productos y transporte.')}</li>
        <li>${t('Quality standard: before & after photos and the checklist on every job; free re-clean if the customer reports a problem within 24 hours.', 'Estándar de calidad: fotos de antes y después y la lista en cada trabajo; re-limpieza gratis si el cliente reporta un problema en 24 horas.')}</li>
        <li>${t('Keep customers on Brilla: no private deals or payments with Brilla customers for 12 months.', 'Los clientes se quedan en Brilla: sin tratos ni pagos privados con clientes de Brilla por 12 meses.')}</li>
        <li>${t('Report any damage right away in the app.', 'Reporta cualquier daño de inmediato en la app.')}</li></ul></div>
      <button class="chk ${F.agree ? 'on' : ''}" data-ck="agree"><i>${F.agree ? '✓' : ''}</i><span>${t('I agree to the independent contractor agreement.', 'Acepto el acuerdo de contratista independiente.')}</span></button>
      <button class="chk ${F.w9 ? 'on' : ''}" data-ck="w9"><i>${F.w9 ? '✓' : ''}</i><span>${t('I will give Brilla a W-9 form (SSN or ITIN) before my first payment.', 'Entregaré el formulario W-9 (SSN o ITIN) antes de mi primer pago.')}</span></button>
      ${err ? `<p class="err">${esc(err)}</p>` : ''}
      <div class="act"><button class="btn pri" data-send>${t('Send', 'Enviar')}</button></div>`;
  }
  async function sendSignup() {
    const r = await api({a: 'signup', c: F});
    if (!r.ok) return signup(({name: t('Write your full name (first and last).', 'Escribe tu nombre completo (nombre y apellido).'), phone: t('Check the phone number.', 'Revisa el número de celular.'), area: t('We only work in the Columbia area (ZIPs 290–292).', 'Solo trabajamos en el área de Columbia (códigos 290–292).'),
      agree: t('Please check both boxes.', 'Marca las dos casillas.'), phone_used: t('That phone is already signed up. Ask Brilla for a sign-in link.', 'Ese celular ya está registrado. Pídele a Brilla un enlace.')})[r.error] || r.error);
    A = {cid: r.id, ck: r.ck}; B.put('brk-auth', A); B.setLang(F.lang); paintTop(); start();
  }

  // ============ signed in ============
  function start() { if (poller) poller.stop(); poller = B.poll(load, 8000); }
  async function load() {
    const r = await api(Object.assign({a: 'cl', v}, auth()));
    if (!r.ok) { if (r.error === 'login') { B.put('brk-auth', null); A = null; welcome(); } return; }
    if (r.same) return; v = r.v;
    const fresh = r.offers.filter(o => !seenOffers.has(o.id));
    if (S && fresh.length) { beep(); B.toast(t('New job offer!', '¡Nuevo trabajo disponible!')); }
    fresh.forEach(o => seenOffers.add(o.id)); B.put('brk-seen', [...seenOffers].slice(-200));
    Object.keys(r.chat).forEach(id => { const n = r.chat[id].length, last = r.chat[id][n - 1]; if (S && chatN[id] != null && n > chatN[id] && last.from !== 'cleaner') { beep(); B.toast(t('New message', 'Mensaje nuevo')); } chatN[id] = n; });
    S = r; draw();
  }
  function beep() { try { navigator.vibrate && navigator.vibrate([120, 60, 120]); const c = new (window.AudioContext || window.webkitAudioContext)(), o = c.createOscillator(), g = c.createGain(); o.frequency.value = 880; g.gain.value = .08; o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime + .25); } catch (e) {} }
  function draw() {
    if (!A) return welcome(); if (!S) { app.innerHTML = '<div class="center" style="padding:60px"><span class="spin"></span></div>'; return; }
    const me = S.me;
    if (me.status === 'pending' || me.status === 'paused' || me.status === 'removed') {
      tabs.classList.add('hide');
      app.innerHTML = `<div class="bigstep"><small class="mut">${esc(me.id)}</small><h2>${me.status === 'pending' ? t('Thanks, ' + firstName() + '! We\'re reviewing your sign-up', '¡Gracias, ' + firstName() + '! Estamos revisando tu registro') : t('Your account is paused', 'Tu cuenta está en pausa')}</h2><p class="mut" style="margin:0">${me.status === 'pending' ? t('Usually within 1–2 days. We may call you. You\'ll get a notification when you can take jobs.', 'Normalmente en 1–2 días. Podemos llamarte. Te avisaremos cuando puedas tomar trabajos.') : t('Call or message Brilla to talk about it.', 'Llama o escribe a Brilla para hablarlo.')}</p></div>
        ${pushCard()}`;
      return;
    }
    tabs.classList.remove('hide'); drawTabs();
    if (openJob) { const j = S.jobs.find(x => x.id === openJob); if (j) return jobView(j); openJob = null; }
    if (tab === 'offers') offersView(); else if (tab === 'jobs') jobsView(); else if (tab === 'earn') earnView(); else profileView();
  }
  const firstName = () => (S.me.name || '').split(' ')[0];
  function drawTabs() {
    const active = S.jobs.filter(j => ['assigned', 'on_way', 'arrived', 'in_progress'].includes(j.status)).length;
    const T = [['offers', '🧽', t('Offers', 'Ofertas'), S.offers.length], ['jobs', '📅', t('My jobs', 'Mis trabajos'), active], ['earn', '💵', t('Earnings', 'Ganancias'), 0], ['profile', '👤', t('Profile', 'Perfil'), 0]];
    tabs.innerHTML = T.map(x => `<button data-tab="${x[0]}" ${tab === x[0] && !openJob ? 'aria-current="page"' : ''}><span aria-hidden="true">${x[1]}</span>${x[2]}${x[3] ? `<i class="n">${x[3]}</i>` : ''}</button>`).join('');
  }
  function pushCard() { return B.pushOn('cleaner') ? '' : `<div class="card row" style="margin-bottom:14px"><div class="grow"><b>🔔 ${t('Turn on notifications', 'Activa los avisos')}</b><small class="mut" style="display:block">${t('So you hear about new jobs even with the phone locked.', 'Para enterarte de trabajos nuevos aunque el teléfono esté bloqueado.')}</small></div><button class="btn sm pri" data-push>${t('Turn on', 'Activar')}</button></div>`; }
  function takeCard() {
    const on = S.me.taking;
    return `<div class="take ${on ? 'on' : ''}"><span class="dot" aria-hidden="true"></span><div class="grow"><b>${on ? t('Taking jobs', 'Tomando trabajos') : t('Not taking jobs', 'No estoy tomando trabajos')}</b><small class="mut">${on ? t('Offers within ' + S.me.radius + ' mi of ' + S.me.area + ' come to you.', 'Te llegan ofertas a ' + S.me.radius + ' mi de ' + S.me.area + '.') : t('Turn it on when you\'re ready for work.', 'Actívalo cuando quieras trabajar.')}</small></div>
      <button class="sw" role="switch" aria-checked="${on}" aria-label="${t('Taking jobs', 'Tomando trabajos')}" data-take></button></div>`;
  }
  function offersView() {
    const o = S.offers;
    app.innerHTML = takeCard() + pushCard() + (o.length ? o.map(offerCard).join('') : `<div class="card center" style="padding:30px 20px"><div style="font-size:40px">🧽</div><b>${S.me.taking ? t('No offers right now', 'No hay ofertas ahora') : t('You\'re offline', 'Estás desconectada')}</b><p class="mut" style="margin:6px 0 0">${S.me.taking ? t('We\'ll let you know as soon as a job near you comes in.', 'Te avisaremos en cuanto llegue un trabajo cerca de ti.') : t('Turn on "Taking jobs" to get offers.', 'Activa "Tomando trabajos" para recibir ofertas.')}</p></div>`);
    tickOffers();
  }
  function offerCard(o) {
    return `<div class="card offer" data-offer="${o.id}"><div class="row sp"><div><div class="pay">${money(o.pay)}</div><small class="mut">${t('your pay', 'tu pago')} · ${B.hrs(o.minutes)}</small></div><div style="text-align:right"><span class="chip amb exp" data-exp="${o.exp}">⏱</span>${o.pref ? `<div style="margin-top:6px"><span class="chip gold">★ ${t('Asked for you', 'Te pidieron a ti')}</span></div>` : ''}</div></div>
      <h3 style="margin:12px 0 2px">${B.day(o.start)}, ${B.time(o.start)}</h3><div class="mut">${esc(o.area)} · ${o.zip} · ${B.mi(o.km)} ${t('from you', 'de ti')}</div>
      <div class="facts"><span class="chip">${B.typeName(o.req)}</span><span class="chip gray">${B.size(o.req)}</span><span class="chip gray">${B.cleanName(o.req.clean)}</span>${o.pets ? `<span class="chip amb">🐾 ${t('Pets', 'Mascotas')}</span>` : ''}${o.repeat ? `<span class="chip gold">${t('Regular customer', 'Cliente frecuente')}</span>` : ''}</div>
      ${extrasLine(o.req.extras) ? `<p style="margin:0 0 6px"><b>${t('Extras', 'Extras')}:</b> ${esc(extrasLine(o.req.extras))}</p>` : ''}${o.notes ? `<p class="mut" style="margin:0">“${esc(inMine(o, o.notes, o.notes_tr))}”</p>` : ''}
      ${o.video ? `<button class="btn sm" data-vid="${o.id}" style="margin-top:10px">▶ ${t('Watch the video', 'Ver el video')}</button><div data-vbox="${o.id}"></div>` : ''}
      <p class="mut" style="font-size:13px;margin:10px 0 0">${t('You see the address and access notes after you accept.', 'Verás la dirección y el acceso después de aceptar.')}</p>
      <div class="row" style="margin-top:12px"><button class="btn grow" data-no="${o.id}">${t('Can\'t', 'No puedo')}</button><button class="btn pri grow" data-yes="${o.id}">${t('Accept', 'Aceptar')} ${money(o.pay)}</button></div></div>`;
  }
  let tickT = 0;
  function tickOffers() { clearInterval(tickT); const f = () => $$('[data-exp]').forEach(el => { const s = Math.max(0, Math.round((+el.dataset.exp - Date.now()) / 1000));
    el.textContent = '⏱ ' + (s > 3600 ? Math.round(s / 3600) + ' h' : Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0')); el.setAttribute('aria-label', t('Expires in ', 'Expira en ') + Math.ceil(s / 60) + ' min'); }); f(); tickT = setInterval(f, 1000); }
  function jobsView() {
    const now = Date.now(), act = S.jobs.filter(j => !['complete', 'cancelled', 'done', 'issue'].includes(j.status)), past = S.jobs.filter(j => ['complete', 'cancelled', 'done', 'issue'].includes(j.status)).reverse();
    const row = j => `<a class="card job" href="#" data-open="${j.id}"><div class="row sp"><b>${B.dshort(j.start)} · ${B.time(j.start)}</b><span class="chip ${j.status === 'cancelled' ? 'gray' : ['done', 'complete'].includes(j.status) ? 'ok' : ''}">${stName(j.status)}</span></div><div class="mut" style="margin-top:4px">${esc(j.area)} · ${reqLine(j.req)}</div><div style="margin-top:4px"><b>${money(j.cleaner_fee || j.pay)}</b> · ${esc(j.customer)}</div></a>`;
    app.innerHTML = `<h2>${t('Coming up', 'Próximos')}</h2>${act.length ? act.map(row).join('') : `<p class="mut">${t('No jobs booked. Accept an offer to see it here.', 'No tienes trabajos. Acepta una oferta para verla aquí.')}</p>`}
      ${past.length ? `<h2 style="margin-top:24px">${t('Recent', 'Recientes')}</h2>${past.map(row).join('')}` : ''}`;
  }
  const stName = s => ({assigned: t('Booked', 'Asignado'), on_way: t('On the way', 'En camino'), arrived: t('Arrived', 'Llegaste'), in_progress: t('Cleaning', 'Limpiando'), done: t('Done', 'Terminado'), issue: t('Customer report', 'Reporte del cliente'), complete: t('Paid out soon', 'Pagado pronto'), cancelled: t('Cancelled', 'Cancelado')})[s] || s;

  // ============ one job, step by step ============
  function jobView(j) {
    const now = Date.now(), chat = S.chat[j.id] || [], keep = $('#chatIn') ? $('#chatIn').value : '', foc = document.activeElement && document.activeElement.id;
    let step = '', main = '';
    if (j.status === 'assigned') { const early = j.start - now > 3 * 3600000;
      step = [t('Booked', 'Asignado'), early ? t('On the day, tap "On my way" when you leave.', 'El día del trabajo, toca "Voy en camino" al salir.') : t('Tap "On my way" when you leave, so the customer knows.', 'Toca "Voy en camino" al salir, para que el cliente sepa.')];
      main = `<button class="btn pri" data-st="k_omw" ${early ? 'disabled' : ''}>🚗 ${t('On my way', 'Voy en camino')}</button>${early ? `<small class="mut center">${t('Available 3 hours before the start.', 'Disponible 3 horas antes.')}</small>` : ''}`; }
    if (j.status === 'on_way') { step = [t('On the way', 'En camino'), t('Tap "I\'m here" when you arrive. We check your location.', 'Toca "Ya llegué" al llegar. Verificamos tu ubicación.')]; main = `<button class="btn pri" data-st="k_arrive">🏠 ${t('I\'m here', 'Ya llegué')}</button>`; }
    if (j.status === 'arrived') { step = [t('Before photos', 'Fotos de antes'), t('Take at least 3 photos before you start: each bathroom, the kitchen, the worst spots.', 'Toma al menos 3 fotos antes de empezar: cada baño, la cocina, las áreas más sucias.')];
      main = photoGrid(j, 'before') + `<button class="btn pri" data-st="k_start" ${j.before.length < 3 ? 'disabled' : ''}>✨ ${t('Start cleaning', 'Empezar a limpiar')} ${j.before.length < 3 ? '(' + j.before.length + '/3)' : ''}</button>`; }
    if (j.status === 'in_progress') { const L = j.checklist, done = L.filter(x => j.check[x.k]).length;
      step = [t('Cleaning', 'Limpiando'), t('Check off each area, then take at least 3 after photos.', 'Marca cada área y luego toma al menos 3 fotos de después.')];
      main = `<div class="card" style="padding:4px 16px"><div class="row sp" style="padding:12px 0 4px"><b>${t('Checklist', 'Lista')}</b><span class="chip ${done === L.length ? 'ok' : 'gray'}">${done}/${L.length}</span></div>${L.map(x => { const [a, b] = ROOM(x); return `<button class="chk ${j.check[x.k] ? 'on' : ''}" data-chk="${x.k}" aria-pressed="${!!j.check[x.k]}"><i>${j.check[x.k] ? '✓' : ''}</i><span><b>${esc(a)}</b><small>${esc(b)}</small></span></button>`; }).join('')}</div>`
        + `<h3 style="margin-top:16px">${t('After photos', 'Fotos de después')}</h3>` + photoGrid(j, 'after') + `<button class="btn pri" data-st="k_done" ${j.after.length < 3 || done < L.length ? 'disabled' : ''}>✅ ${t('Finish job', 'Terminar trabajo')}</button>${done < L.length || j.after.length < 3 ? `<small class="mut center">${done < L.length ? t((L.length - done) + ' areas left on the list', 'Faltan ' + (L.length - done) + ' áreas en la lista') : ''}${done < L.length && j.after.length < 3 ? ' · ' : ''}${j.after.length < 3 ? t((3 - j.after.length) + ' more after photos', 'Faltan ' + (3 - j.after.length) + ' fotos de después') : ''}</small>` : ''}`; }
    if (j.status === 'done' || j.status === 'issue' || j.status === 'complete') { step = [j.status === 'issue' ? t('The customer reported something', 'El cliente reportó algo') : t('Great job! ✨', '¡Buen trabajo! ✨'), j.status === 'issue' ? t('Brilla is looking into it and may ask you to come back.', 'Brilla lo está revisando y puede pedirte que regreses.') : j.status === 'done' ? t('The customer has 24 hours to look at it. Then it\'s final and goes into this week\'s pay.', 'El cliente tiene 24 horas para revisarlo. Luego queda final y entra en el pago de esta semana.') : t('Final. It\'s in your pay for the week of ', 'Final. Está en tu pago de la semana del ') + (j.payout ? j.payout.week : '') + '.'];
      main = j.review ? `<div class="card"><b>${t('Customer review', 'Reseña del cliente')}</b><div style="color:var(--gold);font-size:22px">${B.stars(j.review.stars)}</div>${j.review.text ? `<p style="margin:0">“${esc(j.review.text)}”</p>` : ''}</div>` : '';
      if (!j.cust_rating) main += `<div class="card"><b>${t('Rate this home (private, only Brilla sees it)', 'Califica esta casa (privado, solo Brilla lo ve)')}</b><div class="stars" style="margin-top:6px">${[1, 2, 3, 4, 5].map(n => `<button data-cr="${n}" aria-label="${n}">★</button>`).join('')}</div></div>`; }
    if (j.status === 'cancelled') step = [t('Cancelled', 'Cancelado'), j.cleaner_fee ? t('Late cancel: you get ' + money(j.cleaner_fee) + ' for the trip.', 'Cancelación tardía: recibes ' + money(j.cleaner_fee) + ' por el viaje.') : t('No action needed.', 'No necesitas hacer nada.')];
    const active = ['assigned', 'on_way', 'arrived', 'in_progress'].includes(j.status), chatOk = !['cancelled'].includes(j.status);
    app.innerHTML = `<button class="btn ghost sm" data-back style="margin-left:-12px">← ${t('My jobs', 'Mis trabajos')}</button>
      <div class="bigstep"><div class="row sp"><small class="mut">${esc(j.id)} · ${money(j.cleaner_fee || j.pay)}</small><span class="chip gold">${stName(j.status)}</span></div><h2>${esc(step[0])}</h2><p class="mut" style="margin:0">${esc(step[1])}</p></div>
      ${j.adjust && j.adjust.state === 'approved' ? `<div class="alert info">${t('New price approved: your pay is now ', 'Nuevo precio aprobado: tu pago ahora es ')}${money(j.pay)}</div>` : ''}
      <div class="act">${main}</div>
      <div class="card" style="margin-top:14px"><dl class="kv"><dt>${t('When', 'Cuándo')}</dt><dd>${B.day(j.start)}, ${B.time(j.start)} · ${B.hrs(j.minutes)}</dd>
        <dt>${t('Customer', 'Cliente')}</dt><dd>${esc(j.customer)}</dd><dt>${t('Address', 'Dirección')}</dt><dd>${esc(j.address)}${j.unit ? ', ' + esc(j.unit) : ''}, ${j.zip}</dd>
        <dt>${t('Job', 'Trabajo')}</dt><dd>${reqLine(j.req)}</dd>${extrasLine(j.extras) ? `<dt>${t('Extras', 'Extras')}</dt><dd>${esc(extrasLine(j.extras))}</dd>` : ''}${(j.extras || {}).pets ? `<dt>🐾</dt><dd>${t('Pets in the home', 'Hay mascotas')}</dd>` : ''}
        <dt>${t('Access', 'Acceso')}</dt><dd>${j.access ? esc(inMine(j, j.access, j.access_tr)) : j.access_later ? '🔒 ' + t('Shown on the day of the job', 'Se muestra el día del trabajo') : t('Customer will be home', 'El cliente estará en casa')}</dd></dl>
        ${j.notes ? `<p style="margin:12px 0 0"><b>${t('Notes', 'Notas')}:</b> ${esc(inMine(j, j.notes, j.notes_tr))}</p>${j.notes_tr && j.lang !== B.lang ? `<small class="mut">${t('Original', 'Original')}: ${esc(j.notes)}</small>` : ''}` : ''}
        <div class="row wrapx" style="margin-top:12px;gap:8px">${active ? `<button class="btn sm pri" data-dir>🧭 ${t('Directions', 'Cómo llegar')}</button>` : ''}${j.video ? `<button class="btn sm" data-vid="${j.id}">▶ ${t('Video', 'Video')}</button>` : ''}${active ? `<button class="btn sm red" data-report>⚠️ ${t('Report a problem', 'Reportar problema')}</button>` : ''}</div><div data-vbox="${j.id}"></div></div>
      ${chatOk ? `<div class="card" style="margin-top:14px" id="chat"><div class="row sp"><h3 style="margin:0">${t('Chat with ', 'Chat con ')}${esc(j.customer)}</h3><span class="chip gray">🌐 ES ⇄ EN</span></div>
        <div class="chat" id="chatList">${chat.length ? chat.map(msgHtml).join('') : `<p class="mut" style="font-size:14px">${t('Write in Spanish or English: we translate for the customer.', 'Escribe en español: lo traducimos al inglés para el cliente.')}</p>`}</div>
        <div class="quick">${['omw', 'late10', 'here', 'key', 'park', 'pets', 'done', 'thanks'].map(k => `<button class="btn sm" data-qk="${k}">${esc(QL[k][B.lang === 'en' ? 1 : 0])}</button>`).join('')}</div>
        <div class="send"><label class="sr" for="chatIn">${t('Message', 'Mensaje')}</label><textarea id="chatIn" rows="1" placeholder="${t('Write a message…', 'Escribe un mensaje…')}">${esc(keep)}</textarea><button class="btn pri" data-send aria-label="${t('Send', 'Enviar')}">➤</button></div>
        <small class="mut" style="display:block;margin-top:8px">${t('Phone numbers are hidden. Never take payment outside Brilla.', 'Los números de teléfono se ocultan. Nunca recibas pagos fuera de Brilla.')}</small></div>` : ''}`;
    $$('img[data-mid]').forEach(async im => { try { im.src = await B.media(im.dataset.mid, auth()); } catch (e) {} });
    const cl = $('#chatList'); if (cl) cl.scrollTop = cl.scrollHeight;
    if (foc === 'chatIn') { const ci = $('#chatIn'); ci.focus(); }
  }
  const QL = {omw: ['Voy en camino 🚗', 'On my way 🚗'], late10: ['Llego 10 min tarde', '10 min late'], here: ['Ya llegué 🏠', 'I\'m here 🏠'], key: ['¿Dónde está la llave?', 'Where is the key?'], park: ['¿Dónde me estaciono?', 'Where do I park?'], pets: ['¿Hay mascotas?', 'Any pets?'], done: ['¡Terminé! ✨', 'All done! ✨'], thanks: ['¡Gracias!', 'Thank you!']};
  function photoGrid(j, which) {
    const a = j[which];
    return `<div class="thumbs" style="margin-bottom:6px">${a.map((id, i) => `<div style="position:relative"><img data-mid="${id}" alt="${which} ${i + 1}"><button class="x" style="width:28px;height:28px;font-size:12px;right:4px;top:4px" data-rmp="${which}|${id}" aria-label="${t('Remove', 'Quitar')}">✕</button></div>`).join('')}
      ${a.length < 12 ? `<label class="add" aria-label="${t('Take photo', 'Tomar foto')}">📷<input type="file" accept="image/*" capture="environment" hidden data-photo="${which}"></label>` : ''}</div><small class="mut">${a.length}/3 ${t('minimum', 'mínimo')}</small>`;
  }
  function msgHtml(m) {
    const me = m.from === 'cleaner', shown = me ? m.text : (m.tr && m.tr[B.lang]) || m.text, orig = !me && m.tr && m.tr[B.lang] && shown !== m.text;
    return `<div class="msg ${me ? 'me' : m.from === 'brilla' ? 'br' : ''}">${m.from === 'brilla' ? '<span class="who">Brilla</span>' : ''}${esc(shown)}${orig ? `<span class="orig">${t('Original', 'Original')}: ${esc(m.text)}</span>` : ''}<time>${B.time(m.at)}</time></div>`;
  }
  function earnView() {
    const E = S.earn, st = S.me.stats || {}, tot = E.filter(e => !e.paid).reduce((a, e) => a + e.amt, 0), pend = E.reduce((a, e) => a + e.pending, 0);
    app.innerHTML = `<div class="bigstep"><small class="mut">${t('To be paid', 'Por pagar')}</small><div class="price">${money(tot)}</div><p class="mut" style="margin:0">${pend ? money(pend) + t(' more waiting on the customer\'s 24 hours', ' más esperando las 24 horas del cliente') : t('Paid every week for final jobs.', 'Se paga cada semana por trabajos finales.')}</p></div>
      <div class="card"><div class="row sp" style="text-align:center"><div><div class="big">${st.done || 0}</div><small class="mut">${t('jobs', 'trabajos')}</small></div><div><div class="big">${st.rn ? (st.rs / st.rn).toFixed(1) + '★' : '–'}</div><small class="mut">${st.rn || 0} ${t('reviews', 'reseñas')}</small></div><div><div class="big">${st.offers ? Math.round((st.accepts || 0) / st.offers * 100) + '%' : '–'}</div><small class="mut">${t('accepted', 'aceptados')}</small></div></div></div>
      <div class="card" style="margin-top:14px"><h3>${t('By week', 'Por semana')}</h3>${E.length ? E.map(e => `<div class="wk"><div><b>${t('Week of ', 'Semana del ')}${B.dshort(new Date(e.week + 'T12:00:00').getTime())}</b><small class="mut" style="display:block">${e.jobs} ${t('jobs', 'trabajos')}${e.pending ? ' · ' + money(e.pending) + ' ' + t('pending', 'pendiente') : ''}</small></div><div style="text-align:right"><b>${money(e.amt)}</b><div>${e.paid && e.amt ? `<span class="chip ok">${t('Paid', 'Pagado')}</span>` : e.amt ? `<span class="chip amb">${t('Due', 'Por pagar')}</span>` : ''}</div></div></div>`).join('') : `<p class="mut">${t('Your earnings show up here after your first job.', 'Tus ganancias aparecen aquí después de tu primer trabajo.')}</p>`}</div>`;
  }
  function profileView() {
    const me = S.me;
    app.innerHTML = `<div class="card"><h3>${esc(me.name)}</h3><p class="mut" style="margin:0">${esc(me.id)} · ${esc(me.phone)}</p></div>
      <div class="card" style="margin-top:14px"><div class="field"><span>${t('How far will you go?', '¿Qué tan lejos vas?')}</span><div class="radios">${[5, 10, 15, 25].map(x => `<button class="opt" data-rad="${x}" aria-pressed="${me.radius === x}">${x} mi</button>`).join('')}</div></div>
        <div class="field"><span>${t('I also do', 'También hago')}</span><div class="radios"><button class="opt" data-psvc="deep" aria-pressed="${me.services.includes('deep')}">${t('Deep cleans', 'Limpieza profunda')}</button><button class="opt" data-psvc="move" aria-pressed="${me.services.includes('move')}">${t('Move-in / out', 'Mudanzas')}</button></div></div>
        <button class="btn sm" data-ploc>📍 ${t('Update my starting point to here', 'Actualizar mi punto de salida aquí')}</button></div>
      ${pushCard()}<div class="card" style="margin-top:14px"><b>${t('Need help?', '¿Necesitas ayuda?')}</b><p class="mut" style="margin:4px 0 0">${t('Use "Report a problem" inside a job, or message Brilla from the job chat.', 'Usa "Reportar problema" dentro de un trabajo, o escribe a Brilla en el chat.')}</p></div>
      <button class="btn ghost" data-out style="margin-top:14px">${t('Sign out of this phone', 'Cerrar sesión en este teléfono')}</button>`;
  }
  async function act(d, okMsg) { const r = await api(Object.assign(d, auth())); if (!r.ok) { B.toast(errText(r)); return r; } if (okMsg) B.toast(okMsg); v = ''; await load(); return r; }
  const errText = r => ({taken: t('Someone else took it first.', 'Alguien más lo tomó primero.'), expired: t('This offer has expired.', 'Esta oferta expiró.'), 'too early': t('Available 3 hours before.', 'Disponible 3 horas antes.'), before3: t('Take 3 before photos first.', 'Toma 3 fotos de antes.'), after3: t('Take 3 after photos first.', 'Toma 3 fotos de después.'), checklist: t('Finish the checklist first.', 'Termina la lista primero.'), 'not approved yet': t('Brilla hasn\'t approved your account yet.', 'Brilla aún no aprueba tu cuenta.'), offline: t('No connection. Try again.', 'Sin conexión. Intenta de nuevo.')})[r.error] || r.error;

  document.addEventListener('click', async e => {
    const g = e.target.closest('[data-go]'); if (g) { if (g.dataset.go === 'signup') signup(); return; }
    if (!S && A === null) {
      const sf = e.target.closest('[data-sf]'); if (sf) { F[sf.dataset.sf] = sf.dataset.v === 'true' ? true : sf.dataset.v === 'false' ? false : /^\d+$/.test(sf.dataset.v) ? +sf.dataset.v : sf.dataset.v; if (sf.dataset.sf === 'lang') { B.setLang(F.lang); paintTop(); } signup(); return; }
      const sv = e.target.closest('[data-svc]'); if (sv) { const k = sv.dataset.svc; F.services = F.services.includes(k) ? F.services.filter(x => x !== k) : F.services.concat(k); signup(); return; }
      const ck = e.target.closest('[data-ck]'); if (ck) { F[ck.dataset.ck] = !F[ck.dataset.ck]; signup(); return; }
      if (e.target.closest('[data-loc]')) { F.ll = await B.loc(); if (!F.ll) B.toast(t('Location is off. The ZIP is enough.', 'La ubicación está apagada. El código postal es suficiente.')); signup(); return; }
      if (e.target.closest('[data-send]')) return sendSignup();
      return;
    }
    const tb = e.target.closest('[data-tab]'); if (tb) { tab = tb.dataset.tab; openJob = null; draw(); scrollTo(0, 0); return; }
    if (e.target.closest('[data-push]')) { const r = await B.push('cleaner', auth()); if (r.ok) { B.toast(t('Notifications on 🔔', 'Avisos activados 🔔')); draw(); } else B.sheet(r.error === 'ios' ? `<h3>${t('On iPhone', 'En iPhone')}</h3><p>${t('Tap Share, then "Add to Home Screen". Open Brilla Pro from the Home Screen and turn on notifications there.', 'Toca Compartir y luego "Agregar a inicio". Abre Brilla Pro desde la pantalla de inicio y activa los avisos ahí.')}</p>` : `<h3>${t('Notifications are blocked', 'Avisos bloqueados')}</h3><p>${t('Allow notifications for this site in your phone settings.', 'Permite las notificaciones para este sitio en la configuración.')}</p>`); return; }
    if (e.target.closest('[data-take]')) { const on = !S.me.taking, ll = on ? await B.loc() : null; await act({a: 'k_taking', on, ll}, on ? t('You\'re taking jobs ✓', 'Estás tomando trabajos ✓') : t('Offline', 'Desconectada')); return; }
    const y = e.target.closest('[data-yes]'); if (y) { y.disabled = true; const r = await act({a: 'k_accept', id: y.dataset.yes}); if (r.ok) { B.toast(t('It\'s yours! ✨', '¡Es tuyo! ✨')); openJob = y.dataset.yes; draw(); } return; }
    const no = e.target.closest('[data-no]'); if (no) { if (await B.confirm(t('Pass on this job?', '¿Rechazar este trabajo?'), t('No problem: it goes to someone else and doesn\'t count against you.', 'No hay problema: pasa a otra persona y no te afecta.'), t('Pass', 'Rechazar'), t('Back', 'Volver'))) act({a: 'k_decline', id: no.dataset.no}); return; }
    const vd = e.target.closest('[data-vid]'); if (vd) { const id = vd.dataset.vid, o = (S.offers.find(x => x.id === id) || S.jobs.find(x => x.id === id)), box = $(`[data-vbox="${id}"]`);
      box.innerHTML = '<div style="padding:14px"><span class="spin"></span></div>'; try { const u = await B.media(o.video.parts, auth(), o.video.mime); box.innerHTML = `<video src="${u}" controls playsinline autoplay muted style="width:100%;border-radius:12px;margin-top:10px;background:#000"></video>`; } catch (er) { box.innerHTML = `<p class="err">${t('Couldn\'t load the video.', 'No se pudo cargar el video.')}</p>`; } return; }
    const op = e.target.closest('[data-open]'); if (op) { e.preventDefault(); openJob = op.dataset.open; draw(); scrollTo(0, 0); return; }
    if (e.target.closest('[data-back]')) { openJob = null; tab = 'jobs'; draw(); return; }
    const j = openJob && S.jobs.find(x => x.id === openJob);
    const st = e.target.closest('[data-st]'); if (st && j) { st.disabled = true; const a = st.dataset.st, ll = ['k_omw', 'k_arrive'].includes(a) ? await B.loc() : null;
      const r = await act({a, id: j.id, ll}, {k_omw: t('The customer knows you\'re on the way', 'El cliente sabe que vas en camino'), k_start: t('Started ✨', 'Empezaste ✨'), k_done: t('Done! Great work ✨', '¡Terminado! Buen trabajo ✨')}[a]);
      if (a === 'k_arrive' && r.ok && !r.near) B.toast(t('Arrival saved. Your location didn\'t match the address, Brilla will check.', 'Llegada guardada. Tu ubicación no coincide con la dirección, Brilla lo revisará.'), 4500);
      if (a === 'k_omw' && r.ok) trackStart(j.id); return; }
    const ch = e.target.closest('[data-chk]'); if (ch && j) { const on = !j.check[ch.dataset.chk]; j.check[ch.dataset.chk] = on ? {at: Date.now()} : undefined; if (!on) delete j.check[ch.dataset.chk]; jobView(j); api(Object.assign({a: 'k_check', id: j.id, k: ch.dataset.chk, on}, auth())).then(r => { if (!r.ok) B.toast(errText(r)); v = ''; }); return; }
    const rm = e.target.closest('[data-rmp]'); if (rm && j) { const [w, id] = rm.dataset.rmp.split('|'); act({a: 'k_photo', id: j.id, which: w, mid: id, remove: true}); return; }
    if (e.target.closest('[data-dir]') && j) return B.maps(j.exact ? j.ll : null, j.address + (j.unit ? ' ' + j.unit : '') + ', ' + j.zip + ' SC');
    const qk = e.target.closest('[data-qk]'); if (qk && j) { await act({a: 'k_msg', id: j.id, qk: qk.dataset.qk}); return; }
    if (e.target.closest('[data-send]') && j) return sendChat(j);
    const cr = e.target.closest('[data-cr]'); if (cr && j) { act({a: 'k_rate', id: j.id, stars: +cr.dataset.cr}, t('Thanks!', '¡Gracias!')); return; }
    if (e.target.closest('[data-report]') && j) return reportSheet(j);
    const rd = e.target.closest('[data-rad]'); if (rd) return act({a: 'k_prefs', radius: +rd.dataset.rad}, t('Saved', 'Guardado'));
    const ps = e.target.closest('[data-psvc]'); if (ps) { const k = ps.dataset.psvc, s = S.me.services.includes(k) ? S.me.services.filter(x => x !== k) : S.me.services.concat(k); return act({a: 'k_prefs', services: s}, t('Saved', 'Guardado')); }
    if (e.target.closest('[data-ploc]')) { const ll = await B.loc(); if (!ll) return B.toast(t('Location is off.', 'La ubicación está apagada.')); return act({a: 'k_prefs', ll}, t('Saved', 'Guardado')); }
    if (e.target.closest('[data-out]')) { if (await B.confirm(t('Sign out?', '¿Cerrar sesión?'), t('To sign in again you\'ll need a link from Brilla.', 'Para volver a entrar necesitarás un enlace de Brilla.'), t('Sign out', 'Cerrar sesión'), t('Cancel', 'Cancelar'), true)) { B.put('brk-auth', null); A = null; S = null; if (poller) poller.stop(); welcome(); } }
  });
  document.addEventListener('input', e => { if (!S && e.target.dataset.f) F[e.target.dataset.f] = e.target.dataset.f === 'zip' ? e.target.value.replace(/\D/g, '').slice(0, 5) : e.target.value; });
  document.addEventListener('change', async e => {
    if (e.target.matches('[data-idp]') && e.target.files[0]) { try { F.id_photo = await B.uploadPhoto(e.target.files[0]); } catch (er) { B.toast(t('The photo didn\'t upload.', 'La foto no se subió.')); } signup(); }
    if (e.target.matches('[data-photo]') && e.target.files[0]) { const j = S.jobs.find(x => x.id === openJob), w = e.target.dataset.photo;
      B.toast(t('Uploading…', 'Subiendo…'), 1500); try { const id = await B.uploadPhoto(e.target.files[0]); await act({a: 'k_photo', id: j.id, which: w, mid: id}); } catch (er) { B.toast(t('The photo didn\'t upload. Try again.', 'La foto no se subió. Intenta de nuevo.')); } }
  });
  document.addEventListener('keydown', e => { if (e.target.id === 'chatIn' && e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); const j = S.jobs.find(x => x.id === openJob); j && sendChat(j); } });
  async function sendChat(j) { const i = $('#chatIn'), txt = i.value.trim(); if (!txt) return; i.value = ''; const r = await act({a: 'k_msg', id: j.id, text: txt}); if (!r.ok) i.value = txt; }
  function reportSheet(j) {
    const s = B.sheet(`<h3>${t('Report a problem', 'Reportar un problema')}</h3><div class="opts" style="margin:10px 0">${[['size', t('The home is bigger or dirtier than the video', 'La casa es más grande o sucia que el video')], ['access', t('I can\'t get in', 'No puedo entrar')], ['safety', t('I don\'t feel safe', 'No me siento segura')], ['other', t('Something else (damage, pets…)', 'Otra cosa (daño, mascotas…)')]].map(x => `<button class="opt" data-rk="${x[0]}" aria-pressed="false"><b>${x[1]}</b></button>`).join('')}</div>
      <label class="field"><span>${t('Tell Brilla what\'s going on', 'Cuéntale a Brilla qué pasa')}</span><textarea id="rpText"></textarea></label><button class="btn pri full" data-rps>${t('Send to Brilla', 'Enviar a Brilla')}</button><p class="mut" style="font-size:13px;margin-top:10px">${t('In an emergency, call 911 first.', 'En una emergencia, llama primero al 911.')}</p>`);
    let kind = 'other';
    s.addEventListener('click', async e => { const k = e.target.closest('[data-rk]'); if (k) { kind = k.dataset.rk; $$('[data-rk]', s).forEach(x => x.setAttribute('aria-pressed', x === k)); }
      if (e.target.closest('[data-rps]')) { const r = await api(Object.assign({a: 'k_report', id: j.id, kind, text: $('#rpText', s).value}, auth())); if (r.ok) { s.close(); B.toast(t('Brilla got it. We\'ll contact you.', 'Brilla lo recibió. Te contactaremos.')); } } });
  }
  // while on the way: share where you are every minute so the customer sees the distance (only while this screen is open)
  let trackT = 0; function trackStart(id) { clearInterval(trackT); trackT = setInterval(async () => { const j = S && S.jobs.find(x => x.id === id); if (!j || j.status !== 'on_way') return clearInterval(trackT); const ll = await B.loc(); if (ll) api(Object.assign({a: 'k_loc', id, ll}, auth())); }, 60000); }

  if (A) start(); else welcome();
  B.sw();
})();
