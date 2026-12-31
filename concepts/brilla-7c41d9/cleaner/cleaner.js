// Brilla Pro: the cleaner's app. Spanish first. Sign up, weekly schedule (+ day changes, day off), confirm next week,
// jobs step by step (on my way, clock in at the door, before photos, the customer's list in order, more time, after photos,
// clock out), chat, and pay: weekly or right after each job, in cash or by Zelle, with hours and the date it was paid.
(function () {
  const {$, $$, esc, t, money, api} = B, app = $('#app'), tabs = $('#tabs');
  B.swPath = '../sw.js';
  $('#lg').innerHTML = B.logo;
  let A = B.get('brk-auth', null), S = null, v = '', tab = 'jobs', openJob = null, chatN = {}, poller = null, wkEdit = null, wkOpen = false, jobN = null;
  const auth = () => ({cid: A.cid, ck: A.ck});
  // a sign-in link from Brilla (#login=CL-01.key) moves the account to this phone
  const lm = location.hash.match(/login=(CL-\d+)\.(\w+)/);
  if (lm) { A = {cid: lm[1], ck: lm[2]}; B.put('brk-auth', A); history.replaceState(null, '', location.pathname); }
  const paintTop = () => { $('#langBtn').textContent = B.lang === 'es' ? 'EN' : 'ES'; $('#sub').textContent = t('For cleaners', 'Para limpiadoras'); };
  $('#langBtn').onclick = async () => { B.setLang(B.lang === 'es' ? 'en' : 'es'); paintTop(); if (A && S) api(Object.assign({a: 'k_prefs', lang: B.lang}, auth())); draw(); };
  paintTop();
  const DAYS = () => [t('Mon', 'Lun'), t('Tue', 'Mar'), t('Wed', 'Mié'), t('Thu', 'Jue'), t('Fri', 'Vie'), t('Sat', 'Sáb'), t('Sun', 'Dom')];
  const inMine = (o, text, tr) => tr && o.lang !== B.lang ? tr : text;   // the customer wrote in the other language: show the translation
  const reqLine = r => B.typeName(r) + ' · ' + B.size(r) + ' · ' + B.cleanName(r.clean);
  const dms = k => new Date(k + 'T12:00:00-05:00').getTime();   // a yyyy-mm-dd date at noon in Columbia
  const blk = b => b.length ? b.map(x => B.slot(x[0]) + '–' + B.slot(x[1])).join(', ') : t('Off', 'Libre');
  const H = []; for (let m = 360; m <= 1320; m += 30) H.push(String(Math.floor(m / 60)).padStart(2, '0') + ':' + (m % 60 ? '30' : '00'));
  const sel = (attr, val, lab) => `<select ${attr} aria-label="${lab || ''}">${H.map(h => `<option value="${h}" ${h === val ? 'selected' : ''}>${B.slot(h)}</option>`).join('')}</select>`;

  // ============ not signed in ============
  function welcome() {
    tabs.classList.add('hide');
    app.innerHTML = `<div class="bigstep"><h2>${t('Clean with Brilla', 'Trabaja con Brilla')}</h2><p class="mut" style="margin:0">${t('Independent work, on your schedule, in the Columbia area.', 'Trabajo independiente, a tu horario, en el área de Columbia.')}</p></div>
      <div class="card"><ul class="pitch" style="padding-left:20px;margin:0">
        <li><b>${t('You set your hours', 'Tú pones tu horario')}</b>: ${t('tell us when you can work each week. Customers book you inside those hours, no waiting for offers.', 'dinos cuándo puedes trabajar cada semana. Los clientes te reservan en ese horario, sin esperar ofertas.')}</li>
        <li><b>${t('Paid by the hour', 'Pago por hora')}</b>: ${t('clock in at the door, clock out when done. You see every minute.', 'marcas entrada en la puerta y salida al terminar. Ves cada minuto.')}</li>
        <li><b>${t('Cash or Zelle, weekly or after each job', 'Efectivo o Zelle, semanal o después de cada trabajo')}</b>: ${t('you choose.', 'tú eliges.')}</li>
        <li><b>${t('Chat in Spanish', 'Chat en español')}</b>: ${t('we translate to and from English automatically.', 'traducimos al inglés y del inglés automáticamente.')}</li></ul></div>
      <div class="act"><button class="btn pri" data-go="signup">${t('Sign up', 'Registrarme')}</button><button class="btn" data-go="login" style="margin-top:10px">${t('I already have an account · Sign in', 'Ya tengo cuenta · Entrar')}</button></div>`;
  }
  let L = {who: '', password: '', email: '', code: '', npw: '', sent: false};
  const pwBox = (attr, val, ph, id) => `<div style="position:relative"><input ${attr} id="${id}" type="password" autocomplete="${/new/.test(ph) ? 'new-password' : 'current-password'}" value="${esc(val)}" placeholder="${ph}" style="padding-right:104px"><button type="button" class="btn sm ghost" data-eye="${id}" style="position:absolute;right:6px;top:50%;transform:translateY(-50%)">👁 ${t('Show', 'Ver')}</button></div>`;
  function loginView(err) {
    app.innerHTML = `<h2>${t('Sign in', 'Entrar')}</h2><p class="mut">${t('Use the email (or phone) and password of your Brilla account.', 'Usa el correo (o celular) y la contraseña de tu cuenta Brilla.')}</p>
      <label class="field"><span>${t('Email or mobile phone', 'Correo o celular')}</span><input data-l="who" type="email" autocomplete="username" value="${esc(L.who)}"></label>
      <label class="field"><span>${t('Password', 'Contraseña')}</span>${pwBox('data-l="password"', L.password, '', 'lpw')}</label>
      ${err ? `<p class="err">${esc(err)}</p>` : ''}
      <div class="act"><button class="btn pri" data-login>${t('Sign in', 'Entrar')}</button>
      <button class="btn" data-go="code" style="margin-top:10px">✉️ ${t('Forgot password? Get a code by email', '¿Olvidaste la contraseña? Recibe un código por correo')}</button>
      <button class="btn ghost" data-go="welcome" style="margin-top:4px">${t('Back', 'Atrás')}</button></div>`;
  }
  function codeView(err) {
    app.innerHTML = `<h2>${t('Sign in with a code', 'Entrar con un código')}</h2><p class="mut">${t('We email you a 6-digit code. You can also choose a new password.', 'Te enviamos un código de 6 dígitos por correo. También puedes elegir una contraseña nueva.')}</p>
      <label class="field"><span>${t('Email of your account', 'Correo de tu cuenta')}</span><div class="row"><input data-l="email" type="email" autocomplete="email" value="${esc(L.email)}"><button class="btn sm ${L.sent ? '' : 'pri'}" data-sendcode>${L.sent ? t('Send again', 'Reenviar') : t('Send code', 'Enviar código')}</button></div></label>
      ${L.sent ? `<p class="alert ok" style="margin:-4px 0 12px;padding:10px 14px">✓ ${t('If that email has an account, a code is on its way. Check spam too.', 'Si ese correo tiene cuenta, el código va en camino. Revisa también spam.')}</p>
      <label class="field"><span>${t('6-digit code', 'Código de 6 dígitos')}</span><input data-l="code" inputmode="numeric" maxlength="6" autocomplete="one-time-code" value="${esc(L.code)}" style="letter-spacing:.4em;max-width:220px"></label>
      <label class="field"><span>${t('New password (8+ characters, optional)', 'Contraseña nueva (8+ caracteres, opcional)')}</span>${pwBox('data-l="npw"', L.npw, t('new password', 'contraseña nueva'), 'cpw')}</label>` : ''}
      ${err ? `<p class="err">${esc(err)}</p>` : ''}
      <div class="act">${L.sent ? `<button class="btn pri" data-codelogin>${t('Sign in', 'Entrar')}</button>` : ''}<button class="btn ghost" data-go="login" style="margin-top:4px">${t('Back', 'Atrás')}</button>
      <p class="mut center" style="font-size:14px">${t('No email on your account? Ask Brilla for a sign-in link.', '¿Tu cuenta no tiene correo? Pídele a Brilla un enlace para entrar.')}</p></div>`;
  }
  const LERR = () => ({who: t('Write your email or phone.', 'Escribe tu correo o celular.'), wrong: t('The email/phone or password doesn\'t match.', 'El correo/celular o la contraseña no coinciden.'), locked: t('Too many tries. Wait 15 minutes, or sign in with a code by email.', 'Demasiados intentos. Espera 15 minutos o entra con un código por correo.'),
    nopw: t('This account has no password yet. Sign in with a code by email, and choose one.', 'Esta cuenta aún no tiene contraseña. Entra con un código por correo y elige una.'), code: t('That code is wrong or expired. Ask for a new one.', 'El código es incorrecto o venció. Pide uno nuevo.'),
    email: t('Check the email address.', 'Revisa el correo.'), wait: t('Wait a minute before asking for another code.', 'Espera un minuto antes de pedir otro código.'), password: t('The password needs at least 8 characters.', 'La contraseña necesita al menos 8 caracteres.'), offline: t('No connection. Try again.', 'Sin conexión. Intenta de nuevo.')});
  const busy = sel => { const b = $(sel); if (b) { b.disabled = true; b.innerHTML = '<span class="spin"></span>'; } };
  const signedIn = r => { A = {cid: r.id, ck: r.ck}; B.put('brk-auth', A); if (r.lang) B.setLang(r.lang); paintTop(); L = {who: '', password: '', email: '', code: '', npw: '', sent: false}; start(); };
  async function doLogin() { busy('[data-login]'); const r = await api({a: 'login', who: L.who, password: L.password}); if (!r.ok) return loginView(LERR()[r.error] || r.error); signedIn(r); }
  async function sendCode() { busy('[data-sendcode]'); const r = await api({a: 'code_send', email: L.email}); if (!r.ok) return codeView(LERR()[r.error] || r.error); L.sent = true; codeView(); }
  async function codeLogin() { busy('[data-codelogin]'); const r = await api({a: 'code_login', email: L.email, code: L.code, password: L.npw}); if (!r.ok) return codeView(LERR()[r.error] || r.error); signedIn(r); }
  let F = {name: '', phone: '', email: '', lang: B.lang, zip: '', ll: null, radius: 15, services: [], supplies: true, car: true, id_photo: null, password: '', agree: false, w9: false, pay_when: 'weekly', pay_method: 'cash', zelle: ''};
  function signup(err) {
    const r = (k, v, lab) => `<button class="opt" data-sf="${k}" data-v="${v}" aria-pressed="${String(F[k]) === String(v)}">${lab}</button>`;
    app.innerHTML = `<h2>${t('Sign up', 'Registro')}</h2><p class="mut">${t('Takes 3 minutes. Brilla reviews it and lets you know.', 'Toma 3 minutos. Brilla lo revisa y te avisa.')}</p>
      <label class="field"><span>${t('Full name', 'Nombre completo')}</span><input data-f="name" autocomplete="name" value="${esc(F.name)}"></label>
      <label class="field"><span>${t('Mobile phone', 'Celular')}</span><input data-f="phone" type="tel" autocomplete="tel" value="${esc(F.phone)}"></label>
      <label class="field"><span>${t('Email (to sign in)', 'Correo (para entrar)')}</span><input data-f="email" type="email" autocomplete="username" value="${esc(F.email)}"></label>
      <label class="field"><span>${t('Create a password (8+ characters)', 'Crea una contraseña (8+ caracteres)')}</span>${pwBox('data-f="password"', F.password, t('new password', 'contraseña nueva'), 'spw')}</label>
      <div class="field"><span>${t('Language for the app and texts', 'Idioma de la app')}</span><div class="radios">${r('lang', 'es', 'Español')}${r('lang', 'en', 'English')}</div></div>
      <div class="field"><span>${t('Where do you start from?', '¿Desde dónde sales?')}</span><div class="row"><input data-f="zip" inputmode="numeric" maxlength="5" placeholder="ZIP" style="width:120px" value="${esc(F.zip)}"><button class="btn sm" data-loc>📍 ${F.ll ? t('Location saved ✓', 'Ubicación guardada ✓') : t('Use my location', 'Usar mi ubicación')}</button></div></div>
      <div class="field"><span>${t('How far will you go?', '¿Qué tan lejos vas?')}</span><div class="radios">${[5, 10, 15, 25].map(x => r('radius', x, x + ' mi')).join('')}</div></div>
      <div class="field"><span>${t('Besides standard cleans, I also do', 'Además de limpieza estándar, también hago')}</span><div class="radios"><button class="opt" data-svc="deep" aria-pressed="${F.services.includes('deep')}">${t('Deep cleans', 'Limpieza profunda')}</button><button class="opt" data-svc="move" aria-pressed="${F.services.includes('move')}">${t('Move-in / move-out', 'Mudanzas')}</button></div></div>
      <div class="field"><span>${t('I bring my own supplies', 'Traigo mis propios productos')}</span><div class="radios">${r('supplies', true, t('Yes', 'Sí'))}${r('supplies', false, 'No')}</div></div>
      <div class="field"><span>${t('I have a car', 'Tengo carro')}</span><div class="radios">${r('car', true, t('Yes', 'Sí'))}${r('car', false, 'No')}</div></div>
      <div class="field"><span>${t('How do you want to be paid?', '¿Cómo quieres recibir tu pago?')}</span><div class="radios">${r('pay_method', 'cash', '💵 ' + t('Cash', 'Efectivo'))}${r('pay_method', 'zelle', 'Zelle')}</div></div>
      <p class="mut" style="font-size:14px;margin:-4px 0 12px">${F.pay_method === 'cash' ? t('Cash is paid every week, on the Friday after the week ends.', 'El efectivo se paga cada semana, el viernes después de que termina.') : t('Your pay goes into your wallet; cash out by Zelle any time (arrives in 1–2 days).', 'Tu pago va a tu billetera; retira por Zelle cuando quieras (llega en 1–2 días).')}</p>
      ${F.pay_method === 'zelle' ? `<label class="field"><span>${t('Your Zelle (phone or email)', 'Tu Zelle (teléfono o correo)')}</span><input data-f="zelle" value="${esc(F.zelle)}"></label>` : ''}
      <div class="field"><span>${t('Photo of your ID (only Brilla sees it)', 'Foto de tu identificación (solo la ve Brilla)')}</span><label class="btn sm">${F.id_photo ? '✓ ' + t('Photo added', 'Foto agregada') : '📷 ' + t('Add photo', 'Agregar foto')}<input type="file" accept="image/*" hidden data-idp></label></div>
      <div class="card" style="font-size:14.5px;margin:16px 0"><b>${t('Independent contractor agreement (summary)', 'Acuerdo de contratista independiente (resumen)')}</b><ul style="padding-left:18px;margin:8px 0">
        <li>${t('You are not an employee. You choose when you work, and you can work for others.', 'No eres empleada. Tú eliges cuándo trabajas y puedes trabajar para otros.')}</li>
        <li>${t('You are paid by the hour for the time you are clocked in on a job, in cash or by Zelle, weekly or after each job.', 'Recibes pago por hora por el tiempo marcado en cada trabajo, en efectivo o Zelle, semanal o después de cada trabajo.')}</li>
        <li>${t('If you can\'t make a booked job, hand it back in the app as early as possible.', 'Si no puedes ir a un trabajo reservado, devuélvelo en la app lo antes posible.')}</li>
        <li>${t('You bring your own supplies and transportation.', 'Traes tus propios productos y transporte.')}</li>
        <li>${t('Quality: before & after photos and the customer\'s list on every job; free re-clean if the customer reports a problem within 24 hours.', 'Calidad: fotos de antes y después y la lista del cliente en cada trabajo; re-limpieza gratis si el cliente reporta un problema en 24 horas.')}</li>
        <li>${t('Keep customers on Brilla: no private deals or payments with Brilla customers for 12 months.', 'Los clientes se quedan en Brilla: sin tratos ni pagos privados con clientes de Brilla por 12 meses.')}</li></ul></div>
      <button class="chk ${F.agree ? 'on' : ''}" data-ck="agree"><i>${F.agree ? '✓' : ''}</i><span>${t('I agree to the independent contractor agreement.', 'Acepto el acuerdo de contratista independiente.')}</span></button>
      <button class="chk ${F.w9 ? 'on' : ''}" data-ck="w9"><i>${F.w9 ? '✓' : ''}</i><span>${t('I will give Brilla a W-9 form (SSN or ITIN) before my first payment.', 'Entregaré el formulario W-9 (SSN o ITIN) antes de mi primer pago.')}</span></button>
      ${err ? `<p class="err">${esc(err)}</p>` : ''}
      <div class="act"><button class="btn pri" data-send>${t('Send', 'Enviar')}</button></div>`;
  }
  async function sendSignup() {
    const r = await api({a: 'signup', c: F});
    if (!r.ok) return signup(({name: t('Write your full name (first and last).', 'Escribe tu nombre completo (nombre y apellido).'), phone: t('Check the phone number.', 'Revisa el número de celular.'), area: t('We only work in the Columbia area (ZIPs 290–292).', 'Solo trabajamos en el área de Columbia (códigos 290–292).'),
      agree: t('Please check both boxes.', 'Marca las dos casillas.'), email: t('Write a valid email: you sign in with it.', 'Escribe un correo válido: con él entras.'), password: t('The password needs at least 8 characters.', 'La contraseña necesita al menos 8 caracteres.'), email_used: t('That email already has an account. Tap Back and use "Sign in".', 'Ese correo ya tiene cuenta. Vuelve y usa "Entrar".'), phone_used: t('That phone is already signed up. Tap Back and use "Sign in".', 'Ese celular ya está registrado. Vuelve y usa "Entrar".')})[r.error] || r.error);
    A = {cid: r.id, ck: r.ck}; B.put('brk-auth', A); B.setLang(F.lang); paintTop(); start();
  }

  // ============ signed in ============
  function start() { if (poller) poller.stop();
    const c = B.get('brk-last', null); if (!S && c && c.cid === A.cid && c.r) { S = c.r; jobN = S.jobs.filter(j => j.status === 'booked').length; wkEdit = JSON.parse(JSON.stringify(S.me.week || {})); draw(); }   // open instantly
    poller = B.poll(load, 8000); }
  async function load() {
    const r = await api(Object.assign({a: 'cl', v}, auth()));
    if (!r.ok) { if (r.error === 'login') { B.put('brk-auth', null); B.put('brk-last', null); S = null; A = null; welcome(); } return; }
    if (r.same) return paintClock(); v = r.v;
    const n = r.jobs.filter(j => j.status === 'booked').length;
    if (S && jobN != null && n > jobN) { beep(); B.toast(t('New job booked!', '¡Nuevo trabajo reservado!')); } jobN = n;
    Object.keys(r.chat).forEach(id => { const k = r.chat[id].length, last = r.chat[id][k - 1]; if (S && chatN[id] != null && k > chatN[id] && last.from !== 'cleaner') { beep(); B.toast(t('New message', 'Mensaje nuevo')); } chatN[id] = k; });
    S = r; try { B.put('brk-last', {cid: A.cid, r}); } catch (e) {} if (!wkEdit || tab !== 'sched' || !wkOpen) wkEdit = JSON.parse(JSON.stringify(r.me.week || {})); draw();
  }
  function beep() { try { navigator.vibrate && navigator.vibrate([120, 60, 120]); const c = new (window.AudioContext || window.webkitAudioContext)(), o = c.createOscillator(), g = c.createGain(); o.frequency.value = 880; g.gain.value = .08; o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime + .25); } catch (e) {} }
  const firstName = () => (S.me.name || '').split(' ')[0];
  const needConfirm = () => S.me.status === 'approved' && !(S.me.confirmed || {})[S.next_week];
  function draw() {
    if (!A) return welcome(); if (!S) { app.innerHTML = '<div class="center" style="padding:60px"><span class="spin"></span></div>'; return; }
    const me = S.me;
    if (me.status === 'pending' || me.status === 'paused' || me.status === 'removed') {
      tabs.classList.add('hide');
      app.innerHTML = `<div class="bigstep"><small class="mut">${esc(me.id)}</small><h2>${me.status === 'pending' ? t('Thanks, ' + firstName() + '! We\'re reviewing your sign-up', '¡Gracias, ' + firstName() + '! Estamos revisando tu registro') : t('Your account is paused', 'Tu cuenta está en pausa')}</h2><p class="mut" style="margin:0">${me.status === 'pending' ? t('Usually within 1–2 days. We may call you. Once approved you set your weekly hours and customers can book you.', 'Normalmente en 1–2 días. Podemos llamarte. Ya aprobada, pones tu horario semanal y los clientes te pueden reservar.') : t('Call or message Brilla to talk about it.', 'Llama o escribe a Brilla para hablarlo.')}</p></div>
        ${pushCard()}`;
      return;
    }
    tabs.classList.remove('hide'); drawTabs();
    if (openJob) { const j = S.jobs.find(x => x.id === openJob); if (j) return jobView(j); openJob = null; }
    ({jobs: jobsView, sched: schedView, earn: earnView, profile: profileView})[tab]();
  }
  function drawTabs() {
    const live = S.jobs.filter(j => ['on_way', 'working'].includes(j.status) && !j.my.out).length, due = S.earn.reduce((a, e) => a + e.inst.filter(i => i.payout && i.payout.state === 'sent').length + (e.payout && e.payout.state === 'sent' ? 1 : 0), 0);
    const T = [['jobs', '🧽', t('Jobs', 'Trabajos'), live], ['sched', '📅', t('Schedule', 'Horario'), needConfirm() ? 1 : 0], ['earn', '💵', t('Pay', 'Pagos'), due], ['profile', '👤', t('Profile', 'Perfil'), 0]];
    tabs.innerHTML = T.map(x => `<button data-tab="${x[0]}" ${tab === x[0] && !openJob ? 'aria-current="page"' : ''}><span aria-hidden="true">${x[1]}</span>${x[2]}${x[3] ? `<i class="n">${x[3]}</i>` : ''}</button>`).join('');
  }
  function pushCard() { return B.pushOn('cleaner') ? '' : `<div class="card row" style="margin-bottom:14px"><div class="grow"><b>🔔 ${t('Turn on notifications', 'Activa los avisos')}</b><small class="mut" style="display:block">${t('So you hear about new bookings and messages even with the phone locked.', 'Para enterarte de reservas y mensajes aunque el teléfono esté bloqueado.')}</small></div><button class="btn sm pri" data-push>${t('Turn on', 'Activar')}</button></div>`; }
  const confirmCard = () => needConfirm() ? `<div class="card" style="margin-bottom:14px;border:2px solid var(--gold)"><b>📅 ${t('Confirm your hours for next week', 'Confirma tu horario de la próxima semana')}</b><p class="mut" style="margin:4px 0 10px">${t('Week of ', 'Semana del ') + B.dshort(dms(S.next_week))}. ${t('Customers can already book you in these hours.', 'Los clientes ya pueden reservarte en este horario.')}</p><div class="row"><button class="btn sm" data-tab="sched">${t('Change hours', 'Cambiar horario')}</button><button class="btn sm pri grow" data-confirm="${S.next_week}">✓ ${t('Confirm', 'Confirmar')}</button></div></div>` : '';
  const stName = s => ({booked: t('Booked', 'Reservado'), on_way: t('On the way', 'En camino'), working: t('Clocked in', 'Trabajando'), done: t('Done', 'Terminado'), issue: t('Customer report', 'Reporte del cliente'), complete: t('Final', 'Final'), cancelled: t('Cancelled', 'Cancelado')})[s] || s;

  // ============ jobs ============
  function jobsView() {
    const act = S.jobs.filter(j => ['booked', 'on_way', 'working'].includes(j.status)), past = S.jobs.filter(j => !['booked', 'on_way', 'working'].includes(j.status)).reverse();
    const today = B.dateKey(Date.now()), tj = act.filter(j => j.date === today), hrs = act.filter(j => j.date >= S.this_week && j.date < S.next_week).reduce((a, j) => a + j.hours, 0);
    const row = j => `<a class="card job" href="#" data-open="${j.id}"><div class="row sp"><b>${B.dshort(j.start)} · ${B.time(j.start)}–${B.time(j.end)}</b><span class="chip ${j.status === 'cancelled' ? 'gray' : ['done', 'complete'].includes(j.status) ? 'ok' : j.status === 'working' ? 'amb' : ''}">${stName(j.status)}</span></div>
      <div class="mut" style="margin-top:4px">${esc(j.area)} · ${reqLine(j.req)}${j.crew.length > 1 ? ' · 👥 ' + t('with ', 'con ') + esc(j.crew.filter(c => c.cid !== S.me.id).map(c => c.name).join(', ')) : ''}</div>
      <div style="margin-top:4px"><b>${j.earned ? B.hh(j.earned.h) + ' · ' + money(j.earned.amt) : B.hh(j.hours + (j.ext_h || 0)) + ' · ' + t('up to ', 'hasta ') + money((j.hours + (j.ext_h || 0)) * j.rate)}</b> · ${esc(j.customer)}${j.repeat_of ? ' · ⟳' : ''}</div></a>`;
    app.innerHTML = confirmCard() + pushCard() + `<div class="bigstep"><small class="mut">${t('Today', 'Hoy')} · ${B.day(Date.now())}</small><h2>${tj.length ? t(tj.length + ' job' + (tj.length > 1 ? 's' : '') + ' today', tj.length + ' trabajo' + (tj.length > 1 ? 's' : '') + ' hoy') : t('No jobs today', 'Sin trabajos hoy')}</h2><p class="mut" style="margin:0">${t('This week: ', 'Esta semana: ') + B.hh(hrs) + t(' booked · ', ' reservadas · ') + money(S.rate) + '/h'}</p></div>
      <h2>${t('Coming up', 'Próximos')}</h2>${act.length ? act.map(row).join('') : `<p class="mut">${t('No jobs booked yet. Customers book you inside your schedule; keep your hours up to date.', 'Aún no hay trabajos. Los clientes te reservan en tu horario; mantenlo al día.')}</p>`}
      ${past.length ? `<h2 style="margin-top:24px">${t('Recent', 'Recientes')}</h2>${past.map(row).join('')}` : ''}`;
  }

  // ============ one job, step by step ============
  function paintClock() { const el = $('#kclk'), j = S && openJob && S.jobs.find(x => x.id === openJob); if (!el || !j || !j.my.in || j.my.out) return;
    const used = (Date.now() - Math.max(j.my.in, j.start)) / 60000, tot = (j.end - j.start) / 60000, left = Math.round((j.end - Date.now()) / 60000);
    el.textContent = B.hm(Math.max(0, used)) + ' / ' + B.hm(tot) + ' · ' + (left >= 0 ? t(B.hm(left) + ' left', 'quedan ' + B.hm(left)) : t(B.hm(-left) + ' over', B.hm(-left) + ' de más'));
    const m = $('#kclkm'); if (m) { m.style.width = Math.min(100, Math.max(0, used / tot * 100)) + '%'; m.style.background = left < 0 ? 'var(--red)' : ''; } }
  function itemRow(j, k, i) { const [a, b] = B.item(k, j.tasks, j.lang), c = (j.check || {})[k], on = j.status === 'working' && j.my.in && !j.my.out && j.before.length >= 3;
    return `<div class="item ${c ? c.s : ''}"><span class="n">${c ? (c.s === 'done' ? '✓' : '–') : i}</span><div class="grow"><b>${esc(a)}</b><small>${c ? (c.s === 'done' ? t('Done ', 'Listo ') + B.time(c.at) : t('Not reached', 'No alcanzó')) : esc(b)}</small></div>
      ${on ? (c ? `<button class="btn sm ghost" data-ck2="${k}" data-s="" aria-label="${t('Undo', 'Deshacer')}">↺</button>` : `<button class="btn sm" data-ck2="${k}" data-s="skip" aria-label="${t('Not reached', 'No alcanzó')}">–</button><button class="btn sm pri" data-ck2="${k}" data-s="done" aria-label="${t('Done', 'Listo')}">✓</button>`) : ''}</div>`; }
  function jobView(j) {
    const now = Date.now(), chat = S.chat[j.id] || [], keep = $('#chatIn') ? $('#chatIn').value : '', foc = document.activeElement && document.activeElement.id, my = j.my || {};
    const others = j.crew.filter(c => c.cid !== S.me.id), inNow = j.crew.filter(c => c.in && !c.out).length;
    let step = ['', ''], main = '';
    const canIn = now >= j.start - 20 * 60000;
    if (['booked', 'on_way'].includes(j.status) || (j.status === 'working' && !my.in)) {
      const early = j.start - now > 3 * 3600000;
      step = [j.status === 'booked' ? t('Booked', 'Reservado') : j.status === 'on_way' ? t('On the way', 'En camino') : t('Your partner started', 'Tu compañera ya empezó'),
        canIn ? t('Clock in when you\'re at the door. We check your location.', 'Marca tu entrada al llegar a la puerta. Verificamos tu ubicación.') : early ? t('On the day, tap "On my way" when you leave.', 'El día del trabajo, toca "Voy en camino" al salir.') : t('Tap "On my way" when you leave. You can clock in from 20 minutes before.', 'Toca "Voy en camino" al salir. Puedes marcar entrada desde 20 minutos antes.')];
      main = `${j.status === 'booked' && !my.omw ? `<button class="btn ${canIn ? '' : 'pri'}" data-st="k_omw" ${early ? 'disabled' : ''}>🚗 ${t('On my way', 'Voy en camino')}</button>` : ''}
        <button class="btn ${canIn ? 'pri' : ''}" data-st="k_in" ${canIn ? '' : 'disabled'}>⏱️ ${t('Clock in', 'Marcar entrada')} ${canIn ? '' : '· ' + B.time(j.start - 20 * 60000)}</button>
        ${j.status === 'booked' ? `<button class="btn ghost red" data-hb>${t('I can\'t make it', 'No puedo ir')}</button>` : ''}`;
    }
    if (j.status === 'working' && my.in && !my.out) {
      const before = j.before.length >= 3, open = j.order.filter(k => !(j.check || {})[k]).length;
      step = [t('Clocked in at ', 'Entrada a las ') + B.time(my.in), before ? t('Work the list from the top. Mark what you couldn\'t reach.', 'Trabaja la lista desde arriba. Marca lo que no alcanzaste.') : t('First, 3 before photos: each bathroom, the kitchen, the worst spots.', 'Primero, 3 fotos de antes: cada baño, la cocina, lo más sucio.')];
      const ext = j.ext ? `<div class="alert ${j.ext.state === 'approved' ? 'ok' : j.ext.state === 'pending' ? 'info' : ''}" style="margin:0">${({pending: '⏳ ' + t('Waiting for the customer: +' + j.ext.mins + ' min', 'Esperando al cliente: +' + j.ext.mins + ' min'), approved: '✓ ' + t('+' + j.ext.mins + ' min approved. New end ', '+' + j.ext.mins + ' min aprobados. Nuevo fin ') + B.time(j.end), declined: t('The customer said no to more time. Finish at ', 'El cliente no aprobó más tiempo. Termina a las ') + B.time(j.end), no_answer: t('No answer from the customer. Finish at ', 'El cliente no respondió. Termina a las ') + B.time(j.end)})[j.ext.state] || ''}</div>` : '';
      main = `${!before ? `<h3>${t('Before photos', 'Fotos de antes')}</h3>${photoGrid(j, 'before')}` : ''}
        <div class="card" style="padding:4px 16px"><div class="row sp" style="padding:12px 0 4px"><b>${t('The customer\'s list, in their order', 'La lista del cliente, en su orden')}</b><span class="chip ${open ? 'gray' : 'ok'}">${j.order.length - open}/${j.order.length}</span></div>
          ${before ? '' : `<p class="mut" style="font-size:14px">🔒 ${t('Unlocks after 3 before photos.', 'Se abre con 3 fotos de antes.')}</p>`}${j.order.map((k, i) => itemRow(j, k, i + 1)).join('')}
          ${j.wish.length ? `<p style="margin:14px 0 0"><b>✨ ${t('If there\'s time left', 'Si sobra tiempo')}</b></p>${j.wish.map((k, i) => itemRow(j, k, i + 1)).join('')}` : ''}</div>
        ${ext}${!j.ext || j.ext.state !== 'pending' ? `<button class="btn" data-more>⏱️ ${t('Ask for more time', 'Pedir más tiempo')}</button>` : ''}
        ${before ? `<h3 style="margin-top:6px">${t('After photos', 'Fotos de después')}</h3>${photoGrid(j, 'after')}` : ''}
        <button class="btn pri" data-st="k_finish" ${before && j.after.length >= 3 && !open ? '' : 'disabled'}>✅ ${t('Finish & clock out', 'Terminar y marcar salida')}</button>
        ${open || j.after.length < 3 ? `<small class="mut center">${open ? t(open + ' left on the list (done or "not reached")', 'Faltan ' + open + ' en la lista (listo o "no alcanzó")') : ''}${open && j.after.length < 3 ? ' · ' : ''}${j.after.length < 3 ? t((3 - j.after.length) + ' more after photos', 'Faltan ' + (3 - j.after.length) + ' fotos de después') : ''}</small>` : ''}
        ${inNow > 1 ? `<button class="btn ghost" data-st="k_out">${t('Clock out now (my partner finishes)', 'Marcar salida ya (mi compañera termina)')}</button>` : ''}`;
    }
    if (j.status === 'working' && my.out) { step = [t('You clocked out at ', 'Saliste a las ') + B.time(my.out), t('Your partner is finishing the job.', 'Tu compañera está terminando el trabajo.')]; }
    if (['done', 'issue', 'complete'].includes(j.status)) {
      step = [j.status === 'issue' ? t('The customer reported something', 'El cliente reportó algo') : t('Great job! ✨', '¡Buen trabajo! ✨'), j.status === 'issue' ? t('Brilla is looking into it and may ask you to come back. You\'re still paid for your time.', 'Brilla lo está revisando y puede pedirte que regreses. Tu tiempo se paga igual.') : j.status === 'done' ? t('The customer has 24 hours to look. Then it\'s final and goes into your pay.', 'El cliente tiene 24 horas para revisar. Luego queda final y entra en tu pago.') : t('Final. It\'s in your pay.', 'Final. Ya está en tu pago.')];
      main = j.earned ? `<div class="card"><div class="row sp"><div><small class="mut">${t('Clocked', 'Marcado')} ${my.in ? B.time(my.in) + '–' + B.time(my.out) : ''}</small><div class="big">${B.hh(j.earned.h)}</div></div><div style="text-align:right"><small class="mut">${B.hm(j.earned.min)} · ${money(j.rate)}/h</small><div class="big">${money(j.earned.amt)}</div></div></div></div>` : '';
      main += j.review ? `<div class="card"><b>${t('Customer review', 'Reseña del cliente')}</b><div style="color:var(--gold);font-size:22px">${B.stars(j.review.stars)}</div>${j.review.text ? `<p style="margin:0">“${esc(j.review.text)}”</p>` : ''}</div>` : '';
      if (!j.cust_rating) main += `<div class="card"><b>${t('Rate this home (private, only Brilla sees it)', 'Califica esta casa (privado, solo Brilla lo ve)')}</b><div class="stars" style="margin-top:6px">${[1, 2, 3, 4, 5].map(n => `<button data-cr="${n}" aria-label="${n}">★</button>`).join('')}</div></div>`;
    }
    if (j.status === 'cancelled') step = [t('Cancelled', 'Cancelado'), j.cancel_pay ? t('Late cancel: you get ' + money(j.cancel_pay) + ' for the trip.', 'Cancelación tardía: recibes ' + money(j.cancel_pay) + ' por el viaje.') : t('No action needed.', 'No necesitas hacer nada.')];
    const active = ['booked', 'on_way', 'working'].includes(j.status), working = j.status === 'working' && my.in && !my.out;
    app.innerHTML = `<button class="btn ghost sm" data-back style="margin-left:-12px">← ${t('Jobs', 'Trabajos')}</button>
      <div class="bigstep"><div class="row sp"><small class="mut">${esc(j.id)} · ${B.hh(j.hours + (j.ext_h || 0))} · ${money(j.rate)}/h</small><span class="chip gold">${stName(j.status)}</span></div><h2>${esc(step[0])}</h2><p class="mut" style="margin:0">${esc(step[1])}</p>
        ${working ? `<div class="row sp" style="margin-top:12px"><small>${t('Time', 'Tiempo')}</small><small id="kclk"></small></div><div class="meter"><i id="kclkm"></i></div>` : ''}</div>
      <div class="act">${main}</div>
      <div class="card" style="margin-top:14px"><dl class="kv"><dt>${t('When', 'Cuándo')}</dt><dd>${B.day(j.start)}, ${B.time(j.start)}–${B.time(j.end)}</dd>
        <dt>${t('Customer', 'Cliente')}</dt><dd>${esc(j.customer)}</dd><dt>${t('Address', 'Dirección')}</dt><dd>${esc(j.address)}${j.unit ? ', ' + esc(j.unit) : ''}, ${j.zip}</dd>
        <dt>${t('Job', 'Trabajo')}</dt><dd>${reqLine(j.req)}${j.req.pets ? ' · 🐾' : ''}</dd>${others.length ? `<dt>👥</dt><dd>${others.map(c => esc(c.name) + (c.in ? (c.out ? ' · ' + t('out ', 'salió ') + B.time(c.out) : ' · ' + t('in ', 'entró ') + B.time(c.in)) : '')).join(', ')}</dd>` : ''}
        <dt>${t('Access', 'Acceso')}</dt><dd>${j.access ? esc(inMine(j, j.access, j.access_tr)) : j.access_later ? '🔒 ' + t('Shown on the day of the job', 'Se muestra el día del trabajo') : t('Customer will be home', 'El cliente estará en casa')}</dd></dl>
        ${j.notes ? `<p style="margin:12px 0 0"><b>${t('Notes', 'Notas')}:</b> ${esc(inMine(j, j.notes, j.notes_tr))}</p>` : ''}
        ${!working ? `<p style="margin:12px 0 4px"><b>${t('Their list', 'Su lista')}:</b></p><div>${j.order.map((k, i) => itemRow(j, k, i + 1)).join('')}</div>${j.wish.length ? `<small class="mut">✨ ${j.wish.map(k => esc(B.item(k, j.tasks, j.lang)[0])).join(', ')}</small>` : ''}` : ''}
        <div class="row wrapx" style="margin-top:12px;gap:8px">${active ? `<button class="btn sm pri" data-dir>🧭 ${t('Directions', 'Cómo llegar')}</button>` : ''}${j.video ? `<button class="btn sm" data-vid="${j.id}">▶ ${t('Video', 'Video')}</button>` : ''}${active ? `<button class="btn sm red" data-report>⚠️ ${t('Report a problem', 'Reportar problema')}</button>` : ''}</div><div data-vbox="${j.id}"></div></div>
      ${j.status !== 'cancelled' ? `<div class="card" style="margin-top:14px" id="chat"><div class="row sp"><h3 style="margin:0">${t('Chat with ', 'Chat con ')}${esc(j.customer)}</h3><span class="chip gray">🌐 ES ⇄ EN</span></div>
        <div class="chat" id="chatList">${chat.length ? chat.map(m => msgHtml(m, j)).join('') : `<p class="mut" style="font-size:14px">${t('Write in Spanish or English: we translate for the customer.', 'Escribe en español: lo traducimos al inglés para el cliente.')}</p>`}</div>
        <div class="quick">${['omw', 'late10', 'here', 'key', 'park', 'pets', 'done', 'thanks'].map(k => `<button class="btn sm" data-qk="${k}">${esc(QL[k][B.lang === 'en' ? 1 : 0])}</button>`).join('')}</div>
        <div class="send"><label class="sr" for="chatIn">${t('Message', 'Mensaje')}</label><textarea id="chatIn" rows="1" placeholder="${t('Write a message…', 'Escribe un mensaje…')}">${esc(keep)}</textarea><button class="btn pri" data-send aria-label="${t('Send', 'Enviar')}">➤</button></div>
        <small class="mut" style="display:block;margin-top:8px">${t('Phone numbers are hidden. Never take payment outside Brilla.', 'Los números de teléfono se ocultan. Nunca recibas pagos fuera de Brilla.')}</small></div>` : ''}`;
    paintClock();
    $$('img[data-mid]').forEach(async im => { try { im.src = await B.media(im.dataset.mid, auth()); } catch (e) {} });
    const cl = $('#chatList'); if (cl) cl.scrollTop = cl.scrollHeight;
    if (foc === 'chatIn') $('#chatIn').focus();
  }
  const QL = {omw: ['Voy en camino 🚗', 'On my way 🚗'], late10: ['Llego 10 min tarde', '10 min late'], here: ['Ya llegué 🏠', 'I\'m here 🏠'], key: ['¿Dónde está la llave?', 'Where is the key?'], park: ['¿Dónde me estaciono?', 'Where do I park?'], pets: ['¿Hay mascotas?', 'Any pets?'], done: ['¡Terminé! ✨', 'All done! ✨'], thanks: ['¡Gracias!', 'Thank you!']};
  function photoGrid(j, which) {
    const a = j[which];
    return `<div class="thumbs" style="margin-bottom:6px">${a.map((id, i) => `<div style="position:relative"><img data-mid="${id}" alt="${which} ${i + 1}"><button class="x" style="width:28px;height:28px;font-size:12px;right:4px;top:4px" data-rmp="${which}|${id}" aria-label="${t('Remove', 'Quitar')}">✕</button></div>`).join('')}
      ${a.length < 16 ? `<label class="add" aria-label="${t('Take photo', 'Tomar foto')}">📷<input type="file" accept="image/*" capture="environment" hidden data-photo="${which}"></label>` : ''}</div><small class="mut">${a.length}/3 ${t('minimum', 'mínimo')}</small>`;
  }
  function msgHtml(m, j) {
    const me = m.from === 'cleaner' && m.cid === S.me.id, shown = me ? m.text : (m.tr && m.tr[B.lang]) || m.text, orig = !me && m.tr && m.tr[B.lang] && shown !== m.text;
    const who = m.from === 'brilla' ? 'Brilla' : m.from === 'cleaner' && !me ? ((j.crew.find(c => c.cid === m.cid) || {}).name || '') : '';
    return `<div class="msg ${me ? 'me' : m.from === 'brilla' ? 'br' : ''}">${who ? `<span class="who">${esc(who)}</span>` : ''}${esc(shown)}${orig ? `<span class="orig">${t('Original', 'Original')}: ${esc(m.text)}</span>` : ''}<time>${B.time(m.at)}</time></div>`;
  }
  function moreSheet(j) {
    let mins = 30;
    const s = B.sheet(`<h3>${t('Ask for more time', 'Pedir más tiempo')}</h3><p class="mut">${t('The customer gets a notification and has 15 minutes to say yes. Until then, keep working the list.', 'El cliente recibe un aviso y tiene 15 minutos para aprobar. Mientras, sigue con la lista.')}</p>
      <div class="radios" style="margin:10px 0"><button class="opt" data-m="30" aria-pressed="true">+30 min</button><button class="opt" data-m="60" aria-pressed="false">+60 min</button></div>
      <label class="field"><span>${t('Why? (we translate it)', '¿Por qué? (lo traducimos)')}</span><textarea id="extWhy" maxlength="200" placeholder="${t('e.g. The oven is very dirty', 'p. ej. El horno está muy sucio')}"></textarea></label><button class="btn pri full" data-ext>${t('Send to the customer', 'Enviar al cliente')}</button>`);
    s.addEventListener('click', async e => { const m = e.target.closest('[data-m]'); if (m) { mins = +m.dataset.m; $$('[data-m]', s).forEach(x => x.setAttribute('aria-pressed', x === m)); }
      if (e.target.closest('[data-ext]')) { const r = await act({a: 'k_ext', id: j.id, mins, why: $('#extWhy', s).value}, t('Sent. We\'ll tell you their answer.', 'Enviado. Te avisamos su respuesta.')); if (r.ok) s.close(); } });
  }

  // ============ schedule ============
  const toM = h => { const [a, b] = h.split(':').map(Number); return a * 60 + b; };
  const short = h => { const [x, m] = h.split(':').map(Number); return ((x + 11) % 12 + 1) + (m ? ':30' : ''); };   // 8, 4:30: compact for the calendar
  function schedView() {
    const W = wkEdit, D = DAYS(), jobsOn = d => S.jobs.filter(j => j.date === d && ['booked', 'on_way', 'working'].includes(j.status));
    const tot = [1, 2, 3, 4, 5, 6, 7].reduce((a, i) => a + (W[i] || []).reduce((x, b) => x + (toM(b[1]) - toM(b[0])) / 60, 0), 0);
    const saved = [1, 2, 3, 4, 5, 6, 7].some(i => ((S.me.week || {})[i] || []).length), editing = wkOpen || !saved;
    const first = S.cal[0] ? new Date(dms(S.cal[0].date)).getDay() : 1, pad = (first + 6) % 7;
    app.innerHTML = confirmCard() + `<div class="card"><div class="row sp"><h3 style="margin:0">${t('My usual week', 'Mi semana normal')}</h3><small class="mut">${B.hh(tot)} ${t('a week', 'a la semana')}</small></div>
      <p class="mut" style="font-size:14px;margin:6px 0 4px">${t('Customers book you only inside these hours, with 30 minutes between jobs.', 'Los clientes solo te reservan en este horario, con 30 minutos entre trabajos.')}</p>
      ${!editing ? `<div class="sched ro">${[1, 2, 3, 4, 5, 6, 7].map(i => { const b = (W[i] || [])[0]; return `<div class="d ${b ? '' : 'off'}"><b>${D[i - 1]}</b><span class="${b ? '' : 'mut'}">${b ? B.slot(b[0]) + ' – ' + B.slot(b[1]) : t('Off', 'Libre')}</span></div>`; }).join('')}</div>
      <button class="btn full" data-editwk style="margin-top:12px">✏️ ${t('Edit my week', 'Editar mi semana')}</button>` : `
      <div class="sched">${[1, 2, 3, 4, 5, 6, 7].map(i => { const b = (W[i] || [])[0]; return `<div class="d ${b ? '' : 'off'}"><b>${D[i - 1]}</b><button class="sw" role="switch" aria-checked="${!!b}" aria-label="${D[i - 1]}" data-wd="${i}"></button>${b ? sel('data-wf="' + i + '"', b[0], D[i - 1]) + '<span>–</span>' + sel('data-wt="' + i + '"', b[1], D[i - 1]) : `<span class="mut">${t('Off', 'Libre')}</span>`}</div>`; }).join('')}</div>
      <button class="btn pri full" data-savewk style="margin-top:12px">${t('Save my week', 'Guardar mi semana')}</button>${saved ? `<button class="btn ghost full" data-cancelwk style="margin-top:6px">${t('Cancel', 'Cancelar')}</button>` : ''}`}</div>
      <div class="card" style="margin-top:14px"><h3 style="margin-top:0">${t('Next 3 weeks', 'Próximas 3 semanas')}</h3><p class="mut" style="font-size:14px;margin:-4px 0 10px">${t('Tap a day to change just that day, or take it off.', 'Toca un día para cambiar solo ese día o tomarlo libre.')}</p>
        <div class="cal">${D.map(x => `<small class="mut center">${x}</small>`).join('')}${'<span></span>'.repeat(pad)}${S.cal.map(c => `<button data-cday="${c.date}" class="${c.blocks.length ? '' : 'off'} ${c.own ? 'own' : ''} ${jobsOn(c.date).length ? 'job' : ''}" aria-label="${B.day(dms(c.date))}: ${blk(c.blocks)}"><b>${Number(c.date.slice(8))}</b>${c.blocks.length ? short(c.blocks[0][0]) + '–' + short(c.blocks[c.blocks.length - 1][1]) : t('off', 'libre')}</button>`).join('')}</div>
        <small class="mut" style="display:block;margin-top:8px">${t('Gold border = changed day · dot = job booked', 'Borde dorado = día cambiado · punto = trabajo reservado')}</small></div>`;
  }
  function daySheet(date) {
    const c = S.cal.find(x => x.date === date), b = c.blocks[0] || ['09:00', '17:00'], jobs = S.jobs.filter(j => j.date === date && ['booked', 'on_way'].includes(j.status));
    const s = B.sheet(`<h3>${B.day(dms(date))}</h3><p class="mut">${t('Now: ', 'Ahora: ') + blk(c.blocks)}${c.own ? ' · ' + t('changed', 'cambiado') : ''}</p>
      ${jobs.length ? `<div class="alert info">${jobs.map(j => '🧽 ' + B.time(j.start) + '–' + B.time(j.end) + ' · ' + esc(j.area)).join('<br>')}</div>` : ''}
      <div class="row" style="margin:10px 0"><span>${t('From', 'De')}</span>${sel('data-df', b[0], t('From', 'De'))}<span>${t('to', 'a')}</span>${sel('data-dt', b[1], t('To', 'A'))}</div>
      <div style="display:grid;gap:10px"><button class="btn pri" data-dsave>${t('Work these hours that day', 'Trabajar este horario ese día')}</button>
      <button class="btn" data-doff>${t('Take the day off', 'Tomar el día libre')}</button>${c.own ? `<button class="btn ghost" data-dreset>${t('Back to my usual week', 'Volver a mi semana normal')}</button>` : ''}
      ${jobs.length ? `<button class="btn red" data-dsick>🤒 ${t('Sick / emergency: hand back this day\'s jobs', 'Enferma / emergencia: devolver los trabajos de ese día')}</button>` : ''}</div>`);
    s.addEventListener('click', async e => {
      if (e.target.closest('[data-dsave]')) { const r = await act({a: 'k_day', date, blocks: [[$('[data-df]', s).value, $('[data-dt]', s).value]]}, t('Saved', 'Guardado')); if (r.ok) s.close(); }
      if (e.target.closest('[data-doff]')) { const r = await act({a: 'k_day', date, blocks: []}, t('Day off saved', 'Día libre guardado')); if (r.ok) s.close(); }
      if (e.target.closest('[data-dreset]')) { const r = await act({a: 'k_day', date, reset: true}, t('Saved', 'Guardado')); if (r.ok) s.close(); }
      if (e.target.closest('[data-dsick]')) { s.close(); if (!await B.confirm(t('Hand back this day?', '¿Devolver este día?'), t('We find another cleaner for the customer right away. Please only use this when you really can\'t go.', 'Buscamos otra limpiadora para el cliente de inmediato. Úsalo solo si de verdad no puedes ir.'), t('Hand back', 'Devolver'), t('Cancel', 'Cancelar'), true)) return;
        const r = await act({a: 'k_dayoff', date, why: 'sick'}); if (r.ok) B.toast(r.jobs.every(x => x.replaced) ? t('Done. Another cleaner has your jobs. Get well!', 'Listo. Otra limpiadora tomó tus trabajos. ¡Que te mejores!') : t('Done. Brilla is finding someone for the rest.', 'Listo. Brilla está buscando a alguien para el resto.'), 4500); }
    });
  }

  // ============ pay ============
  const PS = p => p ? p.state : 'due', isPaid = p => ['sent', 'confirmed'].includes(PS(p));
  const mName = m => m === 'cash' ? t('cash', 'efectivo') : m === 'bank' ? t('bank deposit', 'depósito bancario') : 'Zelle';
  let bankOpen = false, BK = {holder: '', bank: '', routing: '', acct: '', acct2: '', type: 'checking'};
  function payRow(o, key, what) {   // o: {amt, h, payout, method}
    const p = o.payout, st = PS(p), m = (p && p.method) || o.method, on = p && p.at ? B.dshort(p.at) : '';
    const status = {due: `<span class="chip amb">${t('Due', 'Por pagar')} · ${mName(m)}</span>`, ready: `<span class="chip gold">💵 ${t('Cash ready', 'Efectivo listo')}</span>`,
      sent: `<span class="chip">${m === 'cash' ? t('Paid in cash ', 'Pagado en efectivo ') : m === 'bank' ? t('Deposited ', 'Depositado ') : t('Zelled ', 'Zelle enviado ')}${on}</span>`, confirmed: `<span class="chip ok">✓ ${t('Received', 'Recibido')} · ${mName(m)} ${on}</span>`, disputed: `<span class="chip red">${t('Not received: Brilla is checking', 'No recibido: Brilla lo revisa')}</span>`}[st];
    return `<div class="pay"><div><b>${what}</b><small>${B.hh(o.h)} · ${money(o.amt)}${p && p.note ? ' · ' + esc(p.note) : ''}</small></div><div style="text-align:right">${status}
      ${st === 'due' ? `<div style="margin-top:6px">${['cash', 'zelle'].concat(S.me.bank ? ['bank'] : []).filter(x => x !== m).map(x => `<button class="btn sm ghost" data-pm="${key}|${x}">${t('Switch to ', 'Cambiar a ') + mName(x)}</button>`).join('')}</div>` : ''}
      ${st === 'sent' ? `<div class="row" style="margin-top:6px;gap:6px;justify-content:flex-end"><button class="btn sm ghost" data-pc="${key}|0">${t('Didn\'t arrive', 'No llegó')}</button><button class="btn sm pri" data-pc="${key}|1">${t('I got it', 'Lo recibí')}</button></div>` : ''}</div></div>`;
  }
  function bankCard(me) {
    const f = (k, lab, x = '') => `<label class="field"><span>${lab}</span><input data-bk="${k}" value="${esc(BK[k])}" ${x}></label>`;
    if (bankOpen) return `<div class="bankf" style="margin-top:12px;padding:14px;border:1.5px solid var(--line);border-radius:14px"><b>🏦 ${me.bank ? t('Change bank account', 'Cambiar cuenta bancaria') : t('Add your bank account', 'Agrega tu cuenta bancaria')}</b>
      <p class="mut" style="font-size:13.5px;margin:4px 0 10px">${t('Brilla deposits your pay here. You\'ll see the date of each deposit and confirm it arrived.', 'Brilla deposita tu pago aquí. Verás la fecha de cada depósito y confirmas que llegó.')}</p>
      ${f('holder', t('Name on the account', 'Nombre del titular'), 'autocomplete="name"')}${f('bank', t('Bank name', 'Nombre del banco'), 'placeholder="Chase, Wells Fargo…"')}
      ${f('routing', t('Routing number (9 digits)', 'Número de ruta (9 dígitos)'), 'inputmode="numeric" maxlength="9"')}${f('acct', t('Account number', 'Número de cuenta'), 'inputmode="numeric" maxlength="17" autocomplete="off"')}${f('acct2', t('Account number again', 'Número de cuenta otra vez'), 'inputmode="numeric" maxlength="17" autocomplete="off"')}
      <div class="radios" style="margin-bottom:10px"><button class="opt" data-bktype="checking" aria-pressed="${BK.type === 'checking'}">${t('Checking', 'Cheques')}</button><button class="opt" data-bktype="savings" aria-pressed="${BK.type === 'savings'}">${t('Savings', 'Ahorros')}</button></div>
      <p class="mut" style="font-size:12.5px;margin:0 0 10px">${t('Both numbers are at the bottom of a check, or in your bank app. Only Brilla sees them; this app shows just the last 4 digits.', 'Los dos números están abajo de un cheque o en la app de tu banco. Solo Brilla los ve; esta app muestra solo los últimos 4.')}</p>
      <div class="row"><button class="btn sm pri" data-banksave>${t('Save bank account', 'Guardar cuenta')}</button><button class="btn sm ghost" data-bankcancel>${t('Cancel', 'Cancelar')}</button></div></div>`;
    if (!me.bank) return '';
    return `<div class="row sp" style="margin-top:12px;padding:12px 14px;background:var(--pril);border-radius:12px"><div><b>🏦 ${esc(me.bank.bank || t('Bank', 'Banco'))} ····${esc(me.bank.last4)}</b><small class="mut" style="display:block">${esc(me.bank.holder)} · ${me.bank.type === 'savings' ? t('savings', 'ahorros') : t('checking', 'cheques')}</small></div>
      <div><button class="btn sm ghost" data-bankedit>${t('Change', 'Cambiar')}</button><button class="btn sm ghost" data-bankdel>${t('Remove', 'Quitar')}</button></div></div>`;
  }
  function earnView() {
    const E = S.earn, me = S.me, st = me.stats || {}, m = me.pay_method || 'zelle', cash = m === 'cash', W = S.wallet || 0;
    const pend = E.reduce((a, e) => a + e.pending, 0), paid = E.reduce((a, e) => a + e.paid, 0), hrs = E.reduce((a, e) => a + e.h, 0);
    const cashDue = E.filter(e => e.week_amt && !isPaid(e.payout)).reverse();   // oldest first
    const r = (k, v, cur, lab) => `<button class="opt" data-pp="${k}|${v}" aria-pressed="${cur === v}">${lab}</button>`;
    const dayName = d => B.dshort(dms(d));
    const head = cash
      ? `<small class="mut">${t('Next cash pay', 'Próximo pago en efectivo')}</small><div class="price">${money(cashDue.length ? cashDue[0].week_amt : 0)}</div>
         <p style="margin:0;font-weight:600">${cashDue.length ? (PS(cashDue[0].payout) === 'ready' ? '💵 ' + t('Ready to pick up now', 'Listo para recoger ya') : '📅 ' + t('Cash on ', 'Efectivo el ') + dayName(cashDue[0].payday)) : t('Cash is paid every week on ', 'El efectivo se paga cada semana el ') + B.dayName(S.cash_day || 5)}</p>`
      : `<small class="mut">${t('In my wallet', 'En mi billetera')}</small><div class="price">${money(W)}</div>
         <button class="btn full" data-cashout ${W ? '' : 'disabled'} style="margin-top:10px;background:#fff;color:var(--ink)">💸 ${t('Cash out ', 'Retirar ') + money(W)} ${m === 'bank' ? t('to my bank', 'a mi banco') : t('by Zelle', 'por Zelle')}</button>
         <p class="mut" style="margin:8px 0 0;font-size:14px">${m === 'bank' ? t('Arrives in 1–2 business days.', 'Llega en 1–2 días hábiles.') : t('Arrives in 1–2 days.', 'Llega en 1–2 días.')}</p>`;
    app.innerHTML = `<div class="bigstep">${head}<p class="mut" style="margin:8px 0 0;font-size:14px">${pend ? '⏳ ' + money(pend) + t(' more after the customer\'s 24 hours · ', ' más tras las 24 horas del cliente · ') : ''}${t('Paid so far ', 'Pagado ') + money(paid) + ' · ' + B.hh(hrs) + t(' worked', ' trabajadas')}</p></div>
      ${(S.outs || []).slice(0, 4).map(o => `<div class="card" style="margin-top:14px">${payRow(o, o.key, '💸 ' + t('Cash-out', 'Retiro') + (o.eta && !isPaid(o.payout) ? ' · ' + t('arrives by ', 'llega antes del ') + dayName(o.eta) : ''))}</div>`).join('')}
      <div class="card" style="margin-top:14px"><h3 style="margin-top:0">${t('How I get paid', 'Cómo recibo mi pago')}</h3>
        <div class="radios">${r('pay_method', 'cash', bankOpen ? 'bank' : m, '💵 ' + t('Cash', 'Efectivo'))}${r('pay_method', 'zelle', bankOpen ? 'bank' : m, 'Zelle')}<button class="opt" data-bankpick aria-pressed="${m === 'bank' || bankOpen}">🏦 ${t('Bank deposit', 'Depósito bancario')}</button></div>
        ${bankCard(me)}
        ${m === 'zelle' && !bankOpen ? `<div class="row" style="margin-top:10px"><input id="zel" value="${esc(me.zelle || '')}" placeholder="${t('Zelle phone or email', 'Teléfono o correo de Zelle')}" aria-label="Zelle"><button class="btn sm" data-zel>${t('Save', 'Guardar')}</button></div>` : ''}
        <p class="mut" style="font-size:14px;margin:10px 0 0">${cash ? t('Each week (Monday to Sunday) is paid in cash on the ', 'Cada semana (lunes a domingo) se paga en efectivo el ') + B.dayName(S.cash_day || 5) + t(' after it ends.', ' siguiente.') : t('Your pay goes into your wallet once a job is final (24 hours after you finish). Cash out whenever you want.', 'Tu pago entra a tu billetera cuando el trabajo queda final (24 horas después de terminar). Retira cuando quieras.')}</p></div>
      <div class="card" style="margin-top:14px"><div class="row sp" style="text-align:center"><div><div class="big">${st.done || 0}</div><small class="mut">${t('jobs', 'trabajos')}</small></div><div><div class="big">${st.rn ? (st.rs / st.rn).toFixed(1) + '★' : '–'}</div><small class="mut">${st.rn || 0} ${t('reviews', 'reseñas')}</small></div><div><div class="big">${money(S.rate)}</div><small class="mut">${t('per hour', 'por hora')}</small></div></div></div>
      ${E.length ? E.map(e => `<div class="card wkc" style="margin-top:14px"><div class="row sp"><h3 style="margin:0">${t('Week of ', 'Semana del ')}${B.dshort(dms(e.week))}</h3><b>${B.hh(e.h)} · ${money(e.amt)}</b></div>
        ${e.lines.map(l => `<div class="row sp" style="font-size:14.5px;padding:6px 0"><span>${B.dshort(dms(l.date))} · ${esc(l.id)}${l.fee ? ' · ' + t('late cancel', 'cancelación tardía') : ''}${/^co-/.test(l.key) ? ' · 💸' : ''}</span><span>${l.fee ? '' : B.hm(l.min) + ' → ' + B.hh(l.h) + ' · '}${money(l.amt)}</span></div>`).join('')}
        ${e.pending ? `<p class="mut" style="font-size:14px;margin:4px 0">⏳ ${money(e.pending)} ${t('waiting on the customer\'s 24 hours', 'esperando las 24 horas del cliente')}</p>` : ''}
        ${e.inst.map(i => payRow(i, i.key, '⚡ ' + esc(i.id))).join('')}
        ${e.week_amt ? (e.method === 'cash' || e.payout ? payRow({amt: e.week_amt, h: e.week_h, payout: e.payout, method: e.method}, e.week, e.method === 'cash' && !isPaid(e.payout) ? '💵 ' + t('Cash on ', 'Efectivo el ') + dayName(e.payday) : t('Weekly pay', 'Pago semanal'))
          : `<div class="pay"><div><b>👛 ${t('In wallet', 'En billetera')}</b><small>${B.hh(e.week_h)} · ${money(e.week_amt)}</small></div></div>`) : ''}
        ${e.out_amt ? `<p class="mut" style="font-size:14px;margin:6px 0 0">💸 ${money(e.out_amt)} ${t('cashed out', 'retirado')}</p>` : ''}</div>`).join('')
        : `<div class="card" style="margin-top:14px"><p class="mut" style="margin:0">${t('Your hours and pay show up here after your first job.', 'Tus horas y pagos aparecen aquí después de tu primer trabajo.')}</p></div>`}`;
  }

  // ============ profile ============
  function profileView() {
    const me = S.me;
    app.innerHTML = `<div class="card"><h3>${esc(me.name)}</h3><p class="mut" style="margin:0">${esc(me.id)} · ${esc(me.phone)} · ${esc(me.area || '')}</p></div>
      <div class="card" style="margin-top:14px"><div class="field"><span>${t('How far will you go?', '¿Qué tan lejos vas?')}</span><div class="radios">${[5, 10, 15, 25].map(x => `<button class="opt" data-rad="${x}" aria-pressed="${me.radius === x}">${x} mi</button>`).join('')}</div></div>
        <div class="field"><span>${t('I also do', 'También hago')}</span><div class="radios"><button class="opt" data-psvc="deep" aria-pressed="${me.services.includes('deep')}">${t('Deep cleans', 'Limpieza profunda')}</button><button class="opt" data-psvc="move" aria-pressed="${me.services.includes('move')}">${t('Move-in / out', 'Mudanzas')}</button></div></div>
        <button class="btn sm" data-ploc>📍 ${t('Update my starting point to here', 'Actualizar mi punto de salida aquí')}</button></div>
      ${pushCard()}<div class="card" style="margin-top:14px"><b>${t('Need help?', '¿Necesitas ayuda?')}</b><p class="mut" style="margin:4px 0 0">${t('Use "Report a problem" inside a job, or message Brilla from the job chat.', 'Usa "Reportar problema" dentro de un trabajo, o escribe a Brilla en el chat.')}</p></div>
      <div class="card" style="margin-top:14px"><b>${t('Account', 'Cuenta')}</b>
        <label class="field" style="margin-top:8px"><span>${t('Email (to sign in and get codes)', 'Correo (para entrar y recibir códigos)')}</span><div class="row"><input id="pem" type="email" value="${esc(me.email || '')}"><button class="btn sm" data-setemail>${t('Save', 'Guardar')}</button></div></label>
        ${me.has_pw ? `<label class="field"><span>${t('Current password', 'Contraseña actual')}</span>${pwBox('', '', '', 'opw')}</label>` : `<p class="mut" style="margin:0 0 8px">${t('Create a password so you can sign in on any phone.', 'Crea una contraseña para entrar desde cualquier teléfono.')}</p>`}
        <label class="field"><span>${me.has_pw ? t('New password', 'Contraseña nueva') : t('Password (8+ characters)', 'Contraseña (8+ caracteres)')}</span>${pwBox('', '', t('new password', 'contraseña nueva'), 'npw')}</label>
        <button class="btn sm pri" data-setpw>${me.has_pw ? t('Change password', 'Cambiar contraseña') : t('Save password', 'Guardar contraseña')}</button></div>
      <button class="btn ghost" data-out style="margin-top:14px">${t('Sign out of this phone', 'Cerrar sesión en este teléfono')}</button>`;
  }

  async function act(d, okMsg) { const r = await api(Object.assign(d, auth())); if (!r.ok) { errShow(r); return r; } if (okMsg) B.toast(okMsg); v = ''; await load(); return r; }
  function errShow(r) {
    if (r.error === 'conflict') return B.sheet(`<h3>${t('That clashes with booked jobs', 'Eso choca con trabajos reservados')}</h3><p>${(r.jobs || []).map(x => esc(x.id || x) + (x.start ? ' · ' + B.when(x.start) : '')).join('<br>')}</p><p class="mut">${t('Keep those hours, or hand those jobs back first.', 'Mantén ese horario, o devuelve esos trabajos primero.')}</p>`);
    if (r.error === 'checklist') return B.toast(t((r.missing || []).length + ' items left on the list', 'Faltan ' + (r.missing || []).length + ' en la lista'));
    B.toast(({'too early': t('Not yet: clock in from 20 minutes before the start.', 'Aún no: marca entrada desde 20 minutos antes.'), before3: t('Take 3 before photos first.', 'Toma 3 fotos de antes.'), after3: t('Take 3 after photos first.', 'Toma 3 fotos de después.'),
      'next job': t('You have another job right after: no more time is possible.', 'Tienes otro trabajo justo después: no se puede más tiempo.'), pending: t('Still waiting for the customer\'s answer.', 'Aún esperando la respuesta del cliente.'), finish: t('You\'re the last one in: use "Finish & clock out".', 'Eres la última: usa "Terminar y marcar salida".'),
      'zelle first': t('Save your Zelle phone or email first.', 'Guarda primero tu teléfono o correo de Zelle.'), 'bank first': t('Add your bank account first.', 'Agrega primero tu cuenta bancaria.'), empty: t('Your wallet is empty right now.', 'Tu billetera está vacía ahora.'), 'cash weekly': t('Cash is paid weekly. Switch to Zelle or bank to cash out.', 'El efectivo se paga cada semana. Cambia a Zelle o banco para retirar.'),
      'not approved yet': t('Brilla hasn\'t approved your account yet.', 'Brilla aún no aprueba tu cuenta.'), 'already paid': t('That one is already paid.', 'Ese ya está pagado.'), offline: t('No connection. Try again.', 'Sin conexión. Intenta de nuevo.')})[r.error] || r.error, 3500);
  }

  document.addEventListener('click', async e => {
    const ey = e.target.closest('[data-eye]'); if (ey) { const i = document.getElementById(ey.dataset.eye), sh = i.type === 'password'; i.type = sh ? 'text' : 'password'; ey.textContent = sh ? '🙈 ' + t('Hide', 'Ocultar') : '👁 ' + t('Show', 'Ver'); return; }
    const g = e.target.closest('[data-go]'); if (g) { if (g.dataset.go === 'signup') signup(); if (g.dataset.go === 'login') loginView(); if (g.dataset.go === 'code') { L.email = L.email || (L.who.includes('@') ? L.who : ''); codeView(); } if (g.dataset.go === 'welcome') welcome(); return; }
    if (!S && A === null) {
      const sf = e.target.closest('[data-sf]'); if (sf) { F[sf.dataset.sf] = sf.dataset.v === 'true' ? true : sf.dataset.v === 'false' ? false : /^\d+$/.test(sf.dataset.v) ? +sf.dataset.v : sf.dataset.v; if (sf.dataset.sf === 'lang') { B.setLang(F.lang); paintTop(); } signup(); return; }
      const sv = e.target.closest('[data-svc]'); if (sv) { const k = sv.dataset.svc; F.services = F.services.includes(k) ? F.services.filter(x => x !== k) : F.services.concat(k); signup(); return; }
      const ck = e.target.closest('[data-ck]'); if (ck) { F[ck.dataset.ck] = !F[ck.dataset.ck]; signup(); return; }
      if (e.target.closest('[data-loc]')) { F.ll = await B.loc(); if (!F.ll) B.toast(t('Location is off. The ZIP is enough.', 'La ubicación está apagada. El código postal es suficiente.')); signup(); return; }
      if (e.target.closest('[data-send]')) return sendSignup();
      if (e.target.closest('[data-login]')) return doLogin();
      if (e.target.closest('[data-sendcode]')) return sendCode();
      if (e.target.closest('[data-codelogin]')) return codeLogin();
      return;
    }
    if (!S) return;
    if (e.target.closest('[data-setpw]')) { const np = $('#npw').value; if (np.length < 8) return B.toast(t('The password needs at least 8 characters.', 'La contraseña necesita al menos 8 caracteres.')); return act({a: 'k_setpw', password: np, old: $('#opw') ? $('#opw').value : ''}, t('Password saved ✓', 'Contraseña guardada ✓')); }
    if (e.target.closest('[data-setemail]')) return act({a: 'k_email', email: $('#pem').value.trim()}, t('Email saved ✓', 'Correo guardado ✓'));
    const tb = e.target.closest('[data-tab]'); if (tb) { tab = tb.dataset.tab; openJob = null; if (tab === 'sched') { wkEdit = JSON.parse(JSON.stringify(S.me.week || {})); wkOpen = false; } draw(); scrollTo(0, 0); return; }
    const cf = e.target.closest('[data-confirm]'); if (cf) return act({a: 'k_confirm', week: cf.dataset.confirm}, t('Next week confirmed ✓', 'Próxima semana confirmada ✓'));
    if (e.target.closest('[data-push]')) { const r = await B.push('cleaner', auth()); if (r.ok) { B.toast(t('Notifications on 🔔', 'Avisos activados 🔔')); draw(); } else B.sheet(r.error === 'ios' ? `<h3>${t('On iPhone', 'En iPhone')}</h3><p>${t('Tap Share, then "Add to Home Screen". Open Brilla Pro from the Home Screen and turn on notifications there.', 'Toca Compartir y luego "Agregar a inicio". Abre Brilla Pro desde la pantalla de inicio y activa los avisos ahí.')}</p>` : `<h3>${t('Notifications are blocked', 'Avisos bloqueados')}</h3><p>${t('Allow notifications for this site in your phone settings.', 'Permite las notificaciones para este sitio en la configuración.')}</p>`); return; }
    // schedule
    const wd = e.target.closest('[data-wd]'); if (wd) { const i = wd.dataset.wd; wkEdit[i] = (wkEdit[i] || []).length ? [] : [['09:00', '17:00']]; schedView(); return; }
    if (e.target.closest('[data-savewk]')) { const r = await act({a: 'k_week', week: wkEdit}, t('Week saved ✓', 'Semana guardada ✓')); if (r.ok) { wkOpen = false; wkEdit = JSON.parse(JSON.stringify(S.me.week)); schedView(); } return; }
    if (e.target.closest('[data-editwk]')) { wkOpen = true; wkEdit = JSON.parse(JSON.stringify(S.me.week || {})); schedView(); return; }
    if (e.target.closest('[data-cancelwk]')) { wkOpen = false; wkEdit = JSON.parse(JSON.stringify(S.me.week || {})); schedView(); return; }
    const cd = e.target.closest('[data-cday]'); if (cd) return daySheet(cd.dataset.cday);
    // pay
    if (e.target.closest('[data-bankpick]')) { if (S.me.bank) return act({a: 'k_prefs', pay_method: 'bank'}, t('Saved', 'Guardado')); bankOpen = true; BK.holder = BK.holder || S.me.name; earnView(); return; }
    if (e.target.closest('[data-bankedit]')) { bankOpen = true; BK = {holder: S.me.bank.holder, bank: S.me.bank.bank, routing: '', acct: '', acct2: '', type: S.me.bank.type}; earnView(); return; }
    if (e.target.closest('[data-bankcancel]')) { bankOpen = false; earnView(); return; }
    const bt = e.target.closest('[data-bktype]'); if (bt) { BK.type = bt.dataset.bktype; earnView(); return; }
    if (e.target.closest('[data-bankdel]')) { if (await B.confirm(t('Remove bank account?', '¿Quitar la cuenta bancaria?'), t('Your pay goes back to Zelle until you add one again.', 'Tu pago vuelve a Zelle hasta que agregues otra.'), t('Remove', 'Quitar'), t('Keep', 'Dejar'), true)) act({a: 'k_bankdel'}, t('Removed', 'Quitada')); return; }
    if (e.target.closest('[data-banksave]')) { const rt = BK.routing.replace(/\D/g, ''), ac = BK.acct.replace(/\D/g, '');
      if (ac !== BK.acct2.replace(/\D/g, '')) return B.toast(t('The account numbers don\'t match.', 'Los números de cuenta no coinciden.'));
      const r = await api(Object.assign({a: 'k_bank', holder: BK.holder, bank: BK.bank, routing: rt, acct: ac, type: BK.type}, auth()));
      if (!r.ok) return B.toast('⚠️ ' + ({holder: t('Write the name on the account.', 'Escribe el nombre del titular.'), routing: t('That routing number isn\'t valid. Check the 9 digits.', 'Ese número de ruta no es válido. Revisa los 9 dígitos.'), acct: t('Check the account number.', 'Revisa el número de cuenta.')})[r.error] || r.error);
      bankOpen = false; BK = {holder: '', bank: '', routing: '', acct: '', acct2: '', type: 'checking'}; B.toast(t('Bank account saved ✓ Your pay will be deposited there.', 'Cuenta guardada ✓ Tu pago se depositará ahí.')); v = ''; await load(); return; }
    const pp = e.target.closest('[data-pp]'); if (pp) { const [k, val] = pp.dataset.pp.split('|'); return act({a: 'k_prefs', [k]: val}, t('Saved', 'Guardado')); }
    if (e.target.closest('[data-zel]')) return act({a: 'k_prefs', zelle: $('#zel').value}, t('Saved', 'Guardado'));
    if (e.target.closest('[data-cashout]')) { const W = S.wallet || 0, bank = S.me.pay_method === 'bank';
      if (!(await B.confirm(t('Cash out ', 'Retirar ') + money(W) + '?', bank ? t('Brilla deposits it to ', 'Brilla lo deposita en ') + esc((S.me.bank || {}).bank || t('your bank', 'tu banco')) + ' ····' + esc((S.me.bank || {}).last4 || '') + t(' within 1–2 business days.', ' en 1–2 días hábiles.') : t('Brilla sends it by Zelle to ', 'Brilla lo envía por Zelle a ') + esc(S.me.zelle || '') + t(' within 1–2 days.', ' en 1–2 días.'), t('Cash out', 'Retirar'), t('Not now', 'Ahora no')))) return;
      const r = await act({a: 'k_cashout'}); if (r.ok) B.toast(t('Done ✓ ', 'Listo ✓ ') + money(r.amt) + t(' arrives by ', ' llega antes del ') + B.dshort(dms(r.eta))); return; }
    const pm = e.target.closest('[data-pm]'); if (pm) { const [week, method] = pm.dataset.pm.split('|'); return act({a: 'k_paymethod', week, method}, t('Saved', 'Guardado')); }
    const pc = e.target.closest('[data-pc]'); if (pc) { const [week, okv] = pc.dataset.pc.split('|'); return act({a: 'k_payconf', week, ok: okv === '1'}, okv === '1' ? t('Thanks! Marked as received ✓', '¡Gracias! Marcado como recibido ✓') : t('Brilla will check and contact you.', 'Brilla lo revisará y te contactará.')); }
    // jobs
    const vd = e.target.closest('[data-vid]'); if (vd) { const id = vd.dataset.vid, o = S.jobs.find(x => x.id === id), box = $(`[data-vbox="${id}"]`);
      box.innerHTML = '<div style="padding:14px"><span class="spin"></span></div>'; try { const u = await B.media(o.video.parts, auth(), o.video.mime); box.innerHTML = `<video src="${u}" controls playsinline autoplay muted style="width:100%;border-radius:12px;margin-top:10px;background:#000"></video>`; } catch (er) { box.innerHTML = `<p class="err">${t('Couldn\'t load the video.', 'No se pudo cargar el video.')}</p>`; } return; }
    const op = e.target.closest('[data-open]'); if (op) { e.preventDefault(); openJob = op.dataset.open; draw(); scrollTo(0, 0); return; }
    if (e.target.closest('[data-back]')) { openJob = null; tab = 'jobs'; draw(); return; }
    const j = openJob && S.jobs.find(x => x.id === openJob);
    const st = e.target.closest('[data-st]'); if (st && j) { st.disabled = true; const a = st.dataset.st, ll = ['k_omw', 'k_in', 'k_finish', 'k_out'].includes(a) ? await B.loc() : null;
      const r = await act({a, id: j.id, ll}, {k_omw: t('The customer knows you\'re on the way', 'El cliente sabe que vas en camino'), k_finish: t('Done! Great work ✨', '¡Terminado! Buen trabajo ✨'), k_out: t('Clocked out', 'Salida marcada')}[a]);
      if (a === 'k_in' && r.ok) B.toast(r.near ? t('Clocked in ✓', 'Entrada marcada ✓') : t('Clocked in. Your location didn\'t match the address, Brilla will check.', 'Entrada marcada. Tu ubicación no coincide con la dirección, Brilla lo revisará.'), 4000);
      if (a === 'k_omw' && r.ok) trackStart(j.id); if (!r.ok) st.disabled = false; return; }
    const c2 = e.target.closest('[data-ck2]'); if (c2 && j) { const k = c2.dataset.ck2, s = c2.dataset.s; if (s) j.check[k] = {s, at: Date.now()}; else delete j.check[k]; jobView(j);
      api(Object.assign({a: 'k_check', id: j.id, k, s}, auth())).then(r => { if (!r.ok) errShow(r); v = ''; poller.now(); }); return; }
    if (e.target.closest('[data-more]') && j) return moreSheet(j);
    if (e.target.closest('[data-hb]') && j) { const late = j.start - Date.now() < 24 * 3600000;
      if (!await B.confirm(t('Hand back this job?', '¿Devolver este trabajo?'), late ? t('It\'s less than 24 hours away, so it counts as a late hand-back. We\'ll find someone else right away.', 'Faltan menos de 24 horas, cuenta como devolución tardía. Buscamos a otra persona de inmediato.') : t('We\'ll find someone else for the customer.', 'Buscamos a otra persona para el cliente.'), t('Hand back', 'Devolver'), t('Keep it', 'Me lo quedo'), true)) return;
      const r = await act({a: 'k_handback', id: j.id}); if (r.ok) { openJob = null; B.toast(t('Handed back', 'Devuelto')); draw(); } return; }
    const rm = e.target.closest('[data-rmp]'); if (rm && j) { const [w, id] = rm.dataset.rmp.split('|'); act({a: 'k_photo', id: j.id, which: w, mid: id, remove: true}); return; }
    if (e.target.closest('[data-dir]') && j) return B.maps(j.exact ? j.ll : null, j.address + (j.unit ? ' ' + j.unit : '') + ', ' + j.zip + ' SC');
    const qk = e.target.closest('[data-qk]'); if (qk && j) { await act({a: 'k_msg', id: j.id, qk: qk.dataset.qk}); return; }
    if (e.target.closest('[data-send]') && j) return sendChat(j);
    const cr = e.target.closest('[data-cr]'); if (cr && j) { act({a: 'k_rate', id: j.id, stars: +cr.dataset.cr}, t('Thanks!', '¡Gracias!')); return; }
    if (e.target.closest('[data-report]') && j) return reportSheet(j);
    // profile
    const rd = e.target.closest('[data-rad]'); if (rd) return act({a: 'k_prefs', radius: +rd.dataset.rad}, t('Saved', 'Guardado'));
    const ps = e.target.closest('[data-psvc]'); if (ps) { const k = ps.dataset.psvc, s = S.me.services.includes(k) ? S.me.services.filter(x => x !== k) : S.me.services.concat(k); return act({a: 'k_prefs', services: s}, t('Saved', 'Guardado')); }
    if (e.target.closest('[data-ploc]')) { const ll = await B.loc(); if (!ll) return B.toast(t('Location is off.', 'La ubicación está apagada.')); return act({a: 'k_prefs', ll}, t('Saved', 'Guardado')); }
    if (e.target.closest('[data-out]')) { if (await B.confirm(t('Sign out?', '¿Cerrar sesión?'), t('Sign in again any time with your email and password.', 'Vuelve a entrar cuando quieras con tu correo y contraseña.'), t('Sign out', 'Cerrar sesión'), t('Cancel', 'Cancelar'), true)) { B.put('brk-auth', null); B.put('brk-last', null); S = null; A = null; S = null; if (poller) poller.stop(); welcome(); } }
  });
  document.addEventListener('change', async e => {
    const f = e.target.dataset.wf || e.target.dataset.wt; if (f && wkEdit) { const b = ((wkEdit[f] || [])[0] || ['09:00', '17:00']).slice(); if (e.target.dataset.wf) b[0] = e.target.value; else b[1] = e.target.value; wkEdit[f] = [b]; return; }
    if (e.target.matches('[data-idp]') && e.target.files[0]) { try { F.id_photo = await B.uploadPhoto(e.target.files[0]); } catch (er) { B.toast(t('The photo didn\'t upload.', 'La foto no se subió.')); } signup(); }
    if (e.target.matches('[data-photo]') && e.target.files[0]) { const j = S.jobs.find(x => x.id === openJob), w = e.target.dataset.photo;
      B.toast(t('Uploading…', 'Subiendo…'), 1500); try { const id = await B.uploadPhoto(e.target.files[0]); await act({a: 'k_photo', id: j.id, which: w, mid: id}); } catch (er) { B.toast(t('The photo didn\'t upload. Try again.', 'La foto no se subió. Intenta de nuevo.')); } }
  });
  document.addEventListener('input', e => { if (e.target.dataset.bk) BK[e.target.dataset.bk] = e.target.value; if (!S && e.target.dataset.l) L[e.target.dataset.l] = e.target.value; if (!S && e.target.dataset.f) F[e.target.dataset.f] = e.target.dataset.f === 'zip' ? e.target.value.replace(/\D/g, '').slice(0, 5) : e.target.value; });
  document.addEventListener('keydown', e => { if (e.target.id === 'chatIn' && e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); const j = S.jobs.find(x => x.id === openJob); j && sendChat(j); } });
  async function sendChat(j) { const i = $('#chatIn'), txt = i.value.trim(); if (!txt) return; i.value = ''; const r = await act({a: 'k_msg', id: j.id, text: txt}); if (!r.ok) i.value = txt; }
  function reportSheet(j) {
    const s = B.sheet(`<h3>${t('Report a problem', 'Reportar un problema')}</h3><div class="opts" style="margin:10px 0">${[['size', t('The home is bigger or dirtier than booked', 'La casa es más grande o sucia de lo reservado')], ['access', t('I can\'t get in', 'No puedo entrar')], ['safety', t('I don\'t feel safe', 'No me siento segura')], ['other', t('Something else (damage, pets…)', 'Otra cosa (daño, mascotas…)')]].map(x => `<button class="opt" data-rk="${x[0]}" aria-pressed="false"><b>${x[1]}</b></button>`).join('')}</div>
      <label class="field"><span>${t('Tell Brilla what\'s going on', 'Cuéntale a Brilla qué pasa')}</span><textarea id="rpText"></textarea></label><button class="btn pri full" data-rps>${t('Send to Brilla', 'Enviar a Brilla')}</button><p class="mut" style="font-size:13px;margin-top:10px">${t('In an emergency, call 911 first.', 'En una emergencia, llama primero al 911.')}</p>`);
    let kind = 'other';
    s.addEventListener('click', async e => { const k = e.target.closest('[data-rk]'); if (k) { kind = k.dataset.rk; $$('[data-rk]', s).forEach(x => x.setAttribute('aria-pressed', x === k)); }
      if (e.target.closest('[data-rps]')) { const r = await api(Object.assign({a: 'k_report', id: j.id, kind, text: $('#rpText', s).value}, auth())); if (r.ok) { s.close(); B.toast(t('Brilla got it. We\'ll contact you.', 'Brilla lo recibió. Te contactaremos.')); } } });
  }
  // while on the way: share where you are every minute so the customer sees the distance (only while this screen is open)
  let trackT = 0; function trackStart(id) { clearInterval(trackT); trackT = setInterval(async () => { const j = S && S.jobs.find(x => x.id === id); if (!j || j.status !== 'on_way') return clearInterval(trackT); const ll = await B.loc(); if (ll) api(Object.assign({a: 'k_loc', id, ll}, auth())); }, 60000); }
  setInterval(paintClock, 30000);

  if (A) start(); else welcome();
  B.sw();
})();
