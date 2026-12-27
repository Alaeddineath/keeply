'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const I = require('../i18n.js');
const C = require('../core.js');

const langs = Object.keys(I.LANGS);
const en = I.STRINGS.en;
const holes = (v) => (typeof v === 'object' ? Object.values(v).join(' ') : v).match(/\{\w+\}/g) || [];

test('every language has every string, with the same placeholders', () => {
  for (const lang of langs) {
    const table = I.STRINGS[lang];
    assert.deepEqual(Object.keys(table).sort(), Object.keys(en).sort(), lang);
    for (const key of Object.keys(en)) {
      assert.equal(typeof table[key], typeof en[key], `${lang}.${key}`);
      const want = new Set(holes(en[key]).filter((h) => h !== '{n}'));
      const got = new Set(holes(table[key]).filter((h) => h !== '{n}'));
      assert.deepEqual([...got].sort(), [...want].sort(), `${lang}.${key}`);
      if (typeof en[key] === 'object') assert.ok(table[key].other, `${lang}.${key} needs an "other" form`);
      assert.ok(String(typeof table[key] === 'object' ? table[key].other : table[key]).trim(), `${lang}.${key} is empty`);
    }
  }
});

test('Arabic plurals cover every form the language uses', () => {
  for (const [key, v] of Object.entries(I.STRINGS.ar)) {
    if (typeof v !== 'object') continue;
    for (const form of ['zero', 'one', 'two', 'few', 'many', 'other']) assert.ok(v[form], `ar.${key}.${form}`);
  }
});

test('plural forms follow each language', () => {
  assert.equal(I.t('en', 'daysN', { n: 1 }), '1 day');
  assert.equal(I.t('en', 'thingsN', { n: 0 }), '0 things');
  assert.equal(I.t('fr', 'thingsN', { n: 0 }), '0 achat');
  assert.equal(I.t('fr', 'monthsN', { n: 3 }), '3 mois');
  assert.equal(I.t('ar', 'monthsN', { n: 2 }), 'شهران');
  assert.equal(I.t('ar', 'daysN', { n: 5 }), '5 أيام');
  assert.equal(I.t('ar', 'daysN', { n: 12 }), '12 يومًا');
  assert.equal(I.t('ar', 'yearsN', { n: 1 }), 'سنة');
  assert.equal(I.t('en', 'returnUntil', { n: 14, date: '3 Jan' }), '14 days, until 3 Jan');
});

test('missing keys fall back to English, then to the key itself', () => {
  assert.equal(I.t('xx', 'save'), 'Save');
  assert.equal(I.t('fr', 'no_such_key'), 'no_such_key');
  assert.equal(I.t('ar', 'added', { name: 'الثلاجة' }), 'أُضيف الثلاجة');
});

test('language, rooms and examples suit the person', () => {
  assert.equal(I.detect(['ar-DZ', 'fr']), 'ar');
  assert.equal(I.detect(['de-DE', 'fr-CA']), 'fr');
  assert.equal(I.detect(['de']), 'en');
  for (const lang of langs) {
    const s = I.sample(lang);
    assert.ok(s.rooms.length >= 4, lang);
    assert.equal(I.rooms(lang).length, s.rooms.length);
    for (const k of ['phone', 'washer', 'headphones', 'laptop', 'fridge', 'pan', 'sofa', 'drill', 'oldPhone', 'service', 'washerNote', 'washerClaim',
      'washerFix', 'fridgeFix', 'receiptWarranty', 'receiptTotal', 'receiptThanks', 'store1', 'store2', 'store3', 'store4', 'store5']) assert.ok(s[k], `${lang}.${k}`);
  }
  // The example names are guessed into the right category, so the form behaves the same as the examples.
  assert.equal(C.guessCategory(I.sample('fr').washer), 'appliance');
  assert.equal(C.guessCategory(I.sample('ar').fridge), 'appliance');
  assert.equal(C.guessCategory(I.sample('en').drill), 'tools');
});

test('the claim message has every part in every language', () => {
  for (const lang of langs) {
    const s = I.STRINGS[lang];
    assert.match(s.claimBoughtAt, /\{store\}/);
    assert.match(s.claimBoughtAt, /\{item\}/);
    assert.match(s.claimProblem, /\{problem\}/);
    for (const a of ['repair', 'replace', 'refund']) { assert.ok(s['claimAsk_' + a], `${lang} claimAsk_${a}`); assert.ok(s['ask_' + a], `${lang} ask_${a}`); }
  }
});

test('every category, kind, reason and choice has a name in every language', () => {
  for (const lang of langs) {
    const s = I.STRINGS[lang];
    for (const k of C.CATEGORIES) assert.ok(s['cat_' + k], `${lang}.cat_${k}`);
    for (const k of C.LOG_KINDS) { assert.ok(s['kind_' + k], `${lang}.kind_${k}`); assert.ok(s['ev_' + k], `${lang}.ev_${k}`); }
    for (const k of C.ARCHIVE_WHY) assert.ok(s['why_' + k], `${lang}.why_${k}`);
    for (const k of C.GROUPS) assert.ok(s['group_' + k], `${lang}.group_${k}`);
  }
});

test('every string the page asks for exists, and none is left unused', () => {
  const root = path.join(__dirname, '..');
  const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const used = new Set();
  for (const m of app.matchAll(/\b(?:t|tt)\('([a-zA-Z0-9_]+)'(?!\s*\+)/g)) used.add(m[1]);
  for (const m of app.matchAll(/(?:t|tt)\([^()]*\?\s*'(\w+)'\s*:\s*'(\w+)'/g)) { used.add(m[1]); used.add(m[2]); }
  for (const m of app.matchAll(/(?:t|tt)\([^()]*\?\s*'(\w+)'\s*:\s*[^()]*\?\s*'(\w+)'\s*:\s*'(\w+)'/g)) { used.add(m[1]); used.add(m[2]); used.add(m[3]); }
  for (const m of html.matchAll(/data-i18n(?:-title|-aria)?="(\w+)"/g)) used.add(m[1]);
  // Keys the app builds from a name.
  C.CATEGORIES.forEach((k) => used.add('cat_' + k));
  C.LOG_KINDS.forEach((k) => { used.add('kind_' + k); used.add('ev_' + k); });
  C.ARCHIVE_WHY.forEach((k) => used.add('why_' + k));
  C.GROUPS.forEach((k) => used.add('group_' + k));
  ['repair', 'replace', 'refund'].forEach((k) => { used.add('ask_' + k); used.add('claimAsk_' + k); });
  ['covered', 'endingSoon', 'lifetime', 'expired', 'none'].forEach((k) => used.add('mix_' + k));
  ['return', 'warranty', 'baseEnds', 'extraEnds'].forEach((k) => { used.add('tl_' + k); used.add('ics_' + k); });
  ['system', 'light', 'dark'].forEach((k) => used.add('theme_' + k));
  ['needName', 'badDate', 'dateFuture', 'badPrice', 'badMonths', 'extraLifetime', 'badDays', 'afterLog', 'needText', 'badCost', 'beforeBought'].forEach((k) => used.add(k));
  for (let i = 1; i <= 4; i++) used.add('pitch' + i);
  assert.deepEqual([...used].filter((k) => !(k in en)), [], 'strings that do not exist');
  assert.deepEqual(Object.keys(en).filter((k) => !used.has(k)), [], 'strings nobody uses');
});
