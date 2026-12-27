'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../core.js');

const TODAY = '2026-12-27';
const OPTS = { soonDays: 60, returnSoon: 3 };

function fresh(items) {
  const s = C.emptyState();
  (items || []).forEach((d) => {
    const r = C.addItem(s, Object.assign({ name: 'Kettle', date: '2026-06-01', price: '4 500', currency: 'DZD' }, d), TODAY);
    assert.ok(r.item, JSON.stringify(r.errors));
  });
  return s;
}

test('dates add up across months, years and leap days', () => {
  assert.equal(C.addDays('2026-12-30', 3), '2027-01-02');
  assert.equal(C.diffDays('2026-03-01', '2026-02-27'), -2);
  assert.equal(C.addMonths('2026-01-31', 1), '2026-02-28');
  assert.equal(C.addMonths('2028-01-31', 1), '2028-02-29');
  assert.equal(C.addMonths('2026-11-15', 3), '2027-02-15');
  assert.equal(C.shiftMonth('2026-01', -1), '2025-12');
  assert.ok(C.isISO('2028-02-29'));
  assert.ok(!C.isISO('2026-02-29'));
  assert.ok(!C.isISO('27/12/2026'));
});

test('time left is told in whole months and the days after them', () => {
  assert.deepEqual(C.span('2026-12-27', '2028-03-30'), { months: 15, days: 3 });
  assert.deepEqual(C.span('2026-12-27', '2026-12-27'), { months: 0, days: 0 });
  assert.deepEqual(C.span('2026-01-31', '2026-02-28'), { months: 1, days: 0 });
  assert.deepEqual(C.span('2026-12-27', '2026-12-01'), { months: 0, days: 0 });
});

test('prices are read the way people type them, in any of the three languages', () => {
  assert.equal(C.parseAmount('45000'), 4500000);
  assert.equal(C.parseAmount('45 000'), 4500000);
  assert.equal(C.parseAmount('1,299.99'), 129999);
  assert.equal(C.parseAmount('1.299,99'), 129999);
  assert.equal(C.parseAmount('٤٥٠٠٠'), 4500000);
  assert.equal(C.parseAmount('120k'), 12000000);
  assert.equal(C.parseAmount('300 DA'), 30000);
  assert.ok(Number.isNaN(C.parseAmount('abc')));
  assert.equal(C.toInput(129999, 'EUR'), '1299.99');
  assert.equal(C.toInput(4500000, 'DZD'), '45000');
});

test('new things are checked before they are kept', () => {
  const s = C.emptyState();
  let r = C.addItem(s, { name: '  ' }, TODAY);
  assert.equal(r.errors.name, 'needName');
  r = C.addItem(s, { name: 'TV', date: '2027-01-02' }, TODAY);
  assert.equal(r.errors.date, 'dateFuture');
  r = C.addItem(s, { name: 'TV', price: 'abc' }, TODAY);
  assert.equal(r.errors.price, 'badPrice');
  r = C.addItem(s, { name: 'TV', warrantyMonths: -5 }, TODAY);
  assert.equal(r.errors.warrantyMonths, 'badMonths');
  r = C.addItem(s, { name: 'TV', warrantyMonths: -1, extraMonths: 12 }, TODAY);
  assert.equal(r.errors.extraMonths, 'extraLifetime');
  r = C.addItem(s, { name: 'TV', returnDays: 400 }, TODAY);
  assert.equal(r.errors.returnDays, 'badDays');
  assert.equal(s.items.length, 0);
  r = C.addItem(s, { name: '  Samsung   washing machine ', price: '', warrantyMonths: '24', returnDays: '٧' }, TODAY);
  assert.equal(r.item.name, 'Samsung washing machine');
  assert.equal(r.item.date, TODAY, 'the date defaults to today');
  assert.equal(r.item.price, 0, 'the price can be left empty');
  assert.equal(r.item.warrantyMonths, 24);
  assert.equal(r.item.returnDays, 7, 'Arabic digits work in day counts');
  assert.equal(r.item.category, 'appliance', 'the category is guessed when none is picked');
  assert.equal(r.item.extraBy, '');
  assert.deepEqual(r.item.photos, []);
});

