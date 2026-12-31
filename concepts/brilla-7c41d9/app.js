// Brilla customer site: home, hourly booking (9 short steps, instant), live job page with list and chat, my bookings.
(function () {
  const {$, $$, esc, t, money, api} = B, app = $('#app');
  let PUB = {cfg: BR_DEFAULTS, reviews: [], zips: [], rating: null, count: 0};
  $('#lg').innerHTML = B.logo;
  const langBtn = $('#langBtn');
  const paintLang = () => { langBtn.textContent = B.lang === 'es' ? 'EN' : 'ES'; langBtn.setAttribute('aria-label', B.lang === 'es' ? 'English' : 'Español');
    $('#mineBtn').textContent = t('My bookings', 'Mis citas'); $('#pv').textContent = t('Preview · demo bookings, no card is charged', 'Vista previa · reservas de prueba, sin cobro'); };
  langBtn.onclick = () => { B.setLang(B.lang === 'es' ? 'en' : 'es'); paintLang(); route(); };
  paintLang();
  const mine = () => B.get('br-mine', []);
  const remember = (tk, id) => { const m = mine().filter(x => x.tk !== tk); m.unshift({tk, id, at: Date.now()}); B.put('br-mine', m.slice(0, 30)); };

  // ================= HOME =================
  function home() {
    const c = PUB.cfg, revs = PUB.reviews || [];
    const g = (lab, r) => { const q = brQuote(r, c); return `<tr><td>${lab}</td><td><b>${B.hh(q.hours)}</b></td><td>${money(q.total)}</td></tr>`; };
    app.innerHTML = `
    <div class="wrap hero">
      <span class="chip gold" style="white-space:normal">✦ ${t('Columbia, Lexington, Irmo, Cayce & Blythewood', 'Columbia, Lexington, Irmo, Cayce y Blythewood')}</span>
      <h1 style="margin-top:14px">${t('Your hours, <em>your priorities.</em>', 'Tus horas, <em>tus prioridades.</em>')}</h1>
      <p class="lead">${t('Book a trusted local cleaner by the hour, in 2 minutes. You choose what matters most, watch the list get done live, and pay only for the time worked.', 'Reserva por hora a una limpiadora local de confianza, en 2 minutos. Tú eliges lo más importante, ves la lista en vivo y pagas solo el tiempo trabajado.')}</p>
      <div class="from">
        <a href="#/book/bath"><span class="ic">🛁</span><div><b>${t('Bathrooms only', 'Solo baños')}</b><span>${t('from', 'desde')} ${B.hh(c.min_hours)}</span></div></a>
        <a href="#/book/bathbed"><span class="ic">🛏️</span><div><b>${t('Bathrooms + bedrooms', 'Baños + recámaras')}</b><span>${money(c.rate)}/${t('hour', 'hora')}</span></div></a>
        <a href="#/book/house"><span class="ic">🏡</span><div><b>${t('Complete home', 'Casa completa')}</b><span>${t('see your hours', 've tus horas')}</span></div></a>
      </div>
      <div class="row wrapx" style="margin-top:18px"><a class="btn pri" href="#/book" style="min-width:220px">${t('Book a cleaner', 'Reservar')} →</a>
        ${PUB.rating ? `<span class="mut"><span class="st">★</span> <b>${PUB.rating}</b> · ${PUB.count} ${t('reviews from real cleans', 'reseñas de limpiezas reales')}</span>` : ''}</div>
    </div>
    <section><div class="wrap"><h2>${t('How many hours do I need?', '¿Cuántas horas necesito?')}</h2>
      <div class="card"><table class="lines"><tr><th style="text-align:left">${t('Home (kept up, standard clean)', 'Casa (al día, limpieza estándar)')}</th><th style="text-align:left">${t('Hours', 'Horas')}</th><th><span class="sr">Price</span></th></tr>
        ${g(t('Studio or 1 bed / 1 bath', 'Estudio o 1 rec. / 1 baño'), {type: 'house', beds: 1, baths: 1})}${g(t('2 bed / 2 bath', '2 rec. / 2 baños'), {type: 'house', beds: 2, baths: 2})}
        ${g(t('3 bed / 2 bath', '3 rec. / 2 baños'), {type: 'house', beds: 3, baths: 2})}${g(t('4 bed / 3 bath', '4 rec. / 3 baños'), {type: 'house', beds: 4, baths: 3})}</table>
      <p class="mut" style="font-size:14px;margin:12px 0 0">${t('We work out your own number: deep cleans ×1.5, +1 h if it needs extra work, +½ h for pets or a first visit. Big homes can book 2 cleaners to finish in half the time. After your first clean we know how long your home really takes.', 'Calculamos tu número: limpieza profunda ×1.5, +1 h si necesita trabajo extra, +½ h por mascotas o primera visita. Casas grandes pueden reservar 2 limpiadoras para terminar en la mitad del tiempo. Después de la primera limpieza sabemos cuánto tarda tu casa.')}</p></div>
    </div></section>
    <section><div class="wrap"><h2>${t('How it works', 'Cómo funciona')}</h2><div class="steps4">
      <div><b>${t('Pick a time', 'Elige una hora')}</b><p class="mut">${t('You only see times when a cleaner near you is free, so you\'re booked instantly.', 'Solo ves horas en que una limpiadora cerca está libre: reservas al instante.')}</p></div>
      <div><b>${t('Put your list in order', 'Ordena tu lista')}</b><p class="mut">${t('Master bath first? Kitchen? Your cleaner works top-down, so what matters most always gets done.', '¿Baño principal primero? ¿Cocina? Se trabaja en tu orden, así lo más importante siempre queda listo.')}</p></div>
      <div><b>${t('Watch it live', 'Míralo en vivo')}</b><p class="mut">${t('Each room ticks off as it\'s done, with before & after photos. Chat in English; they read Spanish.', 'Cada área se marca al terminar, con fotos de antes y después. El chat se traduce solo.')}</p></div>
      <div><b>${t('Pay for time worked', 'Paga el tiempo trabajado')}</b><p class="mut">${t('Finished early? You pay less. Need more time? Your cleaner asks first; you approve on your phone.', '¿Terminó antes? Pagas menos. ¿Más tiempo? Te preguntan primero y apruebas en tu teléfono.')}</p></div>
    </div></div></section>
    <section><div class="wrap"><h2>${t('Our promises', 'Nuestras promesas')}</h2><div class="prom">
      <div><b>⏱️ ${t('Never more than you booked', 'Nunca más de lo reservado')}</b>${t('Extra time only with your OK, right in the app.', 'Tiempo extra solo con tu aprobación, en la app.')}</div>
      <div><b>✨ ${t('A wish list for spare time', 'Lista de deseos')}</b>${t('Fridge, blinds, folding laundry: if time is left, your cleaner keeps going on your wishes.', 'Refrigerador, persianas, doblar ropa: si sobra tiempo, siguen con tus deseos.')}</div>
      <div><b>🔁 ${t('Free re-clean within 24 hours', 'Re-limpieza gratis en 24 horas')}</b>${t('Something missed? Tell us in the app and we come back for free.', '¿Algo quedó pendiente? Avísanos y regresamos gratis.')}</div>
      <div><b>🪪 ${t('Cleaners approved by our team', 'Limpiadoras aprobadas')}</b>${t('ID checked before their first job, rated after every clean, clocked in at your door.', 'Identificación verificada, calificadas tras cada limpieza y con entrada marcada en tu puerta.')}</div>
      <div><b>💬 ${t('Chat in your language', 'Chat en tu idioma')}</b>${t('Messages are translated automatically between English and Spanish.', 'Los mensajes se traducen automáticamente entre inglés y español.')}</div>
      <div><b>💳 ${t('Pay after the clean', 'Paga después')}</b>${t('Free to cancel up to ' + c.cancel_free_hours + ' hours before.', 'Cancela gratis hasta ' + c.cancel_free_hours + ' horas antes.')}</div>
    </div></div></section>
    <section><div class="wrap"><h2>${t('Reviews', 'Reseñas')}</h2>
      ${revs.length ? `<div class="rev">${revs.slice(0, 9).map(r => `<div class="card"><div class="st" aria-label="${r.stars} ${t('stars', 'estrellas')}">${B.stars(r.stars)}</div>${r.text ? `<p>“${esc(r.text)}”</p>` : ''}<small>${esc(r.name)} · ${esc(r.area || '')} · ${B.typeName({type: r.type})}${r.hours ? ' · ' + B.hh(r.hours) : ''}</small></div>`).join('')}</div>`
        : `<div class="card"><p class="mut" style="margin:0">${t('Reviews from real Brilla cleans show up here. Only customers with a finished clean can leave one.', 'Aquí aparecen reseñas de limpiezas reales de Brilla. Solo pueden dejarlas clientes con una limpieza terminada.')}</p></div>`}
    </div></section>
    <section><div class="wrap"><h2>${t('Questions', 'Preguntas')}</h2>
      ${[[t('What if my cleaner finishes early?', '¿Y si termina antes?'), t('They move on to your wish list. If everything is done, you pay only the time worked, rounded up to the half hour (' + c.min_hours + ' hours minimum).', 'Sigue con tu lista de deseos. Si todo está listo, pagas solo el tiempo trabajado, redondeado a la media hora (mínimo ' + c.min_hours + ' horas).')],
        [t('What if the time isn\'t enough?', '¿Y si no alcanza el tiempo?'), t('Your list is done in your order, so the top always gets done. Your cleaner can ask for 30 or 60 more minutes; you approve or decline in the app, and nothing is added without your OK.', 'La lista se hace en tu orden, así lo más importante siempre queda. Pueden pedir 30 o 60 minutos más; tú apruebas o no en la app.')],
        [t('Do I need to be home?', '¿Tengo que estar en casa?'), t('No. Leave access notes (lockbox, door code). Your cleaner only sees them on the day of the clean.', 'No. Deja instrucciones de acceso. La limpiadora solo las ve el día de la limpieza.')],
        [t('What if I need to cancel?', '¿Y si necesito cancelar?'), t('Free up to ' + c.cancel_free_hours + ' hours before. Later than that, a ' + money(c.late_cancel_fee) + ' fee pays your cleaner for the trip.', 'Gratis hasta ' + c.cancel_free_hours + ' horas antes. Después, un cargo de ' + money(c.late_cancel_fee) + ' le paga el viaje a la limpiadora.')]]
        .map(f => `<details><summary>${f[0]}</summary><p>${f[1]}</p></details>`).join('')}
    </div></section>
    <footer><div class="wrap row sp wrapx"><span>Brilla Home Cleaning · Columbia, SC · ${t('A service by Avenza Technologies', 'Un servicio de Avenza Technologies')}</span><a href="cleaner/">${t('Clean with Brilla →', 'Trabaja con Brilla →')}</a></div></footer>`;
  }

  // ================= BOOKING =================
  const STEPS = ['what', 'size', 'clean', 'hours', 'freq', 'when', 'list', 'where', 'review'];
  const WISH = ['fridge', 'oven', 'cabinets', 'baseboards', 'windows', 'laundry', 'organize', 'blinds'];
  let bk = null, SL = null, slKey = '';
  const newBk = () => ({type: 'house', beds: 2, baths: 2, clean: 'standard', cond: 'ok', pets: false, addons: {}, hours: 0, crew: 1, freq: 'once', date: '', slot: '',
    order: [], tasks: [], wish: [], wish_text: [], notes: '', access: '', address: '', unit: '', zip: '', again: '',
    customer: Object.assign({name: '', phone: '', email: ''}, B.get('br-me', {})), video: null, photos: [], step: 0});
  function book(type) {
    bk = B.get('br-draft', null) || newBk(); bk = Object.assign(newBk(), bk); bk.photos = bk.photos || [];
    if (type) { bk.type = type; bk.step = 0; if (type === 'bath') bk.beds = 0; else if (!bk.beds) bk.beds = 2; bk.hours = 0; }
    drawStep();
  }
  const save = () => { const c = Object.assign({}, bk); delete c._vidUrl; delete c._up; B.put('br-draft', c); };
  const rq = () => ({type: bk.type, beds: bk.beds, baths: bk.baths, clean: bk.clean, cond: bk.cond, pets: bk.pets, addons: bk.addons, first: !mine().length && !bk.again, crew: bk.crew, hours: bk.hours, freq: bk.freq});
  const quote = () => brQuote(rq(), PUB.cfg);
  const zipOk = z => /^29(0[1-7]\d|1[0-7]\d|2[0-2]\d)$/.test(z);
  function slotStart(date, slot) {   // the moment date+slot happens in Columbia (New York time)
    const [y, m, d] = date.split('-').map(Number), [h, mi] = slot.split(':').map(Number);
    const ts = Date.UTC(y, m - 1, d, h + 5, mi), shown = new Date(ts).toLocaleString('en-US', {timeZone: 'America/New_York', hour12: false, hour: '2-digit'});
    return ts - ((Number(shown) % 24) - h) * 3600000;
  }
  // the cleaning list the customer puts in order: rooms, add-ons, their own tasks (t1..)
  function baseItems(q) { const L = []; let n; for (n = 1; n <= q.baths; n++) L.push('bath' + n); if (q.type !== 'bath') for (n = 1; n <= q.beds; n++) L.push('bed' + n);
    if (q.type === 'house') L.push('kitchen', 'living', 'floors'); Object.keys(q.addons || {}).forEach(x => L.push('x_' + x)); return L; }
  function orderNow(q) { const all = baseItems(q).concat(bk.tasks.map((_, i) => 't' + (i + 1)));
    const o = bk.order.filter((k, i, a) => all.includes(k) && a.indexOf(k) === i); all.forEach(k => { if (!o.includes(k)) o.push(k); }); bk.order = o; return o; }
  const itemLabel = k => { const m = /^t(\d+)$/.exec(k); return m ? [bk.tasks[m[1] - 1], t('Your own task', 'Tu propia tarea')] : B.item(k); };
  async function loadSlots() {
    const q = quote(), key = [bk.zip, q.type, q.beds, q.baths, q.clean, q.crew, q.hours, B.dateKey(Date.now())].join('|');
    if (SL && slKey === key) return; slKey = key; SL = null;
    const r = await api({a: 'slots', zip: bk.zip, req: rq(), days: 14});
    if (slKey !== key) return;
    SL = r.ok ? r.days : [];
    if (STEPS[bk.step] === 'when') drawStep();
  }
  function drawStep() {
    const s = STEPS[bk.step], q = quote(), c = PUB.cfg;
    let h = `<div class="pgs" aria-hidden="true">${STEPS.map((x, i) => `<i class="${i <= bk.step ? 'on' : ''}"></i>`).join('')}</div>`;
    const opt = (k, v, cur, b, sm, ic, pr) => `<button class="opt" data-k="${k}" data-v="${v}" aria-pressed="${String(cur) === String(v)}">${ic ? `<div class="ic">${ic}</div>` : ''}<b>${b}</b>${sm ? `<small class="mut">${sm}</small>` : ''}${pr ? `<span class="pr">${pr}</span>` : ''}</button>`;
    if (s === 'what') {
      h += `<h2>${t('What should we clean?', '¿Qué limpiamos?')}</h2><div class="opts">
        ${opt('type', 'bath', bk.type, t('Bathrooms only', 'Solo baños'), t('Toilets, showers & tubs, sinks, mirrors, floors', 'Inodoros, duchas y tinas, lavabos, espejos, pisos'), '🛁')}
        ${opt('type', 'bathbed', bk.type, t('Bathrooms + bedrooms', 'Baños + recámaras'), t('Plus dusting, beds made and floors in bedrooms', 'Más polvo, camas y pisos en recámaras'), '🛏️')}
        ${opt('type', 'house', bk.type, t('Complete home', 'Casa completa'), t('Every room, kitchen and living areas included', 'Todas las áreas, cocina y salas incluidas'), '🏡')}</div>
        <label class="field" style="margin-top:18px;max-width:220px"><span>${t('Your ZIP code', 'Tu código postal')}</span><input data-f="zip" inputmode="numeric" maxlength="5" autocomplete="postal-code" value="${esc(bk.zip)}" placeholder="29205"></label>
        <p class="err" id="zipErr" ${bk.zip.length === 5 && !zipOk(bk.zip) ? '' : 'hidden'}>${t('Sorry, we don\'t clean there yet. We serve the Columbia area.', 'Lo sentimos, aún no llegamos ahí. Servimos el área de Columbia.')}</p>`;
    }
    if (s === 'size') {
      const ctr = (k, lab, min, max, zero) => `<div class="counter"><div><b>${lab}</b>${zero && bk[k] === 0 ? `<small class="mut" style="display:block">${zero}</small>` : ''}</div><div class="step"><button data-st="${k}" data-d="-1" aria-label="${t('Fewer', 'Menos')} ${lab}" ${bk[k] <= min ? 'disabled' : ''}>−</button><b aria-live="polite">${bk[k]}</b><button data-st="${k}" data-d="1" aria-label="${t('More', 'Más')} ${lab}" ${bk[k] >= max ? 'disabled' : ''}>+</button></div></div>`;
      h += `<h2>${t('Tell us about your home', 'Cuéntanos de tu casa')}</h2><div class="card">${bk.type !== 'bath' ? ctr('beds', t('Bedrooms', 'Recámaras'), bk.type === 'house' ? 0 : 1, 8, t('Studio', 'Estudio')) : ''}${ctr('baths', t('Bathrooms', 'Baños'), 1, 6)}
        <div class="xrow"><div class="grow"><b>🐾 ${t('Pets at home', 'Mascotas en casa')}</b><small class="mut">${t('Pet hair takes longer', 'El pelo de mascota toma más tiempo')}</small></div><button class="sw" role="switch" aria-checked="${!!bk.pets}" aria-label="${t('Pets', 'Mascotas')}" data-pets></button></div></div>
        <h3 style="margin-top:22px">${t('How is it right now?', '¿Cómo está ahora?')}</h3><div class="opts">
        ${opt('cond', 'ok', bk.cond, t('Kept up', 'Al día'), t('Cleaned in the last month or so', 'Limpiada hace un mes o menos'), '👍')}
        ${opt('cond', 'extra', bk.cond, t('Needs extra work', 'Necesita trabajo extra'), t('A while since the last clean, clutter, build-up', 'Hace tiempo sin limpiar, desorden, suciedad acumulada'), '🧽', '+' + B.hh(c.extra_h))}</div>`;
    }
    if (s === 'clean') {
      h += `<h2>${t('What kind of clean?', '¿Qué tipo de limpieza?')}</h2><div class="opts">
        ${opt('clean', 'standard', bk.clean, t('Standard', 'Estándar'), t('Regular upkeep: surfaces, bathrooms, floors', 'Mantenimiento: superficies, baños, pisos'))}
        ${opt('clean', 'deep', bk.clean, t('Deep clean', 'Profunda'), t('Built-up grime, grout, behind and under things', 'Suciedad acumulada, juntas, detrás y debajo'), '', '×' + c.mult.deep + ' ' + t('time', 'tiempo'))}
        ${opt('clean', 'move', bk.clean, t('Move-in / move-out', 'Mudanza'), t('Empty home, top to bottom, inside closets', 'Casa vacía, de arriba abajo, dentro de clósets'), '', '×' + c.mult.move + ' ' + t('time', 'tiempo'))}</div>
        <h3 style="margin-top:22px">${t('Must-do add-ons', 'Extras que sí o sí')}</h3><p class="mut" style="margin-top:-6px;font-size:14px">${t('These add time to your booking. Nice-to-haves go on your wish list later, for free.', 'Agregan tiempo a tu reserva. Lo opcional va después en tu lista de deseos, sin costo.')}</p>
        <div class="card" style="padding:4px 18px">${['oven', 'fridge', 'cabinets', 'baseboards', 'windows'].map(k => `<div class="xrow"><div class="grow"><b>${B.xName(k)}</b><small class="mut">+${B.hh(c.addons[k])}</small></div><button class="sw" role="switch" aria-checked="${!!bk.addons[k]}" aria-label="${B.xName(k)}" data-x="${k}"></button></div>`).join('')}
        <div class="xrow"><div class="grow"><b>${B.xName('laundry')}</b><small class="mut">+${B.hh(c.addons.laundry)} ${t('per load', 'por carga')} · ${bk.addons.laundry || 0}</small></div><div class="step"><button data-xs="laundry" data-d="-1" aria-label="${t('Fewer', 'Menos')}" ${!(bk.addons.laundry > 0) ? 'disabled' : ''}>−</button><b>${bk.addons.laundry || 0}</b><button data-xs="laundry" data-d="1" aria-label="${t('More', 'Más')}" ${(bk.addons.laundry || 0) >= 3 ? 'disabled' : ''}>+</button></div></div></div>`;
    }
    if (s === 'hours') {
      const e = brEstimate(rq(), c), two = e.h >= c.two_from, q1 = brQuote(Object.assign(rq(), {crew: 1, hours: 0}), c), q2 = brQuote(Object.assign(rq(), {crew: 2, hours: 0}), c);
      h += `<h2>${t('Your hours', 'Tus horas')}</h2><div class="card"><small class="mut">${t('We suggest', 'Te sugerimos')}</small><div class="est"><b>${B.hh(e.h)}</b><span class="mut">${t('of cleaning', 'de limpieza')}</span></div>
        <ul class="why">${e.parts.map(p => `<li><span>${B.partName(p)}</span><b>+${B.hh(p.h)}</b></li>`).join('')}</ul></div>
        ${two ? `<h3 style="margin-top:20px">${t('How many cleaners?', '¿Cuántas limpiadoras?')}</h3><div class="opts">
          ${opt('crew', 1, q.crew, t('1 cleaner · ' + B.hh(q1.rec), '1 limpiadora · ' + B.hh(q1.rec)), t('One person, start to finish', 'Una persona de principio a fin'))}
          ${opt('crew', 2, q.crew, t('2 cleaners · ' + B.hh(q2.rec), '2 limpiadoras · ' + B.hh(q2.rec)), t('Done in about half the time', 'Listo en casi la mitad del tiempo'))}</div>` : ''}
        <h3 style="margin-top:20px">${t('Book', 'Reservar')}</h3><div class="card"><div class="counter"><div><b>${q.crew === 2 ? t('Hours (each cleaner)', 'Horas (cada una)') : t('Hours', 'Horas')}</b><small class="mut" style="display:block">${q.hours < q.rec ? '⚠️ ' + t('Less than suggested: we\'ll do your list from the top', 'Menos de lo sugerido: haremos tu lista desde arriba') : q.hours === q.rec ? t('Suggested', 'Sugerido') : t('More than suggested: extra time goes to your wish list', 'Más de lo sugerido: el tiempo extra va a tu lista de deseos')}</small></div>
          <div class="step"><button data-hr="-0.5" aria-label="${t('Fewer hours', 'Menos horas')}" ${q.hours <= (q.crew === 2 ? Math.max(2, c.min_hours / 2) : c.min_hours) ? 'disabled' : ''}>−</button><b aria-live="polite">${B.hh(q.hours)}</b><button data-hr="0.5" aria-label="${t('More hours', 'Más horas')}" ${q.hours >= c.max_hours ? 'disabled' : ''}>+</button></div></div>
          <p style="margin:10px 0 0"><b>${t('Up to', 'Hasta')} ${money(q.subtotal)}</b> <span class="mut">· ${q.ch} ${t('cleaner-hours ×', 'horas ×')} ${money(c.rate)}</span></p>
          <p class="mut" style="font-size:14px;margin:6px 0 0">${t('You pay for the time actually worked, rounded up to the half hour, never more than you book unless you approve more.', 'Pagas el tiempo trabajado, redondeado a la media hora, nunca más de lo reservado salvo que tú apruebes más.')}</p></div>`;
    }
    if (s === 'freq') {
      const sv = f => { const x = brQuote(Object.assign(rq(), {freq: f}), c); return x.discount ? t('save ', 'ahorra ') + money(x.discount) : ''; };
      h += `<h2>${t('How often?', '¿Cada cuánto?')}</h2><div class="opts">
        ${opt('freq', 'once', bk.freq, t('Just once', 'Solo una vez'))}
        ${opt('freq', 'biweekly', bk.freq, t('Every 2 weeks', 'Cada 2 semanas'), t('Most popular · same cleaner, same time', 'La más popular · misma limpiadora, misma hora'), '', sv('biweekly'))}
        ${opt('freq', 'weekly', bk.freq, t('Weekly', 'Semanal'), t('Best value', 'Mejor precio'), '', sv('weekly'))}
        ${opt('freq', 'monthly', bk.freq, t('Monthly', 'Mensual'), '', '', sv('monthly'))}</div>
        <p class="mut" style="margin-top:12px">${t('Plans book your next visit automatically with the same cleaner. Skip or cancel anytime.', 'Los planes reservan tu próxima visita con la misma limpiadora. Puedes saltar o cancelar cuando quieras.')}</p>`;
    }
    if (s === 'when') {
      loadSlots();
      const lc = B.lang === 'es' ? 'es-US' : 'en-US';
      if (!SL) h += `<h2>${t('When should we come?', '¿Cuándo vamos?')}</h2><div class="card center" style="padding:30px"><span class="spin"></span><p class="mut">${t('Checking who\'s free near you…', 'Viendo quién está libre cerca de ti…')}</p></div>`;
      else {
        const days = SL.filter(d => d.times.length);
        if (bk.date && !days.some(d => d.date === bk.date)) { bk.date = ''; bk.slot = ''; }
        if (!bk.date && days[0]) bk.date = days[0].date;
        const cur = SL.find(d => d.date === bk.date) || {times: []};
        if (bk.slot && !cur.times.includes(bk.slot)) bk.slot = '';
        const dlab = k => { const ms = slotStart(k, '12:00'); return `<small class="mut">${new Date(ms).toLocaleDateString(lc, {weekday: 'short', timeZone: 'America/New_York'})}</small><b>${Number(k.slice(8))}</b><small class="mut">${new Date(ms).toLocaleDateString(lc, {month: 'short', timeZone: 'America/New_York'})}</small>`; };
        h += `<h2>${t('When should we come?', '¿Cuándo vamos?')}</h2>${bk._taken ? `<div class="alert">${t('Someone just took that time. Here are the times still open.', 'Alguien acaba de tomar esa hora. Estas siguen libres.')}</div>` : ''}
          ${days.length ? `<div class="days" role="group" aria-label="${t('Day', 'Día')}">${SL.map(d => `<button class="opt" data-k="date" data-v="${d.date}" aria-pressed="${bk.date === d.date}" ${d.times.length ? '' : 'disabled style="opacity:.35"'}>${dlab(d.date)}</button>`).join('')}</div>
          <h3 style="margin-top:10px">${t('Start time', 'Hora de inicio')} · ${B.hh(q.hours)}</h3><div class="slots">${cur.times.map(sl => `<button class="opt" data-k="slot" data-v="${sl}" aria-pressed="${bk.slot === sl}"><b>${B.slot(sl)}</b></button>`).join('')}</div>
          <p class="mut" style="margin-top:12px">${t('Only times when ' + (q.crew === 2 ? 'two cleaners are' : 'a cleaner is') + ' free near you. You\'re booked right away.', 'Solo horas en que ' + (q.crew === 2 ? 'dos limpiadoras están' : 'una limpiadora está') + ' libre cerca de ti. Quedas reservada al instante.')}</p>`
          : `<div class="card"><p style="margin:0">${t('No open times in the next 2 weeks for ' + B.hh(q.hours) + ' near ' + bk.zip + '.', 'No hay horas libres en las próximas 2 semanas para ' + B.hh(q.hours) + ' cerca de ' + bk.zip + '.')}</p><p class="mut">${t('Try fewer hours or 2 cleaners, or message us and we\'ll find a time.', 'Prueba menos horas o 2 limpiadoras, o escríbenos y buscamos una hora.')}</p></div>`}`;
      }
    }
    if (s === 'list') {
      const o = orderNow(q), wishOpts = WISH.filter(w => !(q.addons || {})[w]), up = bk._up, v = bk.video;
      h += `<h2>${t('Your list, in your order', 'Tu lista, en tu orden')}</h2><p class="mut">${t('Your cleaner works from the top. Move what matters most up.', 'Se trabaja de arriba hacia abajo. Sube lo más importante.')}</p>
        <div class="card" style="padding:6px 16px"><ol class="prio">${o.map((k, i) => { const [a, b2] = itemLabel(k); return `<li><div class="grow"><b>${esc(a)}</b><small>${esc(b2)}</small></div><button class="mv" data-mv="${i}" data-d="-1" aria-label="${t('Move up', 'Subir')}" ${i ? '' : 'disabled'}>↑</button><button class="mv" data-mv="${i}" data-d="1" aria-label="${t('Move down', 'Bajar')}" ${i < o.length - 1 ? '' : 'disabled'}>↓</button>${/^t\d+$/.test(k) ? `<button class="mv" data-rmt="${k}" aria-label="${t('Remove', 'Quitar')}">✕</button>` : ''}</li>`; }).join('')}</ol>
        ${bk.tasks.length < 5 ? `<div class="row" style="padding:10px 0"><input id="newTask" maxlength="80" placeholder="${t('Add your own task, e.g. Water the plants', 'Agrega tu tarea, p. ej. Regar las plantas')}" aria-label="${t('Your own task', 'Tu propia tarea')}"><button class="btn sm" data-addt>${t('Add', 'Agregar')}</button></div>` : ''}</div>
        <h3 style="margin-top:20px">✨ ${t('Wish list, if time allows', 'Lista de deseos, si sobra tiempo')}</h3><div class="wish">${wishOpts.map(w => `<button data-w="${w}" aria-pressed="${bk.wish.includes(w)}">${B.xName(w)}</button>`).join('')}</div>
        <label class="field" style="margin-top:18px"><span>${t('Anything your cleaner should know?', '¿Algo que deba saber tu limpiadora?')}</span><textarea data-f="notes" placeholder="${t('e.g. Two friendly dogs. Please use the green products under the sink.', 'p. ej. Dos perros amigables. Usar los productos verdes bajo el fregadero.')}">${esc(bk.notes)}</textarea></label>
        <label class="field"><span>${t('How do we get in?', '¿Cómo entramos?')}</span><textarea data-f="access" style="min-height:70px" placeholder="${t('Someone home / lockbox code / door code / parking', 'Alguien en casa / código / estacionamiento')}">${esc(bk.access)}</textarea><small class="mut">${t('Only your cleaner sees this, and only on the day.', 'Solo tu limpiadora lo ve, y solo ese día.')}</small></label>
        <details style="margin-top:6px"><summary>📷 ${t('Show your cleaner the home (optional)', 'Muestra la casa a tu limpiadora (opcional)')}</summary>
          <p class="mut" style="font-size:14px">${t('A few photos or a short video help them come prepared. Only your cleaner and Brilla see them.', 'Unas fotos o un video corto ayudan a venir preparada. Solo tu limpiadora y Brilla los ven.')}</p>
          <div class="vid" id="vidBox">${v && v.parts ? `<p style="color:var(--ok)">✓ ${t('Video ready', 'Video listo')}</p><button class="btn sm" data-vidx>${t('Remove video', 'Quitar video')}</button>`
            : up ? `<p><b>${esc(up.label)}</b></p><div class="prog"><i style="width:${Math.round(up.p * 100)}%"></i></div>`
            : `<label class="btn sm">🎥 ${t('Add a video', 'Agregar video')}<input type="file" accept="video/*" hidden data-vid></label>`}</div>
          <div class="thumbs" style="margin-top:10px">${bk.photos.map((p, i) => `<div style="position:relative"><img src="${p.url || ''}" alt="${t('Photo', 'Foto')} ${i + 1}"><button class="x" style="width:28px;height:28px;font-size:12px;right:4px;top:4px" data-rmph="${i}" aria-label="${t('Remove photo', 'Quitar foto')}">✕</button></div>`).join('')}${bk.photos.length < 8 ? `<label class="add" aria-label="${t('Add photos', 'Agregar fotos')}">＋<input type="file" accept="image/*" multiple hidden data-ph></label>` : ''}</div></details>`;
    }
    if (s === 'where') {
      const cu = bk.customer;
      h += `<h2>${t('Where and who', 'Dónde y quién')}</h2>
        <label class="field"><span>${t('Street address', 'Dirección')}</span><input data-f="address" autocomplete="street-address" value="${esc(bk.address)}" placeholder="1200 Gervais St"></label>
        <div class="row"><label class="field grow"><span>${t('Apt / unit', 'Apto / unidad')}</span><input data-f="unit" value="${esc(bk.unit)}"></label><label class="field" style="width:130px"><span>ZIP</span><input value="${esc(bk.zip)}" disabled></label></div>
        <label class="field"><span>${t('Your name', 'Tu nombre')}</span><input data-c="name" autocomplete="name" value="${esc(cu.name)}"></label>
        <label class="field"><span>${t('Mobile phone', 'Celular')}</span><input data-c="phone" type="tel" autocomplete="tel" value="${esc(cu.phone)}" placeholder="(803) 555-0123"></label>
        <label class="field"><span>${t('Email (for your confirmation and photos)', 'Correo (para tu confirmación y fotos)')}</span><input data-c="email" type="email" autocomplete="email" value="${esc(cu.email)}"></label>
        <p class="mut" style="font-size:14px">${t('Your cleaner sees your first name only. Your phone and email stay with Brilla.', 'Tu limpiadora solo ve tu primer nombre. Tu teléfono y correo se quedan con Brilla.')}</p>`;
    }
    if (s === 'review') {
      const o = orderNow(q);
      h += `<h2>${t('Review and book', 'Revisa y reserva')}</h2><div class="card">
        <dl class="kv"><dt>${t('Clean', 'Limpieza')}</dt><dd>${B.typeName(bk)} · ${B.size(q)}</dd><dt>${t('Type', 'Tipo')}</dt><dd>${B.cleanName(q.clean)} · ${B.freqName(q.freq)}</dd>
        <dt>${t('When', 'Cuándo')}</dt><dd>${B.day(slotStart(bk.date, bk.slot))}, ${B.slot(bk.slot)}</dd><dt>${t('Time', 'Tiempo')}</dt><dd>${q.crew === 2 ? t('2 cleaners × ', '2 limpiadoras × ') : ''}${B.hh(q.hours)}</dd>
        <dt>${t('Where', 'Dónde')}</dt><dd>${esc(bk.address)}${bk.unit ? ', ' + esc(bk.unit) : ''}, ${esc(bk.zip)}</dd>
        <dt>${t('First', 'Primero')}</dt><dd>${o.slice(0, 3).map(k => esc(itemLabel(k)[0])).join(' → ')}${o.length > 3 ? ' …' : ''}</dd></dl>
        <table class="lines" style="margin-top:14px">${q.lines.map(l => `<tr><td>${B.lineName(l)}</td><td>${l.amt < 0 ? '−' + money(-l.amt) : money(l.amt)}</td></tr>`).join('')}<tr class="tot"><td>${t('Most you\'ll pay', 'Máximo a pagar')}</td><td>${money(q.total)}</td></tr></table></div>
        <div class="alert info" style="margin-top:14px">⏱️ ${t('You pay for the time worked, never more than this unless you approve extra time. Your card is only charged after the clean. Free to cancel up to ' + PUB.cfg.cancel_free_hours + ' hours before.', 'Pagas el tiempo trabajado, nunca más de esto salvo que apruebes tiempo extra. Se cobra después de la limpieza. Cancela gratis hasta ' + PUB.cfg.cancel_free_hours + ' horas antes.')}</div>
        <p class="mut" style="font-size:13px">${t('Preview: no card is needed and no one is charged.', 'Vista previa: no se necesita tarjeta y no se cobra nada.')}</p><p class="err" id="sendErr" hidden></p>`;
    }
    const last = bk.step === STEPS.length - 1;
    app.innerHTML = `<div class="bk">${bk.step ? `<button class="btn ghost sm" data-back style="margin-left:-12px">← ${t('Back', 'Atrás')}</button>` : `<a class="btn ghost sm" href="#/" style="margin-left:-12px">← ${t('Home', 'Inicio')}</a>`}${h}</div>
      <div class="bar"><div class="in"><div class="tot"><small class="mut">${q.crew === 2 ? '2 × ' : ''}${B.hh(q.hours)} · ${B.size(q)}</small><b>${t('up to', 'hasta')} ${money(q.total)}</b>${q.discount ? `<small class="mut">${B.freqName(q.freq)} · ${t('per visit', 'por visita')}</small>` : ''}</div>
      <button class="btn ${last ? 'gold' : 'pri'}" data-next style="min-width:150px" ${canNext() ? '' : 'disabled'}>${last ? t('Book now', 'Reservar ahora') : t('Continue', 'Continuar')}</button></div></div>`;
    save();
  }
  function canNext() {
    const s = STEPS[bk.step], cu = bk.customer;
    if (s === 'what') return zipOk(bk.zip);
    if (s === 'when') return !!(bk.date && bk.slot && SL);
    if (s === 'where') return bk.address.trim().length >= 5 && cu.name.trim().length >= 2 && cu.phone.replace(/\D/g, '').length >= 10 && (!cu.email || /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(cu.email));
    return true;
  }
  const refreshBar = () => { const n = $('[data-next]'); if (n) n.disabled = !canNext(); };
  async function takeVideo(file) {
    const info = await B.videoInfo(file);
    if (info && info.dur > 95) return B.toast(t('Please keep it under 90 seconds.', 'Que dure menos de 90 segundos.'));
    let blob = file; bk._up = {label: t('Preparing your video…', 'Preparando tu video…'), p: 0}; drawStep();
    if (file.size > 16e6) { const c = await B.compress(file, p => { bk._up.p = p * 0.6; paintProg(); }); if (c && c.size > 1000) blob = c; }
    if (blob.size > 27e6) { bk._up = null; drawStep(); return B.toast(t('That video is too large. Try a shorter one.', 'El video es muy grande. Prueba uno más corto.')); }
    bk._up.label = t('Sending your video…', 'Enviando tu video…');
    try { const ids = await B.upload(blob, p => { bk._up.p = 0.6 + p * 0.4; paintProg(); }); bk.video = {parts: ids, mime: blob.type || 'video/mp4', size: blob.size, dur: info ? Math.round(info.dur) : 0}; }
    catch (e) { B.toast(t('The video didn\'t upload. Check your connection and try again.', 'El video no se subió. Revisa tu conexión.')); }
    bk._up = null; if (STEPS[bk.step] === 'list') drawStep(); else { save(); refreshBar(); }
  }
  function paintProg() { const i = $('#vidBox .prog i'); if (i) i.style.width = Math.round(bk._up.p * 100) + '%'; }
  async function send() {
    const btn = $('[data-next]'); btn.disabled = true; btn.innerHTML = '<span class="spin" style="border-top-color:#2A1C00"></span>';
    while (bk._up) await B.sleep(400);
    const req = Object.assign(rq(), {date: bk.date, slot: bk.slot, order: bk.order, tasks: bk.tasks, wish: bk.wish, notes: bk.notes, access: bk.access, again: bk.again || undefined,
      address: bk.address, unit: bk.unit, zip: bk.zip, customer: bk.customer, lang: B.lang, video: bk.video, photos: bk.photos.map(p => p.id).filter(Boolean)});
    const r = await api({a: 'create', req}, {timeout: 45000, tries: 1});
    if (!r.ok) {
      if (r.error === 'taken' || r.error === 'time') { bk._taken = true; SL = null; slKey = ''; bk.slot = ''; bk.step = STEPS.indexOf('when'); drawStep(); scrollTo(0, 0); return; }
      const e = $('#sendErr'); e.hidden = false; e.textContent = ({area: t('We don\'t serve that ZIP yet.', 'Aún no servimos ese código postal.'), offline: t('No connection. Try again.', 'Sin conexión. Inténtalo de nuevo.')})[r.error] || t('Something went wrong: ', 'Algo salió mal: ') + r.error;
      btn.disabled = false; btn.textContent = t('Book now', 'Reservar ahora'); return; }
    B.put('br-me', bk.customer); remember(r.tk, r.id); localStorage.removeItem('br-draft'); bk = null; SL = null; slKey = '';
    location.hash = '#/job/' + r.tk + '/new';
  }
  app.addEventListener('click', async e => {
    if (!bk || !location.hash.startsWith('#/book')) return;
    const o = e.target.closest('.opt[data-k]');
    if (o) { const k = o.dataset.k, v = o.dataset.v; bk[k] = k === 'crew' ? +v : v;
      if (k === 'type') { if (v === 'bath') bk.beds = 0; else if (!bk.beds) bk.beds = v === 'house' ? 2 : 1; }
      if (['type', 'clean', 'cond', 'crew'].includes(k)) bk.hours = 0;
      if (k === 'date') bk.slot = ''; if (k === 'slot') bk._taken = false; drawStep(); return; }
    const st = e.target.closest('[data-st]'); if (st) { bk[st.dataset.st] += +st.dataset.d; bk.hours = 0; drawStep(); return; }
    if (e.target.closest('[data-pets]')) { bk.pets = !bk.pets; bk.hours = 0; drawStep(); return; }
    const x = e.target.closest('[data-x]'); if (x) { bk.addons[x.dataset.x] = bk.addons[x.dataset.x] ? 0 : 1; if (!bk.addons[x.dataset.x]) delete bk.addons[x.dataset.x]; bk.hours = 0; drawStep(); return; }
    const xs = e.target.closest('[data-xs]'); if (xs) { bk.addons[xs.dataset.xs] = Math.max(0, (bk.addons[xs.dataset.xs] || 0) + +xs.dataset.d); if (!bk.addons[xs.dataset.xs]) delete bk.addons[xs.dataset.xs]; bk.hours = 0; drawStep(); return; }
    const hr = e.target.closest('[data-hr]'); if (hr) { bk.hours = quote().hours + +hr.dataset.hr; drawStep(); return; }
    const mv = e.target.closest('[data-mv]'); if (mv) { const i = +mv.dataset.mv, j = i + +mv.dataset.d, a = bk.order; [a[i], a[j]] = [a[j], a[i]]; drawStep(); const b = $$('.prio [data-mv]').find(z => +z.dataset.mv === j && z.dataset.d === mv.dataset.d); if (b && !b.disabled) b.focus(); return; }
    if (e.target.closest('[data-addt]')) { const v = ($('#newTask').value || '').trim(); if (!v) return; bk.tasks.push(v.slice(0, 80)); bk.order.splice(Math.min(2, bk.order.length), 0, 't' + bk.tasks.length); drawStep(); return; }
    const rt = e.target.closest('[data-rmt]'); if (rt) { const i = +rt.dataset.rmt.slice(1) - 1; bk.tasks.splice(i, 1);
      bk.order = bk.order.filter(k => k !== rt.dataset.rmt).map(k => { const m = /^t(\d+)$/.exec(k); return m && +m[1] > i + 1 ? 't' + (m[1] - 1) : k; }); drawStep(); return; }
    const w = e.target.closest('[data-w]'); if (w) { const k = w.dataset.w; bk.wish = bk.wish.includes(k) ? bk.wish.filter(x => x !== k) : bk.wish.concat(k); w.setAttribute('aria-pressed', bk.wish.includes(k)); save(); return; }
    if (e.target.closest('[data-vidx]')) { bk.video = null; drawStep(); return; }
    const rp = e.target.closest('[data-rmph]'); if (rp) { bk.photos.splice(+rp.dataset.rmph, 1); drawStep(); return; }
    if (e.target.closest('[data-back]')) { bk.step--; drawStep(); scrollTo(0, 0); return; }
    if (e.target.closest('[data-next]')) { if (!canNext()) return; if (bk.step === STEPS.length - 1) return send(); bk.step++; drawStep(); scrollTo(0, 0); }
  });
  app.addEventListener('keydown', e => { if (e.target.id === 'newTask' && e.key === 'Enter') { e.preventDefault(); $('[data-addt]').click(); } });
  app.addEventListener('input', e => {
    if (!bk || !location.hash.startsWith('#/book')) return; const f = e.target.dataset.f, c = e.target.dataset.c;
    if (f) bk[f] = f === 'zip' ? e.target.value.replace(/\D/g, '').slice(0, 5) : e.target.value;
    if (c) bk.customer[c] = e.target.value;
    if (f === 'zip') { const z = $('#zipErr'); if (z) z.hidden = !(bk.zip.length === 5 && !zipOk(bk.zip)); SL = null; slKey = ''; }
    save(); refreshBar();
  });
  app.addEventListener('change', async e => {
    if (e.target.matches('[data-vid]') && e.target.files[0]) takeVideo(e.target.files[0]);
    if (e.target.matches('[data-ph]') && bk) {
      for (const f of Array.from(e.target.files).slice(0, 8 - bk.photos.length)) {
        const p = {url: URL.createObjectURL(f), id: null}; bk.photos.push(p); drawStep(); $('details') && ($('details').open = true);
        try { p.id = await B.uploadPhoto(f); } catch (err) { bk.photos.splice(bk.photos.indexOf(p), 1); B.toast(t('A photo didn\'t upload.', 'Una foto no se subió.')); }
        drawStep(); $('details') && ($('details').open = true);
      }
    }
  });

  // ================= JOB PAGE =================
  let J = null, jv = '', jtk = '', poller = null, chatSeen = 0;
  const STAT = () => ({
    booked: [t('You\'re booked ✓', 'Reservado ✓'), ''], on_way: [t('On the way', 'En camino'), ''], working: [t('Cleaning in progress ✨', 'Limpieza en curso ✨'), ''],
    done: [t('Your home is clean ✨', 'Tu casa está limpia ✨'), ''], issue: [t('We\'re on it', 'Estamos en ello'), t('Thanks for telling us. Brilla will contact you shortly about a free re-clean or refund.', 'Gracias por avisarnos. Brilla te contactará pronto para una re-limpieza gratis o reembolso.')],
    complete: [t('All done. Thank you!', '¡Listo, gracias!'), ''], cancelled: [t('Cancelled', 'Cancelada'), '']
  });
  function jobPage(tk, fresh) {
    if (jtk !== tk) { J = null; jv = ''; chatSeen = 0; }
    jtk = tk; if (poller) poller.stop();
    if (J) drawJob(fresh); else app.innerHTML = '<div class="jb"><div class="card center" style="padding:40px"><span class="spin"></span></div></div>';
    poller = B.poll(async () => { if (location.hash.indexOf(tk) < 0) return;
      const r = await api({a: 'job', tk, v: jv}); if (!r.ok) { if (r.error === 'not found') app.innerHTML = `<div class="jb"><div class="card"><h2>${t('Booking not found', 'Cita no encontrada')}</h2><a class="btn pri" href="#/">${t('Home', 'Inicio')}</a></div></div>`; return; }
      if (r.same) { paintClock(); return; } jv = r.v; J = r.job; J._cfg = r.cfg; remember(tk, J.id); drawJob(fresh); if (fresh) history.replaceState(null, '', '#/job/' + tk); fresh = false; }, 6000);
  }
  const auth = () => ({tk: jtk});
  const names = j => j.crew.map(c => c.name).join(t(' and ', ' y '));
  function paintClock() { const el = $('#clk'); if (!el || !J || J.status !== 'working') return; const used = (Date.now() - Math.max(J.t.started, J.start)) / 60000, tot = (J.end - J.start) / 60000;
    el.textContent = B.hm(Math.max(0, used)) + ' ' + t('of', 'de') + ' ' + B.hm(tot); const m = $('#clkm'); if (m) m.style.width = Math.min(100, Math.max(0, used / tot * 100)) + '%'; }
  function drawJob(fresh) {
    const j = J, q = j.quote, st = STAT()[j.status] || ['', ''], c = j.crew[0], now = Date.now();
    const keepChat = $('#chatIn') ? $('#chatIn').value : '', focus = document.activeElement && document.activeElement.id;
    let sub = st[1], extra = '';
    if (j.status === 'booked') sub = c ? t(names(j) + ' will clean on ' + B.day(j.start) + ' at ' + B.time(j.start) + '.', names(j) + ' limpiará el ' + B.day(j.start) + ' a las ' + B.time(j.start) + '.') : '';
    if (j.short) sub = t('Your cleaner had to change. We\'re confirming a replacement now; same time, same price.', 'Tu limpiadora tuvo que cambiar. Estamos confirmando otra; misma hora, mismo precio.');
    if (j.status === 'on_way') sub = t(names(j) + ' is on the way', names(j) + ' va en camino') + (j.track ? ' · ' + t('about ', 'a unos ') + B.mi(j.track.km) + t(' away', '') : '') + '.';
    if (j.status === 'working') { sub = t('Started at ', 'Empezó a las ') + B.time(j.t.started); extra = `<div class="row sp" style="margin-top:12px"><small>${t('Time used', 'Tiempo usado')}</small><small id="clk"></small></div><div class="meter"><i id="clkm"></i></div>`; }
    if (j.status === 'done') { const hh = Math.max(1, Math.round(j.done_left / 3600000)); sub = t('Anything not right? You have ' + hh + ' hours to tell us for a free re-clean.', '¿Algo no quedó bien? Tienes ' + hh + ' horas para avisarnos.'); }
    if (j.status === 'complete') sub = j.review ? t('Thanks for your review!', '¡Gracias por tu reseña!') : t('How did ' + (c ? c.name : 'we') + ' do?', '¿Cómo lo hizo ' + (c ? c.name : 'el equipo') + '?');
    if (j.status === 'cancelled') sub = j.cancel.fee ? t('A ' + money(j.cancel.fee) + ' late-cancel fee applies.', 'Aplica un cargo de ' + money(j.cancel.fee) + '.') : t('Nothing was charged.', 'No se cobró nada.');
    if (j.ext && j.ext.state === 'pending') { const left = Math.max(0, Math.round((j.ext.at + j._cfg.ext_wait_min * 60000 - now) / 60000)), cost = j.ext.mins / 60 * q.rate * q.crew;
      extra += `<div class="alert" style="margin-top:14px;background:#fff;color:var(--ink)"><b>⏱️ ${t(c.name + ' asks for ' + j.ext.mins + ' more minutes', c.name + ' pide ' + j.ext.mins + ' minutos más')}</b>
        ${j.ext.why ? `<p style="margin:6px 0">“${esc(B.lang === 'en' && j.ext.why_tr ? j.ext.why_tr : j.ext.why)}”</p>` : ''}<p style="margin:4px 0 12px;color:#5d6b70">${t('Up to +' + money(cost) + ' · answer within ' + left + ' min, or they finish at the booked time.', 'Hasta +' + money(cost) + ' · responde en ' + left + ' min, o termina a la hora reservada.')}</p>
        <div class="row"><button class="btn grow" data-ext="0">${t('No, thanks', 'No, gracias')}</button><button class="btn pri grow" data-ext="1">${t('Yes, +' + j.ext.mins + ' min', 'Sí, +' + j.ext.mins + ' min')}</button></div></div>`; }
    const steps = [['booked', t('Booked', 'Reservado')], ['on the way', t('On the way', 'En camino')], ['clocked in', t('Clocked in · cleaning', 'Entrada · limpiando')], ['finished', t('Done · photos', 'Terminado · fotos')], ['final', t('Final', 'Final')]];
    const did = k => j.timeline.find(x => x.what === k);
    let firstOpen = steps.findIndex(s => !did(s[0])); if (j.status === 'cancelled') firstOpen = -1;
    const tl = `<ol class="tl">${steps.map((s, i) => { const d = did(s[0]); return `<li class="${d ? 'on' : i === firstOpen ? 'now' : ''}"><i></i><b>${s[1]}</b>${d ? ` <small class="mut">${B.when(d.at)}</small>` : ''}</li>`; }).join('')}</ol>`;
    const canCancel = ['booked', 'on_way'].includes(j.status);
    const pics = (arr, lab) => arr && arr.length ? `<div><h4>${lab}</h4><div class="thumbs ph">${arr.map(id => `<img data-mid="${id}" alt="${lab}" loading="lazy">`).join('')}</div></div>` : '';
    const ck = k => (j.check || {})[k], li = k => { const [a, b2] = B.item(k, j.tasks, j.lang), s = ck(k); return `<li class="${s ? s.s : ''}"><div class="grow"><b>${esc(a)}</b><small>${s ? (s.s === 'done' ? '✓ ' + t('Done', 'Listo') + ' · ' + B.time(s.at) : t('Not reached', 'No alcanzó')) : esc(b2)}</small></div></li>`; };
    const doneN = j.order.filter(k => ck(k)).length;
    const bill = j.bill ? `<table class="lines" style="margin-top:12px"><tr><td>${t('Time worked', 'Tiempo trabajado')}</td><td>${B.hh(j.bill.ch)}${q.crew === 2 ? ' (' + t('2 cleaners', '2 limpiadoras') + ')' : ''}</td></tr><tr><td>${B.hh(j.bill.ch)} × ${money(q.rate)}</td><td>${money(j.bill.subtotal)}</td></tr>${j.bill.discount ? `<tr><td>${B.lineName({k: 'freq_' + q.freq})}</td><td>−${money(j.bill.discount)}</td></tr>` : ''}<tr class="tot"><td>${t('You pay', 'Pagas')}</td><td>${money(j.bill.total)}</td></tr></table>${j.bill.saved > 0 ? `<p class="mut" style="margin:8px 0 0">🎉 ${t('Finished early: you saved ' + money(j.bill.saved) + ' on what you booked.', 'Terminó antes: ahorraste ' + money(j.bill.saved) + '.')}</p>` : ''}`
      : `<table class="lines" style="margin-top:12px">${q.lines.map(l => `<tr><td>${B.lineName(l)}</td><td>${l.amt < 0 ? '−' + money(-l.amt) : money(l.amt)}</td></tr>`).join('')}${j.ext_h ? `<tr><td>${t('Approved extra time', 'Tiempo extra aprobado')}</td><td>+${B.hh(j.ext_h)}</td></tr>` : ''}<tr class="tot"><td>${t('Most you\'ll pay', 'Máximo a pagar')}</td><td>${money(j.free ? 0 : q.total + (j.ext_h || 0) * q.rate * q.crew)}</td></tr></table>`;
    app.innerHTML = `<div class="jb">
      ${fresh ? `<div class="alert ok"><b>✓ ${t('You\'re booked!', '¡Reservado!')}</b> ${t('Save this page: it\'s your live booking. ' + (j.customer.email ? 'We also emailed you the link.' : ''), 'Guarda esta página: es tu cita en vivo.')}</div>` : ''}
      <div class="card hero2"><div class="row sp"><small class="mut">${esc(j.id)} · ${B.size(j.req)} · ${q.crew === 2 ? '2 × ' : ''}${B.hh(q.hours + (j.ext_h || 0))}</small>${j.repeat_of ? `<span class="chip gold">${t('Repeat visit', 'Visita repetida')}</span>` : ''}${j.reclean_of ? `<span class="chip gold">${t('Free re-clean', 'Re-limpieza gratis')}</span>` : ''}</div>
        <h2 style="margin-top:8px">${st[0]}</h2><p class="mut" style="margin:0">${esc(sub)}</p>${extra}
        ${j.crew.length && j.status !== 'cancelled' ? `<div class="crew2" style="margin-top:16px">${j.crew.map(x => `<div class="row" style="background:rgba(255,255,255,.1);padding:12px;border-radius:14px;flex:1;min-width:200px"><div class="av">${esc(x.init)}</div><div class="grow"><b>${esc(x.name)}</b><small class="mut" style="display:block">${x.rating ? '★ ' + x.rating + ' · ' : ''}${x.jobs} ${t('cleans with Brilla', 'limpiezas con Brilla')}${x.lang === 'es' ? ' · ' + t('speaks Spanish', 'habla español') : ''}</small></div></div>`).join('')}</div>` : ''}
        ${j.status === 'done' ? `<div class="row" style="margin-top:16px;flex-wrap:wrap"><button class="btn gold grow" data-good>${t('Looks great', 'Quedó muy bien')} ✓</button><button class="btn grow" data-issue style="background:transparent;color:#fff;border-color:rgba(255,255,255,.5)">${t('Report a problem', 'Reportar un problema')}</button></div>` : ''}
        ${j.status === 'complete' && !j.review ? `<button class="btn gold" data-good style="margin-top:14px">${t('Leave a review', 'Dejar reseña')} ★</button>` : ''}
        ${j.next_tk ? `<a class="btn sm" style="margin-top:14px;background:#fff" href="#/job/${j.next_tk}">${t('Your next visit →', 'Tu próxima visita →')}</a>` : ''}${j.reclean_tk ? `<a class="btn sm" style="margin-top:14px;background:#fff" href="#/job/${j.reclean_tk}">${t('Your free re-clean →', 'Tu re-limpieza gratis →')}</a>` : ''}
      </div>
      <div class="card"><div class="row sp"><h3 style="margin:0">${t('Your list', 'Tu lista')}</h3>${['working', 'done', 'issue', 'complete'].includes(j.status) ? `<span class="chip ${doneN === j.order.length ? 'ok' : 'gray'}">${doneN}/${j.order.length}</span>` : `<span class="chip gray">${t('in your order', 'en tu orden')}</span>`}</div>
        <ol class="prio" style="margin-top:6px">${j.order.map(li).join('')}</ol>${j.wish.length ? `<h4 style="margin:14px 0 4px">✨ ${t('If time allows', 'Si sobra tiempo')}</h4><ol class="prio">${j.wish.map(li).join('')}</ol>` : ''}</div>
      ${(j.before || []).length || (j.after || []).length ? `<div class="card"><h3>${t('Photos', 'Fotos')}</h3><div class="ba">${pics(j.before, t('Before', 'Antes'))}${pics(j.after, t('After', 'Después'))}</div></div>` : ''}
      ${j.status !== 'cancelled' ? `<div class="card" id="chat"><div class="row sp"><h3 style="margin:0">${c ? t('Chat with ' + names(j), 'Chat con ' + names(j)) : t('Message Brilla', 'Escríbenos')}</h3><span class="chip gray">🌐 EN ⇄ ES</span></div>
        <div class="chat" id="chatList" aria-live="polite">${j.chat.length ? j.chat.map(msgHtml).join('') : `<p class="mut" style="font-size:14px">${c ? t('Say hi, share parking tips or anything about your home. ' + c.name + ' reads it in ' + (c.lang === 'es' ? 'Spanish' : 'English') + '.', 'Saluda o comparte detalles de tu casa.') : t('Questions? We usually answer within minutes.', '¿Preguntas? Respondemos en minutos.')}</p>`}</div>
        <div class="send"><label class="sr" for="chatIn">${t('Message', 'Mensaje')}</label><textarea id="chatIn" rows="1" placeholder="${t('Write a message…', 'Escribe un mensaje…')}">${esc(keepChat)}</textarea><button class="btn pri" data-send aria-label="${t('Send', 'Enviar')}">➤</button></div>
        <small class="mut" style="display:block;margin-top:8px">${t('Phone numbers and emails are hidden for everyone\'s safety. Keep everything in the app, Brilla can see this chat to help.', 'Los teléfonos y correos se ocultan por seguridad. Brilla puede ver este chat para ayudar.')}</small></div>` : ''}
      <div class="card"><h3>${t('Progress', 'Progreso')}</h3>${tl}</div>
      <div class="card"><h3>${t('Details & price', 'Detalles y precio')}</h3><dl class="kv"><dt>${t('When', 'Cuándo')}</dt><dd>${B.day(j.start)}, ${B.time(j.start)} – ${B.time(j.end)}</dd><dt>${t('Where', 'Dónde')}</dt><dd>${esc(j.address)}${j.unit ? ', ' + esc(j.unit) : ''}</dd>
        <dt>${t('Clean', 'Limpieza')}</dt><dd>${B.typeName(j.req)} · ${B.cleanName(q.clean)} · ${B.freqName(q.freq)}</dd>${j.access ? `<dt>${t('Access', 'Acceso')}</dt><dd>${esc(j.access)}</dd>` : ''}</dl>${bill}
        <p class="mut" style="font-size:14px;margin:10px 0 0">💳 ${({on_hold: t('Card on hold · charged after the clean for the time worked', 'Tarjeta en espera · se cobra el tiempo trabajado'), charged: t('Charged after the clean', 'Cobrado después de la limpieza'), released: t('Not charged', 'Sin cargo'), fee: t('Late-cancel fee ', 'Cargo por cancelación ') + money(j.pay.fee || 0), free: t('Free', 'Gratis')})[j.pay.state] || ''}${j.pay.refund ? ' · ' + t('Refund ', 'Reembolso ') + money(j.pay.refund) : ''}</p></div>
      <div class="row wrapx" style="gap:10px">${B.pushOn('job') ? '' : `<button class="btn" data-push>🔔 ${t('Get live updates', 'Recibir avisos')}</button>`}${canCancel ? `<button class="btn red" data-cancel>${j.repeat_of && j.status === 'booked' ? t('Skip this visit', 'Saltar esta visita') : t('Cancel', 'Cancelar')}</button>` : ''}
        ${j.again ? `<button class="btn pri" data-again>${t('Book again · ' + B.hh(j.again.hours), 'Reservar otra vez · ' + B.hh(j.again.hours))}</button>` : `<a class="btn ghost" href="#/book">${t('Book another clean', 'Reservar otra limpieza')}</a>`}</div>
      ${j.again ? `<p class="mut" style="font-size:14px">${t('Your home took ' + B.hm(j.again.last_min) + ' last time, so we suggest ' + B.hh(j.again.hours) + ', with the same cleaner first.', 'Tu casa tomó ' + B.hm(j.again.last_min) + ' la última vez: sugerimos ' + B.hh(j.again.hours) + ', con la misma limpiadora primero.')}</p>` : ''}
    </div>`;
    paintClock();
    $$('img[data-mid]').forEach(async im => { try { im.src = await B.media(im.dataset.mid, auth()); } catch (e) {} });
    const cl = $('#chatList'); if (cl) cl.scrollTop = cl.scrollHeight;
    if (focus === 'chatIn') { const ci = $('#chatIn'); ci.focus(); ci.setSelectionRange(ci.value.length, ci.value.length); }
    if (j.chat.length > chatSeen && chatSeen && j.chat[j.chat.length - 1].from !== 'customer') B.toast(t('New message', 'Mensaje nuevo'));
    chatSeen = j.chat.length;
  }
  function msgHtml(m) {
    const me = m.from === 'customer', shown = me ? m.text : (m.tr && m.tr[B.lang]) || m.text, orig = !me && m.tr && m.tr[B.lang] && m.text !== shown;
    const who = m.from === 'brilla' ? 'Brilla' : m.from === 'cleaner' ? ((J.crew.find(x => x.cid === m.cid) || J.crew[0] || {}).name || '') : '';
    return `<div class="msg ${me ? 'me' : m.from === 'brilla' ? 'br' : ''}">${who ? `<span class="who">${esc(who)}</span>` : ''}${esc(shown)}${orig ? `<span class="orig">${t('Original', 'Original')} (${m.lang === 'es' ? 'español' : 'English'}): ${esc(m.text)}</span>` : ''}<time>${B.time(m.at)}</time></div>`;
  }
  async function sendChat() { const i = $('#chatIn'), txt = i.value.trim(); if (!txt) return; i.value = ''; i.disabled = true;
    const r = await api({a: 'c_msg', tk: jtk, text: txt, lang: B.lang}); i.disabled = false; i.focus();
    if (!r.ok) { i.value = txt; return B.toast(r.error === 'slow down' ? t('Too many messages, wait a minute.', 'Demasiados mensajes, espera un minuto.') : t('Not sent. Try again.', 'No se envió. Intenta de nuevo.')); }
    jv = ''; poller.now(); }
  function reviewSheet() {
    let stars = 5; const tags = [t('On time', 'Puntual'), t('Thorough', 'Detallista'), t('Friendly', 'Amable'), t('Great communication', 'Buena comunicación'), t('Followed my list', 'Siguió mi lista')], on = new Set();
    const s = B.sheet(`<h3>${t('How was your clean?', '¿Cómo estuvo tu limpieza?')}</h3><div class="stars" role="radiogroup" aria-label="${t('Stars', 'Estrellas')}">${[1, 2, 3, 4, 5].map(n => `<button role="radio" aria-checked="${n === 5}" class="on" data-s="${n}" aria-label="${n}">★</button>`).join('')}</div>
      <div class="row wrapx" style="gap:6px;margin:14px 0">${tags.map(x => `<button class="chip gray" data-tag="${esc(x)}" style="border:0;cursor:pointer;min-height:34px">${esc(x)}</button>`).join('')}</div>
      <label class="field"><span>${t('Anything to add? (shown on our site with your first name)', '¿Algo más? (se muestra con tu primer nombre)')}</span><textarea id="rvText" maxlength="600"></textarea></label><button class="btn pri full" data-rv>${t('Send review', 'Enviar reseña')}</button>`);
    s.addEventListener('click', async e => { const b = e.target.closest('[data-s]'); if (b) { stars = +b.dataset.s; $$('[data-s]', s).forEach(x => { x.classList.toggle('on', +x.dataset.s <= stars); x.setAttribute('aria-checked', +x.dataset.s === stars); }); }
      const tg = e.target.closest('[data-tag]'); if (tg) { on.has(tg.dataset.tag) ? on.delete(tg.dataset.tag) : on.add(tg.dataset.tag); tg.className = 'chip ' + (on.has(tg.dataset.tag) ? '' : 'gray'); }
      if (e.target.closest('[data-rv]')) { const r = await api({a: J.status === 'done' ? 'c_done' : 'c_review', tk: jtk, stars, text: $('#rvText').value, tags: [...on]}); if (r.ok) { s.close(); B.toast(t('Thank you! ✨', '¡Gracias! ✨')); jv = ''; poller.now(); } else B.toast(r.error); } });
  }
  function issueSheet() {
    const ph = [];
    const s = B.sheet(`<h3>${t('What wasn\'t right?', '¿Qué no quedó bien?')}</h3><p class="mut">${t('We\'ll make it right with a free re-clean or a refund.', 'Lo arreglamos con una re-limpieza gratis o un reembolso.')}</p><label class="field"><span>${t('Describe it', 'Descríbelo')}</span><textarea id="isText"></textarea></label>
      <div class="thumbs" id="isPh"><label class="add" aria-label="${t('Add photos', 'Agregar fotos')}">＋<input type="file" accept="image/*" multiple hidden id="isFile"></label></div><button class="btn pri full" data-is style="margin-top:14px">${t('Send to Brilla', 'Enviar a Brilla')}</button>`);
    s.querySelector('#isFile').onchange = async e => { for (const f of Array.from(e.target.files).slice(0, 6)) { const im = document.createElement('img'); im.src = URL.createObjectURL(f); $('#isPh').prepend(im); try { ph.push(await B.uploadPhoto(f)); } catch (er) { im.remove(); } } };
    s.addEventListener('click', async e => { if (!e.target.closest('[data-is]')) return; const r = await api({a: 'c_issue', tk: jtk, text: $('#isText').value, photos: ph}); if (r.ok) { s.close(); jv = ''; poller.now(); } else B.toast(r.error === 'describe the problem' ? t('Please describe the problem.', 'Describe el problema.') : r.error); });
  }
  app.addEventListener('click', async e => {
    if (!J || !location.hash.startsWith('#/job/')) return;
    if (e.target.closest('[data-send]')) return sendChat();
    const x = e.target.closest('[data-ext]'); if (x) { x.disabled = true; const r = await api({a: 'c_ext', tk: jtk, yes: x.dataset.ext === '1'}); if (!r.ok) B.toast(r.error === 'no request' ? t('That request has ended.', 'Esa solicitud terminó.') : r.error); else B.toast(x.dataset.ext === '1' ? t('Approved ✓', 'Aprobado ✓') : t('OK, they\'ll finish on time', 'Bien, terminará a tiempo')); jv = ''; return poller.now(); }
    if (e.target.closest('[data-good]')) return reviewSheet();
    if (e.target.closest('[data-issue]')) return issueSheet();
    if (e.target.closest('[data-again]')) { const a = J.again, rr = a.req || {}, d = Object.assign(newBk(), {type: rr.type, beds: rr.beds, baths: rr.baths, clean: rr.clean, cond: rr.cond || 'ok', pets: !!rr.pets, crew: rr.crew || 1, freq: 'once'}, {hours: a.hours, zip: a.zip, address: a.address, unit: a.unit || '', order: a.order.filter(k => !/^t\d+$/.test(k)), wish: a.wish.filter(k => k.startsWith('w_')).map(k => k.slice(2)), again: jtk, step: STEPS.indexOf('when')});
      d.addons = Object.assign({}, rr.addons || {}); B.put('br-draft', d); SL = null; slKey = ''; location.hash = '#/book'; return; }
    const im = e.target.closest('img[data-mid]'); if (im && im.src) { B.sheet(`<img src="${im.src}" alt="" style="width:100%;border-radius:12px;margin-top:30px">`); return; }
    if (e.target.closest('[data-push]')) { const r = await B.push('job', {tk: jtk}); if (r.ok) { B.toast(t('Updates are on 🔔', 'Avisos activados 🔔')); drawJob(); }
      else B.sheet(r.error === 'ios' ? `<h3>${t('Get updates on iPhone', 'Avisos en iPhone')}</h3><p>${t('Tap the Share button, then "Add to Home Screen". Open Brilla from your Home Screen and tap "Get live updates" again.', 'Toca Compartir y luego "Agregar a inicio". Abre Brilla desde tu pantalla de inicio y vuelve a tocar "Recibir avisos".')}</p>` : `<h3>${t('Notifications are off', 'Avisos desactivados')}</h3><p>${t('Allow notifications for this site in your browser settings, then try again.', 'Permite notificaciones para este sitio en tu navegador e inténtalo de nuevo.')}</p>`); return; }
    if (e.target.closest('[data-cancel]')) {
      const skip = J.repeat_of && J.status === 'booked';
      if (!await B.confirm(skip ? t('Skip this visit?', '¿Saltar esta visita?') : t('Cancel this cleaning?', '¿Cancelar esta limpieza?'), skip ? t('Your plan continues with the visit after this one.', 'Tu plan sigue con la siguiente visita.') : t('You can book again anytime.', 'Puedes reservar de nuevo cuando quieras.'), skip ? t('Skip visit', 'Saltar') : t('Cancel cleaning', 'Cancelar limpieza'), t('Keep it', 'Mantener'), true)) return;
      let r = await api({a: skip ? 'c_skip' : 'c_cancel', tk: jtk, confirm_fee: 0});
      if (!r.ok && r.error === 'fee') {
        if (!await B.confirm(t('Cancel with a ' + money(r.fee) + ' fee?', '¿Cancelar con cargo de ' + money(r.fee) + '?'), t('Your cleaning starts in less than ' + J._cfg.cancel_free_hours + ' hours, so ' + money(r.fee) + ' goes to your cleaner for the trip.', 'Faltan menos de ' + J._cfg.cancel_free_hours + ' horas, así que ' + money(r.fee) + ' es para tu limpiadora.'), t('Cancel and pay ', 'Cancelar y pagar ') + money(r.fee), t('Keep it', 'Mantener'), true)) return;
        r = await api({a: 'c_cancel', tk: jtk, confirm_fee: r.fee});
      }
      if (!r.ok) return B.toast(r.error === 'too late to cancel' ? t('It\'s too late to cancel: your cleaner has started.', 'Ya es tarde para cancelar.') : r.error);
      B.toast(skip ? t('Visit skipped', 'Visita saltada') : r.fee ? t('Cancelled', 'Cancelada') : t('Cancelled · nothing charged', 'Cancelada · sin cargo'));
      jv = ''; poller.now();
    }
  });
  app.addEventListener('keydown', e => { if (e.target.id === 'chatIn' && e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendChat(); } });
  setInterval(paintClock, 30000);

  // ================= MY BOOKINGS =================
  async function minePage() {
    const m = mine();
    app.innerHTML = `<div class="jb"><h2>${t('My bookings', 'Mis citas')}</h2><div id="ml">${m.length ? '<span class="spin"></span>' : `<div class="card"><p>${t('No bookings on this device yet.', 'Aún no hay citas en este dispositivo.')}</p><a class="btn pri" href="#/book">${t('Book a cleaner', 'Reservar')}</a></div>`}</div></div>`;
    if (!m.length) return;
    const rows = await Promise.all(m.map(x => api({a: 'job', tk: x.tk}).then(r => r.ok ? r.job : null)));
    $('#ml').innerHTML = rows.map((j, i) => j ? `<a class="card row" style="text-decoration:none;color:inherit;margin-bottom:10px" href="#/job/${m[i].tk}"><div class="grow"><b>${B.typeName(j.req)} · ${B.size(j.req)}</b><small class="mut" style="display:block">${j.id} · ${B.when(j.start)} · ${B.hh(j.quote.hours)}</small></div><span class="chip ${j.status === 'cancelled' ? 'gray' : j.status === 'complete' ? 'ok' : ''}">${STAT()[j.status] ? STAT()[j.status][0] : j.status}</span></a>` : '').join('');
  }

  // ================= router =================
  function route() {
    const h = location.hash || '#/';
    if (h.startsWith('#/book')) { if (poller) { poller.stop(); poller = null; } book(h.split('/')[2]); return; }
    bk = null; if (!h.startsWith('#/job/') && poller) { poller.stop(); poller = null; }
    if (h.startsWith('#/job/')) { const p = h.split('/'); return jobPage(p[2], p[3] === 'new'); }
    if (h.startsWith('#/mine')) return minePage();
    home(); scrollTo(0, 0);
  }
  window.addEventListener('hashchange', route);
  route();
  B.cfg().then(p => { PUB = Object.assign(PUB, p); if (!location.hash || location.hash === '#/') home(); });
  B.sw();
})();
