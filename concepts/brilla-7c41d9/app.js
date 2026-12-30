// Brilla customer site: home, booking (8 short steps), live job page with chat, my bookings.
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
    const c = PUB.cfg, q = r => brQuote(r, c).total;
    const fromB = q({type: 'bath', baths: 1}), fromBB = q({type: 'bathbed', baths: 1, beds: 1}), fromH = q({type: 'house', beds: 1, baths: 1});
    const revs = PUB.reviews || [];
    app.innerHTML = `
    <div class="wrap hero">
      <span class="chip gold">✦ ${t('Columbia, Lexington, Irmo, Cayce & Blythewood', 'Columbia, Lexington, Irmo, Cayce y Blythewood')}</span>
      <h1 style="margin-top:14px">${t('A spotless home,<br><em>booked in 2 minutes.</em>', 'Una casa impecable,<br><em>reservada en 2 minutos.</em>')}</h1>
      <p class="lead">${t('See your price right away, send a short video of your home, and a trusted local cleaner takes it from there. You only pay after the clean.', 'Ve tu precio al instante, envía un video corto de tu casa y una limpiadora local de confianza se encarga. Solo pagas después de la limpieza.')}</p>
      <div class="from">
        <a href="#/book/bath"><span class="ic">🛁</span><div><b>${t('Bathrooms only', 'Solo baños')}</b><span>${t('from', 'desde')} ${money(fromB)}</span></div></a>
        <a href="#/book/bathbed"><span class="ic">🛏️</span><div><b>${t('Bathrooms + bedrooms', 'Baños + recámaras')}</b><span>${t('from', 'desde')} ${money(fromBB)}</span></div></a>
        <a href="#/book/house"><span class="ic">🏡</span><div><b>${t('Complete home', 'Casa completa')}</b><span>${t('from', 'desde')} ${money(fromH)}</span></div></a>
      </div>
      <div class="row wrapx" style="margin-top:18px"><a class="btn pri" href="#/book" style="min-width:220px">${t('Get my price', 'Ver mi precio')} →</a>
        ${PUB.rating ? `<span class="mut"><span class="st">★</span> <b>${PUB.rating}</b> · ${PUB.count} ${t('reviews from real cleans', 'reseñas de limpiezas reales')}</span>` : ''}</div>
    </div>
    <section><div class="wrap"><h2>${t('How it works', 'Cómo funciona')}</h2><div class="steps4">
      <div><b>${t('Pick what to clean', 'Elige qué limpiar')}</b><p class="mut">${t('Bathrooms, bathrooms + bedrooms, or the whole home. The price updates as you go.', 'Baños, baños + recámaras, o toda la casa. El precio se actualiza al instante.')}</p></div>
      <div><b>${t('Send a quick video', 'Envía un video corto')}</b><p class="mut">${t('A 30–60 second walk-through, so the price is right and your cleaner comes prepared.', 'Un recorrido de 30–60 segundos, para que el precio sea justo y la limpiadora venga preparada.')}</p></div>
      <div><b>${t('Meet your cleaner', 'Conoce a tu limpiadora')}</b><p class="mut">${t('We match a cleaner near you. Chat in English; they read it in Spanish, and back.', 'Te asignamos alguien cerca. Escribe en español o inglés; traducimos automáticamente.')}</p></div>
      <div><b>${t('See it, then pay', 'Revisa y luego paga')}</b><p class="mut">${t('Before & after photos when it\'s done. Your card is only charged after the clean.', 'Fotos de antes y después. Tu tarjeta se cobra solo después de la limpieza.')}</p></div>
    </div></div></section>
    <section><div class="wrap"><h2>${t('Our promises', 'Nuestras promesas')}</h2><div class="prom">
      <div><b>🔁 ${t('Free re-clean within 24 hours', 'Re-limpieza gratis en 24 horas')}</b>${t('Something missed? Tell us in the app and we come back for free.', '¿Algo quedó pendiente? Avísanos y regresamos gratis.')}</div>
      <div><b>📸 ${t('Before & after photos', 'Fotos de antes y después')}</b>${t('Every clean, every room on the checklist. You see exactly what was done.', 'En cada limpieza. Ves exactamente lo que se hizo.')}</div>
      <div><b>🪪 ${t('Cleaners approved by our team', 'Limpiadoras aprobadas por nosotros')}</b>${t('ID checked and approved before their first job, rated after every clean.', 'Identificación verificada antes del primer trabajo y calificadas después de cada limpieza.')}</div>
      <div><b>💬 ${t('Chat in your language', 'Chat en tu idioma')}</b>${t('Messages are translated automatically between English and Spanish.', 'Los mensajes se traducen automáticamente entre inglés y español.')}</div>
      <div><b>💳 ${t('Pay after the clean', 'Paga después')}</b>${t('Free to cancel up to ' + c.cancel_free_hours + ' hours before.', 'Cancela gratis hasta ' + c.cancel_free_hours + ' horas antes.')}</div>
      <div><b>📍 ${t('Live updates', 'Avisos en vivo')}</b>${t('Know when your cleaner is booked, on the way, and done.', 'Sabes cuándo está asignada, en camino y terminada.')}</div>
    </div></div></section>
    <section><div class="wrap"><h2>${t('Reviews', 'Reseñas')}</h2>
      ${revs.length ? `<div class="rev">${revs.slice(0, 9).map(r => `<div class="card"><div class="st" aria-label="${r.stars} ${t('stars', 'estrellas')}">${B.stars(r.stars)}</div>${r.text ? `<p>“${esc(r.text)}”</p>` : ''}<small>${esc(r.name)} · ${esc(r.area || '')} · ${B.typeName({type: r.type})}</small></div>`).join('')}</div>`
        : `<div class="card"><p class="mut" style="margin:0">${t('Reviews from real Brilla cleans show up here. Only customers with a finished clean can leave one.', 'Aquí aparecen reseñas de limpiezas reales de Brilla. Solo pueden dejarlas clientes con una limpieza terminada.')}</p></div>`}
    </div></section>
    <section><div class="wrap"><h2>${t('Questions', 'Preguntas')}</h2>
      ${[[t('What\'s included in a standard clean?', '¿Qué incluye una limpieza estándar?'), t('Bathrooms: toilet, shower or tub, sink, mirror, floor. Bedrooms: dusting, beds made, floors. Complete home adds the kitchen (counters, stovetop, outside of appliances, sink), living areas and floors, plus trash out. Ovens, fridges, cabinets, windows and laundry are extras.', 'Baños: inodoro, ducha o tina, lavabo, espejo, piso. Recámaras: polvo, camas tendidas, pisos. Casa completa agrega cocina (encimeras, estufa, exterior de aparatos, fregadero), salas y pisos, y sacar la basura. Horno, refrigerador, gabinetes, ventanas y lavandería son extras.')],
        [t('Why do you ask for a video?', '¿Por qué piden un video?'), t('So your price is fair from the start and your cleaner brings the right supplies. Only our team and the cleaner offered your job can see it.', 'Para que el precio sea justo desde el inicio y la limpiadora traiga lo necesario. Solo nuestro equipo y la limpiadora que recibe la oferta pueden verlo.')],
        [t('Do I need to be home?', '¿Tengo que estar en casa?'), t('No. Leave access notes (lockbox, door code). Your cleaner only sees them on the day of the clean.', 'No. Deja instrucciones de acceso (caja de llaves, código). La limpiadora solo las ve el día de la limpieza.')],
        [t('What if I need to cancel?', '¿Y si necesito cancelar?'), t('Free up to ' + c.cancel_free_hours + ' hours before. Later than that, a ' + money(c.late_cancel_fee) + ' fee pays your cleaner for the trip.', 'Gratis hasta ' + c.cancel_free_hours + ' horas antes. Después, un cargo de ' + money(c.late_cancel_fee) + ' le paga el viaje a la limpiadora.')]]
        .map(f => `<details><summary>${f[0]}</summary><p>${f[1]}</p></details>`).join('')}
    </div></section>
    <footer><div class="wrap row sp wrapx"><span>Brilla Home Cleaning · Columbia, SC · ${t('A service by Avenza Technologies', 'Un servicio de Avenza Technologies')}</span><a href="cleaner/">${t('Clean with Brilla →', 'Trabaja con Brilla →')}</a></div></footer>`;
  }

  // ================= BOOKING =================
  const STEPS = ['what', 'size', 'clean', 'freq', 'when', 'show', 'where', 'review'];
  let bk = null;
  const newBk = () => ({type: 'house', beds: 2, baths: 2, clean: 'standard', extras: {}, freq: 'once', date: '', slot: '', notes: '', access: '', address: '', unit: '', zip: '',
    customer: Object.assign({name: '', phone: '', email: ''}, B.get('br-me', {})), video: null, photos: [], step: 0});
  function book(type) {
    bk = B.get('br-draft', null) || newBk(); bk.photos = bk.photos || []; bk.extras = bk.extras || {};
    if (type) { bk.type = type; bk.step = 1; if (type === 'bath') bk.beds = 0; else if (!bk.beds) bk.beds = 2; }
    drawStep();
  }
  const save = () => { const c = Object.assign({}, bk); delete c._vidUrl; delete c._up; B.put('br-draft', c); };
  const quote = () => brQuote(bk, PUB.cfg);
  function earliest() { return Date.now() + 3 * 3600000; }
  function slotStart(date, slot) {   // the moment date+slot happens in Columbia (New York time)
    const [y, m, d] = date.split('-').map(Number), [h, mi] = slot.split(':').map(Number);
    let ts = Date.UTC(y, m - 1, d, h + 5, mi);
    const shown = new Date(ts).toLocaleString('en-US', {timeZone: 'America/New_York', hour12: false, hour: '2-digit'}); const dh = (Number(shown) % 24) - h; return ts - dh * 3600000;
  }
  function drawStep() {
    const s = STEPS[bk.step], q = quote(), c = PUB.cfg;
    let h = `<div class="pgs" aria-hidden="true">${STEPS.map((x, i) => `<i class="${i <= bk.step ? 'on' : ''}"></i>`).join('')}</div>`;
    const opt = (k, v, cur, b, sm, ic, pr) => `<button class="opt" data-k="${k}" data-v="${v}" aria-pressed="${cur === v}">${ic ? `<div class="ic">${ic}</div>` : ''}<b>${b}</b>${sm ? `<small class="mut">${sm}</small>` : ''}${pr ? `<span class="pr">${pr}</span>` : ''}</button>`;
    if (s === 'what') {
      const pq = r => money(brQuote(Object.assign({}, bk, r, {extras: {}, freq: 'once', clean: 'standard'}), c).total);
      h += `<h2>${t('What should we clean?', '¿Qué limpiamos?')}</h2><div class="opts">
        ${opt('type', 'bath', bk.type, t('Bathrooms only', 'Solo baños'), t('Toilets, showers & tubs, sinks, mirrors, floors', 'Inodoros, duchas y tinas, lavabos, espejos, pisos'), '🛁', t('from ', 'desde ') + pq({type: 'bath', baths: 1}))}
        ${opt('type', 'bathbed', bk.type, t('Bathrooms + bedrooms', 'Baños + recámaras'), t('Plus dusting, beds made and floors in bedrooms', 'Más polvo, camas y pisos en recámaras'), '🛏️', t('from ', 'desde ') + pq({type: 'bathbed', baths: 1, beds: 1}))}
        ${opt('type', 'house', bk.type, t('Complete home', 'Casa completa'), t('Every room, kitchen and living areas included', 'Todas las áreas, cocina y salas incluidas'), '🏡', t('from ', 'desde ') + pq({type: 'house', baths: 1, beds: 1}))}</div>`;
    }
    if (s === 'size') {
      const ctr = (k, lab, min, max, zero) => `<div class="counter"><div><b>${lab}</b>${zero && bk[k] === 0 ? `<small class="mut" style="display:block">${zero}</small>` : ''}</div><div class="step"><button data-st="${k}" data-d="-1" aria-label="${t('Fewer', 'Menos')} ${lab}" ${bk[k] <= min ? 'disabled' : ''}>−</button><b aria-live="polite">${bk[k]}</b><button data-st="${k}" data-d="1" aria-label="${t('More', 'Más')} ${lab}" ${bk[k] >= max ? 'disabled' : ''}>+</button></div></div>`;
      h += `<h2>${t('How big is it?', '¿De qué tamaño?')}</h2><div class="card">${bk.type !== 'bath' ? ctr('beds', t('Bedrooms', 'Recámaras'), bk.type === 'house' ? 0 : 1, 8, t('Studio', 'Estudio')) : ''}${ctr('baths', t('Bathrooms', 'Baños'), 1, 6)}</div>
        <p class="mut" style="margin-top:12px">${t('Half baths count as bathrooms. Your video helps us confirm the size.', 'Los medios baños cuentan como baños. El video nos ayuda a confirmar el tamaño.')}</p>`;
    }
    if (s === 'clean') {
      const base = brQuote(Object.assign({}, bk, {clean: 'standard', extras: {}, freq: 'once'}), c).total;
      const dlt = k => { const d = brQuote(Object.assign({}, bk, {clean: k, extras: {}, freq: 'once'}), c).total - base; return d ? '+' + money(d) : ''; };
      h += `<h2>${t('What kind of clean?', '¿Qué tipo de limpieza?')}</h2><div class="opts">
        ${opt('clean', 'standard', bk.clean, t('Standard', 'Estándar'), t('Regular upkeep: surfaces, bathrooms, floors', 'Mantenimiento: superficies, baños, pisos'), '', '')}
        ${opt('clean', 'deep', bk.clean, t('Deep clean', 'Profunda'), t('Built-up grime, grout, behind and under things', 'Suciedad acumulada, juntas, detrás y debajo'), '', dlt('deep'))}
        ${opt('clean', 'move', bk.clean, t('Move-in / move-out', 'Mudanza'), t('Empty home, top to bottom, inside closets', 'Casa vacía, de arriba abajo, dentro de clósets'), '', dlt('move'))}</div>
        <h3 style="margin-top:22px">${t('Extras', 'Extras')}</h3><div class="card" style="padding:4px 18px">
        ${['oven', 'fridge', 'cabinets', 'baseboards', 'pets'].map(k => `<div class="xrow"><div class="grow"><b>${B.lineName({k: 'x_' + k, n: 1})}</b><small class="mut">+${money(c.extras[k])}</small></div><button class="sw" role="switch" aria-checked="${!!bk.extras[k]}" aria-label="${B.lineName({k: 'x_' + k, n: 1})}" data-x="${k}"></button></div>`).join('')}
        ${[['laundry', 5, t('loads', 'cargas')], ['windows', 40, t('windows', 'ventanas')]].map(([k, mx, u]) => `<div class="xrow"><div class="grow"><b>${B.lineName({k: 'x_' + k, n: 1})}</b><small class="mut">${money(c.extras[k])} ${t('each', 'c/u')} · ${bk.extras[k] || 0} ${u}</small></div><div class="step"><button data-xs="${k}" data-d="-1" aria-label="${t('Fewer', 'Menos')}" ${!(bk.extras[k] > 0) ? 'disabled' : ''}>−</button><b>${bk.extras[k] || 0}</b><button data-xs="${k}" data-d="1" aria-label="${t('More', 'Más')}" ${(bk.extras[k] || 0) >= mx ? 'disabled' : ''}>+</button></div></div>`).join('')}</div>`;
    }
    if (s === 'freq') {
      const sv = f => { const x = brQuote(Object.assign({}, bk, {freq: f}), c); return x.discount ? t('save ', 'ahorra ') + money(x.discount) : ''; };
      h += `<h2>${t('How often?', '¿Cada cuánto?')}</h2><div class="opts">
        ${opt('freq', 'once', bk.freq, t('Just once', 'Solo una vez'), '', '', '')}
        ${opt('freq', 'biweekly', bk.freq, t('Every 2 weeks', 'Cada 2 semanas'), t('Most popular · same cleaner when possible', 'La más popular · misma limpiadora si es posible'), '', sv('biweekly'))}
        ${opt('freq', 'weekly', bk.freq, t('Weekly', 'Semanal'), t('Best value', 'Mejor precio'), '', sv('weekly'))}
        ${opt('freq', 'monthly', bk.freq, t('Monthly', 'Mensual'), '', '', sv('monthly'))}</div>
        <p class="mut" style="margin-top:12px">${t('Plans book your next visit automatically and ask the same cleaner first. Skip or cancel anytime.', 'Los planes reservan tu próxima visita y le preguntan primero a la misma limpiadora. Puedes saltarte o cancelar cuando quieras.')}</p>`;
    }
    if (s === 'when') {
      const days = [], now = Date.now();
      for (let i = 0; i < 21; i++) { const ms = now + i * 864e5, k = B.dateKey(ms); if (c.slots.some(sl => slotStart(k, sl) >= earliest())) days.push(k); }
      if (!days.includes(bk.date)) bk.date = days[0];
      const dlab = k => { const ms = slotStart(k, '12:00'); return `<small class="mut">${new Date(ms).toLocaleDateString(B.lang === 'es' ? 'es-US' : 'en-US', {weekday: 'short', timeZone: 'America/New_York'})}</small><b>${Number(k.slice(8))}</b><small class="mut">${new Date(ms).toLocaleDateString(B.lang === 'es' ? 'es-US' : 'en-US', {month: 'short', timeZone: 'America/New_York'})}</small>`; };
      h += `<h2>${t('When should we come?', '¿Cuándo vamos?')}</h2><div class="days" role="group" aria-label="${t('Day', 'Día')}">${days.map(k => `<button class="opt" data-k="date" data-v="${k}" aria-pressed="${bk.date === k}">${dlab(k)}</button>`).join('')}</div>
        <h3 style="margin-top:10px">${t('Start time', 'Hora de inicio')}</h3><div class="slots">${c.slots.map(sl => { const off = slotStart(bk.date, sl) < earliest(); return `<button class="opt" data-k="slot" data-v="${sl}" aria-pressed="${bk.slot === sl}" ${off ? 'disabled style="opacity:.4"' : ''}><b>${B.slot(sl)}</b></button>`; }).join('')}</div>
        <p class="mut" style="margin-top:12px">${t('About ' + B.hrs(q.minutes) + ' for one cleaner.', 'Aproximadamente ' + B.hrs(q.minutes) + ' para una limpiadora.')}</p>`;
    }
    if (s === 'show') {
      const v = bk.video, up = bk._up;
      h += `<h2>${t('Show us your home', 'Muéstranos tu casa')}</h2><p class="mut">${t('A quick 30–60 second walk-through of the rooms you want cleaned. It keeps your price right and lets your cleaner come prepared.', 'Un recorrido rápido de 30–60 segundos por las áreas a limpiar. Así el precio es justo y la limpiadora viene preparada.')}</p>
        <div class="vid" id="vidBox">${v && v.parts ? `${bk._vidUrl ? `<video src="${bk._vidUrl}" controls playsinline muted></video>` : ''}<p class="big" style="color:var(--ok)">✓ ${t('Video ready', 'Video listo')}</p><button class="btn sm" data-vidx>${t('Replace video', 'Cambiar video')}</button>`
          : up ? `<p><b>${esc(up.label)}</b></p><div class="prog" aria-label="${t('Progress', 'Progreso')}"><i style="width:${Math.round(up.p * 100)}%"></i></div><p class="mut" style="margin-top:8px">${t('You can keep going while it finishes.', 'Puedes continuar mientras termina.')}</p>`
          : `<div style="font-size:40px">🎥</div><div class="row" style="justify-content:center;margin-top:10px;flex-wrap:wrap"><label class="btn pri">${t('Record a video', 'Grabar video')}<input type="file" accept="video/*" capture="environment" hidden data-vid></label><label class="btn">${t('Choose from phone', 'Elegir del teléfono')}<input type="file" accept="video/*" hidden data-vid></label></div><small class="mut" style="display:block;margin-top:10px">${t('Up to 90 seconds. Only our team and the cleaner offered your job can see it.', 'Hasta 90 segundos. Solo nuestro equipo y la limpiadora que recibe la oferta pueden verlo.')}</small>`}</div>
        ${v ? '' : `<p class="mut" style="margin:14px 0 6px">${t('Can\'t send a video? Add at least 3 photos instead.', '¿No puedes enviar video? Agrega al menos 3 fotos.')}</p><div class="thumbs">${bk.photos.map((p, i) => `<div style="position:relative"><img src="${p.url || ''}" alt="${t('Photo', 'Foto')} ${i + 1}"><button class="x" style="width:28px;height:28px;font-size:12px;right:4px;top:4px" data-rmph="${i}" aria-label="${t('Remove photo', 'Quitar foto')}">✕</button></div>`).join('')}${bk.photos.length < 8 ? `<label class="add" aria-label="${t('Add photos', 'Agregar fotos')}">＋<input type="file" accept="image/*" multiple hidden data-ph></label>` : ''}</div>`}
        <label class="field" style="margin-top:18px"><span>${t('Anything we should know?', '¿Algo que debamos saber?')}</span><textarea data-f="notes" placeholder="${t('e.g. Focus on the master bath. Two friendly dogs.', 'p. ej. Enfóquense en el baño principal. Dos perros amigables.')}">${esc(bk.notes)}</textarea></label>
        <label class="field"><span>${t('How do we get in?', '¿Cómo entramos?')}</span><textarea data-f="access" style="min-height:70px" placeholder="${t('Someone home / lockbox code / door code / parking', 'Alguien en casa / código de caja de llaves / estacionamiento')}">${esc(bk.access)}</textarea><small class="mut">${t('Only your cleaner sees this, and only on the day.', 'Solo tu limpiadora lo ve, y solo ese día.')}</small></label>`;
    }
    if (s === 'where') {
      const cu = bk.customer;
      h += `<h2>${t('Where and who', 'Dónde y quién')}</h2>
        <label class="field"><span>${t('Street address', 'Dirección')}</span><input data-f="address" autocomplete="street-address" value="${esc(bk.address)}" placeholder="1200 Gervais St"></label>
        <div class="row"><label class="field grow"><span>${t('Apt / unit', 'Apto / unidad')}</span><input data-f="unit" value="${esc(bk.unit)}"></label><label class="field" style="width:130px"><span>ZIP</span><input data-f="zip" inputmode="numeric" maxlength="5" autocomplete="postal-code" value="${esc(bk.zip)}"></label></div>
        <p class="err" id="zipErr" ${bk.zip.length === 5 && !zipOk(bk.zip) ? '' : 'hidden'}>${t('Sorry, we don\'t clean there yet. We serve the Columbia area (ZIPs starting 290–292).', 'Lo sentimos, aún no llegamos ahí. Servimos el área de Columbia (códigos 290–292).')}</p>
        <label class="field"><span>${t('Your name', 'Tu nombre')}</span><input data-c="name" autocomplete="name" value="${esc(cu.name)}"></label>
        <label class="field"><span>${t('Mobile phone', 'Celular')}</span><input data-c="phone" type="tel" autocomplete="tel" value="${esc(cu.phone)}" placeholder="(803) 555-0123"></label>
        <label class="field"><span>${t('Email (for your confirmation and photos)', 'Correo (para tu confirmación y fotos)')}</span><input data-c="email" type="email" autocomplete="email" value="${esc(cu.email)}"></label>
        <p class="mut" style="font-size:14px">${t('Your cleaner sees your first name only. Your phone and email stay with Brilla.', 'Tu limpiadora solo ve tu primer nombre. Tu teléfono y correo se quedan con Brilla.')}</p>`;
    }
    if (s === 'review') {
      h += `<h2>${t('Review your request', 'Revisa tu solicitud')}</h2><div class="card">
        <dl class="kv"><dt>${t('Clean', 'Limpieza')}</dt><dd>${B.typeName(bk)} · ${B.size(q)}</dd><dt>${t('Type', 'Tipo')}</dt><dd>${B.cleanName(q.clean)} · ${B.freqName(q.freq)}</dd>
        <dt>${t('When', 'Cuándo')}</dt><dd>${B.day(slotStart(bk.date, bk.slot))}, ${B.slot(bk.slot)}</dd><dt>${t('Where', 'Dónde')}</dt><dd>${esc(bk.address)}${bk.unit ? ', ' + esc(bk.unit) : ''}, ${esc(bk.zip)}</dd>
        <dt>${t('Shown', 'Video')}</dt><dd>${bk.video ? '🎥 ' + t('Video', 'Video') : '📷 ' + bk.photos.length + ' ' + t('photos', 'fotos')}</dd></dl>
        <table class="lines" style="margin-top:14px">${q.lines.map(l => `<tr><td>${B.lineName(l)}</td><td>${l.amt < 0 ? '−' + money(-l.amt) : money(l.amt)}</td></tr>`).join('')}<tr class="tot"><td>${t('Total', 'Total')}</td><td>${money(q.total)}</td></tr></table></div>
        <div class="alert info" style="margin-top:14px">💳 ${t('Your card is only charged after the clean. Free to cancel up to ' + PUB.cfg.cancel_free_hours + ' hours before. We check your video first; if the size looks different we\'ll ask you to OK any price change.', 'Tu tarjeta solo se cobra después de la limpieza. Cancela gratis hasta ' + PUB.cfg.cancel_free_hours + ' horas antes. Primero revisamos tu video; si el tamaño se ve distinto, te pediremos aprobar cualquier cambio de precio.')}</div>
        <p class="mut" style="font-size:13px">${t('Preview: no card is needed and no one is charged.', 'Vista previa: no se necesita tarjeta y no se cobra nada.')}</p><p class="err" id="sendErr" hidden></p>`;
    }
    const last = bk.step === STEPS.length - 1;
    app.innerHTML = `<div class="bk">${bk.step ? `<button class="btn ghost sm" data-back style="margin-left:-12px">← ${t('Back', 'Atrás')}</button>` : ''}${h}</div>
      <div class="bar"><div class="in"><div class="tot"><small class="mut">${B.typeName(bk)} · ${B.size(q)}</small><b>${money(q.total)}</b>${q.discount ? `<small class="mut">${B.freqName(q.freq)} · ${t('per visit', 'por visita')}</small>` : ''}</div>
      <button class="btn ${last ? 'gold' : 'pri'}" data-next style="min-width:150px" ${canNext() ? '' : 'disabled'}>${last ? t('Send request', 'Enviar solicitud') : t('Continue', 'Continuar')}</button></div></div>`;
    save();
  }
  const zipOk = z => /^29(0|1|2)\d\d$/.test(z) && (!PUB.zips.length || PUB.zips.some(x => x[0] === z) || /^29(0[1-7]\d|1[0-7]\d|2[0-2]\d)$/.test(z));
  function canNext() {
    const s = STEPS[bk.step], cu = bk.customer;
    if (s === 'when') return !!(bk.date && bk.slot && slotStart(bk.date, bk.slot) >= earliest());
    if (s === 'show') return !!((bk.video && bk.video.parts) || bk._up || bk.photos.filter(p => p.id).length >= 3);
    if (s === 'where') return bk.address.trim().length >= 5 && zipOk(bk.zip) && cu.name.trim().length >= 2 && cu.phone.replace(/\D/g, '').length >= 10 && (!cu.email || /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(cu.email));
    return true;
  }
  const refreshBar = () => { const n = $('[data-next]'); if (n) n.disabled = !canNext(); };
  async function takeVideo(file) {
    const info = await B.videoInfo(file);
    if (info && info.dur > 95) return B.toast(t('Please keep it under 90 seconds.', 'Que dure menos de 90 segundos.'));
    let blob = file;
    bk._up = {label: t('Preparing your video…', 'Preparando tu video…'), p: 0}; drawStep();
    if (file.size > 16e6) { const c = await B.compress(file, p => { bk._up.p = p * 0.6; paintProg(); }); if (c && c.size > 1000) blob = c; }
    if (blob.size > 27e6) { bk._up = null; drawStep(); return B.toast(t('That video is too large. Try a shorter one.', 'El video es muy grande. Prueba uno más corto.')); }
    bk._up.label = t('Sending your video…', 'Enviando tu video…');
    try { const ids = await B.upload(blob, p => { bk._up.p = 0.6 + p * 0.4; paintProg(); });
      bk.video = {parts: ids, mime: blob.type || 'video/mp4', size: blob.size, dur: info ? Math.round(info.dur) : 0}; bk._vidUrl = URL.createObjectURL(blob); }
    catch (e) { B.toast(t('The video didn\'t upload. Check your connection and try again.', 'El video no se subió. Revisa tu conexión e inténtalo de nuevo.')); }
    bk._up = null; if (STEPS[bk.step] === 'show') drawStep(); else { save(); refreshBar(); }
  }
  function paintProg() { const i = $('#vidBox .prog i'); if (i) i.style.width = Math.round(bk._up.p * 100) + '%'; const l = $('#vidBox p b'); if (l) l.textContent = bk._up.label; }
  async function send() {
    const btn = $('[data-next]'); btn.disabled = true; btn.innerHTML = '<span class="spin" style="border-top-color:#2A1C00"></span>';
    while (bk._up) await B.sleep(400);
    const req = {type: bk.type, beds: bk.beds, baths: bk.baths, clean: bk.clean, extras: bk.extras, freq: bk.freq, date: bk.date, slot: bk.slot, notes: bk.notes, access: bk.access,
      address: bk.address, unit: bk.unit, zip: bk.zip, customer: bk.customer, lang: B.lang, video: bk.video, photos: bk.photos.map(p => p.id).filter(Boolean)};
    const r = await api({a: 'create', req}, {timeout: 45000, tries: 1});
    if (!r.ok) { const e = $('#sendErr'); e.hidden = false; e.textContent = ({time: t('That time is no longer available. Pick another.', 'Esa hora ya no está disponible.'), area: t('We don\'t serve that ZIP yet.', 'Aún no servimos ese código postal.'), video: t('Please add a video or 3 photos.', 'Agrega un video o 3 fotos.'), offline: t('No connection. Try again.', 'Sin conexión. Inténtalo de nuevo.')})[r.error] || t('Something went wrong: ', 'Algo salió mal: ') + r.error;
      btn.disabled = false; btn.textContent = t('Send request', 'Enviar solicitud'); return; }
    B.put('br-me', bk.customer); remember(r.tk, r.id); localStorage.removeItem('br-draft'); bk = null;
    location.hash = '#/job/' + r.tk + '/new';
  }
  app.addEventListener('click', async e => {
    if (!bk || !location.hash.startsWith('#/book')) return;
    const o = e.target.closest('.opt[data-k]');
    if (o) { bk[o.dataset.k] = o.dataset.v; if (o.dataset.k === 'type' && o.dataset.v === 'bath') bk.beds = 0; if (o.dataset.k === 'type' && o.dataset.v !== 'bath' && !bk.beds) bk.beds = o.dataset.v === 'house' ? 2 : 1;
      if (o.dataset.k === 'date') { bk.slot = ''; } drawStep(); return; }
    const st = e.target.closest('[data-st]'); if (st) { bk[st.dataset.st] += +st.dataset.d; drawStep(); return; }
    const x = e.target.closest('[data-x]'); if (x) { bk.extras[x.dataset.x] = bk.extras[x.dataset.x] ? 0 : 1; drawStep(); return; }
    const xs = e.target.closest('[data-xs]'); if (xs) { bk.extras[xs.dataset.xs] = Math.max(0, (bk.extras[xs.dataset.xs] || 0) + +xs.dataset.d); drawStep(); return; }
    if (e.target.closest('[data-vidx]')) { bk.video = null; bk._vidUrl = null; drawStep(); return; }
    const rp = e.target.closest('[data-rmph]'); if (rp) { bk.photos.splice(+rp.dataset.rmph, 1); drawStep(); return; }
    if (e.target.closest('[data-back]')) { bk.step--; drawStep(); scrollTo(0, 0); return; }
    if (e.target.closest('[data-next]')) { if (!canNext()) return; if (bk.step === STEPS.length - 1) return send(); bk.step++; drawStep(); scrollTo(0, 0); }
  });
  app.addEventListener('input', e => {
    if (!bk) return; const f = e.target.dataset.f, c = e.target.dataset.c;
    if (f) bk[f] = f === 'zip' ? e.target.value.replace(/\D/g, '').slice(0, 5) : e.target.value;
    if (c) bk.customer[c] = e.target.value;
    if (f === 'zip') { const z = $('#zipErr'); if (z) z.hidden = !(bk.zip.length === 5 && !zipOk(bk.zip)); }
    save(); refreshBar();
  });
  app.addEventListener('change', async e => {
    if (e.target.matches('[data-vid]') && e.target.files[0]) takeVideo(e.target.files[0]);
    if (e.target.matches('[data-ph]') && bk) {
      for (const f of Array.from(e.target.files).slice(0, 8 - bk.photos.length)) {
        const p = {url: URL.createObjectURL(f), id: null}; bk.photos.push(p); drawStep();
        try { p.id = await B.uploadPhoto(f); } catch (err) { bk.photos.splice(bk.photos.indexOf(p), 1); B.toast(t('A photo didn\'t upload.', 'Una foto no se subió.')); }
        drawStep();
      }
    }
  });

  // ================= JOB PAGE =================
  let J = null, jv = '', jtk = '', poller = null, chatSeen = 0;
  const STAT = () => ({
    review: [t('We\'re checking your video', 'Estamos revisando tu video'), t('Usually within 15 minutes between 8 am and 8 pm. We\'ll confirm the price and find your cleaner.', 'Normalmente en 15 minutos (8 am – 8 pm). Confirmamos el precio y buscamos tu limpiadora.')],
    price_change: [t('Please confirm the new price', 'Confirma el nuevo precio'), ''],
    dispatch: [t('Finding your cleaner', 'Buscando tu limpiadora'), t('We\'ve asked the best-rated cleaners near you. Most jobs are taken within minutes.', 'Le preguntamos a las mejor calificadas cerca de ti. La mayoría se toman en minutos.')],
    assigned: [t('Your cleaner is booked', 'Tu limpiadora está asignada'), ''], on_way: [t('On the way', 'En camino'), ''], arrived: [t('Your cleaner has arrived', 'Tu limpiadora llegó'), t('Taking a few "before" photos, then starting.', 'Tomando fotos de "antes" y luego empieza.')],
    in_progress: [t('Cleaning in progress ✨', 'Limpieza en curso ✨'), ''], done: [t('Your home is clean ✨', 'Tu casa está limpia ✨'), ''], issue: [t('We\'re on it', 'Estamos en ello'), t('Thanks for telling us. Brilla will contact you shortly about a free re-clean or refund.', 'Gracias por avisarnos. Brilla te contactará pronto para una re-limpieza gratis o reembolso.')],
    complete: [t('All done. Thank you!', '¡Listo, gracias!'), ''], cancelled: [t('Cancelled', 'Cancelada'), '']
  });
  function jobPage(tk, fresh) {
    if (jtk !== tk) { J = null; jv = ''; chatSeen = 0; }
    jtk = tk; if (poller) poller.stop();
    if (J) drawJob(fresh); else app.innerHTML = '<div class="jb"><div class="card center" style="padding:40px"><span class="spin"></span></div></div>';
    poller = B.poll(async () => { if (location.hash.indexOf(tk) < 0) return;
      const r = await api({a: 'job', tk, v: jv}); if (!r.ok) { if (r.error === 'not found') app.innerHTML = `<div class="jb"><div class="card"><h2>${t('Booking not found', 'Cita no encontrada')}</h2><a class="btn pri" href="#/">${t('Home', 'Inicio')}</a></div></div>`; return; }
      if (r.same) return; jv = r.v; J = r.job; J._cfg = r.cfg; remember(tk, J.id); drawJob(fresh); fresh = false; }, 6000);
  }
  const auth = () => ({tk: jtk});
  function drawJob(fresh) {
    const j = J, q = j.quote, st = STAT()[j.status] || ['', ''], c = j.cleaner, now = Date.now();
    const keepChat = $('#chatIn') ? $('#chatIn').value : '', focus = document.activeElement && document.activeElement.id;
    let sub = st[1], extra = '';
    if (j.status === 'assigned') sub = t(c.name + ' will clean on ' + B.day(j.start) + ' at ' + B.time(j.start) + '.', c.name + ' limpiará el ' + B.day(j.start) + ' a las ' + B.time(j.start) + '.');
    if (j.status === 'on_way') sub = t(c.name + ' is on the way', c.name + ' va en camino') + (j.track ? ' · ' + t('about ', 'a unos ') + B.mi(j.track.km) + t(' away', '') : '') + '.';
    if (j.status === 'in_progress') sub = t('Started at ', 'Empezó a las ') + B.time(j.t.started) + ' · ' + t('about ', 'aprox. ') + B.hrs(q.minutes) + '.';
    if (j.status === 'done') { const h = Math.max(1, Math.round(j.done_left / 3600000)); sub = t('Take a look at the photos. Anything not right? You have ' + h + ' hours to tell us for a free re-clean.', 'Mira las fotos. ¿Algo no quedó bien? Tienes ' + h + ' horas para avisarnos y regresamos gratis.'); }
    if (j.status === 'complete') sub = j.review ? t('Thanks for your review!', '¡Gracias por tu reseña!') : t('How did ' + (c ? c.name : 'we') + ' do?', '¿Cómo lo hizo ' + (c ? c.name : 'el equipo') + '?');
    if (j.status === 'cancelled') sub = (j.cancel.fee ? t('A ' + money(j.cancel.fee) + ' late-cancel fee applies.', 'Aplica un cargo de ' + money(j.cancel.fee) + ' por cancelación tardía.') : t('Nothing was charged.', 'No se cobró nada.'));
    if (j.status === 'price_change' || (j.adjust && j.adjust.state === 'pending')) extra = `<div class="alert" style="margin-top:14px;background:#fff;color:var(--ink)"><b>${t('New price', 'Nuevo precio')}: <s class="mut">${money(j.adjust.from)}</s> → ${money(j.adjust.to)}</b><p style="margin:6px 0 12px">${esc(j.adjust.reason)}</p><div class="row"><button class="btn grow" data-price="0">${t('Decline', 'Rechazar')}</button><button class="btn pri grow" data-price="1">${t('Approve', 'Aprobar')} ${money(j.adjust.to)}</button></div></div>`;
    const steps = [['requested', t('Request sent', 'Solicitud enviada')], ['approved', t('Video checked', 'Video revisado')], ['assigned', t('Cleaner booked', 'Limpiadora asignada')], ['on the way', t('On the way', 'En camino')], ['started', t('Cleaning', 'Limpiando')], ['finished', t('Done · photos', 'Terminado · fotos')]];
    const did = k => j.timeline.find(x => x.what === k || (k === 'approved' && x.what === 'price change') || (k === 'started' && x.what === 'arrived'));
    let firstOpen = steps.findIndex(s => !did(s[0])); if (['cancelled'].includes(j.status)) firstOpen = -1;
    const tl = `<ol class="tl">${steps.map((s, i) => { const d = did(s[0]); return `<li class="${d ? 'on' : i === firstOpen ? 'now' : ''}"><i></i><b>${s[1]}</b>${d ? ` <small class="mut">${B.when(d.at)}</small>` : ''}</li>`; }).join('')}</ol>`;
    const canCancel = ['review', 'price_change', 'dispatch', 'assigned', 'on_way'].includes(j.status);
    const chatOpen = !['cancelled'].includes(j.status);
    const pics = (arr, lab) => arr && arr.length ? `<div><h4>${lab}</h4><div class="thumbs ph">${arr.map(id => `<img data-mid="${id}" alt="${lab}" loading="lazy">`).join('')}</div></div>` : '';
    app.innerHTML = `<div class="jb">
      ${fresh ? `<div class="alert ok"><b>✓ ${t('Request sent!', '¡Solicitud enviada!')}</b> ${t('Save this page: it\'s your live booking. ' + (j.customer.email ? 'We also emailed you the link.' : ''), 'Guarda esta página: es tu cita en vivo.')}</div>` : ''}
      <div class="card hero2"><div class="row sp"><small class="mut">${esc(j.id)} · ${B.typeName(j.req)} · ${B.size(j.req)}</small>${j.repeat_of ? `<span class="chip gold">${t('Repeat visit', 'Visita repetida')}</span>` : ''}${j.reclean_of ? `<span class="chip gold">${t('Free re-clean', 'Re-limpieza gratis')}</span>` : ''}</div>
        <h2 style="margin-top:8px">${st[0]}</h2><p class="mut" style="margin:0">${esc(sub)}</p>${extra}
        ${c && !['cancelled'].includes(j.status) ? `<div class="row" style="margin-top:16px;background:rgba(255,255,255,.1);padding:12px;border-radius:14px"><div class="av">${esc(c.init)}</div><div class="grow"><b>${esc(c.name)}</b><small class="mut" style="display:block">${c.rating ? '★ ' + c.rating + ' · ' : ''}${c.jobs} ${t('cleans with Brilla', 'limpiezas con Brilla')}${c.lang === 'es' ? ' · ' + t('speaks Spanish (we translate)', 'habla español') : ''}</small></div>${chatOpen ? `<a class="btn sm" href="#chat" style="background:#fff">${t('Message', 'Mensaje')}</a>` : ''}</div>` : ''}
        ${j.status === 'done' ? `<div class="row" style="margin-top:16px;flex-wrap:wrap"><button class="btn gold grow" data-good>${t('Looks great', 'Quedó muy bien')} ✓</button><button class="btn grow" data-issue style="background:transparent;color:#fff;border-color:rgba(255,255,255,.5)">${t('Report a problem', 'Reportar un problema')}</button></div>` : ''}
        ${j.status === 'complete' && !j.review ? `<button class="btn gold" data-good style="margin-top:14px">${t('Leave a review', 'Dejar reseña')} ★</button>` : ''}
        ${j.next_tk ? `<a class="btn sm" style="margin-top:14px;background:#fff" href="#/job/${j.next_tk}">${t('Your next visit →', 'Tu próxima visita →')}</a>` : ''}${j.reclean_tk ? `<a class="btn sm" style="margin-top:14px;background:#fff" href="#/job/${j.reclean_tk}">${t('Your free re-clean →', 'Tu re-limpieza gratis →')}</a>` : ''}
      </div>
      ${(j.before || []).length || (j.after || []).length ? `<div class="card"><h3>${t('Photos', 'Fotos')}</h3><div class="ba">${pics(j.before, t('Before', 'Antes'))}${pics(j.after, t('After', 'Después'))}</div></div>` : ''}
      ${chatOpen ? `<div class="card" id="chat"><div class="row sp"><h3 style="margin:0">${c ? t('Chat with ' + c.name, 'Chat con ' + c.name) : t('Message Brilla', 'Escríbenos')}</h3><span class="chip gray">🌐 EN ⇄ ES</span></div>
        <div class="chat" id="chatList" aria-live="polite">${j.chat.length ? j.chat.map(msgHtml).join('') : `<p class="mut" style="font-size:14px">${c ? t('Say hi, share parking tips or anything about your home. ' + c.name + ' reads it in ' + (c.lang === 'es' ? 'Spanish' : 'English') + '.', 'Saluda o comparte detalles de tu casa.') : t('Questions? We usually answer within minutes.', '¿Preguntas? Respondemos en minutos.')}</p>`}</div>
        <div class="send"><label class="sr" for="chatIn">${t('Message', 'Mensaje')}</label><textarea id="chatIn" rows="1" placeholder="${t('Write a message…', 'Escribe un mensaje…')}">${esc(keepChat)}</textarea><button class="btn pri" data-send aria-label="${t('Send', 'Enviar')}">➤</button></div>
        <small class="mut" style="display:block;margin-top:8px">${t('Phone numbers and emails are hidden for everyone\'s safety. Keep everything in the app, Brilla can see this chat to help.', 'Los teléfonos y correos se ocultan por seguridad. Brilla puede ver este chat para ayudar.')}</small></div>` : ''}
      <div class="card"><h3>${t('Progress', 'Progreso')}</h3>${tl}</div>
      <div class="card"><h3>${t('Details', 'Detalles')}</h3><dl class="kv"><dt>${t('When', 'Cuándo')}</dt><dd>${B.day(j.start)}, ${B.time(j.start)}</dd><dt>${t('Where', 'Dónde')}</dt><dd>${esc(j.address)}${j.unit ? ', ' + esc(j.unit) : ''}</dd>
        <dt>${t('Clean', 'Limpieza')}</dt><dd>${B.cleanName(q.clean)} · ${B.freqName(q.freq)}</dd>${j.access ? `<dt>${t('Access', 'Acceso')}</dt><dd>${esc(j.access)}</dd>` : ''}</dl>
        <table class="lines" style="margin-top:12px">${q.lines.map(l => `<tr><td>${B.lineName(l)}</td><td>${l.amt < 0 ? '−' + money(-l.amt) : money(l.amt)}</td></tr>`).join('')}${q.adjusted ? `<tr><td>${t('Price change after video', 'Cambio de precio tras el video')}</td><td>${q.adjusted > 0 ? '+' : '−'}${money(Math.abs(q.adjusted))}</td></tr>` : ''}<tr class="tot"><td>${t('Total', 'Total')}</td><td>${money(q.total)}</td></tr></table>
        <p class="mut" style="font-size:14px;margin:10px 0 0">💳 ${({on_hold: t('Card on hold · charged after the clean', 'Tarjeta en espera · se cobra después de la limpieza'), charged: t('Charged after the clean', 'Cobrado después de la limpieza'), released: t('Not charged', 'Sin cargo'), fee: t('Late-cancel fee ', 'Cargo por cancelación ') + money(j.pay.fee || 0), free: t('Free', 'Gratis')})[j.pay.state] || ''}${j.pay.refund ? ' · ' + t('refund ', 'reembolso ') + money(j.pay.refund) : ''} <span class="chip gray">${t('Preview', 'Vista previa')}</span></p></div>
      <div class="row wrapx" style="gap:10px">${B.pushOn('job') ? '' : `<button class="btn" data-push>🔔 ${t('Get live updates', 'Recibir avisos')}</button>`}${canCancel ? `<button class="btn red" data-cancel>${j.repeat_of && ['dispatch', 'assigned'].includes(j.status) ? t('Skip this visit', 'Saltar esta visita') : t('Cancel', 'Cancelar')}</button>` : ''}<a class="btn ghost" href="#/book">${t('Book another', 'Reservar otra')}</a></div>
    </div>`;
    B.$$('img[data-mid]').forEach(async im => { try { im.src = await B.media(im.dataset.mid, auth()); } catch (e) {} });
    const cl = $('#chatList'); if (cl) { cl.scrollTop = cl.scrollHeight; }
    if (focus === 'chatIn') { const ci = $('#chatIn'); ci.focus(); ci.setSelectionRange(ci.value.length, ci.value.length); }
    if (j.chat.length > chatSeen && chatSeen && j.chat[j.chat.length - 1].from !== 'customer') B.toast(t('New message', 'Mensaje nuevo'));
    chatSeen = j.chat.length;
  }
  function msgHtml(m) {
    const me = m.from === 'customer', mine = m.lang === B.lang || !m.lang, shown = me ? m.text : (m.tr && m.tr[B.lang]) || m.text, orig = !me && m.tr && m.tr[B.lang] && m.text !== shown;
    const who = m.from === 'brilla' ? 'Brilla' : m.from === 'cleaner' ? (J.cleaner ? J.cleaner.name : '') : '';
    return `<div class="msg ${me ? 'me' : m.from === 'brilla' ? 'br' : ''}">${who ? `<span class="who">${esc(who)}</span>` : ''}${esc(shown)}${orig ? `<span class="orig">${t('Original', 'Original')} (${m.lang === 'es' ? 'español' : 'English'}): ${esc(m.text)}</span>` : ''}<time>${B.time(m.at)}</time></div>`;
  }
  async function sendChat() { const i = $('#chatIn'), txt = i.value.trim(); if (!txt) return; i.value = ''; i.disabled = true;
    const r = await api({a: 'c_msg', tk: jtk, text: txt, lang: B.lang}); i.disabled = false; i.focus();
    if (!r.ok) { i.value = txt; return B.toast(r.error === 'slow down' ? t('Too many messages, wait a minute.', 'Demasiados mensajes, espera un minuto.') : t('Not sent. Try again.', 'No se envió. Intenta de nuevo.')); }
    jv = ''; poller.now(); }
  function reviewSheet() {
    let stars = 5; const tags = [t('On time', 'Puntual'), t('Thorough', 'Detallista'), t('Friendly', 'Amable'), t('Great communication', 'Buena comunicación'), t('Smells amazing', 'Huele increíble')], on = new Set();
    const s = B.sheet(`<h3>${t('How was your clean?', '¿Cómo estuvo tu limpieza?')}</h3><div class="stars" role="radiogroup" aria-label="${t('Stars', 'Estrellas')}">${[1, 2, 3, 4, 5].map(n => `<button role="radio" aria-checked="${n === 5}" class="${n <= 5 ? 'on' : ''}" data-s="${n}" aria-label="${n}">★</button>`).join('')}</div>
      <div class="row wrapx" style="gap:6px;margin:14px 0">${tags.map(x => `<button class="chip gray" data-tag="${esc(x)}" style="border:0;cursor:pointer;min-height:34px">${esc(x)}</button>`).join('')}</div>
      <label class="field"><span>${t('Anything to add? (shown on our site with your first name)', '¿Algo más? (se muestra con tu primer nombre)')}</span><textarea id="rvText" maxlength="600"></textarea></label><button class="btn pri full" data-rv>${t('Send review', 'Enviar reseña')}</button>`);
    s.addEventListener('click', async e => { const b = e.target.closest('[data-s]'); if (b) { stars = +b.dataset.s; B.$$('[data-s]', s).forEach(x => { x.classList.toggle('on', +x.dataset.s <= stars); x.setAttribute('aria-checked', +x.dataset.s === stars); }); }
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
    const p = e.target.closest('[data-price]'); if (p) { const r = await api({a: 'c_price', tk: jtk, yes: p.dataset.price === '1'}); if (!r.ok) B.toast(r.error); jv = ''; return poller.now(); }
    if (e.target.closest('[data-good]')) return reviewSheet();
    if (e.target.closest('[data-issue]')) return issueSheet();
    const im = e.target.closest('img[data-mid]'); if (im && im.src) { B.sheet(`<img src="${im.src}" alt="" style="width:100%;border-radius:12px;margin-top:30px">`); return; }
    if (e.target.closest('[data-push]')) { const r = await B.push('job', {tk: jtk}); if (r.ok) { B.toast(t('Updates are on 🔔', 'Avisos activados 🔔')); drawJob(); }
      else B.sheet(r.error === 'ios' ? `<h3>${t('Get updates on iPhone', 'Avisos en iPhone')}</h3><p>${t('Tap the Share button, then "Add to Home Screen". Open Brilla from your Home Screen and tap "Get live updates" again.', 'Toca Compartir y luego "Agregar a inicio". Abre Brilla desde tu pantalla de inicio y vuelve a tocar "Recibir avisos".')}</p>` : `<h3>${t('Notifications are off', 'Avisos desactivados')}</h3><p>${t('Allow notifications for this site in your browser settings. You\'ll also get emails.', 'Permite notificaciones para este sitio en la configuración del navegador.')}</p>`); }
    if (e.target.closest('[data-cancel]')) {
      const skip = J.repeat_of && ['dispatch', 'assigned'].includes(J.status);
      if (!await B.confirm(skip ? t('Skip this visit?', '¿Saltar esta visita?') : t('Cancel this cleaning?', '¿Cancelar esta limpieza?'), skip ? t('Your plan continues with the visit after this one.', 'Tu plan sigue con la siguiente visita.') : t('You can book again anytime.', 'Puedes reservar de nuevo cuando quieras.'), skip ? t('Skip visit', 'Saltar') : t('Cancel cleaning', 'Cancelar limpieza'), t('Keep it', 'Mantener'), true)) return;
      let r = await api({a: skip ? 'c_skip' : 'c_cancel', tk: jtk, confirm_fee: 0});
      if (!r.ok && r.error === 'fee') {
        if (!await B.confirm(t('Cancel with a ' + money(r.fee) + ' fee?', '¿Cancelar con cargo de ' + money(r.fee) + '?'), t('Your cleaning starts in less than ' + J._cfg.cancel_free_hours + ' hours, so ' + money(r.fee) + ' goes to your cleaner for the trip.', 'Faltan menos de ' + J._cfg.cancel_free_hours + ' horas, así que ' + money(r.fee) + ' es para tu limpiadora.'), t('Cancel and pay ', 'Cancelar y pagar ') + money(r.fee), t('Keep booking', 'Mantener'), true)) return;
        r = await api({a: 'c_cancel', tk: jtk, confirm_fee: r.fee});
      }
      if (!r.ok) return B.toast(r.error === 'too late to cancel' ? t('It\'s too late to cancel: your cleaner has started.', 'Ya es tarde para cancelar.') : r.error);
      B.toast(skip ? t('Visit skipped', 'Visita saltada') : r.fee ? t('Cancelled', 'Cancelada') : t('Cancelled · nothing charged', 'Cancelada · sin cargo'));
      jv = ''; poller.now();
    }
  });
  app.addEventListener('keydown', e => { if (e.target.id === 'chatIn' && e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendChat(); } });

  // ================= MY BOOKINGS =================
  async function minePage() {
    const m = mine();
    app.innerHTML = `<div class="jb"><h2>${t('My bookings', 'Mis citas')}</h2><div id="ml">${m.length ? '<span class="spin"></span>' : `<div class="card"><p>${t('No bookings on this device yet.', 'Aún no hay citas en este dispositivo.')}</p><a class="btn pri" href="#/book">${t('Get my price', 'Ver mi precio')}</a></div>`}</div></div>`;
    if (!m.length) return;
    const rows = await Promise.all(m.map(x => api({a: 'job', tk: x.tk}).then(r => r.ok ? r.job : null)));
    $('#ml').innerHTML = rows.map((j, i) => j ? `<a class="card row" style="text-decoration:none;color:inherit;margin-bottom:10px" href="#/job/${m[i].tk}"><div class="grow"><b>${B.typeName(j.req)} · ${B.size(j.req)}</b><small class="mut" style="display:block">${j.id} · ${B.when(j.start)}</small></div><span class="chip ${j.status === 'cancelled' ? 'gray' : j.status === 'complete' ? 'ok' : ''}">${STAT()[j.status] ? STAT()[j.status][0] : j.status}</span></a>` : '').join('');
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
  B.cfg().then(p => { PUB = Object.assign(PUB, p); if (!location.hash || location.hash === '#/' ) home(); });
  B.sw();
})();