test('the last return day and the end of cover are worked out from the purchase date', () => {
  const s = fresh([{ name: 'Phone', date: '2026-12-20', returnDays: 14, warrantyMonths: 24, extraMonths: 12, extraBy: 'Store plus' }]);
  const it = s.items[0];
  assert.equal(C.returnEnd(it), '2027-01-03');
  assert.equal(C.baseEnd(it), '2028-12-19');
  assert.equal(C.coverEnd(it), '2029-12-19');
  it.warrantyMonths = 0;
  assert.equal(C.baseEnd(it), '');
  assert.equal(C.coverEnd(it), '2027-12-19', 'an extended warranty alone counts from the purchase');
  it.extraMonths = 0;
  assert.equal(C.coverEnd(it), '');
  it.warrantyMonths = C.LIFETIME;
  assert.equal(C.coverEnd(it), 'lifetime');
  it.returnDays = 0;
  assert.equal(C.returnEnd(it), '');
});

test('each thing gets one status, with the return window first when it is about to close', () => {
  const s = fresh([
    { name: 'A', date: '2026-12-01', returnDays: 28, warrantyMonths: 24 },   // returns until Dec 29: 2 days
    { name: 'B', date: '2026-12-20', returnDays: 30, warrantyMonths: 24 },   // returns open until Jan 19
    { name: 'C', date: '2025-01-15', warrantyMonths: 24 },                   // ends 2027-01-14: soon
    { name: 'D', date: '2026-01-10', warrantyMonths: 24 },                   // covered
    { name: 'E', date: '2026-02-01', warrantyMonths: -1 },                   // lifetime
    { name: 'F', date: '2023-05-01', warrantyMonths: 12 },                   // expired
    { name: 'G', date: '2026-05-01' }                                        // none
  ]);
  const key = (n) => C.status(s.items.find((i) => i.name === n), TODAY, OPTS).key;
  assert.equal(key('A'), 'returnSoon');
  assert.equal(key('B'), 'returnOpen');
  assert.equal(key('C'), 'endingSoon');
  assert.equal(key('D'), 'covered');
  assert.equal(key('E'), 'lifetime');
  assert.equal(key('F'), 'expired');
  assert.equal(key('G'), 'none');
  const st = C.status(s.items[0], TODAY, OPTS);
  assert.equal(st.days, 2);
  assert.equal(st.date, '2026-12-29');
  assert.equal(C.status(s.items[0], '2026-12-30', OPTS).key, 'covered', 'once the window closes the warranty takes over');
  assert.equal(C.status(s.items[2], TODAY, { soonDays: 14, returnSoon: 3 }).key, 'covered', 'the "soon" threshold is a setting');
  C.archive(s, s.items[3].id, TODAY, 'sold');
  assert.equal(key('D'), 'archived');
});

test('the home list is grouped and the most urgent comes first in each group', () => {
  const s = fresh([
    { name: 'Late cover', date: '2025-01-20', warrantyMonths: 24 },
    { name: 'Return soon', date: '2026-12-13', returnDays: 15 },
    { name: 'Long cover', date: '2026-10-01', warrantyMonths: 60 },
    { name: 'Short cover', date: '2026-10-01', warrantyMonths: 12 },
    { name: 'Forever', date: '2026-01-01', warrantyMonths: -1 },
    { name: 'Old', date: '2020-01-01', warrantyMonths: 12 },
    { name: 'Older', date: '2019-01-01', warrantyMonths: 12 },
    { name: 'Nothing', date: '2026-03-03' },
    { name: 'Gone', date: '2026-03-03', warrantyMonths: 24 }
  ]);
  C.archive(s, s.items[8].id, TODAY, 'lost');
  const g = C.grouped(s, TODAY, OPTS);
  const names = (k) => g[k].map((x) => x.it.name);
  assert.deepEqual(names('act'), ['Return soon', 'Late cover']);
  assert.deepEqual(names('covered'), ['Short cover', 'Long cover', 'Forever']);
  assert.deepEqual(names('expired'), ['Old', 'Older'], 'expired: most recently ended first');
  assert.deepEqual(names('none'), ['Nothing']);
  assert.ok(!Object.values(g).flat().some((x) => x.it.name === 'Gone'), 'things let go are left out');
});

