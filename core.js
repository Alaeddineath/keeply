/* Keeply core: the things you bought, their receipts, return windows and warranties,
   repairs and claims, and the numbers behind the stats.
   No access to the page, so it can be tested in Node.
   Amounts are whole cents (or centimes) everywhere, so sums never drift. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.KeeplyCore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var DAY = 86400000;

  var CURRENCIES = ['DZD', 'EUR', 'USD', 'GBP', 'MAD', 'TND', 'EGP', 'SAR', 'AED', 'QAR', 'TRY', 'CAD', 'CHF'];
  var DECIMALS = { DZD: 0, EGP: 2, MAD: 2, TND: 3, SAR: 2, AED: 2, QAR: 2, TRY: 2, CAD: 2, CHF: 2, EUR: 2, USD: 2, GBP: 2 };
  var CATEGORIES = ['phone', 'computer', 'tv', 'appliance', 'kitchen', 'audio', 'camera', 'gaming', 'furniture', 'tools', 'clothes', 'watch', 'bike', 'baby', 'sport', 'other'];
  var WARRANTY_PICKS = [0, 6, 12, 24, 36, 60, -1]; // months; 0 none, -1 lifetime
  var RETURN_PICKS = [0, 7, 14, 15, 30];           // days
  var LOG_KINDS = ['repair', 'claim', 'note'];
  var ARCHIVE_WHY = ['sold', 'gave', 'threw', 'lost', 'replaced'];
  var LIFETIME = -1;

  /* ---------- Dates ---------- */

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function toDays(d) { var p = d.split('-'); return Math.round(Date.UTC(+p[0], +p[1] - 1, +p[2]) / DAY); }
  function fromDays(n) { var x = new Date(n * DAY); return x.getUTCFullYear() + '-' + pad(x.getUTCMonth() + 1) + '-' + pad(x.getUTCDate()); }
  function addDays(d, n) { return fromDays(toDays(d) + n); }
  function diffDays(a, b) { return toDays(b) - toDays(a); }
  function isISO(s) {
    if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
    return fromDays(toDays(s)) === s;
  }
  function localToday() { var x = new Date(); return x.getFullYear() + '-' + pad(x.getMonth() + 1) + '-' + pad(x.getDate()); }
  function monthOf(d) { return d.slice(0, 7); }
  function daysInMonth(y, m) { return new Date(Date.UTC(y, m, 0)).getUTCDate(); }
  function addMonths(d, n) {
    var p = d.split('-'), y = +p[0], m = +p[1] - 1 + n;
    y += Math.floor(m / 12); m = ((m % 12) + 12) % 12;
    return y + '-' + pad(m + 1) + '-' + pad(Math.min(+p[2], daysInMonth(y, m + 1)));
  }
  function shiftMonth(ym, n) { return addMonths(ym + '-01', n).slice(0, 7); }

  // Whole months and the days after them from a to b (b >= a), the way people say "1 year, 3 months left".
  function span(a, b) {
    if (b < a) return { months: 0, days: 0 };
    var months = 0;
    while (addMonths(a, months + 1) <= b) months++;
    return { months: months, days: diffDays(addMonths(a, months), b) };
  }

  /* ---------- Money ---------- */

  function decimals(cur) { return cur in DECIMALS ? DECIMALS[cur] : 2; }

  // Reads what people type: "1 500", "1,500.50", "1.500,50", "١٥٠٠٫٥", "2k". Returns cents, or NaN.
  function parseAmount(text) {
    if (typeof text === 'number') return isFinite(text) ? Math.round(text * 100) : NaN;
    var s = String(text == null ? '' : text).trim();
    s = s.replace(/[\u0660-\u0669]/g, function (c) { return String(c.charCodeAt(0) - 0x0660); })
      .replace(/[\u06F0-\u06F9]/g, function (c) { return String(c.charCodeAt(0) - 0x06F0); })
      .replace(/\u066B/g, '.').replace(/\u066C/g, ',');
    s = s.replace(/[\s\u00A0\u202F'’]/g, '').replace(/[^\d.,kKmM-]/g, '');
    if (!s) return NaN;
    var mult = 1;
    if (/[kK]$/.test(s)) { mult = 1000; s = s.slice(0, -1); }
    else if (/[mM]$/.test(s)) { mult = 1000000; s = s.slice(0, -1); }
    if (!/^-?[\d.,]+$/.test(s)) return NaN;
    var lastDot = s.lastIndexOf('.'), lastComma = s.lastIndexOf(',');
    var dec = -1;
    if (lastDot >= 0 && lastComma >= 0) dec = Math.max(lastDot, lastComma);
    else {
      var sep = lastDot >= 0 ? '.' : lastComma >= 0 ? ',' : '';
      if (sep) {
        var parts = s.split(sep);
        // One separator followed by exactly 3 digits is a thousands mark ("1,500"), otherwise a decimal point.
        if (parts.length === 2 && parts[1].length !== 3) dec = s.lastIndexOf(sep);
        else if (parts.length === 2 && parts[0].replace('-', '') === '0') dec = s.lastIndexOf(sep);
      }
    }
    if (dec >= 0 && s.split(s[dec]).length > 2) return NaN;
    var whole = dec >= 0 ? s.slice(0, dec) : s, frac = dec >= 0 ? s.slice(dec + 1) : '';
    whole = whole.replace(/[.,]/g, '');
    if (/[.,]/.test(frac)) return NaN;
    var n = parseFloat((whole || '0') + '.' + (frac || '0'));
    if (!isFinite(n)) return NaN;
    return Math.round(n * mult * 100);
  }

  function toInput(cents, cur) {
    var d = decimals(cur);
    var v = cents / 100;
    return d === 0 ? String(Math.round(v)) : v.toFixed(d).replace(/\.?0+$/, '');
  }

  function addTo(map, cur, cents) { if (cents) map[cur] = (map[cur] || 0) + cents; }

  /* ---------- Items ---------- */

  var seq = 0;
  function uid() { return Date.now().toString(36) + (seq++).toString(36) + Math.random().toString(36).slice(2, 6); }
  function byId(state, id) { for (var i = 0; i < state.items.length; i++) if (state.items[i].id === id) return state.items[i]; return null; }
  function clean(s, n) { return String(s == null ? '' : s).trim().replace(/\s+/g, ' ').slice(0, n); }
  function int(v) { var n = typeof v === 'number' ? v : parseInt(String(v == null ? '' : v).replace(/[\u0660-\u0669]/g, function (c) { return String(c.charCodeAt(0) - 0x0660); }), 10); return isFinite(n) ? Math.round(n) : NaN; }

  // Checks a new or edited item. Returns { errors: {field: key} } or { item }.
  function validate(data, today) {
    var errors = {};
    var name = clean(data.name, 80);
    if (!name) errors.name = 'needName';
    var date = data.date || today;
    if (!isISO(date)) errors.date = 'badDate';
    else if (today && date > today) errors.date = 'dateFuture';
    var price = 0;
    if (data.price !== undefined && data.price !== null && String(data.price).trim() !== '') {
      price = typeof data.price === 'number' ? data.price : parseAmount(data.price);
      if (!(price >= 0) || Math.round(price) !== price) errors.price = 'badPrice';
    }
    var months = int(data.warrantyMonths == null || data.warrantyMonths === '' ? 0 : data.warrantyMonths);
    if (!(months === LIFETIME || (months >= 0 && months <= 600))) errors.warrantyMonths = 'badMonths';
    var extra = int(data.extraMonths == null || data.extraMonths === '' ? 0 : data.extraMonths);
    if (!(extra >= 0 && extra <= 600)) errors.extraMonths = 'badMonths';
    else if (extra > 0 && months === LIFETIME) errors.extraMonths = 'extraLifetime';
    var ret = int(data.returnDays == null || data.returnDays === '' ? 0 : data.returnDays);
    if (!(ret >= 0 && ret <= 365)) errors.returnDays = 'badDays';
    if (Object.keys(errors).length) return { errors: errors };
    return {
      item: {
        name: name, brand: clean(data.brand, 60), model: clean(data.model, 60), serial: clean(data.serial, 80),
        store: clean(data.store, 60), room: clean(data.room, 40),
        category: CATEGORIES.indexOf(data.category) >= 0 ? data.category : (guessCategory(name) || 'other'),
        date: date, price: price, currency: CURRENCIES.indexOf(data.currency) >= 0 ? data.currency : 'DZD',
        warrantyMonths: months, extraMonths: extra, extraBy: extra > 0 ? clean(data.extraBy, 60) : '',
        returnDays: ret, notes: String(data.notes || '').slice(0, 800)
      }
    };
  }

  function addItem(state, data, today) {
    var r = validate(data, today);
    if (r.errors) return r;
    var item = Object.assign({ id: uid(), photos: [], log: [], archived: '', archivedWhy: '', at: Date.now() }, r.item);
    state.items.push(item);
    return { item: item };
  }

  function updateItem(state, id, data, today) {
    var item = byId(state, id);
    if (!item) return { errors: { name: 'noItem' } };
    var r = validate(data, today);
    if (r.errors) return r;
    var first = earliestLog(item);
    if (first && r.item.date > first) return { errors: { date: 'afterLog' } };
    Object.assign(item, r.item);
    return { item: item };
  }

  function removeItem(state, id) { state.items = state.items.filter(function (it) { return it.id !== id; }); }

  function earliestLog(item) {
    var d = '';
    (item.log || []).forEach(function (e) { if (!d || e.date < d) d = e.date; });
    return d;
  }

  /* ---------- Cover: return window and warranty ---------- */

  // Last day the shop takes it back, or '' when there is no return window.
  function returnEnd(item) { return item.returnDays > 0 ? addDays(item.date, item.returnDays) : ''; }
  // Last day of the maker's warranty, '' for none.
  function baseEnd(item) { return item.warrantyMonths > 0 ? addDays(addMonths(item.date, item.warrantyMonths), -1) : ''; }
  // Last covered day, extended warranty included. 'lifetime' or ''.
  function coverEnd(item) {
    if (item.warrantyMonths === LIFETIME) return 'lifetime';
    var m = Math.max(0, item.warrantyMonths) + (item.extraMonths || 0);
    return m > 0 ? addDays(addMonths(item.date, m), -1) : '';
  }

  function returnInfo(item, today) {
    var end = returnEnd(item);
    if (!end || item.archived) return { open: false, end: end, days: 0 };
    var days = diffDays(today, end);
    return { open: days >= 0, end: end, days: days };
  }

  // { key: covered | endingSoon | lifetime | expired | none, end, days, frac, extended }
  function coverage(item, today, soonDays) {
    var end = coverEnd(item);
    if (!end) return { key: 'none', end: '', days: 0, frac: 0, extended: false };
    if (end === 'lifetime') return { key: 'lifetime', end: '', days: Infinity, frac: 0, extended: false };
    var days = diffDays(today, end);
    var total = diffDays(item.date, end) + 1;
    var frac = Math.max(0, Math.min(1, (diffDays(item.date, today) + 1) / total));
    var b = baseEnd(item);
    var extended = (item.extraMonths || 0) > 0 && (!b || today > b) && days >= 0;
    var key = days < 0 ? 'expired' : days <= (soonDays == null ? 60 : soonDays) ? 'endingSoon' : 'covered';
    return { key: key, end: end, days: days, frac: frac, extended: extended };
  }

  // One word for the list: what needs you, if anything.
  // archived | returnSoon | returnOpen | endingSoon | covered | lifetime | expired | none
  function status(item, today, opts) {
    opts = opts || {};
    if (item.archived) return { key: 'archived', group: 'archived', rank: 9, date: item.archived };
    var r = returnInfo(item, today);
    var c = coverage(item, today, opts.soonDays);
    if (r.open && r.days <= (opts.returnSoon == null ? 3 : opts.returnSoon)) return { key: 'returnSoon', group: 'act', rank: 0, date: r.end, days: r.days, cover: c };
    if (c.key === 'endingSoon') return { key: 'endingSoon', group: 'act', rank: 1, date: c.end, days: c.days, cover: c, ret: r };
    if (r.open) return { key: 'returnOpen', group: 'return', rank: 2, date: r.end, days: r.days, cover: c };
    if (c.key === 'covered') return { key: 'covered', group: 'covered', rank: 3, date: c.end, days: c.days, cover: c };
    if (c.key === 'lifetime') return { key: 'lifetime', group: 'covered', rank: 4, date: '9999-12-31', cover: c };
    if (c.key === 'expired') return { key: 'expired', group: 'expired', rank: 5, date: c.end, days: c.days, cover: c };
    return { key: 'none', group: 'none', rank: 6, date: item.date, cover: c };
  }

  var GROUPS = ['act', 'return', 'covered', 'expired', 'none'];

  function sortItems(items, today, opts) {
    return items.map(function (it) { return { it: it, st: status(it, today, opts) }; }).sort(function (a, b) {
      if (a.st.rank !== b.st.rank) return a.st.rank - b.st.rank;
      // Expired and no-warranty: newest first. Everything else: what ends first comes first.
      var desc = a.st.rank >= 5;
      if (a.st.date !== b.st.date) return (a.st.date < b.st.date ? -1 : 1) * (desc ? -1 : 1);
      return a.it.name.localeCompare(b.it.name);
    });
  }

  function grouped(state, today, opts) {
    var out = {};
    GROUPS.forEach(function (g) { out[g] = []; });
    sortItems(state.items.filter(function (it) { return !it.archived; }), today, opts).forEach(function (x) { out[x.st.group].push(x); });
    return out;
  }

  function norm(s) { return String(s || '').toLocaleLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  function matches(item, q) {
    if (!q) return true;
    var hay = norm([item.name, item.brand, item.model, item.serial, item.store, item.room, item.notes].join(' '));
    return norm(q).split(/\s+/).filter(Boolean).every(function (w) { return hay.indexOf(w) >= 0; });
  }
  function filterItems(items, f) {
    f = f || {};
    return items.filter(function (it) {
      if (f.category && it.category !== f.category) return false;
      if (f.room && it.room !== f.room) return false;
      return matches(it, f.q);
    });
  }

  /* ---------- Repairs, claims and notes ---------- */

  function addLog(state, id, data, today) {
    var item = byId(state, id);
    if (!item) return { error: 'noItem' };
    var kind = LOG_KINDS.indexOf(data.kind) >= 0 ? data.kind : null;
    if (!kind) return { error: 'badKind' };
    var date = data.date || today;
    if (!isISO(date)) return { error: 'badDate' };
    if (date < item.date) return { error: 'beforeBought' };
    if (today && date > today) return { error: 'dateFuture' };
    var text = clean(data.text, 300);
    if (!text) return { error: 'needText' };
    var cost = 0;
    if (data.cost !== undefined && data.cost !== null && String(data.cost).trim() !== '') {
      cost = typeof data.cost === 'number' ? data.cost : parseAmount(data.cost);
      if (!(cost >= 0) || Math.round(cost) !== cost) return { error: 'badCost' };
    }
    var e = { id: uid(), kind: kind, date: date, text: text, cost: kind === 'note' ? 0 : cost, covered: kind !== 'note' && !!data.covered, by: clean(data.by, 60) };
    item.log.push(e);
    item.log.sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
    return { entry: e };
  }

  function removeLog(state, id, eid) {
    var item = byId(state, id);
    if (!item) return false;
    var n = item.log.length;
    item.log = item.log.filter(function (e) { return e.id !== eid; });
    return item.log.length < n;
  }

  // What the thing has really cost: the price plus repairs you paid for, and what the warranty saved you.
  function ownership(item, today) {
    var paidRepairs = 0, saved = 0, repairs = 0, claims = 0;
    (item.log || []).forEach(function (e) {
      if (e.kind === 'repair') repairs++;
      if (e.kind === 'claim') claims++;
      if (e.kind === 'note') return;
      if (e.covered) saved += e.cost; else paidRepairs += e.cost;
    });
    var end = item.archived || today;
    var months = Math.max(1, span(item.date, end).months + (span(item.date, end).days > 0 ? 1 : 0));
    var total = item.price + paidRepairs;
    return { paidRepairs: paidRepairs, saved: saved, total: total, months: months, perMonth: Math.round(total / months), repairs: repairs, claims: claims };
  }

  /* ---------- Keeping, letting go ---------- */

  function archive(state, id, date, why) {
    var item = byId(state, id);
    if (!item || item.archived) return { error: 'noItem' };
    if (!isISO(date)) return { error: 'badDate' };
    if (date < item.date) return { error: 'beforeBought' };
    item.archived = date;
    item.archivedWhy = ARCHIVE_WHY.indexOf(why) >= 0 ? why : 'gave';
    return { item: item };
  }
  function unarchive(state, id) {
    var item = byId(state, id);
    if (!item || !item.archived) return false;
    item.archived = ''; item.archivedWhy = '';
    return true;
  }

  /* ---------- Overview ---------- */

  function summary(state, today, opts) {
    var s = { count: 0, archived: 0, covered: 0, act: 0, returnOpen: 0, value: {}, coveredValue: {} };
    state.items.forEach(function (it) {
      if (it.archived) { s.archived++; return; }
      s.count++;
      var st = status(it, today, opts);
      if (st.group === 'act') s.act++;
      if (returnInfo(it, today).open) s.returnOpen++;
      var ck = st.cover ? st.cover.key : 'none';
      addTo(s.value, it.currency, it.price);
      if (ck === 'covered' || ck === 'endingSoon' || ck === 'lifetime') { s.covered++; addTo(s.coveredValue, it.currency, it.price); }
    });
    return s;
  }

  // What ends in the coming months: last return days, ends of the maker's warranty, ends of extended cover.
  function timeline(state, today, months) {
    var until = addMonths(today, months || 12);
    var out = [];
    state.items.forEach(function (it) {
      if (it.archived) return;
      var r = returnEnd(it), b = baseEnd(it), c = coverEnd(it);
      if (r && r >= today && r <= until) out.push({ date: r, kind: 'return', item: it });
      if ((it.extraMonths || 0) > 0) {
        if (b && b >= today && b <= until) out.push({ date: b, kind: 'baseEnds', item: it });
        if (c && c !== 'lifetime' && c >= today && c <= until) out.push({ date: c, kind: 'extraEnds', item: it });
      } else if (c && c !== 'lifetime' && c >= today && c <= until) out.push({ date: c, kind: 'warranty', item: it });
    });
    return out.sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : a.item.name.localeCompare(b.item.name); });
  }

  function stats(state, today) {
    var cats = {}, years = {}, saved = {}, spentRepairs = {}, repairs = 0, claims = 0, monthsSum = 0, monthsN = 0, lifetime = 0, none = 0;
    state.items.forEach(function (it) {
      var c = cats[it.category] || (cats[it.category] = { category: it.category, count: 0, value: {} });
      c.count++; addTo(c.value, it.currency, it.price);
      var y = it.date.slice(0, 4);
      years[y] = years[y] || {}; addTo(years[y], it.currency, it.price);
      var o = ownership(it, today);
      addTo(saved, it.currency, o.saved); addTo(spentRepairs, it.currency, o.paidRepairs);
      repairs += o.repairs; claims += o.claims;
      if (it.warrantyMonths === LIFETIME) lifetime++;
      else if (it.warrantyMonths + (it.extraMonths || 0) > 0) { monthsSum += it.warrantyMonths + (it.extraMonths || 0); monthsN++; }
      else none++;
    });
    var byCat = Object.keys(cats).map(function (k) { return cats[k]; }).sort(function (a, b) { return b.count - a.count || (a.category < b.category ? -1 : 1); });
    return {
      count: state.items.length, byCategory: byCat, byYear: years, saved: saved, spentRepairs: spentRepairs,
      repairs: repairs, claims: claims, avgMonths: monthsN ? Math.round(monthsSum / monthsN) : 0, lifetime: lifetime, none: none
    };
  }

  // How many covers end in each of the next n months, for the chart.
  function endingByMonth(state, today, n) {
    var out = [];
    for (var i = 0; i < n; i++) out.push({ month: shiftMonth(monthOf(today), i), count: 0 });
    timeline(state, today, n).forEach(function (e) {
      if (e.kind === 'return' || e.kind === 'baseEnds') return;
      var m = monthOf(e.date);
      for (var i = 0; i < out.length; i++) if (out[i].month === m) out[i].count++;
    });
    return out;
  }

  function knownValues(state, field) {
    var count = {};
    state.items.forEach(function (it) { if (it[field]) count[it[field]] = (count[it[field]] || 0) + 1; });
    return Object.keys(count).sort(function (a, b) { return count[b] - count[a] || a.localeCompare(b); });
  }

  /* ---------- Export ---------- */

  function icsText(s) { return String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n'); }
  // Splits long lines at 75 octets as the calendar format asks, without cutting a character in two.
  function icsFold(line) {
    var out = [], cur = '', bytes = 0;
    for (var i = 0; i < line.length; i++) {
      var ch = line[i];
      var code = line.charCodeAt(i);
      if (code >= 0xD800 && code <= 0xDBFF && i + 1 < line.length) { ch += line[++i]; }
      var b = encodeURIComponent(ch).replace(/%[0-9A-F]{2}/g, 'x').length;
      if (bytes + b > (out.length ? 74 : 75)) { out.push(cur); cur = ''; bytes = 0; }
      cur += ch; bytes += b;
    }
    out.push(cur);
    return out.join('\r\n ');
  }
  // One all-day event for each last return day (alert the day before) and each end of cover (alert two weeks before).
  // titleOf(entry) gives the event's title in the reader's language.
  function toICS(state, today, titleOf, stamp) {
    var now = (stamp || new Date().toISOString()).replace(/[-:]/g, '').replace(/\.\d+/, '').slice(0, 15) + 'Z';
    var lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Keeply//EN', 'CALSCALE:GREGORIAN'];
    timeline(state, today, 600).forEach(function (e) {
      var d = e.date.replace(/-/g, ''), title = titleOf(e);
      lines.push('BEGIN:VEVENT', 'UID:' + e.item.id + '-' + e.kind + '@keeply', 'DTSTAMP:' + now, 'DTSTART;VALUE=DATE:' + d,
        'DTEND;VALUE=DATE:' + addDays(e.date, 1).replace(/-/g, ''), icsFold('SUMMARY:' + icsText(title)),
        'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:' + (e.kind === 'return' ? '-P1D' : '-P14D'), icsFold('DESCRIPTION:' + icsText(title)), 'END:VALARM', 'END:VEVENT');
    });
    lines.push('END:VCALENDAR');
    return lines.join('\r\n') + '\r\n';
  }

  function toCSV(state) {
    var q = function (v) { v = String(v == null ? '' : v); return /[",\n;]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    var rows = [['name', 'brand', 'model', 'serial', 'category', 'room', 'store', 'bought', 'price', 'currency', 'return until', 'warranty months', 'extended months', 'covered until', 'repairs paid', 'saved by warranty', 'let go', 'notes']];
    state.items.slice().sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; }).forEach(function (it) {
      var d = decimals(it.currency), o = ownership(it, it.archived || it.date);
      rows.push([it.name, it.brand, it.model, it.serial, it.category, it.room, it.store, it.date, (it.price / 100).toFixed(d), it.currency,
        returnEnd(it), it.warrantyMonths === LIFETIME ? 'lifetime' : it.warrantyMonths, it.extraMonths || 0, coverEnd(it),
        (o.paidRepairs / 100).toFixed(d), (o.saved / 100).toFixed(d), it.archived ? it.archived + ' ' + it.archivedWhy : '', it.notes]);
    });
    return rows.map(function (r) { return r.map(q).join(','); }).join('\n') + '\n';
  }

  /* ---------- Guessing the category from what was typed ---------- */

  var WORDS = {
    phone: ['phone', 'smartphone', 'iphone', 'galaxy', 'pixel', 'redmi', 'xiaomi', 'oppo', 'tablet', 'ipad', 'téléphone', 'telephone', 'portable', 'tablette', 'هاتف', 'جوال', 'لوحي', 'تابلت'],
    computer: ['laptop', 'computer', 'pc', 'macbook', 'imac', 'monitor', 'printer', 'keyboard', 'mouse', 'router', 'ordinateur', 'écran', 'ecran', 'imprimante', 'clavier', 'souris', 'routeur', 'modem', 'حاسوب', 'كمبيوتر', 'شاشة', 'طابعة', 'لابتوب', 'راوتر'],
    tv: ['tv', 'television', 'télévision', 'télé', 'tele', 'projector', 'projecteur', 'démodulateur', 'tlvision', 'تلفاز', 'تلفزيون', 'بروجكتور', 'ريسيفر'],
    appliance: ['fridge', 'refrigerator', 'freezer', 'washing', 'washer', 'dryer', 'dishwasher', 'oven', 'cooker', 'air', 'conditioner', 'heater', 'boiler', 'vacuum', 'réfrigérateur', 'frigo', 'congélateur', 'machine', 'lave', 'four', 'cuisinière', 'climatiseur', 'clim', 'radiateur', 'chauffe', 'aspirateur', 'ثلاجة', 'غسالة', 'فرن', 'مكيف', 'مدفأة', 'سخان', 'مكنسة', 'مجمد', 'طباخة'],
    kitchen: ['blender', 'mixer', 'kettle', 'toaster', 'coffee', 'espresso', 'microwave', 'airfryer', 'fryer', 'robot', 'pan', 'pot', 'poêle', 'casserole', 'cocotte', 'mixeur', 'bouilloire', 'grille', 'cafetière', 'cafetiere', 'café', 'micro', 'friteuse', 'خلاط', 'غلاية', 'محمصة', 'قهوة', 'ميكروويف', 'قلاية', 'روبو', 'مقلاة', 'قدر', 'طنجرة'],
    audio: ['headphones', 'earbuds', 'airpods', 'speaker', 'soundbar', 'headset', 'casque', 'écouteurs', 'ecouteurs', 'enceinte', 'barre', 'سماعة', 'سماعات', 'مكبر'],
    camera: ['camera', 'gopro', 'lens', 'drone', 'appareil', 'objectif', 'caméra', 'كاميرا', 'عدسة', 'درون'],
    gaming: ['ps5', 'ps4', 'playstation', 'xbox', 'switch', 'nintendo', 'console', 'controller', 'manette', 'بلايستيشن', 'منصة', 'يد'],
    furniture: ['sofa', 'couch', 'bed', 'mattress', 'chair', 'table', 'desk', 'wardrobe', 'canapé', 'canape', 'lit', 'matelas', 'chaise', 'bureau', 'armoire', 'أريكة', 'كنبة', 'سرير', 'فراش', 'كرسي', 'طاولة', 'مكتب', 'خزانة'],
    tools: ['drill', 'saw', 'grinder', 'mower', 'tool', 'perceuse', 'scie', 'meuleuse', 'tondeuse', 'outil', 'visseuse', 'مثقاب', 'منشار', 'مطحنة', 'أداة', 'عدة'],
    clothes: ['jacket', 'coat', 'shoes', 'sneakers', 'boots', 'bag', 'veste', 'manteau', 'chaussures', 'baskets', 'bottes', 'sac', 'جاكيت', 'معطف', 'حذاء', 'حقيبة', 'سبادري'],
    watch: ['watch', 'smartwatch', 'ring', 'bracelet', 'montre', 'bague', 'collier', 'ساعة', 'خاتم', 'سوار'],
    bike: ['bike', 'bicycle', 'scooter', 'trottinette', 'vélo', 'velo', 'moto', 'دراجة', 'سكوتر', 'تروتينات'],
    baby: ['stroller', 'pram', 'car seat', 'cot', 'poussette', 'siège', 'bébé', 'bebe', 'عربة', 'رضيع'],
    sport: ['treadmill', 'dumbbell', 'racket', 'tapis', 'haltère', 'raquette', 'مشاية', 'دمبل', 'مضرب']
  };

  function guessCategory(text) {
    var t = ' ' + String(text || '').toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ') + ' ';
    var best = null, bestAt = Infinity;
    Object.keys(WORDS).forEach(function (cat) {
      WORDS[cat].forEach(function (w) {
        var at = t.indexOf(' ' + w + ' ');
        if (at < 0 && /[\u0600-\u06FF]/.test(w)) at = t.indexOf(' ال' + w + ' ');
        if (at >= 0 && at < bestAt) { best = cat; bestAt = at; }
      });
    });
    return best;
  }

  /* ---------- Saved data ---------- */

  function emptyState() {
    return { version: 1, items: [], settings: { currency: 'DZD', soonDays: 60, returnSoon: 3 } };
  }

  // Makes saved data safe to use, whatever version or hand edits it went through.
  function load(raw) {
    var s = emptyState();
    if (!raw || typeof raw !== 'object') return s;
    var st = raw.settings || {};
    if (CURRENCIES.indexOf(st.currency) >= 0) s.settings.currency = st.currency;
    if (st.soonDays >= 7 && st.soonDays <= 180) s.settings.soonDays = Math.round(st.soonDays);
    if (st.returnSoon >= 1 && st.returnSoon <= 14) s.settings.returnSoon = Math.round(st.returnSoon);
    var ids = {};
    (Array.isArray(raw.items) ? raw.items : []).forEach(function (it) {
      if (!it || typeof it !== 'object' || !it.id || ids[it.id]) return;
      var r = validate(it, null);
      if (r.errors) return;
      var out = Object.assign({ id: String(it.id) }, r.item, {
        category: CATEGORIES.indexOf(it.category) >= 0 ? it.category : r.item.category,
        currency: CURRENCIES.indexOf(it.currency) >= 0 ? it.currency : s.settings.currency,
        photos: (Array.isArray(it.photos) ? it.photos : []).filter(function (p) { return typeof p === 'string' && /^[\w-]{1,40}$/.test(p); }).slice(0, 12),
        log: [], archived: '', archivedWhy: '', at: +it.at || 0
      });
      (Array.isArray(it.log) ? it.log : []).forEach(function (e) {
        if (!e || LOG_KINDS.indexOf(e.kind) < 0 || !isISO(e.date) || e.date < out.date) return;
        var text = clean(e.text, 300);
        if (!text) return;
        var cost = Math.round(+e.cost || 0);
        out.log.push({ id: String(e.id || uid()), kind: e.kind, date: e.date, text: text, cost: e.kind === 'note' || cost < 0 ? 0 : cost, covered: e.kind !== 'note' && !!e.covered, by: clean(e.by, 60) });
      });
      out.log.sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
      if (isISO(it.archived) && it.archived >= out.date) {
        out.archived = it.archived;
        out.archivedWhy = ARCHIVE_WHY.indexOf(it.archivedWhy) >= 0 ? it.archivedWhy : 'gave';
      }
      ids[out.id] = true;
      s.items.push(out);
    });
    return s;
  }

  // A backup is the data plus the receipt pictures as data URLs, so it can move to another device.
  function makeBackup(state, photos) {
    var used = {};
    state.items.forEach(function (it) { it.photos.forEach(function (p) { if (photos && photos[p]) used[p] = photos[p]; }); });
    return { app: 'keeply', version: 1, data: state, photos: used };
  }
  function readBackup(obj) {
    if (!obj || typeof obj !== 'object') return null;
    var data = obj.app === 'keeply' ? obj.data : (Array.isArray(obj.items) ? obj : null);
    if (!data) return null;
    var state = load(data);
    var photos = {};
    var src = obj.photos && typeof obj.photos === 'object' ? obj.photos : {};
    Object.keys(src).forEach(function (k) {
      if (/^[\w-]{1,40}$/.test(k) && typeof src[k] === 'string' && /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(src[k])) photos[k] = src[k];
    });
    // Pictures that did not come with the backup are dropped from the items, so nothing points at nothing.
    state.items.forEach(function (it) { it.photos = it.photos.filter(function (p) { return photos[p]; }); });
    return { state: state, photos: photos };
  }

  function photoIds(state) {
    var ids = {};
    state.items.forEach(function (it) { it.photos.forEach(function (p) { ids[p] = true; }); });
    return ids;
  }

  return {
    CURRENCIES: CURRENCIES, CATEGORIES: CATEGORIES, WARRANTY_PICKS: WARRANTY_PICKS, RETURN_PICKS: RETURN_PICKS,
    LOG_KINDS: LOG_KINDS, ARCHIVE_WHY: ARCHIVE_WHY, LIFETIME: LIFETIME, GROUPS: GROUPS,
    toDays: toDays, fromDays: fromDays, addDays: addDays, diffDays: diffDays, isISO: isISO, localToday: localToday,
    monthOf: monthOf, addMonths: addMonths, shiftMonth: shiftMonth, span: span,
    decimals: decimals, parseAmount: parseAmount, toInput: toInput,
    uid: uid, byId: byId, validate: validate, addItem: addItem, updateItem: updateItem, removeItem: removeItem,
    returnEnd: returnEnd, baseEnd: baseEnd, coverEnd: coverEnd, returnInfo: returnInfo, coverage: coverage,
    status: status, sortItems: sortItems, grouped: grouped, filterItems: filterItems, matches: matches,
    addLog: addLog, removeLog: removeLog, ownership: ownership, archive: archive, unarchive: unarchive,
    summary: summary, timeline: timeline, stats: stats, endingByMonth: endingByMonth, knownValues: knownValues,
    toICS: toICS, toCSV: toCSV, guessCategory: guessCategory, emptyState: emptyState, load: load,
    makeBackup: makeBackup, readBackup: readBackup, photoIds: photoIds
  };
});
