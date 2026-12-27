/* Keeply: the page. Reads and draws state, handles forms, receipt pictures, claims and undo. */
(function () {
  'use strict';

  var C = window.KeeplyCore;
  var I = window.KeeplyI18n;
  var DATA_KEY = 'keeply.data';
  var PREFS_KEY = 'keeply.prefs';
  var MAX_PHOTOS = 12;

  var state = C.emptyState();
  var prefs = { lang: null, theme: 'system' };
  var lang = 'en';
  var undoStack = [];
  var ui = { q: '', cat: '', room: '' };
  var toastTimer = null;
  var lastFocus = null;

  var $ = function (sel, el) { return (el || document).querySelector(sel); };
  var $$ = function (sel, el) { return Array.prototype.slice.call((el || document).querySelectorAll(sel)); };

  function t(key, vars) { return I.t(lang, key, vars); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function today() { return C.localToday(); }
  function opts() { return { soonDays: state.settings.soonDays, returnSoon: state.settings.returnSoon }; }
  function fld(form, name) { return form.querySelector('[name="' + name + '"]'); }
  function locale(l) { return I.LANGS[l || lang].locale; }

  /* ---------- Receipt pictures, kept in IndexedDB (in memory if the browser has none) ---------- */

  var Photos = {
    db: null, cache: {}, memoryOnly: false,
    open: function () {
      var self = this;
      return new Promise(function (resolve) {
        if (!window.indexedDB) { self.memoryOnly = true; resolve(); return; }
        var req;
        try { req = window.indexedDB.open('keeply', 1); } catch (e) { self.memoryOnly = true; resolve(); return; }
        req.onupgradeneeded = function () { req.result.createObjectStore('photos'); };
        req.onsuccess = function () { self.db = req.result; resolve(); };
        req.onerror = function () { self.memoryOnly = true; resolve(); };
      });
    },
    loadAll: function () {
      var self = this;
      if (!self.db) return Promise.resolve();
      return new Promise(function (resolve) {
        var tx = self.db.transaction('photos', 'readonly');
        var store = tx.objectStore('photos');
        var req = store.openCursor();
        req.onsuccess = function () {
          var cur = req.result;
          if (cur) { self.cache[cur.key] = cur.value; cur.continue(); } else resolve();
        };
        req.onerror = function () { resolve(); };
      });
    },
    put: function (id, data) {
      var self = this;
      self.cache[id] = data;
      if (!self.db) return Promise.resolve(true);
      return new Promise(function (resolve) {
        try {
          var tx = self.db.transaction('photos', 'readwrite');
          tx.objectStore('photos').put(data, id);
          tx.oncomplete = function () { resolve(true); };
          tx.onerror = tx.onabort = function () { resolve(false); };
        } catch (e) { resolve(false); }
      });
    },
    // Pictures no item points at any more (after a delete that was not undone) are cleared on the next start.
    prune: function (keep) {
      var self = this;
      Object.keys(self.cache).forEach(function (id) {
        if (keep[id]) return;
        delete self.cache[id];
        if (self.db) try { self.db.transaction('photos', 'readwrite').objectStore('photos').delete(id); } catch (e) {}
      });
    },
    clear: function () {
      this.cache = {};
      if (this.db) try { this.db.transaction('photos', 'readwrite').objectStore('photos').clear(); } catch (e) {}
    }
  };

  // Shrinks a photo of a receipt to a sensible size before keeping it.
  function readImage(file) {
    return new Promise(function (resolve, reject) {
      if (!file || !/^image\//.test(file.type)) { reject(new Error('notImage')); return; }
      if (file.size > 25 * 1024 * 1024) { reject(new Error('tooBig')); return; }
      var reader = new FileReader();
      reader.onerror = function () { reject(new Error('read')); };
      reader.onload = function () {
        var url = reader.result;
        var canvas = document.createElement('canvas');
        var ctx = null;
        try { ctx = canvas.getContext && canvas.getContext('2d'); } catch (e) { ctx = null; }
        if (!ctx || typeof Image === 'undefined') { resolve(url); return; }
        var img = new Image();
        img.onload = function () {
          var max = 1600, w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
          var k = Math.min(1, max / Math.max(w, h));
          canvas.width = Math.max(1, Math.round(w * k)); canvas.height = Math.max(1, Math.round(h * k));
          ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          try { resolve(canvas.toDataURL('image/jpeg', 0.82)); } catch (e) { resolve(url); }
        };
        img.onerror = function () { reject(new Error('decode')); };
        img.src = url;
      };
      reader.readAsDataURL(file);
    });
  }

  /* ---------- Saving ---------- */

  function save() {
    try { localStorage.setItem(DATA_KEY, JSON.stringify(state)); return true; }
    catch (e) { toast(t('saveFailed')); return false; }
  }
  function savePrefs() { try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch (e) {} }

  function loadAll() {
    try { prefs = Object.assign(prefs, JSON.parse(localStorage.getItem(PREFS_KEY) || '{}')); } catch (e) {}
    try { state = C.load(JSON.parse(localStorage.getItem(DATA_KEY) || 'null')); } catch (e) { state = C.emptyState(); }
    lang = I.LANGS[prefs.lang] ? prefs.lang : I.detect(navigator.languages || [navigator.language || 'en']);
  }

  // Every change goes through here, so it can be undone. fn may return a message that replaces the default.
  function change(message, fn) {
    undoStack.push(JSON.stringify(state));
    if (undoStack.length > 30) undoStack.shift();
    var out = fn();
    save();
    render();
    var msg = typeof out === 'string' ? out : message;
    if (msg) toast(msg, true);
  }

  function undo() {
    var prev = undoStack.pop();
    if (!prev) return;
    state = C.load(JSON.parse(prev));
    save();
    render();
    toast(t('undone'));
  }

  /* ---------- Words for things ---------- */

  function fmtMoney(cents, cur, l) {
    var d = C.decimals(cur);
    try {
      return new Intl.NumberFormat(locale(l), { style: 'currency', currency: cur, minimumFractionDigits: d, maximumFractionDigits: d }).format(cents / 100);
    } catch (e) { return (cents / 100).toFixed(d) + ' ' + cur; }
  }
  function fmtNum(n) { try { return new Intl.NumberFormat(locale()).format(n); } catch (e) { return String(n); } }
  function fmtDate(d, o, l) {
    var p = d.split('-');
    var date = new Date(+p[0], +p[1] - 1, +p[2]);
    var sameYear = +p[0] === new Date().getFullYear();
    try { return date.toLocaleDateString(locale(l), o || (sameYear ? { day: 'numeric', month: 'short' } : { day: 'numeric', month: 'short', year: 'numeric' })); }
    catch (e) { return d; }
  }
  function fmtLong(d, l) { return fmtDate(d, { day: 'numeric', month: 'long', year: 'numeric' }, l); }
  function fmtMonth(ym, long) { return fmtDate(ym + '-01', long ? { month: 'long', year: 'numeric' } : { month: 'short' }); }
  function moneyMap(map) {
    var main = state.settings.currency;
    return Object.keys(map).filter(function (c) { return map[c]; }).sort(function (a, b) { return (a === main ? -1 : 0) - (b === main ? -1 : 0) || (a < b ? -1 : 1); })
      .map(function (c) { return fmtMoney(map[c], c); }).join(' + ');
  }
  // "1 year 3 months", "4 months", "12 days"
  function spanText(a, b, l) {
    var s = C.span(a, b);
    var tt = function (k, v) { return I.t(l || lang, k, v); };
    var y = Math.floor(s.months / 12), m = s.months % 12;
    if (y) return tt('yearsN', { n: y }) + (m ? ' ' + tt('monthsN', { n: m }) : '');
    if (m) return tt('monthsN', { n: m });
    return tt('daysN', { n: s.days });
  }
  function monthsText(m) {
    if (m === C.LIFETIME) return t('lifetime');
    if (!m) return t('noWarranty');
    if (m % 12 === 0) return t('yearsN', { n: m / 12 });
    return t('monthsN', { n: m });
  }
  function dayWord(days, date) {
    if (days === 0) return t('today');
    if (days === 1) return t('tomorrow');
    return fmtDate(date);
  }

  function pillText(it, st) {
    switch (st.key) {
      case 'returnSoon': return st.days === 0 ? t('pill_returnToday') : t('pill_returnBy', { date: dayWord(st.days, st.date) });
      case 'returnOpen': return t('pill_returnBy', { date: fmtDate(st.date) });
      case 'endingSoon': return st.days === 0 ? t('pill_endsToday') : t('pill_endsIn', { left: t('daysN', { n: st.days }) });
      case 'covered': return t('pill_covered', { left: spanText(today(), st.date) });
      case 'lifetime': return t('lifetime');
      case 'expired': return t('pill_ended', { date: fmtDate(st.date) });
      case 'archived': return t('why_' + it.archivedWhy);
      default: return t('noWarranty');
    }
  }
  function pill(it, st) { return '<span class="pill s-' + st.key + '">' + esc(pillText(it, st)) + '</span>'; }

  /* ---------- Drawings ---------- */

  var ICON_PATHS = {
    phone: '<rect x="7" y="2.5" width="10" height="19" rx="2.2"/><path d="M10.5 18.5h3"/>',
    computer: '<rect x="4" y="5" width="16" height="11" rx="1.5"/><path d="M2.5 19h19M10 19l.5-3h3l.5 3"/>',
    tv: '<rect x="2.5" y="5" width="19" height="12" rx="1.8"/><path d="M8 21h8M12 17v4"/>',
    appliance: '<rect x="5" y="2.5" width="14" height="19" rx="2"/><path d="M5 7h14"/><circle cx="12" cy="14" r="4"/><circle cx="8" cy="4.8" r=".6" fill="currentColor"/>',
    kitchen: '<path d="M4 11h16v2a7 7 0 0 1-7 7h-2a7 7 0 0 1-7-7z"/><path d="M2 11h20M9 7c0-1.5 1-1.5 1-3M13 7c0-1.5 1-1.5 1-3"/>',
    audio: '<path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3" y="14" width="4.5" height="6.5" rx="1.5"/><rect x="16.5" y="14" width="4.5" height="6.5" rx="1.5"/>',
    camera: '<path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13" r="3.6"/>',
    gaming: '<path d="M7 8h10a4 4 0 0 1 4 4.5l-.6 4a2.5 2.5 0 0 1-4.4 1.2L14.5 16h-5L8 17.7a2.5 2.5 0 0 1-4.4-1.2l-.6-4A4 4 0 0 1 7 8z"/><path d="M8 11v3M6.5 12.5h3"/><circle cx="16" cy="11.5" r=".7" fill="currentColor"/><circle cx="17.5" cy="13.5" r=".7" fill="currentColor"/>',
    furniture: '<path d="M5 11V8a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v3"/><path d="M3 12a2 2 0 0 1 4 0v2h10v-2a2 2 0 0 1 4 0v5H3z"/><path d="M5 17v2M19 17v2"/>',
    tools: '<path d="M14.5 6.5a4 4 0 0 0 5 5l-9 9a2.1 2.1 0 0 1-3-3l9-9a4 4 0 0 0-2-2z"/><path d="M15 4l5 5"/>',
    clothes: '<path d="M9 3l3 2 3-2 5 3-2 4-2-1v12H8V9l-2 1-2-4z"/>',
    watch: '<circle cx="12" cy="12" r="5.5"/><path d="M9 6.8L9.8 2.5h4.4L15 6.8M9 17.2l.8 4.3h4.4l.8-4.3M12 9.5V12l1.6 1.2"/>',
    bike: '<circle cx="6" cy="16" r="3.5"/><circle cx="18" cy="16" r="3.5"/><path d="M6 16l4-7h6l2 7M10 9l3 7M9 6h3"/>',
    baby: '<circle cx="8" cy="19" r="1.8"/><circle cx="17" cy="19" r="1.8"/><path d="M4 6h2l2 9h10l2-6H7.5"/><path d="M13 9V4a5 5 0 0 1 5 5"/>',
    sport: '<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/>',
    other: '<path d="M4 8l8-4 8 4v9l-8 4-8-4z"/><path d="M4 8l8 4 8-4M12 12v9"/>'
  };
  function iconSvg(name) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + (ICON_PATHS[name] || ICON_PATHS.other) + '</svg>';
  }
  function badge(it, st, big) { return '<span class="gicon g-' + (st ? st.group : 'covered') + (big ? ' big' : '') + '">' + iconSvg(it.category) + '</span>'; }
  var SVG = {
    plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
    camera: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8h4l2-3h6l2 3h4v11H3z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="12" cy="13" r="3.4" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
    chat: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M8 10h8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    wrench: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 6.5a4 4 0 0 0 5 5l-9 9a2.1 2.1 0 0 1-3-3l9-9a4 4 0 0 0-2-2z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
    copy: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
    shield: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M8.5 12l2.5 2.5 4.5-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    clock: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 7.5V12l3 2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    undo: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 7L4 12l5 5M4 12h11a5 5 0 0 1 0 10h-2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>'
  };

  function bar(frac, cls) { return '<div class="pbar ' + (cls || '') + '"><span style="width:' + (Math.max(0, Math.min(1, frac)) * 100).toFixed(1) + '%"></span></div>'; }
  function tile(value, label, cls, href) {
    var inner = '<strong>' + esc(value) + '</strong><span>' + esc(label) + '</span>';
    return href ? '<a class="tile ' + (cls || '') + '" href="' + href + '">' + inner + '</a>' : '<div class="tile ' + (cls || '') + '">' + inner + '</div>';
  }
  function searchBox(id, value, ph) {
    return '<label class="search"><span class="sr">' + esc(t('search')) + '</span>' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M16 16l4 4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>' +
      '<input type="search" id="' + id + '" value="' + esc(value) + '" placeholder="' + esc(ph) + '" autocomplete="off"></label>';
  }

  /* ---------- Rendering ---------- */

  function route() {
    var h = location.hash.replace(/^#\/?/, '');
    var parts = h.split('/');
    if (parts[0] === 'item' && parts[1]) return { name: 'item', id: decodeURIComponent(parts[1]) };
    if (['coming', 'stats', 'archive'].indexOf(parts[0]) >= 0) return { name: parts[0] };
    return { name: 'home' };
  }

  function applyLang() {
    var L = I.LANGS[lang];
    document.documentElement.lang = lang;
    document.documentElement.dir = L.dir;
    document.title = t('pageTitle');
    $$('[data-i18n]').forEach(function (el) { el.textContent = t(el.getAttribute('data-i18n')); });
    $$('[data-i18n-title]').forEach(function (el) { el.title = t(el.getAttribute('data-i18n-title')); });
    $$('[data-i18n-aria]').forEach(function (el) { el.setAttribute('aria-label', t(el.getAttribute('data-i18n-aria'))); });
    $('#lang').innerHTML = Object.keys(I.LANGS).map(function (k) {
      return '<option value="' + k + '"' + (k === lang ? ' selected' : '') + '>' + I.LANGS[k].name + '</option>';
    }).join('');
    $('#add-btn span').textContent = t('newItem');
  }

  function applyTheme() {
    if (prefs.theme === 'light' || prefs.theme === 'dark') document.documentElement.dataset.theme = prefs.theme;
    else delete document.documentElement.dataset.theme;
  }

  function render() {
    var r = route();
    var view = $('#view');
    var active = r.name === 'item' || r.name === 'archive' ? 'home' : r.name;
    $$('.tabs a').forEach(function (a) {
      var on = a.getAttribute('data-route') === active;
      a.classList.toggle('on', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    var has = state.items.length > 0;
    $('#add-btn').hidden = !has || r.name === 'item';
    if (!has) view.innerHTML = renderWelcome();
    else if (r.name === 'item') view.innerHTML = renderItem(r.id);
    else if (r.name === 'coming') view.innerHTML = renderComing();
    else if (r.name === 'stats') view.innerHTML = renderStats();
    else if (r.name === 'archive') view.innerHTML = renderArchive();
    else view.innerHTML = renderHome();
    view.setAttribute('data-view', r.name);
  }

  function renderWelcome() {
    var demo = [{ category: 'phone', g: 'covered' }, { category: 'appliance', g: 'act' }, { category: 'audio', g: 'return' }];
    return '<section class="welcome">' +
      '<div class="welcome-art">' + demo.map(function (x, i) { return '<div class="w-coin w' + i + '">' + badge(x, { group: x.g }, true) + '</div>'; }).join('') +
      '<div class="w-receipt" aria-hidden="true"><i></i><i></i><i></i><b></b></div></div>' +
      '<h1>' + esc(t('welcomeTitle')) + '</h1><p class="lead">' + esc(t('welcomeHint')) + '</p>' +
      '<ul class="pitch">' + [1, 2, 3, 4].map(function (i) { return '<li>' + esc(t('pitch' + i)) + '</li>'; }).join('') + '</ul>' +
      '<div class="row center"><button class="btn primary" data-act="new">' + esc(t('addFirst')) + '</button>' +
      '<button class="btn" data-act="sample">' + esc(t('trySample')) + '</button></div>' +
      '<p class="muted small">' + esc(t('privacyNote')) + '</p></section>';
  }

  function subLine(it) {
    var bits = [];
    if (it.brand) bits.push(it.brand);
    if (it.store) bits.push(it.store);
    bits.push(fmtDate(it.date));
    return bits.join(' · ');
  }

  function cardFor(it, d) {
    var st = C.status(it, d, opts());
    var c = st.cover || C.coverage(it, d, state.settings.soonDays);
    var progress = '';
    if (st.key === 'returnSoon' || st.key === 'returnOpen') progress = bar(1 - st.days / Math.max(1, it.returnDays), 'k-return');
    else if (c.end && c.key !== 'expired' && !it.archived) progress = bar(c.frac, 'k-' + c.key);
    var pics = it.photos.length ? '<span class="clip" title="' + esc(t('photosN', { n: it.photos.length })) + '" aria-label="' + esc(t('photosN', { n: it.photos.length })) + '">' + SVG.camera + '</span>' : '';
    return '<li><a class="card s-' + st.key + '" href="#/item/' + encodeURIComponent(it.id) + '">' +
      '<div class="card-top">' + badge(it, st) + '<div class="card-title"><strong>' + esc(it.name) + '</strong><small>' + esc(subLine(it)) + '</small></div>' + pics + pill(it, st) + '</div>' +
      progress + '</a></li>';
  }

  function renderHome() {
    var d = today();
    var sum = C.summary(state, d, opts());
    var h = '<div class="page-head"><div><h1>' + esc(t('homeTitle')) + '</h1><p class="muted">' + esc(t('thingsN', { n: sum.count })) +
      (sum.archived ? ' · <a href="#/archive">' + esc(t('archivedN', { n: sum.archived })) + '</a>' : '') + '</p></div></div>';
    h += '<div class="tiles">' +
      tile(fmtNum(sum.act), t('tileAct'), sum.act ? 'warn' : '') +
      tile(fmtNum(sum.covered), t('tileCovered'), 'good') +
      tile(moneyMap(sum.coveredValue) || '0', t('tileCoveredValue')) +
      tile(fmtNum(sum.returnOpen), t('tileReturns')) + '</div>';
    var cats = C.knownValues(state, 'category');
    var rooms = C.knownValues(state, 'room');
    h += '<div class="toolbar">' + searchBox('q', ui.q, t('searchPh')) +
      (rooms.length > 1 ? '<label class="room-pick"><span class="sr">' + esc(t('room')) + '</span><select id="room-filter"><option value="">' + esc(t('allRooms')) + '</option>' +
        rooms.map(function (r) { return '<option' + (r === ui.room ? ' selected' : '') + '>' + esc(r) + '</option>'; }).join('') + '</select></label>' : '') +
      (cats.length > 1 ? '<div class="chips" role="group" aria-label="' + esc(t('category')) + '">' + [''].concat(cats).map(function (k) {
        return '<button class="chip' + (ui.cat === k ? ' on' : '') + '" data-act="cat" data-cat="' + k + '" aria-pressed="' + (ui.cat === k) + '">' + (k ? iconSvg(k) : '') + esc(k ? t('cat_' + k) : t('allCats')) + '</button>';
      }).join('') + '</div>' : '') + '</div>';
    h += '<div id="home-list">' + homeList(d) + '</div>';
    return h;
  }

  function homeList(d) {
    var f = { q: ui.q, category: ui.cat, room: ui.room };
    var g = C.grouped({ items: C.filterItems(state.items, f), settings: state.settings }, d, opts());
    var h = '', n = 0;
    C.GROUPS.forEach(function (k) {
      if (!g[k].length) return;
      n += g[k].length;
      h += '<h2 class="sec">' + esc(t('group_' + k)) + ' <small class="muted">' + fmtNum(g[k].length) + '</small></h2><ul class="cards">' + g[k].map(function (x) { return cardFor(x.it, d); }).join('') + '</ul>';
    });
    if (!n) h += '<p class="empty">' + esc(ui.q || ui.cat || ui.room ? t('noMatch') : t('allArchived')) + '</p>';
    return h;
  }

  function coverLine(it, d) {
    var c = C.coverage(it, d, state.settings.soonDays);
    if (c.key === 'none') return t('line_none');
    if (c.key === 'lifetime') return t('line_lifetime');
    if (c.key === 'expired') return t('line_expired', { date: fmtLong(c.end), ago: spanText(c.end, d) });
    if (c.days === 0) return t('line_endsToday');
    var s = t('line_covered', { date: fmtLong(c.end), left: spanText(d, c.end) });
    if (c.extended) s += ' ' + t('line_onExtended');
    return s;
  }

  function renderItem(id) {
    var it = C.byId(state, id);
    if (!it) return '<p class="empty"><a href="#/" class="back">' + esc(t('back')) + '</a></p>';
    var d = today();
    var st = C.status(it, d, opts());
    var c = C.coverage(it, d, state.settings.soonDays);
    var r = C.returnInfo(it, d);
    var h = '<a href="#/' + (it.archived ? 'archive' : '') + '" class="back">' + esc(t(it.archived ? 'backArchive' : 'back')) + '</a>';
    h += '<section class="ghero g-' + st.group + ' s-' + st.key + '">' + badge(it, st, true) +
      '<div class="ghero-body"><div class="row"><h1>' + esc(it.name) + '</h1>' + pill(it, st) + '</div>' +
      '<p class="who">' + esc([it.brand, it.model].filter(Boolean).join(' ')) + (it.brand || it.model ? ' · ' : '') +
      esc(it.store ? t('boughtAtOn', { store: it.store, date: fmtLong(it.date) }) : t('boughtOn', { date: fmtLong(it.date) })) +
      (it.price ? ' · ' + esc(fmtMoney(it.price, it.currency)) : '') + '</p>';
    if (it.archived) h += '<p class="status-line s-archived">' + esc(t('line_archived', { why: t('why_' + it.archivedWhy), date: fmtLong(it.archived) })) + '</p>';
    else {
      if (r.open) {
        h += '<p class="status-line s-' + (r.days <= state.settings.returnSoon ? 'returnSoon' : 'returnOpen') + '">' + SVG.clock +
          esc(r.days === 0 ? t('line_returnToday') : t('line_return', { date: fmtLong(r.end), left: t('daysN', { n: r.days }) })) + '</p>';
      }
      h += '<p class="status-line s-' + c.key + '">' + SVG.shield + esc(coverLine(it, d)) + '</p>';
      if (c.end && c.key !== 'expired') {
        h += '<div class="span-bar">' + bar(c.frac, 'k-' + c.key) + '<div class="row between small muted"><span>' + esc(fmtDate(it.date)) + '</span>' +
          (it.extraMonths && C.baseEnd(it) ? '<span>' + esc(t('makerUntil', { date: fmtDate(C.baseEnd(it)) })) + '</span>' : '') +
          '<span>' + esc(fmtDate(c.end)) + '</span></div></div>';
      }
    }
    h += '<div class="row actions">';
    if (!it.archived) {
      h += '<label class="btn primary file">' + SVG.camera + esc(t('addPhoto')) + '<input type="file" accept="image/*" data-photo-for="' + esc(it.id) + '"></label>' +
        '<button class="btn" data-act="claim" data-id="' + esc(it.id) + '">' + SVG.chat + esc(t('claimHelp')) + '</button>' +
        '<button class="btn" data-act="log" data-id="' + esc(it.id) + '">' + SVG.wrench + esc(t('logRepair')) + '</button>';
    } else h += '<button class="btn" data-act="unarchive" data-id="' + esc(it.id) + '">' + SVG.undo + esc(t('bringBack')) + '</button>';
    h += '<button class="btn ghost" data-act="edit" data-id="' + esc(it.id) + '">' + esc(t('edit')) + '</button></div></div></section>';

    // Receipts
    h += '<section class="panel"><div class="row between"><h2>' + esc(t('receipts')) + '</h2>' +
      (it.photos.length && !it.archived && it.photos.length < MAX_PHOTOS ? '<label class="btn small file">' + SVG.plus + esc(t('addAnother')) + '<input type="file" accept="image/*" data-photo-for="' + esc(it.id) + '"></label>' : '') + '</div>';
    if (it.photos.length) {
      h += '<ul class="photos">' + it.photos.map(function (p, i) {
        var src = Photos.cache[p];
        return '<li><button class="photo" data-act="view-photo" data-id="' + esc(it.id) + '" data-pid="' + esc(p) + '" aria-label="' + esc(t('openPhotoN', { n: i + 1 })) + '">' +
          (src ? '<img alt="" src="' + esc(src) + '">' : '<span class="missing">' + esc(t('photoMissing')) + '</span>') + '</button></li>';
      }).join('') + '</ul>';
    } else h += '<p class="muted">' + esc(t('noPhotos')) + '</p>';
    if (Photos.memoryOnly && it.photos.length) h += '<p class="hint warn-line">' + esc(t('photosMemoryOnly')) + '</p>';
    h += '</section>';

    // Details
    var rows = [];
    if (it.brand) rows.push([t('brand'), it.brand]);
    if (it.model) rows.push([t('model'), it.model]);
    if (it.serial) rows.push([t('serial'), it.serial, 'serial']);
    rows.push([t('category'), t('cat_' + it.category)]);
    if (it.room) rows.push([t('room'), it.room]);
    if (it.store) rows.push([t('store'), it.store]);
    rows.push([t('bought'), fmtLong(it.date)]);
    if (it.price) rows.push([t('price'), fmtMoney(it.price, it.currency)]);
    if (it.returnDays) rows.push([t('returnWindow'), t('returnUntil', { n: it.returnDays, date: fmtLong(C.returnEnd(it)) })]);
    rows.push([t('warranty'), it.warrantyMonths === C.LIFETIME ? t('lifetime') : it.warrantyMonths ? t('warrantyUntil', { len: monthsText(it.warrantyMonths), date: fmtLong(C.baseEnd(it)) }) : t('noWarranty')]);
    if (it.extraMonths) rows.push([t('extended'), t('warrantyUntil', { len: monthsText(it.extraMonths), date: fmtLong(C.coverEnd(it)) }) + (it.extraBy ? ' · ' + it.extraBy : '')]);
    var o = C.ownership(it, d);
    if (it.price || o.paidRepairs) rows.push([t('ownCost'), t('ownCostLine', { total: fmtMoney(o.total, it.currency), month: fmtMoney(o.perMonth, it.currency) })]);
    if (o.saved) rows.push([t('saved'), fmtMoney(o.saved, it.currency)]);
    h += '<section class="panel"><h2>' + esc(t('details')) + '</h2><dl class="facts">' + rows.map(function (x) {
      return '<div><dt>' + esc(x[0]) + '</dt><dd>' + esc(x[1]) + (x[2] === 'serial' ? ' <button class="icon-btn small" data-act="copy-serial" data-id="' + esc(it.id) + '" title="' + esc(t('copySerial')) + '" aria-label="' + esc(t('copySerial')) + '">' + SVG.copy + '</button>' : '') + '</dd></div>';
    }).join('') + '</dl>' + (it.notes ? '<p class="notes">' + esc(it.notes) + '</p>' : '') + '</section>';

    // Repairs, claims and notes
    h += '<section class="panel"><div class="row between"><h2>' + esc(t('historyTitle')) + '</h2>' +
      (!it.archived ? '<button class="btn small" data-act="log" data-id="' + esc(it.id) + '">' + SVG.plus + esc(t('addEntry')) + '</button>' : '') + '</div>';
    var events = [{ date: it.date, cls: 'start', text: it.store ? t('ev_boughtAt', { store: it.store }) : t('ev_bought') }];
    it.log.forEach(function (e) {
      var cost = e.cost ? (e.covered ? t('ev_covered', { amount: fmtMoney(e.cost, it.currency) }) : t('ev_paid', { amount: fmtMoney(e.cost, it.currency) })) : (e.covered ? t('ev_coveredFree') : '');
      events.push({ date: e.date, cls: e.kind, text: t('ev_' + e.kind) + ': ' + e.text + (e.by ? ' · ' + e.by : '') + (cost ? ' · ' + cost : ''), eid: e.id });
    });
    if (it.archived) events.push({ date: it.archived, cls: 'end', text: t('why_' + it.archivedWhy) });
    h += '<ol class="timeline">' + events.map(function (e) {
      return '<li class="ev-' + e.cls + '"><span class="when">' + esc(fmtDate(e.date)) + '</span><span class="what">' + esc(e.text) + '</span>' +
        (e.eid ? '<button class="icon-btn small" data-act="del-log" data-id="' + esc(it.id) + '" data-eid="' + esc(e.eid) + '" title="' + esc(t('removeEntry')) + '" aria-label="' + esc(t('removeEntry')) + '">' + SVG.x + '</button>' : '') + '</li>';
    }).join('') + '</ol></section>';
    h += '<div class="row actions end">' + (!it.archived ? '<button class="btn" data-act="archive" data-id="' + esc(it.id) + '">' + esc(t('letGo')) + '</button>' : '') +
      '<button class="btn danger" data-act="delete" data-id="' + esc(it.id) + '">' + esc(t('deleteItem')) + '</button></div>';
    return h;
  }

  function renderComing() {
    var d = today();
    var tl = C.timeline(state, d, 12);
    var months = C.endingByMonth(state, d, 12);
    var h = '<div class="page-head"><div><h1>' + esc(t('comingTitle')) + '</h1><p class="muted">' + esc(t('comingHint')) + '</p></div>' +
      '<button class="btn" data-act="export-ics">' + esc(t('exportICS')) + '</button></div>';
    var max = Math.max(1, Math.max.apply(null, months.map(function (m) { return m.count; })));
    h += '<section class="panel"><h2>' + esc(t('endingChart')) + '</h2>' + monthsChart(months, max) + '</section>';
    if (!tl.length) return h + '<p class="empty">' + esc(t('nothingComing')) + '</p>';
    var byMonth = {};
    tl.forEach(function (e) { (byMonth[C.monthOf(e.date)] = byMonth[C.monthOf(e.date)] || []).push(e); });
    Object.keys(byMonth).sort().forEach(function (m) {
      h += '<h2 class="sec">' + esc(fmtMonth(m, true)) + '</h2><ul class="agenda">' + byMonth[m].map(function (e) {
        var days = C.diffDays(d, e.date);
        return '<li class="k-' + e.kind + '"><a href="#/item/' + encodeURIComponent(e.item.id) + '"><span class="day"><b>' + esc(fmtDate(e.date, { day: 'numeric' })) + '</b><small>' + esc(fmtDate(e.date, { weekday: 'short' })) + '</small></span>' +
          '<span class="what"><strong>' + esc(e.item.name) + '</strong><small>' + esc(t('tl_' + e.kind)) + '</small></span>' +
          '<span class="pill s-' + (days <= 7 ? 'returnSoon' : 'covered') + '">' + esc(days === 0 ? t('today') : days === 1 ? t('tomorrow') : t('inDays', { n: days })) + '</span></a></li>';
      }).join('') + '</ul>';
    });
    return h;
  }

  function monthsChart(months, max) {
    var w = 24, gap = 8, H = 90;
    var width = months.length * (w + gap);
    var bars = months.map(function (m, i) {
      var bh = m.count ? Math.max(6, Math.round(m.count / max * (H - 20))) : 2;
      var x = i * (w + gap) + gap / 2;
      return '<g><rect class="' + (m.count ? 'b-end' : 'base') + '" x="' + x + '" y="' + (H - bh) + '" width="' + w + '" height="' + bh + '" rx="4"><title>' + esc(fmtMonth(m.month, true) + ': ' + t('endsN', { n: m.count })) + '</title></rect>' +
        (m.count ? '<text x="' + (x + w / 2) + '" y="' + (H - bh - 5) + '" text-anchor="middle" class="axis">' + esc(fmtNum(m.count)) + '</text>' : '') +
        '<text x="' + (x + w / 2) + '" y="' + (H + 16) + '" text-anchor="middle" class="axis">' + esc(fmtMonth(m.month)) + '</text></g>';
    }).join('');
    return '<svg class="chart" viewBox="0 0 ' + width + ' ' + (H + 22) + '" role="img" aria-label="' + esc(t('endingChart')) + '">' + bars + '</svg>';
  }

  function renderStats() {
    var d = today();
    var s = C.stats(state, d);
    var sum = C.summary(state, d, opts());
    var h = '<div class="page-head"><div><h1>' + esc(t('statsTitle')) + '</h1><p class="muted">' + esc(t('statsHint')) + '</p></div></div>';
    h += '<div class="tiles">' +
      tile(fmtNum(s.count), t('tileAll')) +
      tile(moneyMap(sum.value) || '0', t('tileValue')) +
      tile(moneyMap(s.saved) || '0', t('tileSaved'), 'good') +
      tile(moneyMap(s.spentRepairs) || '0', t('tileRepairs')) + '</div>';
    var mix = { covered: 0, endingSoon: 0, lifetime: 0, expired: 0, none: 0 };
    state.items.forEach(function (it) { if (!it.archived) mix[C.coverage(it, d, state.settings.soonDays).key]++; });
    var total = Math.max(1, sum.count);
    h += '<section class="panel"><h2>' + esc(t('mixTitle')) + '</h2><div class="stack" role="img" aria-label="' + esc(t('mixTitle')) + '">' +
      Object.keys(mix).filter(function (k) { return mix[k]; }).map(function (k) { return '<span class="k-' + k + '" style="flex:' + mix[k] + '" title="' + esc(t('mix_' + k) + ': ' + mix[k]) + '"></span>'; }).join('') + '</div>' +
      '<ul class="legend">' + Object.keys(mix).filter(function (k) { return mix[k]; }).map(function (k) {
        return '<li><i class="k-' + k + '"></i>' + esc(t('mix_' + k)) + ' <b>' + fmtNum(mix[k]) + '</b> <span class="muted">' + Math.round(mix[k] / total * 100) + '%</span></li>';
      }).join('') + '</ul>' +
      (s.avgMonths ? '<p class="muted small">' + esc(t('avgWarranty', { len: monthsText(s.avgMonths) })) + '</p>' : '') + '</section>';
    // Spending by year, main currency first
    var years = Object.keys(s.byYear).sort();
    if (years.length) {
      var cur = state.settings.currency;
      var curs = {};
      years.forEach(function (y) { Object.keys(s.byYear[y]).forEach(function (c) { curs[c] = (curs[c] || 0) + 1; }); });
      if (!curs[cur]) cur = Object.keys(curs)[0];
      var maxY = Math.max.apply(null, years.map(function (y) { return s.byYear[y][cur] || 0; }).concat([1]));
      h += '<section class="panel"><h2>' + esc(t('spentByYear', { cur: cur })) + '</h2><ul class="catbars">' + years.slice(-8).map(function (y) {
        var v = s.byYear[y][cur] || 0;
        return '<li><span>' + esc(fmtNum(+y).replace(/[\s\u00A0\u202F,.]/g, '')) + '</span>' + bar(v / maxY) + '<b>' + esc(fmtMoney(v, cur)) + '</b></li>';
      }).join('') + '</ul>' + (Object.keys(curs).length > 1 ? '<p class="muted small">' + esc(t('otherCurrencies')) + '</p>' : '') + '</section>';
    }
    h += '<section class="panel"><h2>' + esc(t('byCategory')) + '</h2><ul class="catbars">' + s.byCategory.map(function (c) {
      return '<li><span class="cat">' + iconSvg(c.category) + esc(t('cat_' + c.category)) + '</span>' + bar(c.count / s.byCategory[0].count) + '<b>' + esc(fmtNum(c.count)) + '</b></li>';
    }).join('') + '</ul></section>';
    h += '<section class="panel"><h2>' + esc(t('repairsTitle')) + '</h2><p>' + esc(t('repairsLine', { r: t('repairsN', { n: s.repairs }), c: t('claimsN', { n: s.claims }) })) + '</p>';
    var worst = state.items.map(function (it) { return { it: it, o: C.ownership(it, d) }; }).filter(function (x) { return x.o.repairs; })
      .sort(function (a, b) { return b.o.repairs - a.o.repairs || b.o.paidRepairs - a.o.paidRepairs; }).slice(0, 3);
    if (worst.length) h += '<ul class="history">' + worst.map(function (x) {
      return '<li><span class="what"><a href="#/item/' + encodeURIComponent(x.it.id) + '">' + esc(x.it.name) + '</a></span><small class="muted">' + esc(t('repairsN', { n: x.o.repairs })) +
        (x.o.paidRepairs ? ' · ' + esc(t('ev_paid', { amount: fmtMoney(x.o.paidRepairs, x.it.currency) })) : '') + '</small></li>';
    }).join('') + '</ul>';
    h += '</section>';
    if (sum.archived) h += '<div class="row actions"><a class="btn link" href="#/archive">' + esc(t('seeArchive', { n: sum.archived })) + '</a></div>';
    return h;
  }

  function renderArchive() {
    var d = today();
    var gone = state.items.filter(function (it) { return it.archived; }).sort(function (a, b) { return a.archived > b.archived ? -1 : a.archived < b.archived ? 1 : 0; });
    var h = '<a href="#/" class="back">' + esc(t('back')) + '</a><div class="page-head"><div><h1>' + esc(t('archiveTitle')) + '</h1><p class="muted">' + esc(t('archiveHint')) + '</p></div></div>';
    if (!gone.length) return h + '<p class="empty">' + esc(t('archiveEmpty')) + '</p>';
    return h + '<ul class="cards dim">' + gone.map(function (it) { return cardFor(it, d); }).join('') + '</ul>';
  }

  /* ---------- Dialogs ---------- */

  function openDialog(title, body, onOpen, cls) {
    lastFocus = document.activeElement;
    $('#dialog-title').textContent = title;
    $('#dialog-body').innerHTML = body;
    $('#dialog').className = 'dialog' + (cls ? ' ' + cls : '');
    $('#dialog').hidden = false;
    $('#backdrop').hidden = false;
    document.body.classList.add('locked');
    if (onOpen) onOpen($('#dialog-body'));
    var first = $('#dialog-body [autofocus]') || $('#dialog-body input, #dialog-body select, #dialog-body textarea, #dialog-body button');
    (first || $('#dialog-x')).focus();
  }
  function closeDialog() {
    $('#dialog').hidden = true;
    $('#backdrop').hidden = true;
    document.body.classList.remove('locked');
    if (lastFocus && document.body.contains(lastFocus)) lastFocus.focus();
  }
  function confirmDialog(title, hint, okLabel, onOk) {
    openDialog(title, '<p class="muted">' + esc(hint) + '</p><div class="row end actions"><button class="btn" data-act="close">' + esc(t('cancel')) + '</button>' +
      '<button class="btn danger" id="confirm-ok">' + esc(okLabel) + '</button></div>', function (body) {
      $('#confirm-ok', body).addEventListener('click', function () { closeDialog(); onOk(); });
    });
  }
  function radios(name, values, cur, label) {
    return '<div class="seg" role="radiogroup">' + values.map(function (v) {
      return '<label><input type="radio" name="' + name + '" value="' + v + '"' + (String(v) === String(cur) ? ' checked' : '') + '><span>' + esc(label(v)) + '</span></label>';
    }).join('') + '</div>';
  }
  function showErrors(f, errors) {
    $$('.error', f).forEach(function (e) { e.textContent = ''; });
    var first = null;
    Object.keys(errors).forEach(function (k) {
      var e = $('[data-err="' + k + '"]', f);
      if (e) { e.textContent = t(errors[k]); if (!first) first = fld(f, k); }
    });
    if (first) first.focus();
  }
  function datalist(id, values) { return '<datalist id="' + id + '">' + values.map(function (v) { return '<option value="' + esc(v) + '">'; }).join('') + '</datalist>'; }
  function pickLabel(m) {
    if (m === C.LIFETIME) return t('lifetime');
    if (!m) return t('pickNone');
    return m % 12 === 0 ? t('yearsShort', { n: m / 12 }) : t('monthsShort', { n: m });
  }

  function itemForm(it, preset) {
    var isNew = !it;
    var d = today();
    it = it || Object.assign({ name: '', brand: '', model: '', serial: '', store: '', room: '', category: 'other', date: d, price: 0, currency: state.settings.currency,
      warrantyMonths: 24, extraMonths: 0, extraBy: '', returnDays: 0, notes: '' }, preset || {});
    var life = it.warrantyMonths === C.LIFETIME;
    var body = '<form id="item-form" novalidate>' +
      '<label class="field">' + esc(t('nameLabel')) + '<input name="name" maxlength="80" value="' + esc(it.name) + '" placeholder="' + esc(t('namePh')) + '" autocomplete="off" autofocus><span class="error" data-err="name"></span></label>' +
      '<div class="grid2"><label class="field">' + esc(t('brand')) + '<input name="brand" maxlength="60" value="' + esc(it.brand) + '" list="dl-brand" autocomplete="off">' + datalist('dl-brand', C.knownValues(state, 'brand')) + '</label>' +
      '<label class="field">' + esc(t('model')) + '<input name="model" maxlength="60" value="' + esc(it.model) + '" autocomplete="off"></label></div>' +
      '<fieldset><legend>' + esc(t('category')) + ' <small class="muted" id="cat-guess"></small></legend><div class="icon-pick">' + C.CATEGORIES.map(function (k) {
        return '<label title="' + esc(t('cat_' + k)) + '"><input type="radio" name="category" value="' + k + '"' + (k === it.category ? ' checked' : '') + ' aria-label="' + esc(t('cat_' + k)) + '"><span>' + iconSvg(k) + '<small>' + esc(t('cat_' + k)) + '</small></span></label>';
      }).join('') + '</div></fieldset>' +
      '<div class="grid3"><label class="field">' + esc(t('bought')) + '<input type="date" name="date" value="' + esc(it.date) + '" max="' + d + '"><span class="error" data-err="date"></span></label>' +
      '<label class="field">' + esc(t('price')) + '<input name="price" inputmode="decimal" value="' + (it.price ? esc(C.toInput(it.price, it.currency)) : '') + '" placeholder="45 000"><span class="error" data-err="price"></span></label>' +
      '<label class="field">' + esc(t('currency')) + '<select name="currency">' + C.CURRENCIES.map(function (c) { return '<option' + (c === it.currency ? ' selected' : '') + '>' + c + '</option>'; }).join('') + '</select></label></div>' +
      '<div class="grid2"><label class="field">' + esc(t('store')) + '<input name="store" maxlength="60" value="' + esc(it.store) + '" list="dl-store" placeholder="' + esc(t('storePh')) + '" autocomplete="off">' + datalist('dl-store', C.knownValues(state, 'store')) + '</label>' +
      '<label class="field">' + esc(t('room')) + '<input name="room" maxlength="40" value="' + esc(it.room) + '" list="dl-room" placeholder="' + esc(t('roomPh')) + '" autocomplete="off">' + datalist('dl-room', C.knownValues(state, 'room').concat(I.rooms(lang)).filter(function (v, i, a) { return a.indexOf(v) === i; })) + '</label></div>' +
      '<fieldset><legend>' + esc(t('returnWindow')) + '</legend><div class="chips" data-pick="returnDays">' + C.RETURN_PICKS.map(function (n) {
        return '<button type="button" class="chip' + (n === it.returnDays ? ' on' : '') + '" data-v="' + n + '">' + esc(n ? t('daysShort', { n: n }) : t('pickNone')) + '</button>';
      }).join('') + '<label class="inline-num"><input name="returnDays" type="number" min="0" max="365" inputmode="numeric" value="' + it.returnDays + '" aria-label="' + esc(t('returnDaysAria')) + '"> ' + esc(t('days')) + '</label></div>' +
      '<span class="error" data-err="returnDays"></span></fieldset>' +
      '<fieldset><legend>' + esc(t('warranty')) + '</legend><div class="chips" data-pick="warrantyMonths">' + C.WARRANTY_PICKS.map(function (m) {
        return '<button type="button" class="chip' + (m === it.warrantyMonths ? ' on' : '') + '" data-v="' + m + '">' + esc(pickLabel(m)) + '</button>';
      }).join('') + '<label class="inline-num"><input name="warrantyMonths" type="number" min="0" max="600" inputmode="numeric" value="' + (life ? '' : it.warrantyMonths) + '"' + (life ? ' disabled' : '') + ' aria-label="' + esc(t('monthsAria')) + '"> ' + esc(t('months')) + '</label></div>' +
      '<input type="hidden" name="lifetime" value="' + (life ? '1' : '') + '"><span class="error" data-err="warrantyMonths"></span></fieldset>' +
      '<details class="more"' + (it.extraMonths ? ' open' : '') + '><summary>' + esc(t('extendedQ')) + '</summary><div class="grid2">' +
      '<label class="field">' + esc(t('extraMonths')) + '<input name="extraMonths" type="number" min="0" max="600" inputmode="numeric" value="' + (it.extraMonths || '') + '" placeholder="12"><span class="error" data-err="extraMonths"></span></label>' +
      '<label class="field">' + esc(t('extraBy')) + '<input name="extraBy" maxlength="60" value="' + esc(it.extraBy) + '" placeholder="' + esc(t('extraByPh')) + '"></label></div></details>' +
      '<p class="preview" id="cover-preview" aria-live="polite"></p>' +
      '<label class="field">' + esc(t('serial')) + '<input name="serial" maxlength="80" value="' + esc(it.serial) + '" autocomplete="off" spellcheck="false" placeholder="' + esc(t('serialPh')) + '"></label>' +
      '<label class="field">' + esc(t('notes')) + '<textarea name="notes" rows="2" maxlength="800" placeholder="' + esc(t('notesPh')) + '">' + esc(it.notes) + '</textarea></label>' +
      (isNew ? '<label class="check"><input type="checkbox" name="photoNext" checked> ' + esc(t('photoNext')) + '</label>' : '') +
      '<div class="row end actions"><button type="button" class="btn" data-act="close">' + esc(t('cancel')) + '</button><button class="btn primary" type="submit">' + esc(t(isNew ? 'addItem' : 'save')) + '</button></div></form>';
    openDialog(t(isNew ? 'newItemTitle' : 'editItemTitle'), body, function (el) {
      var f = $('#item-form', el);
      var catTouched = !isNew;
      var read = function () {
        var lifeOn = fld(f, 'lifetime').value === '1';
        return {
          name: fld(f, 'name').value, brand: fld(f, 'brand').value, model: fld(f, 'model').value, serial: fld(f, 'serial').value,
          store: fld(f, 'store').value, room: fld(f, 'room').value, date: fld(f, 'date').value, price: fld(f, 'price').value, currency: fld(f, 'currency').value,
          warrantyMonths: lifeOn ? C.LIFETIME : fld(f, 'warrantyMonths').value, returnDays: fld(f, 'returnDays').value,
          extraMonths: fld(f, 'extraMonths').value, extraBy: fld(f, 'extraBy').value, notes: fld(f, 'notes').value,
          category: (f.querySelector('[name="category"]:checked') || {}).value
        };
      };
      var preview = function () {
        var r = C.validate(read(), today());
        var box = $('#cover-preview', f);
        if (r.errors) { box.textContent = ''; return; }
        var x = r.item, bits = [];
        if (x.returnDays) bits.push(t('prevReturn', { date: fmtLong(C.returnEnd(x)) }));
        var end = C.coverEnd(x);
        bits.push(end === 'lifetime' ? t('lifetime') : end ? t('prevCover', { date: fmtLong(end) }) : t('noWarranty'));
        box.textContent = bits.join(' · ');
      };
      var syncChips = function (group) {
        var input = fld(f, group);
        var v = group === 'warrantyMonths' && fld(f, 'lifetime').value === '1' ? String(C.LIFETIME) : String(input.value === '' ? 0 : +input.value);
        $$('[data-pick="' + group + '"] .chip', f).forEach(function (c) { c.classList.toggle('on', c.getAttribute('data-v') === v); });
      };
      $$('[data-pick] .chip', f).forEach(function (chip) {
        chip.addEventListener('click', function () {
          var group = chip.parentNode.getAttribute('data-pick');
          var v = +chip.getAttribute('data-v');
          if (group === 'warrantyMonths') {
            var on = v === C.LIFETIME;
            fld(f, 'lifetime').value = on ? '1' : '';
            fld(f, 'warrantyMonths').disabled = on;
            fld(f, 'warrantyMonths').value = on ? '' : v;
            if (on) fld(f, 'extraMonths').value = '';
          } else fld(f, group).value = v;
          syncChips(group);
          preview();
        });
      });
      ['returnDays', 'warrantyMonths'].forEach(function (g) { fld(f, g).addEventListener('input', function () { syncChips(g); }); });
      f.addEventListener('input', preview);
      f.addEventListener('change', preview);
      preview();
      fld(f, 'name').addEventListener('input', function (e) {
        var g = C.guessCategory(e.target.value + ' ' + fld(f, 'brand').value);
        if (g && !catTouched) { var r = f.querySelector('[name="category"][value="' + g + '"]'); if (r) r.checked = true; $('#cat-guess', f).textContent = t('guessed'); }
      });
      $$('[name="category"]', f).forEach(function (r) { r.addEventListener('change', function () { catTouched = true; $('#cat-guess', f).textContent = ''; }); });
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        var data = read();
        if (isNew) {
          var r0 = C.validate(data, today());
          if (r0.errors) { showErrors(f, r0.errors); return; }
          var wantPhoto = fld(f, 'photoNext') && fld(f, 'photoNext').checked;
          closeDialog();
          var made = null;
          change(t('added', { name: r0.item.name }), function () { made = C.addItem(state, data, today()).item; });
          if (made) { location.hash = '#/item/' + encodeURIComponent(made.id); if (wantPhoto) setTimeout(function () { var inp = $('[data-photo-for]'); if (inp) inp.click(); }, 60); }
        } else {
          var r1 = C.validate(data, today());
          if (r1.errors) { showErrors(f, r1.errors); return; }
          var test = JSON.parse(JSON.stringify(state));
          var r2 = C.updateItem(test, it.id, data, today());
          if (r2.errors) { showErrors(f, r2.errors); return; }
          closeDialog();
          change(t('itemSaved'), function () { C.updateItem(state, it.id, data, today()); });
        }
      });
    });
  }

  function logForm(it, kind) {
    var d = today();
    var body = '<form id="log-form" class="k-' + (kind || 'repair') + '" novalidate>' +
      radios('kind', C.LOG_KINDS, kind || 'repair', function (v) { return t('kind_' + v); }) +
      '<label class="field"><span class="only-repair">' + esc(t('logWhatRepair')) + '</span><span class="only-claim">' + esc(t('logWhatClaim')) + '</span><span class="only-note">' + esc(t('logWhatNote')) + '</span>' +
      '<input name="text" maxlength="300" autocomplete="off" autofocus><span class="error" data-err="text"></span></label>' +
      '<div class="grid2"><label class="field">' + esc(t('date')) + '<input type="date" name="date" value="' + d + '" min="' + esc(it.date) + '" max="' + d + '"><span class="error" data-err="date"></span></label>' +
      '<label class="field not-note">' + esc(t('costLabel', { cur: it.currency })) + '<input name="cost" inputmode="decimal" placeholder="0"><span class="error" data-err="cost"></span></label></div>' +
      '<label class="check not-note"><input type="checkbox" name="covered"' + (C.coverage(it, d, state.settings.soonDays).key !== 'expired' && C.coverEnd(it) ? ' checked' : '') + '> ' + esc(t('coveredQ')) + '</label>' +
      '<label class="field not-note">' + esc(t('byWhom')) + '<input name="by" maxlength="60" value="' + esc(it.store) + '" autocomplete="off"></label>' +
      '<div class="row end actions"><button type="button" class="btn" data-act="close">' + esc(t('cancel')) + '</button><button class="btn primary" type="submit">' + esc(t('addEntry')) + '</button></div></form>';
    openDialog(t('logTitle', { name: it.name }), body, function (el) {
      var f = $('#log-form', el);
      var sync = function () { f.className = 'k-' + f.querySelector('[name="kind"]:checked').value; };
      $$('[name="kind"]', f).forEach(function (r) { r.addEventListener('change', sync); });
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        var data = { kind: f.querySelector('[name="kind"]:checked').value, text: fld(f, 'text').value, date: fld(f, 'date').value, cost: fld(f, 'cost').value, covered: fld(f, 'covered').checked, by: fld(f, 'by').value };
        var probe = JSON.parse(JSON.stringify(state));
        var r = C.addLog(probe, it.id, data, today());
        if (r.error) {
          var errs = {};
          errs[r.error === 'needText' ? 'text' : r.error === 'badCost' ? 'cost' : 'date'] = r.error;
          showErrors(f, errs);
          return;
        }
        closeDialog();
        change(t('entryAdded'), function () { C.addLog(state, it.id, data, today()); });
      });
    });
  }

  function archiveForm(it) {
    var d = today();
    var body = '<form id="archive-form" novalidate><p class="muted">' + esc(t('letGoHint')) + '</p>' +
      radios('why', C.ARCHIVE_WHY, 'sold', function (v) { return t('why_' + v); }) +
      '<label class="field">' + esc(t('date')) + '<input type="date" name="date" value="' + d + '" min="' + esc(it.date) + '" max="' + d + '"><span class="error" data-err="date"></span></label>' +
      '<div class="row end actions"><button type="button" class="btn" data-act="close">' + esc(t('cancel')) + '</button><button class="btn primary" type="submit">' + esc(t('letGo')) + '</button></div></form>';
    openDialog(t('letGoTitle', { name: it.name }), body, function (el) {
      var f = $('#archive-form', el);
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        var date = fld(f, 'date').value || d, why = f.querySelector('[name="why"]:checked').value;
        if (!C.isISO(date) || date < it.date || date > d) { showErrors(f, { date: 'badDate' }); return; }
        closeDialog();
        change(t('archived', { name: it.name }), function () { C.archive(state, it.id, date, why); });
      });
    });
  }

  /* ---------- Claim helper: a clear, polite message for the shop or the maker ---------- */

  function claimText(it, o) {
    var L = o.lang;
    var tt = function (k, v) { return I.t(L, k, v); };
    var what = [it.brand, it.model].filter(Boolean).join(' ');
    var lines = [tt('claimHello')];
    lines.push(tt(it.store ? 'claimBoughtAt' : 'claimBought', {
      item: it.name + (what ? ' (' + what + ')' : ''), store: it.store, date: fmtLong(it.date, L)
    }) + (it.price ? ' ' + tt('claimPrice', { price: fmtMoney(it.price, it.currency, L) }) : ''));
    if (o.serial && it.serial) lines.push(tt('claimSerial', { serial: it.serial }));
    var c = C.coverage(it, today(), state.settings.soonDays);
    if (c.key === 'lifetime') lines.push(tt('claimLifetime'));
    else if (c.key !== 'expired' && c.key !== 'none') lines.push(tt('claimCover', { date: fmtLong(c.end, L) }));
    lines.push(tt('claimProblem', { problem: String(o.problem || '').trim() || tt('claimProblemPh') }));
    lines.push(tt('claimAsk_' + o.ask));
    if (it.photos.length) lines.push(tt('claimReceipt'));
    lines.push(tt('claimThanks'));
    return lines.join('\n\n');
  }

  function claimForm(it) {
    var d = today();
    var c = C.coverage(it, d, state.settings.soonDays);
    var r = C.returnInfo(it, d);
    var warn = '';
    if (r.open) warn = '<p class="callout good">' + esc(t('claimReturnOpen', { date: fmtLong(r.end) })) + '</p>';
    else if (c.key === 'expired') warn = '<p class="callout">' + esc(t('claimExpired', { date: fmtLong(c.end) })) + '</p>';
    else if (c.key === 'none') warn = '<p class="callout">' + esc(t('claimNone')) + '</p>';
    var body = '<form id="claim-form" novalidate>' + warn +
      '<label class="field">' + esc(t('problemLabel')) + '<textarea name="problem" rows="3" maxlength="300" placeholder="' + esc(t('problemPh')) + '" autofocus></textarea></label>' +
      '<fieldset><legend>' + esc(t('askLabel')) + '</legend>' + radios('ask', ['repair', 'replace', 'refund'], r.open ? 'refund' : 'repair', function (v) { return t('ask_' + v); }) + '</fieldset>' +
      '<div class="grid2"><label class="field">' + esc(t('msgLang')) + '<select name="mlang">' + Object.keys(I.LANGS).map(function (k) { return '<option value="' + k + '"' + (k === lang ? ' selected' : '') + '>' + I.LANGS[k].name + '</option>'; }).join('') + '</select></label>' +
      (it.serial ? '<label class="check"><input type="checkbox" name="serial" checked> ' + esc(t('includeSerial')) + '</label>' : '<span></span>') + '</div>' +
      '<pre class="message" id="claim-preview" dir="auto"></pre>' +
      '<label class="check"><input type="checkbox" name="logIt" checked> ' + esc(t('logClaim')) + '</label>' +
      (it.photos.length ? '<p class="hint">' + esc(t('attachHint')) + '</p>' : '') +
      '<div class="row end actions"><button type="button" class="btn" data-act="close">' + esc(t('cancel')) + '</button>' +
      '<button type="button" class="btn" id="claim-copy">' + SVG.copy + esc(t('copy')) + '</button>' +
      (navigator.share ? '<button type="button" class="btn primary" id="claim-share">' + esc(t('share')) + '</button>' : '') + '</div></form>';
    openDialog(t('claimTitle', { name: it.name }), body, function (el) {
      var f = $('#claim-form', el);
      var read = function () {
        return { lang: fld(f, 'mlang').value, ask: f.querySelector('[name="ask"]:checked').value, serial: fld(f, 'serial') ? fld(f, 'serial').checked : false, problem: fld(f, 'problem').value };
      };
      var draw = function () {
        var o = read();
        var pre = $('#claim-preview', f);
        pre.textContent = claimText(it, o);
        pre.setAttribute('dir', I.LANGS[o.lang].dir);
      };
      f.addEventListener('input', draw);
      f.addEventListener('change', draw);
      draw();
      var finish = function (how) {
        var o = read();
        var text = claimText(it, o);
        var logIt = fld(f, 'logIt').checked;
        sendText(t('claimTitle', { name: it.name }), text, how, function () {
          closeDialog();
          if (logIt) change(t(how === 'share' ? 'claimShared' : 'claimCopied'), function () {
            C.addLog(state, it.id, { kind: 'claim', text: String(o.problem || '').trim() || t('ask_' + o.ask), date: today(), by: it.store }, today());
          });
          else toast(t(how === 'share' ? 'claimShared' : 'claimCopied'));
        });
      };
      $('#claim-copy', f).addEventListener('click', function () { finish('copy'); });
      if ($('#claim-share', f)) $('#claim-share', f).addEventListener('click', function () { finish('share'); });
    });
  }

  /* ---------- Photos ---------- */

  function addPhoto(it, file) {
    if (it.photos.length >= MAX_PHOTOS) { toast(t('photoLimit', { n: MAX_PHOTOS })); return; }
    readImage(file).then(function (data) {
      var id = 'p' + C.uid();
      return Photos.put(id, data).then(function (ok) {
        if (!ok) { toast(t('photoSaveFailed')); return; }
        change(t('photoAdded'), function () { var cur = C.byId(state, it.id); if (cur) cur.photos.push(id); });
      });
    }, function (err) {
      toast(t(err && err.message === 'tooBig' ? 'photoTooBig' : 'photoBad'));
    });
  }

  function viewPhoto(it, pid) {
    var src = Photos.cache[pid];
    var i = it.photos.indexOf(pid);
    var body = '<div class="viewer">' + (src ? '<img alt="' + esc(t('receiptOf', { name: it.name })) + '" src="' + esc(src) + '">' : '<p class="empty">' + esc(t('photoMissing')) + '</p>') + '</div>' +
      '<div class="row between actions">' +
      '<div class="row">' + (it.photos.length > 1 ? '<button class="btn" id="ph-prev">' + esc(t('prev')) + '</button><button class="btn" id="ph-next">' + esc(t('next')) + '</button>' : '') + '</div>' +
      '<div class="row">' + (src ? '<a class="btn" id="ph-save" href="' + esc(src) + '" download="' + esc(fileName(it.name) + '-' + (i + 1)) + '.jpg">' + esc(t('savePhoto')) + '</a>' : '') +
      (!it.archived ? '<button class="btn danger" id="ph-del">' + esc(t('removePhoto')) + '</button>' : '') + '</div></div>';
    openDialog(t('photoNofM', { n: i + 1, m: it.photos.length }), body, function (el) {
      var go = function (k) { var j = (i + k + it.photos.length) % it.photos.length; viewPhoto(it, it.photos[j]); };
      if ($('#ph-prev', el)) { $('#ph-prev', el).addEventListener('click', function () { go(-1); }); $('#ph-next', el).addEventListener('click', function () { go(1); }); }
      if ($('#ph-del', el)) $('#ph-del', el).addEventListener('click', function () {
        closeDialog();
        change(t('photoRemoved'), function () { var cur = C.byId(state, it.id); cur.photos = cur.photos.filter(function (p) { return p !== pid; }); });
      });
    }, 'wide');
  }

  function fileName(s) { return String(s).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').slice(0, 40) || 'receipt'; }

  /* ---------- Settings, samples, files ---------- */

  function settingsDialog() {
    var body = '<fieldset><legend>' + esc(t('theme')) + '</legend>' + radios('theme', ['system', 'light', 'dark'], prefs.theme || 'system', function (v) { return t('theme_' + v); }) + '</fieldset>' +
      '<label class="field">' + esc(t('mainCurrency')) + '<select id="set-currency">' + C.CURRENCIES.map(function (c) { return '<option' + (c === state.settings.currency ? ' selected' : '') + '>' + c + '</option>'; }).join('') + '</select>' +
      '<span class="hint">' + esc(t('currencyHint')) + '</span></label>' +
      '<fieldset><legend>' + esc(t('soonLabel')) + '</legend>' + radios('soon', [30, 60, 90], state.settings.soonDays, function (v) { return t('daysShort', { n: v }); }) + '<span class="hint">' + esc(t('soonHint')) + '</span></fieldset>' +
      '<fieldset><legend>' + esc(t('returnSoonLabel')) + '</legend>' + radios('rsoon', [1, 3, 7], state.settings.returnSoon, function (v) { return t('daysShort', { n: v }); }) + '</fieldset>' +
      '<h3>' + esc(t('dataTitle')) + '</h3><div class="row"><button class="btn" data-act="export">' + esc(t('exportData')) + '</button>' +
      '<label class="btn file">' + esc(t('importData')) + '<input type="file" id="import-file" accept="application/json,.json"></label>' +
      '<button class="btn" data-act="export-ics">' + esc(t('exportICS')) + '</button><button class="btn" data-act="export-csv">' + esc(t('exportCSV')) + '</button>' +
      '<button class="btn danger" data-act="erase">' + esc(t('eraseAll')) + '</button></div>' +
      '<p class="hint">' + esc(t('backupHint')) + '</p><p class="hint">' + esc(t('keysHint')) + '</p>';
    openDialog(t('settings'), body, function (el) {
      $$('[name="theme"]', el).forEach(function (r) { r.addEventListener('change', function () { prefs.theme = r.value; savePrefs(); applyTheme(); }); });
      $$('[name="soon"]', el).forEach(function (r) { r.addEventListener('change', function () { state.settings.soonDays = +r.value; save(); render(); }); });
      $$('[name="rsoon"]', el).forEach(function (r) { r.addEventListener('change', function () { state.settings.returnSoon = +r.value; save(); render(); }); });
      $('#set-currency', el).addEventListener('change', function (e) { state.settings.currency = e.target.value; save(); render(); });
      $('#import-file', el).addEventListener('change', function (e) {
        var file = e.target.files && e.target.files[0];
        if (!file) return;
        var reader = new FileReader();
        reader.onload = function () {
          var data;
          try { data = C.readBackup(JSON.parse(reader.result)); } catch (err) { data = null; }
          if (!data) { toast(t('importBad')); return; }
          closeDialog();
          Promise.all(Object.keys(data.photos).map(function (k) { return Photos.put(k, data.photos[k]); })).then(function () {
            change(t('importDone', { n: data.state.items.length }), function () { state = data.state; });
          });
        };
        reader.readAsText(file);
      });
    });
  }

  // A small drawn receipt, so the examples have something to open. Skipped where the browser cannot draw.
  function drawReceipt(S, x) {
    var cv = document.createElement('canvas');
    var ctx = null;
    try { ctx = cv.getContext && cv.getContext('2d'); } catch (e) { ctx = null; }
    if (!ctx) return null;
    cv.width = 420; cv.height = 560;
    ctx.fillStyle = '#f7f5ef'; ctx.fillRect(0, 0, 420, 560);
    ctx.fillStyle = '#2b2a26'; ctx.textAlign = 'center';
    ctx.font = 'bold 26px sans-serif'; ctx.fillText(x.store, 210, 60);
    ctx.font = '15px sans-serif'; ctx.fillText(fmtLong(x.date), 210, 88);
    ctx.strokeStyle = '#bbb'; ctx.setLineDash([6, 5]); ctx.beginPath(); ctx.moveTo(30, 112); ctx.lineTo(390, 112); ctx.stroke();
    ctx.textAlign = 'start'; ctx.font = '17px sans-serif';
    ctx.fillText(x.name, 36, 152);
    ctx.textAlign = 'end'; ctx.fillText(fmtMoney(x.price, x.currency), 384, 152);
    ctx.textAlign = 'start'; ctx.font = '14px sans-serif'; ctx.fillStyle = '#6b6960';
    if (x.serial) ctx.fillText('S/N ' + x.serial, 36, 178);
    ctx.fillText(S.receiptWarranty, 36, 204);
    ctx.beginPath(); ctx.moveTo(30, 236); ctx.lineTo(390, 236); ctx.stroke();
    ctx.fillStyle = '#2b2a26'; ctx.font = 'bold 19px sans-serif'; ctx.fillText(S.receiptTotal, 36, 274);
    ctx.textAlign = 'end'; ctx.fillText(fmtMoney(x.price, x.currency), 384, 274);
    ctx.textAlign = 'center'; ctx.font = '14px sans-serif'; ctx.fillStyle = '#6b6960'; ctx.fillText(S.receiptThanks, 210, 330);
    for (var i = 0; i < 46; i++) { ctx.fillStyle = i % 3 ? '#2b2a26' : '#f7f5ef'; ctx.fillRect(70 + i * 6, 380, (i % 4) + 2, 70); }
    try { return cv.toDataURL('image/jpeg', 0.8); } catch (e) { return null; }
  }

  function loadSample() {
    var d = today();
    var S = I.sample(lang);
    var next = C.emptyState();
    next.settings = state.settings;
    var ago = function (n) { return C.addDays(d, -n); };
    var cur = state.settings.currency;
    var k = function (dzd) { return cur === 'DZD' ? dzd * 100 : Math.max(500, Math.round(dzd / 150) * 100); };
    var pending = [];
    var add = function (x, pic) {
      var r = C.addItem(next, x, d).item;
      if (pic) {
        var data = drawReceipt(S, r);
        if (data) { var id = 'p' + C.uid(); r.photos.push(id); pending.push(Photos.put(id, data)); }
      }
      return r;
    };
    add({ name: S.phone, brand: 'Samsung', model: 'Galaxy A55', serial: 'R58W31KQ2LM', store: S.store1, room: S.rooms[0], category: 'phone', date: ago(12), price: k(72000), currency: cur, returnDays: 14, warrantyMonths: 12, extraMonths: 12, extraBy: S.store1 }, true);
    var wm = add({ name: S.washer, brand: 'Condor', model: 'WF-8KG', serial: 'CDW8-220417', store: S.store2, room: S.rooms[1], category: 'appliance', date: ago(700), price: k(68000), currency: cur, warrantyMonths: 24, notes: S.washerNote }, true);
    C.addLog(next, wm.id, { kind: 'claim', text: S.washerClaim, date: ago(320), by: S.store2 }, d);
    C.addLog(next, wm.id, { kind: 'repair', text: S.washerFix, date: ago(310), cost: k(14500), covered: true, by: S.service }, d);
    add({ name: S.headphones, brand: 'Sony', model: 'WH-CH720N', store: S.store3, category: 'audio', date: ago(5), price: k(21000), currency: cur, returnDays: 7, warrantyMonths: 12 }, true);
    add({ name: S.laptop, brand: 'Lenovo', model: 'IdeaPad 5', serial: 'PF4KX92B', store: S.store1, room: S.rooms[2], category: 'computer', date: ago(390), price: k(145000), currency: cur, warrantyMonths: 24 });
    var fr = add({ name: S.fridge, brand: 'LG', store: S.store2, room: S.rooms[1], category: 'appliance', date: ago(1500), price: k(98000), currency: cur, warrantyMonths: 36 });
    C.addLog(next, fr.id, { kind: 'repair', text: S.fridgeFix, date: ago(200), cost: k(6000), covered: false, by: S.service }, d);
    add({ name: S.pan, brand: 'Tefal', store: S.store4, room: S.rooms[1], category: 'kitchen', date: ago(90), price: k(5500), currency: cur, warrantyMonths: C.LIFETIME });
    add({ name: S.sofa, store: S.store4, room: S.rooms[0], category: 'furniture', date: ago(240), price: k(85000), currency: cur, warrantyMonths: 0, returnDays: 0 });
    add({ name: S.drill, brand: 'Bosch', store: S.store5, room: S.rooms[3], category: 'tools', date: ago(680), price: k(16000), currency: cur, warrantyMonths: 24 });
    var old = add({ name: S.oldPhone, brand: 'Xiaomi', store: S.store1, category: 'phone', date: ago(1300), price: k(38000), currency: cur, warrantyMonths: 12 });
    C.archive(next, old.id, ago(14), 'sold');
    Promise.all(pending).then(function () { change(t('sampleLoaded'), function () { state = next; }); });
  }

  function sendText(title, text, how, done) {
    if (how === 'share' && navigator.share) {
      navigator.share({ title: title, text: text }).then(done, function (err) { if (err && err.name === 'AbortError') return; copyText(text, done); });
      return;
    }
    copyText(text, done);
  }
  function copyText(text, done) {
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text); done(); });
    else { fallbackCopy(text); done(); }
  }
  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); } catch (e) {}
    ta.remove();
  }
  function download(name, type, content) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([content], { type: type }));
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  function setLang(l) {
    lang = l;
    prefs.lang = l;
    savePrefs();
    applyLang();
    render();
  }

  function toast(msg, canUndo) {
    var el = $('#toast');
    $('#toast-msg').textContent = msg;
    $('#toast-undo').hidden = !canUndo;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.hidden = true; }, canUndo ? 6000 : 2600);
  }

  /* ---------- Events ---------- */

  function onClick(e) {
    var b = e.target.closest('[data-act]');
    if (!b) return;
    var act = b.getAttribute('data-act');
    var id = b.getAttribute('data-id');
    var it = id ? C.byId(state, id) : null;
    if (b.tagName === 'A' || b.closest('.card')) e.preventDefault();
    var d = today();
    switch (act) {
      case 'close': closeDialog(); break;
      case 'new': itemForm(); break;
      case 'sample': loadSample(); break;
      case 'cat': ui.cat = b.getAttribute('data-cat'); render(); break;
      case 'claim': if (it) claimForm(it); break;
      case 'log': if (it) logForm(it); break;
      case 'edit': if (it) itemForm(it); break;
      case 'archive': if (it) archiveForm(it); break;
      case 'unarchive': if (it) change(t('broughtBack', { name: it.name }), function () { C.unarchive(state, it.id); }); break;
      case 'view-photo': if (it) viewPhoto(it, b.getAttribute('data-pid')); break;
      case 'copy-serial': if (it) copyText(it.serial, function () { toast(t('serialCopied')); }); break;
      case 'del-log': if (it) change(t('entryRemoved'), function () { C.removeLog(state, it.id, b.getAttribute('data-eid')); }); break;
      case 'delete':
        if (it) confirmDialog(t('deleteQ', { name: it.name }), t('deleteHint'), t('delete'), function () {
          change(t('deleted', { name: it.name }), function () { C.removeItem(state, it.id); location.hash = '#/'; });
        });
        break;
      case 'export':
        download('keeply-backup-' + d + '.json', 'application/json', JSON.stringify(Object.assign({ exported: new Date().toISOString() }, C.makeBackup(state, Photos.cache))));
        break;
      case 'export-csv': download('keeply-' + d + '.csv', 'text/csv', C.toCSV(state)); break;
      case 'export-ics': {
        var n = C.timeline(state, d, 600).length;
        if (!n) { toast(t('noDates')); break; }
        download('keeply-dates.ics', 'text/calendar', C.toICS(state, d, function (x) { return t('ics_' + x.kind, { name: x.item.name }); }));
        toast(t('icsDone', { n: n }));
        break;
      }
      case 'erase':
        confirmDialog(t('eraseQ'), t('eraseHint'), t('eraseAll'), function () {
          change(t('erased'), function () { var st = state.settings; state = C.emptyState(); state.settings = st; });
        });
        break;
    }
  }

  function onInput(e) {
    if (e.target.id === 'q') { ui.q = e.target.value; $('#home-list').innerHTML = homeList(today()); }
  }
  function onChange(e) {
    var el = e.target;
    if (el.id === 'room-filter') { ui.room = el.value; $('#home-list').innerHTML = homeList(today()); return; }
    if (el.hasAttribute && el.hasAttribute('data-photo-for')) {
      var it = C.byId(state, el.getAttribute('data-photo-for'));
      var file = el.files && el.files[0];
      if (it && file) addPhoto(it, file);
      el.value = '';
    }
  }

  function init() {
    loadAll();
    applyTheme();
    applyLang();
    render();
    Photos.open().then(function () { return Photos.loadAll(); }).then(function () {
      Photos.prune(C.photoIds(state));
      render();
    });
    document.addEventListener('click', onClick);
    document.addEventListener('input', onInput);
    document.addEventListener('change', onChange);
    $('#lang').addEventListener('change', function (e) { setLang(e.target.value); });
    $('#theme-btn').addEventListener('click', function () {
      var dark = document.documentElement.dataset.theme === 'dark' || (!document.documentElement.dataset.theme && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
      prefs.theme = dark ? 'light' : 'dark';
      savePrefs();
      applyTheme();
    });
    $('#settings-btn').addEventListener('click', settingsDialog);
    $('#add-btn').addEventListener('click', function () { itemForm(null, ui.cat ? { category: ui.cat } : ui.room ? { room: ui.room } : null); });
    $('#dialog-x').addEventListener('click', closeDialog);
    $('#backdrop').addEventListener('click', closeDialog);
    $('#toast-undo').addEventListener('click', function () { $('#toast').hidden = true; undo(); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !$('#dialog').hidden) { closeDialog(); return; }
      var tag = (e.target.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.ctrlKey || e.metaKey || e.altKey || !$('#dialog').hidden) return;
      if (e.key === 'n' || e.key === 'N') { e.preventDefault(); itemForm(); }
      else if (e.key === 'h' || e.key === 'H') location.hash = '#/';
      else if (e.key === 'c' || e.key === 'C') location.hash = '#/coming';
      else if (e.key === 's' || e.key === 'S') location.hash = '#/stats';
      else if (e.key === '/' && $('#q')) { e.preventDefault(); $('#q').focus(); }
      else if ((e.key === 'z' || e.key === 'Z') && undoStack.length) undo();
    });
    window.addEventListener('hashchange', function () { render(); window.scrollTo(0, 0); });
    window.addEventListener('storage', function (e) { if (e.key === DATA_KEY) { loadAll(); render(); } });
    var day = today();
    setInterval(function () { if (today() !== day) { day = today(); render(); } }, 60000);
    if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(function () {});
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