test('coverage tells how far through the warranty you are and when the extended part starts', () => {
  const s = fresh([{ name: 'Laptop', date: '2025-01-01', warrantyMonths: 12, extraMonths: 24 }]);
  const c = C.coverage(s.items[0], TODAY, 60);
  assert.equal(c.key, 'covered');
  assert.equal(c.end, '2027-12-31');
  assert.ok(c.extended, 'past the maker\'s year, the extended cover is what protects it');
  assert.ok(c.frac > 0.6 && c.frac < 0.7);
  assert.ok(!C.coverage(s.items[0], '2025-06-01', 60).extended);
  assert.equal(C.coverage(s.items[0], '2028-01-01', 60).key, 'expired');
});

test('search looks at the name, brand, model, serial, store, room and notes, without caring about accents', () => {
  const s = fresh([
    { name: 'Réfrigérateur', brand: 'Condor', serial: 'SN-77821', room: 'Kitchen' },
    { name: 'Drill', brand: 'Bosch', store: 'Bricorama', category: 'tools', room: 'Garage' }
  ]);
  assert.equal(C.filterItems(s.items, { q: 'refrig' }).length, 1);
  assert.equal(C.filterItems(s.items, { q: '77821' })[0].brand, 'Condor');
  assert.equal(C.filterItems(s.items, { q: 'bosch brico' }).length, 1);
  assert.equal(C.filterItems(s.items, { q: 'bosch kitchen' }).length, 0);
  assert.equal(C.filterItems(s.items, { category: 'tools' }).length, 1);
  assert.equal(C.filterItems(s.items, { room: 'Kitchen' })[0].name, 'Réfrigérateur');
});

test('repairs, claims and notes are checked and kept in date order', () => {
  const s = fresh([{ name: 'Washer', date: '2026-01-10', warrantyMonths: 24 }]);
  const id = s.items[0].id;
  assert.equal(C.addLog(s, id, { kind: 'repair', text: 'Pump', date: '2025-12-01' }, TODAY).error, 'beforeBought');
  assert.equal(C.addLog(s, id, { kind: 'repair', text: 'Pump', date: '2027-02-01' }, TODAY).error, 'dateFuture');
  assert.equal(C.addLog(s, id, { kind: 'repair', text: '  ' }, TODAY).error, 'needText');
  assert.equal(C.addLog(s, id, { kind: 'repair', text: 'Pump', cost: 'x' }, TODAY).error, 'badCost');
  assert.equal(C.addLog(s, id, { kind: 'party', text: 'Pump' }, TODAY).error, 'badKind');
  assert.equal(C.addLog(s, 'nope', { kind: 'repair', text: 'Pump' }, TODAY).error, 'noItem');
  C.addLog(s, id, { kind: 'repair', text: 'Pump replaced', date: '2026-09-05', cost: '12 000', covered: true, by: 'Condor service' }, TODAY);
  C.addLog(s, id, { kind: 'claim', text: 'Leaks from the door', date: '2026-08-30' }, TODAY);
  const n = C.addLog(s, id, { kind: 'note', text: 'Door seal cleaned', date: '2026-11-01', cost: '500', covered: true }, TODAY);
  assert.equal(n.entry.cost, 0, 'notes carry no cost');
  assert.equal(n.entry.covered, false);
  C.addLog(s, id, { kind: 'repair', text: 'New hose', date: '2026-12-01', cost: '2 500' }, TODAY);
  assert.deepEqual(s.items[0].log.map((e) => e.kind), ['claim', 'repair', 'note', 'repair']);
  assert.ok(C.removeLog(s, id, n.entry.id));
  assert.ok(!C.removeLog(s, id, n.entry.id));
  assert.equal(s.items[0].log.length, 3);
  // The purchase date cannot move after the first repair.
  assert.equal(C.updateItem(s, id, Object.assign({}, s.items[0], { date: '2026-09-01' }), TODAY).errors.date, 'afterLog');
  assert.ok(C.updateItem(s, id, Object.assign({}, s.items[0], { date: '2026-02-01', name: 'Washing machine' }), TODAY).item);
  assert.equal(s.items[0].name, 'Washing machine');
});

