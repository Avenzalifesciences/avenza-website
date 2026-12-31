// Copied from relay/Brilla.gs by build.py: the same price rules the relay uses.
var BR_DEFAULTS = {
  rate: 45, cleaner_rate: 25, min_hours: 2, max_hours: 8,
  // suggested hours for a complete home, by bedrooms-bathrooms (one cleaner, standard clean, home kept up)
  hours: {'0-1': 2, '1-1': 2, '1-2': 2.5, '2-1': 2.5, '2-2': 3, '2-3': 3.5, '3-1': 3.5, '3-2': 4, '3-3': 4.5, '3-4': 5,
    '4-2': 4.5, '4-3': 5, '4-4': 5.5, '5-2': 5.5, '5-3': 6, '5-4': 6.5},
  more_bed_h: 0.5, more_bath_h: 0.5, bath_h: 0.75, bed_h: 0.5, rooms_h: 0.5,
  mult: {standard: 1, deep: 1.5, move: 1.75},
  extra_h: 1, pets_h: 0.5, first_h: 0.5,
  addons: {oven: 0.5, fridge: 0.5, cabinets: 0.75, baseboards: 0.5, windows: 0.5, laundry: 0.5},
  freq: {once: 0, monthly: 0.05, biweekly: 0.10, weekly: 0.15},
  two_from: 4,                   // two cleaners can be booked from this many hours
  cancel_free_hours: 12, late_cancel_fee: 25, problem_hours: 24,
  notice_hours: 3, days_ahead: 30, buffer_min: 30, cash_day: 5, day_from: '08:00', day_to: '18:00', max_day_hours: 9, ext_wait_min: 15
};
function brHalf(h) { return Math.ceil(h * 2 - 1e-9) / 2; }
// Suggested cleaner-hours for a home, with the reasons (shown to the customer as "why this many hours").
function brEstimate(r, cfg) {
  cfg = cfg || BR_DEFAULTS;
  var beds = Math.max(0, Math.min(8, Math.round(Number(r.beds) || 0))), baths = Math.max(1, Math.min(6, Math.round(Number(r.baths) || 1)));
  var type = {bath: 1, bathbed: 1, house: 1}[r.type] ? r.type : 'house', clean = cfg.mult[r.clean] ? r.clean : 'standard', parts = [], h = 0;
  if (type === 'bath') { beds = 0; h = cfg.bath_h * baths + cfg.rooms_h; }
  else if (type === 'bathbed') h = cfg.bath_h * baths + cfg.bed_h * beds + cfg.rooms_h;
  else { var bb = Math.min(beds, 5), ba = Math.max(1, Math.min(baths, 4)), key = bb + '-' + ba;
    while (cfg.hours[key] == null && ba > 1) key = bb + '-' + (--ba);
    while (cfg.hours[key] == null && bb > 0) key = (--bb) + '-' + ba;
    h = (cfg.hours[key] || 2) + cfg.more_bed_h * (beds - bb) + cfg.more_bath_h * (baths - ba); }
  parts.push({k: type, h: h});
  var m = cfg.mult[clean]; if (m !== 1) { parts.push({k: 'clean_' + clean, h: h * (m - 1)}); h *= m; }
  if (r.cond === 'extra') { parts.push({k: 'cond', h: cfg.extra_h}); h += cfg.extra_h; }
  if (r.pets) { parts.push({k: 'pets', h: cfg.pets_h}); h += cfg.pets_h; }
  if (r.first) { parts.push({k: 'first', h: cfg.first_h}); h += cfg.first_h; }
  var add = {}, ad = r.addons || {};
  Object.keys(cfg.addons).forEach(function (k) { var n = Math.max(0, Math.min(k === 'laundry' ? 3 : 1, Math.round(Number(ad[k]) || 0)));
    if (n) { add[k] = n; parts.push({k: 'x_' + k, n: n, h: cfg.addons[k] * n}); h += cfg.addons[k] * n; } });
  return {type: type, beds: beds, baths: baths, clean: clean, addons: add, h: Math.max(cfg.min_hours, brHalf(h)), parts: parts};
}
// The booking: hours per cleaner (the customer's choice, suggested from the estimate), 1 or 2 cleaners, plan discount.
function brQuote(r, cfg) {
  cfg = cfg || BR_DEFAULTS;
  var e = brEstimate(r, cfg), crew = Number(r.crew) === 2 && e.h >= cfg.two_from ? 2 : 1;
  var rec = Math.max(cfg.min_hours, brHalf(e.h / crew)), hours = Number(r.hours) ? brHalf(Number(r.hours)) : rec;
  hours = Math.max(crew === 2 ? Math.max(2, cfg.min_hours / 2) : cfg.min_hours, Math.min(cfg.max_hours, hours));
  var f = cfg.freq[r.freq] != null ? r.freq : 'once', ch = hours * crew, sub = ch * cfg.rate, disc = Math.round(sub * cfg.freq[f]);
  var lines = [{k: 'hours', n: ch, rate: cfg.rate, amt: sub}]; if (disc) lines.push({k: 'freq_' + f, amt: -disc});
  return {type: e.type, beds: e.beds, baths: e.baths, clean: e.clean, addons: e.addons, cond: r.cond === 'extra' ? 'extra' : 'ok', pets: !!r.pets,
    freq: f, crew: crew, hours: hours, ch: ch, rec: rec, est: e.h, parts: e.parts, rate: cfg.rate, cleaner_rate: cfg.cleaner_rate,
    lines: lines, subtotal: sub, discount: disc, total: sub - disc, cleaner_pay: hours * cfg.cleaner_rate, minutes: hours * 60};
}
// After the clean: the customer pays the time worked (each cleaner rounded up to 30 min), at least the minimum and at most
// the booked + approved extra time; each cleaner is paid their clocked time rounded up to 15 min, with the same cap.
function brBill(q, worked, extH, cfg) {
  cfg = cfg || BR_DEFAULTS;
  var cap = q.hours + (extH || 0), ch = 0, pays = [];
  worked.forEach(function (m) { ch += Math.min(cap, Math.ceil((m || 0) / 30 - 1e-9) / 2);
    var ph = Math.min(cap, Math.ceil((m || 0) / 15 - 1e-9) / 4); pays.push({h: ph, amt: Math.round(ph * q.cleaner_rate * 100) / 100}); });
  ch = Math.min(cap * q.crew, Math.max(cfg.min_hours, ch));
  var sub = ch * q.rate, disc = Math.round(sub * (cfg.freq[q.freq] || 0));
  return {ch: ch, cap: cap * q.crew, subtotal: sub, discount: disc, total: sub - disc, saved: q.rate * cap * q.crew - Math.round(q.rate * cap * q.crew * (cfg.freq[q.freq] || 0)) - (sub - disc), pays: pays};
}
