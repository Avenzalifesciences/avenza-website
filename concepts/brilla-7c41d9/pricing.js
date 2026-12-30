// Copied from relay/Brilla.gs by build.py: the same price rules the relay uses.
var BR_DEFAULTS = {
  bath_first: 45, bath_add: 30, bed: 22,
  house: {'0-1': 100, '1-1': 115, '1-2': 135, '2-1': 130, '2-2': 145, '2-3': 165, '3-1': 150, '3-2': 165, '3-3': 185, '3-4': 205,
    '4-2': 190, '4-3': 210, '4-4': 230, '5-2': 215, '5-3': 235, '5-4': 255},
  house_bed_add: 25, house_bath_add: 30,
  mult: {standard: 1, deep: 1.5, move: 1.8},
  extras: {oven: 30, fridge: 30, cabinets: 35, baseboards: 25, laundry: 15, windows: 5, pets: 15},
  per_unit: {laundry: 'load', windows: 'window'},
  freq: {once: 0, monthly: 0.05, biweekly: 0.10, weekly: 0.15},
  min_job: 60, cleaner_share: 0.68,
  cancel_free_hours: 12, late_cancel_fee: 25,
  offer_minutes: 10, problem_hours: 24,
  min: {bath: 35, bed: 20, rooms: 60, oven: 30, fridge: 25, cabinets: 30, baseboards: 25, laundry: 15, windows: 5, pets: 10},
  slots: ['08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00'],
  days_ahead: 45
};
function brQuote(r, cfg) {
  cfg = cfg || BR_DEFAULTS;
  var beds = Math.max(0, Math.min(8, Math.round(Number(r.beds) || 0))), baths = Math.max(1, Math.min(6, Math.round(Number(r.baths) || 1)));
  var type = {bath: 1, bathbed: 1, house: 1}[r.type] ? r.type : 'house', clean = cfg.mult[r.clean] ? r.clean : 'standard';
  var lines = [], base = 0, min = 0;
  if (type === 'bath') { base = cfg.bath_first + cfg.bath_add * (baths - 1); min = cfg.min.bath * baths; beds = 0;
    lines.push({k: 'bath', n: baths, amt: base}); }
  else if (type === 'bathbed') { var b1 = cfg.bath_first + cfg.bath_add * (baths - 1), b2 = cfg.bed * beds; base = b1 + b2; min = cfg.min.bath * baths + cfg.min.bed * beds;
    lines.push({k: 'bath', n: baths, amt: b1}); if (beds) lines.push({k: 'bed', n: beds, amt: b2}); }
  else { var bb = Math.min(beds, 5), ba = Math.max(1, Math.min(baths, 4)), key = bb + '-' + ba;
    while (cfg.house[key] == null && ba > 1) key = bb + '-' + (--ba);
    while (cfg.house[key] == null && bb > 0) key = (--bb) + '-' + ba;
    base = (cfg.house[key] || cfg.house['1-1']) + cfg.house_bed_add * (beds - bb) + cfg.house_bath_add * (baths - ba);
    min = cfg.min.bath * baths + cfg.min.bed * beds + cfg.min.rooms;
    lines.push({k: 'house', beds: beds, baths: baths, amt: base}); }
  var m = cfg.mult[clean]; if (m !== 1) { var up = Math.round(base * (m - 1)); lines.push({k: 'clean_' + clean, amt: up}); base += up; }
  min = Math.round(min * m);
  var ex = r.extras || {}, extra = 0;
  Object.keys(cfg.extras).forEach(function (k) {
    var q = Math.max(0, Math.min(k === 'windows' ? 40 : k === 'laundry' ? 5 : 1, Math.round(Number(ex[k]) || 0)));
    if (!q) return; var a = cfg.extras[k] * q; extra += a; min += (cfg.min[k] || 0) * q; lines.push({k: 'x_' + k, n: q, amt: a});
  });
  var sub = base + extra, f = cfg.freq[r.freq] != null ? r.freq : 'once', disc = Math.round(sub * cfg.freq[f]);
  if (disc) lines.push({k: 'freq_' + f, amt: -disc});
  var total = Math.max(cfg.min_job, sub - disc);
  if (total > sub - disc) lines.push({k: 'min_job', amt: total - (sub - disc)});
  return {type: type, beds: beds, baths: baths, clean: clean, freq: f, lines: lines, subtotal: sub, discount: disc, total: total,
    cleaner_pay: Math.round(total * cfg.cleaner_share), minutes: Math.max(60, Math.round(min / 15) * 15)};
}