test('the real cost of owning a thing adds paid repairs and counts what the warranty saved', () => {
  const s = fresh([{ name: 'Washer', date: '2026-01-10', price: '60 000', warrantyMonths: 24 }]);
  const id = s.items[0].id;
  C.addLog(s, id, { kind: 'repair', text: 'Pump', date: '2026-09-05', cost: '12 000', covered: true }, TODAY);
  C.addLog(s, id, { kind: 'repair', text: 'Hose', date: '2026-12-01', cost: '2 500' }, TODAY);
  C.addLog(s, id, { kind: 'claim', text: 'Leak', date: '2026-08-30' }, TODAY);
  const o = C.ownership(s.items[0], TODAY);
  assert.equal(o.paidRepairs, 250000);
  assert.equal(o.saved, 1200000);
  assert.equal(o.total, 6250000);
  assert.equal(o.months, 12);
  assert.equal(o.perMonth, Math.round(6250000 / 12));
  assert.equal(o.repairs, 2);
  assert.equal(o.claims, 1);
});

test('things can be let go and brought back', () => {
  const s = fresh([{ name: 'Old TV', date: '2020-02-02', warrantyMonths: 12 }]);
  const id = s.items[0].id;
  assert.equal(C.archive(s, id, '2019-01-01', 'sold').error, 'beforeBought');
  assert.ok(C.archive(s, id, TODAY, 'nonsense').item);
  assert.equal(s.items[0].archivedWhy, 'gave', 'an unknown reason falls back to "given away"');
  assert.equal(C.archive(s, id, TODAY, 'sold').error, 'noItem', 'cannot be let go twice');
  assert.ok(C.unarchive(s, id));
  assert.equal(s.items[0].archived, '');
  assert.ok(!C.unarchive(s, id));
});

test('the summary counts what is covered, what needs you and what it is all worth', () => {
  const s = fresh([
    { name: 'A', date: '2026-12-01', returnDays: 28, warrantyMonths: 24, price: '10 000' },
    { name: 'B', date: '2026-01-10', warrantyMonths: 24, price: '50', currency: 'EUR' },
    { name: 'C', date: '2023-05-01', warrantyMonths: 12, price: '5 000' },
    { name: 'D', date: '2025-01-15', warrantyMonths: 24, price: '20 000' },
    { name: 'E', date: '2026-02-01', warrantyMonths: 24, price: '1 000' }
  ]);
  C.archive(s, s.items[4].id, TODAY, 'sold');
  const sum = C.summary(s, TODAY, OPTS);
  assert.equal(sum.count, 4);
  assert.equal(sum.archived, 1);
  assert.equal(sum.covered, 3);
  assert.equal(sum.act, 2);
  assert.equal(sum.returnOpen, 1);
  assert.deepEqual(sum.value, { DZD: 3500000, EUR: 5000 });
  assert.deepEqual(sum.coveredValue, { DZD: 3000000, EUR: 5000 });
});

test('the timeline lists last return days and ends of cover in the coming months', () => {
  const s = fresh([
    { name: 'Phone', date: '2026-12-20', returnDays: 14, warrantyMonths: 12 },
    { name: 'Laptop', date: '2025-06-01', warrantyMonths: 12, extraMonths: 12 },
    { name: 'TV', date: '2026-03-01', warrantyMonths: 6, extraMonths: 12 },
    { name: 'Far', date: '2026-12-01', warrantyMonths: 60 },
    { name: 'Gone', date: '2026-01-15', warrantyMonths: 12 }
  ]);
  C.archive(s, s.items[4].id, TODAY, 'sold');
  const tl = C.timeline(s, TODAY, 12);
  assert.deepEqual(tl.map((e) => e.kind + ':' + e.item.name + ':' + e.date), [
    'return:Phone:2027-01-03',
    'extraEnds:Laptop:2027-05-31',
    'extraEnds:TV:2027-08-31',
    'warranty:Phone:2027-12-19'
  ]);
  const months = C.endingByMonth(s, TODAY, 12);
  assert.equal(months.length, 12);
  assert.equal(months[0].month, '2026-12');
  assert.equal(months.find((m) => m.month === '2027-05').count, 1);
  assert.equal(months.reduce((a, m) => a + m.count, 0), 2, 'return days are not counted, and the chart stops after 12 months');
});

test('the stats add up spending by year and category, repairs and what the warranty saved', () => {
  const s = fresh([
    { name: 'Phone', date: '2026-03-01', price: '80 000', warrantyMonths: 12 },
    { name: 'Laptop', date: '2025-06-01', price: '150 000', warrantyMonths: 24 },
    { name: 'Case', date: '2026-04-01', price: '1 500', category: 'phone' },
    { name: 'Pan', date: '2026-04-01', price: '30', currency: 'EUR', warrantyMonths: -1, category: 'kitchen' }
  ]);
  C.addLog(s, s.items[1].id, { kind: 'repair', text: 'Battery', date: '2026-10-01', cost: '9 000', covered: true }, TODAY);
  C.addLog(s, s.items[1].id, { kind: 'claim', text: 'Battery', date: '2026-09-25' }, TODAY);
  const st = C.stats(s, TODAY);
  assert.equal(st.count, 4);
  assert.deepEqual(st.byYear, { 2025: { DZD: 15000000 }, 2026: { DZD: 8150000, EUR: 3000 } });
  assert.equal(st.byCategory[0].category, 'phone');
  assert.equal(st.byCategory[0].count, 2);
  assert.deepEqual(st.saved, { DZD: 900000 });
  assert.equal(st.repairs, 1);
  assert.equal(st.claims, 1);
  assert.equal(st.avgMonths, 18);
  assert.equal(st.lifetime, 1);
  assert.equal(st.none, 1);
});

test('the category is guessed from what you type in English, French or Arabic', () => {
  assert.equal(C.guessCategory('iPhone 15 Pro'), 'phone');
  assert.equal(C.guessCategory('Machine à laver LG'), 'appliance');
  assert.equal(C.guessCategory('Cafetière Nespresso'), 'kitchen');
  assert.equal(C.guessCategory('ثلاجة كوندور'), 'appliance');
  assert.equal(C.guessCategory('الهاتف الجديد'), 'phone');
  assert.equal(C.guessCategory('Casque Sony WH-1000XM5'), 'audio');
  assert.equal(C.guessCategory('Bosch drill'), 'tools');
  assert.equal(C.guessCategory('Canapé d\'angle'), 'furniture');
  assert.equal(C.guessCategory('Something'), null);
  assert.equal(C.guessCategory(''), null);
});

test('stores and rooms already used are suggested, most used first', () => {
  const s = fresh([{ name: 'A', store: 'Jumia' }, { name: 'B', store: 'Ouedkniss' }, { name: 'C', store: 'Jumia' }, { name: 'D' }]);
  assert.deepEqual(C.knownValues(s, 'store'), ['Jumia', 'Ouedkniss']);
});

test('the calendar file has the return days and cover ends with alerts, and lines folded', () => {
  const s = fresh([
    { name: 'Phone', date: '2026-12-20', returnDays: 14, warrantyMonths: 12 },
    { name: 'غسالة سامسونغ بسعة ثمانية كيلوغرامات مع ضمان ممدد من المتجر لمدة سنة', date: '2026-01-10', warrantyMonths: 12 }
  ]);
  const ics = C.toICS(s, TODAY, (e) => e.kind + ': ' + e.item.name, '2026-12-27T10:00:00.000Z');
  assert.match(ics, /^BEGIN:VCALENDAR\r\n/);
  assert.equal((ics.match(/BEGIN:VEVENT/g) || []).length, 3);
  assert.match(ics, /DTSTART;VALUE=DATE:20270103\r\nDTEND;VALUE=DATE:20270104/);
  assert.match(ics, /TRIGGER:-P1D/);
  assert.match(ics, /TRIGGER:-P14D/);
  assert.match(ics, /DTSTAMP:20261227T100000Z/);
  ics.split('\r\n').forEach((line) => assert.ok(Buffer.byteLength(line) <= 75, 'line too long: ' + line));
});

test('the spreadsheet export has one row per thing with its cover and costs', () => {
  const s = fresh([{ name: 'Phone, black', date: '2026-03-01', price: '80 000', warrantyMonths: 12, notes: 'Said "careful"' }]);
  C.addLog(s, s.items[0].id, { kind: 'repair', text: 'Screen', date: '2026-10-01', cost: '9 000' }, TODAY);
  const rows = C.toCSV(s).trim().split('\n');
  assert.equal(rows.length, 2);
  assert.match(rows[0], /^name,brand,model,serial/);
  assert.match(rows[1], /^"Phone, black",/);
  assert.match(rows[1], /,80000,DZD,,12,0,2027-02-28,9000,0,,"Said ""careful"""$/);
});

test('saved data is cleaned when it is loaded', () => {
  const s = C.load({
    settings: { currency: 'EUR', soonDays: 1000, returnSoon: 5 },
    items: [
      { id: 'a', name: 'Phone', date: '2026-01-01', price: 100, warrantyMonths: 12, category: 'phone', photos: ['p1', '../x', 7], log: [
        { kind: 'repair', date: '2025-01-01', text: 'before it was bought' },
        { kind: 'repair', date: '2026-05-01', text: 'Screen', cost: 900, covered: 1 },
        { kind: 'other', date: '2026-05-01', text: 'x' }
      ], archived: '2026-12-01', archivedWhy: 'sold' },
      { id: 'a', name: 'Duplicate', date: '2026-01-01' },
      { id: 'b', name: '', date: '2026-01-01' },
      { id: 'c', name: 'Bad date', date: '2026-02-30' },
      { id: 'd', name: 'Pan', date: '2026-01-01', category: 'spaceship', currency: 'XYZ', archived: '2025-01-01' },
      null, 'junk'
    ]
  });
  assert.equal(s.settings.currency, 'EUR');
  assert.equal(s.settings.soonDays, 60);
  assert.equal(s.settings.returnSoon, 5);
  assert.deepEqual(s.items.map((i) => i.id), ['a', 'd']);
  assert.deepEqual(s.items[0].photos, ['p1']);
  assert.equal(s.items[0].log.length, 1);
  assert.equal(s.items[0].log[0].covered, true);
  assert.equal(s.items[0].archived, '2026-12-01');
  assert.equal(s.items[1].category, 'kitchen', 'an unknown category is guessed again');
  assert.equal(s.items[1].currency, 'EUR');
  assert.equal(s.items[1].archived, '', 'let go before it was bought makes no sense');
  assert.deepEqual(C.load(null).items, []);
});

test('a backup carries the receipt pictures and refuses anything that is not a picture', () => {
  const s = fresh([{ name: 'Phone' }, { name: 'TV' }]);
  s.items[0].photos = ['p1', 'p2'];
  const pic = 'data:image/jpeg;base64,/9j/4AAQSkZJRg==';
  const b = C.makeBackup(s, { p1: pic, p2: pic, unused: pic });
  assert.equal(b.app, 'keeply');
  assert.deepEqual(Object.keys(b.photos), ['p1', 'p2']);
  const back = JSON.parse(JSON.stringify(b));
  back.photos.p2 = 'data:text/html;base64,PHNjcmlwdD4=';
  const r = C.readBackup(back);
  assert.equal(r.state.items.length, 2);
  assert.deepEqual(Object.keys(r.photos), ['p1']);
  assert.deepEqual(r.state.items[0].photos, ['p1'], 'a picture that did not come back is dropped');
  assert.equal(C.readBackup({ hello: 1 }), null);
  assert.equal(C.readBackup(null), null);
  assert.equal(C.readBackup({ items: [] }).state.items.length, 0, 'bare data works too');
  assert.deepEqual(Object.keys(C.photoIds(s)), ['p1', 'p2']);
});
