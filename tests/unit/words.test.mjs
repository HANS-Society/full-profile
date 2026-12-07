import test from 'node:test';
import assert from 'node:assert/strict';
import { agoWords, frameMarkup, profileWords, skeletonMarkup, tileMarkup } from '../../site/profile/words.js';
import { passportMarkup, passportWords } from '../../site/passport/words.js';
import { members } from '../../site/data/members.js';
import { profileOf } from '../../site/data/profiles.js';

// FP-1's own tests: SPEC.md sections 2 and 3, one clause at a time.
const NOW = Date.parse('2026-12-06T12:00:00.000Z');
const LAST = 8640000000000000;
const BASE = 'https://app.joinhans.io';
const DASH = String.fromCodePoint(0x2014);
const MINUTE = 60000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const iso = (ms) => new Date(ms).toISOString();
const mira = () => profileOf('mira', NOW);
const ada = () => profileOf('ada', NOW);
const otto = () => profileOf('otto99', NOW);
/** mira's record with one change made by `edit`. */
const miraWith = (edit) => {
  const r = mira();
  edit(r);
  return r;
};
const words = (r, now = NOW) => profileWords(r, { now });
const tile = (r, now = NOW) => tileMarkup(r, { now });
/** Both functions that check a record throw `kind` for it. */
function refused(r, kind, what) {
  assert.throws(() => words(r), kind, what);
  assert.throws(() => tile(r), kind, what);
}
const rankRecord = (rank, percent = 50) => ({ rank, percent });

test('W2: each step of agoWords, at its edges', () => {
  const ago = (ms) => agoWords(iso(NOW - ms), NOW);
  assert.equal(ago(0), 'just now');
  assert.equal(ago(MINUTE - 1), 'just now');
  assert.equal(ago(MINUTE), '1 min ago');
  assert.equal(ago(HOUR - 1), '59 min ago');
  assert.equal(ago(HOUR), '1 h ago');
  assert.equal(ago(DAY - 1), '23 h ago');
  assert.equal(ago(DAY), '1 d ago');
  assert.equal(ago(7 * DAY - 1), '6 d ago');
  assert.equal(ago(7 * DAY), '29 Nov');
  assert.equal(agoWords('2026-12-06T12:00:00.001Z', NOW), 'just now', 'a later time counts as 0');
  assert.equal(agoWords('2030-01-01T00:00:00.000Z', NOW), 'just now');
});

test('W2: the date from 7 days on: the UTC day, the month, and the year only when it differs', () => {
  assert.equal(agoWords('2026-11-04T00:00:00.000Z', NOW), '4 Nov');
  assert.equal(agoWords('2026-01-01T00:00:00.000Z', NOW), '1 Jan');
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  for (let m = 0; m < 12; m += 1) {
    assert.equal(agoWords(`2025-${String(m + 1).padStart(2, '0')}-15T12:00:00.000Z`, NOW), `15 ${months[m]} 2025`);
  }
  const newYear = Date.parse('2027-01-08T00:00:00.000Z');
  assert.equal(agoWords('2026-12-31T23:59:59.999Z', newYear), '31 Dec 2026');
  assert.equal(agoWords('1970-01-01T00:00:00.000Z', NOW), '1 Jan 1970');
  assert.equal(agoWords('9999-12-31T23:59:59.999Z', LAST), '31 Dec 9999');
  assert.equal(agoWords('1970-01-01T00:00:00.000Z', 0), 'just now');
});

test('W2: wrong types first, then refused values', () => {
  for (const at of [5, null, undefined, {}, ['2026-12-06T12:00:00.000Z']]) {
    assert.throws(() => agoWords(at, NOW), TypeError, String(at));
  }
  for (const now of ['1', null, undefined, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
    assert.throws(() => agoWords('2026-12-06T12:00:00.000Z', now), TypeError, String(now));
  }
  assert.throws(() => agoWords('not a time', Number.NaN), TypeError, 'now\'s type before at\'s value');
  const bad = ['', '2026-12-06T12:00:00Z', '2026-12-06T12:00:00.000z', '2026-12-06 12:00:00.000Z',
    '2026-12-06T12:00:00.000+00:00', ' 2026-12-06T12:00:00.000Z', '2026-12-06T12:00:00.0000Z',
    '2026-02-30T00:00:00.000Z', '2026-13-01T00:00:00.000Z', '2026-12-06T24:00:00.000Z', '2026-12-06T12:60:00.000Z',
    '2026-12-06T12:00:60.000Z',
    '1969-12-31T23:59:59.999Z', '+02026-12-06T12:00:00.000Z', '2026-12-0612:00:00.000Z', '2026-12-06T12:00:00.00aZ'];
  for (const at of bad) assert.throws(() => agoWords(at, NOW), RangeError, at);
  for (const now of [-1, 1.5, LAST + 1, -0.5]) {
    assert.throws(() => agoWords('2026-12-06T12:00:00.000Z', now), RangeError, String(now));
  }
  assert.equal(agoWords('2026-12-06T12:00:00.000Z', LAST), '6 Dec 2026');
});

test('W1: exactly eight keys, and the card\'s full words', () => {
  const w = words(mira());
  assert.deepEqual(Object.keys(w).sort(), ['agents', 'count', 'feed', 'label', 'lit', 'more', 'numbers', 'ranks']);
  assert.equal(w.label, passportWords(mira()).full);
  assert.equal(words(ada()).label, 'Full profile of @ada');
  assert.equal(words(ada()).count, '10 of 12');
  assert.equal(words(otto()).count, '0 of 12');
});

test('W1: lit from the streak', () => {
  assert.equal(words(miraWith((r) => { r.streak.current = 0; })).lit, false);
  assert.equal(words(miraWith((r) => { r.streak.current = 1; })).lit, true);
});

test('W1: the options, after the record', () => {
  for (const options of [null, undefined, [], 'now', 5]) {
    assert.throws(() => profileWords(mira(), options), TypeError, String(options));
    assert.throws(() => tileMarkup(mira(), options), TypeError, String(options));
  }
  for (const now of [undefined, '1', Number.NaN, Number.POSITIVE_INFINITY, null]) {
    assert.throws(() => profileWords(mira(), { now }), TypeError, String(now));
  }
  for (const now of [-1, 0.5, LAST + 1]) assert.throws(() => profileWords(mira(), { now }), RangeError, String(now));
  assert.doesNotThrow(() => profileWords(mira(), { now: 0 }));
  assert.doesNotThrow(() => profileWords(mira(), { now: LAST }));
  const broken = miraWith((r) => { r.facts.tasks = -1; });
  assert.throws(() => profileWords(broken, null), RangeError, 'the record before the options');
  assert.throws(() => tileMarkup(broken, { now: '1' }), RangeError, 'the record before the options');
});

test('W3: sizes, commas, top words and the top three', () => {
  const r = miraWith((x) => {
    x.ranks = { factory: rankRecord(3, 1), society: rankRecord(4, 100), hub: rankRecord(99) };
  });
  assert.deepEqual(words(r).ranks, [
    { board: 'factory', label: 'Factory', rank: '#3', size: 'l', top: 'Top 1%', top3: true },
    { board: 'society', label: 'Society', rank: '#4', size: 'l', top: 'Top 100%', top3: false },
    { board: 'hub', label: 'Hub', rank: '#99', size: 'l', top: 'Top 50%', top3: false },
  ]);
  const big = miraWith((x) => {
    x.ranks = { factory: rankRecord(100), society: rankRecord(9999), hub: rankRecord(10000) };
  });
  assert.deepEqual(words(big).ranks.map((k) => [k.rank, k.size]), [['#100', 'm'], ['#9,999', 'm'], ['#10,000', 's']]);
  const huge = miraWith((x) => {
    x.ranks = { factory: rankRecord(1), society: rankRecord(1234567), hub: rankRecord(Number.MAX_SAFE_INTEGER) };
  });
  assert.deepEqual(words(huge).ranks.map((k) => [k.rank, k.size, k.top3]),
    [['#1', 'l', true], ['#1,234,567', 's', false], ['#9,007,199,254,740,991', 's', false]]);
  const none = miraWith((x) => { x.ranks = { factory: null, society: null, hub: null }; });
  assert.deepEqual(words(none).ranks.map((k) => [k.board, k.label, k.rank, k.size, k.top, k.top3]),
    [['factory', 'Factory', null, null, null, false], ['society', 'Society', null, null, null, false],
      ['hub', 'Hub', null, null, null, false]]);
});

test('W4: the five numbers, with commas, and the best grade', () => {
  const r = miraWith((x) => {
    x.facts = { tasks: 1240, findings: 1000000, reports: 999, grades: [12, 97, 40, 97] };
    x.streak.current = 1000;
  });
  assert.deepEqual(words(r).numbers, [
    { key: 'tasks', label: 'Tasks accepted', value: 1240, shown: '1,240' },
    { key: 'bugs', label: 'Bugs found', value: 1000000, shown: '1,000,000' },
    { key: 'reports', label: 'Security reports', value: 999, shown: '999' },
    { key: 'streak', label: 'Day streak', value: 1000, shown: '1,000' },
    { key: 'grade', label: 'Best grade', value: 97, shown: '97' },
  ]);
  const zero = miraWith((x) => { x.facts.grades = [0]; });
  assert.deepEqual(words(zero).numbers[4], { key: 'grade', label: 'Best grade', value: 0, shown: '0' });
  assert.deepEqual(words(mira()).numbers[4], { key: 'grade', label: 'Best grade', value: null, shown: DASH });
  const many = miraWith((x) => { x.facts.grades = Array.from({ length: 10000 }, (_, i) => i % 100); });
  assert.equal(words(many).numbers[4].value, 99);
});

test('W5: the agents, their percent and fill', () => {
  const pair = (first, second) => miraWith((x) => { x.agents = { first, second }; });
  const two = pair({ name: 'Claude Fable 5.2', percent: 99 }, { name: 'GPT-6', percent: 4 });
  assert.deepEqual(words(two).agents, [
    { place: 'first', name: 'Claude Fable 5.2', percent: '99%', fill: 19 },
    { place: 'second', name: 'GPT-6', percent: '4%', fill: 0 },
  ]);
  assert.deepEqual(words(pair({ name: 'x', percent: 0 }, null)).agents,
    [{ place: 'first', name: 'x', percent: '0%', fill: 0 }]);
  assert.equal(words(pair({ name: 'x', percent: 5 }, null)).agents[0].fill, 1);
  assert.deepEqual(words(pair(null, null)).agents, []);
});

test('W5: the feed, each item with its ago, and more', () => {
  const w = words(ada());
  assert.equal(w.feed.length, 20);
  assert.deepEqual(w.feed.map((f) => Object.keys(f).sort()), Array(20).fill(['ago', 'area', 'at', 'id', 'line']));
  assert.deepEqual(w.feed.map((f) => f.ago), ada().feed.items.map((item) => agoWords(item.at, NOW)));
  assert.equal(w.more, 14);
  const later = Date.parse('2027-02-01T00:00:00.000Z');
  assert.deepEqual(words(mira(), later).feed.map((f) => f.ago), ['6 Dec 2026', '6 Dec 2026', '6 Dec 2026']);
  assert.deepEqual(words(otto()).feed, []);
});

test('R1 and R2: a record, then the card\'s own rules', () => {
  for (const r of [null, undefined, [], 'mira', 7, true]) refused(r, TypeError, String(r));
  refused(miraWith((r) => { r.level = 9; }), RangeError, 'the card\'s level');
  refused(miraWith((r) => { r.badges = [{ id: 'first-task', tier: 1 }]; }), RangeError, 'the card\'s badge tier');
  refused(miraWith((r) => { r.level = 9; r.facts = null; }), RangeError, 'the card before the types');
  refused(miraWith((r) => { delete r.testNetwork; }), TypeError, 'a card key missing');
});

test('R3: each wrong type is a TypeError', () => {
  const edits = [
    (r) => { r.facts = null; },
    (r) => { r.facts = []; },
    (r) => { delete r.facts; },
    (r) => { r.facts.tasks = '1'; },
    (r) => { delete r.facts.findings; },
    (r) => { r.facts.reports = Number.NaN; },
    (r) => { r.facts.grades = {}; },
    (r) => { r.facts.grades = ['90']; },
    (r) => { r.facts.grades = [Number.POSITIVE_INFINITY]; },
    (r) => { r.earned = null; },
    (r) => { r.earned[0] = null; },
    (r) => { r.earned[0] = []; },
    (r) => { r.earned[0].id = 1; },
    (r) => { r.earned[0].tier = '0'; },
    (r) => { delete r.earned[0].next; },
    (r) => { r.earned[0].next = []; },
    (r) => { r.earned[0].next = { need: 1 }; },
    (r) => { r.earned[0].next = { need: '2', have: 1 }; },
    (r) => { r.ahead = {}; },
    (r) => { r.ahead[0] = 'first-bug'; },
    (r) => { r.ahead[0].id = null; },
    (r) => { r.ahead[0].need = null; },
    (r) => { delete r.ahead[0].have; },
    (r) => { r.agents = null; },
    (r) => { r.agents = []; },
    (r) => { r.agents.first = 'x'; },
    (r) => { delete r.agents.second; },
    (r) => { r.agents.first.name = 5; },
    (r) => { delete r.agents.first.percent; },
    (r) => { r.agents.second = { name: 'x', percent: Number.NaN }; },
    (r) => { r.ranks = []; },
    (r) => { delete r.ranks.hub; },
    (r) => { r.ranks.factory = 120; },
    (r) => { r.ranks.society.rank = '610'; },
    (r) => { r.ranks.factory.percent = null; },
    (r) => { r.streak = null; },
    (r) => { r.streak.current = '2'; },
    (r) => { r.feed = []; },
    (r) => { r.feed.items = null; },
    (r) => { r.feed.items[2] = null; },
    (r) => { r.feed.items[0].id = 0; },
    (r) => { r.feed.items[1].at = Date.parse(r.feed.items[1].at); },
    (r) => { delete r.feed.items[2].area; },
    (r) => { r.feed.items[0].line = null; },
    (r) => { delete r.feed.more; },
    (r) => { r.feed.more = '0'; },
  ];
  for (const [i, edit] of edits.entries()) refused(miraWith(edit), TypeError, `edit ${i}`);
});

test('R3 before R4: a wrong type wins over a refused value anywhere before it', () => {
  refused(miraWith((r) => { r.facts.tasks = -1; r.feed.more = null; }), TypeError);
  refused(miraWith((r) => { r.earned[0].id = 'nope'; r.feed.items[0].line = 7; }), TypeError);
  refused(miraWith((r) => { r.feed.items[0].id = ''; r.feed.items[2].at = null; }), TypeError, 'every entry first');
});

test('R4: each refused value is a RangeError', () => {
  const edits = [
    (r) => { r.facts.tasks = -1; },
    (r) => { r.facts.findings = 1.5; },
    (r) => { r.facts.reports = 2 ** 53; },
    (r) => { r.facts.grades = Array(10001).fill(50); },
    (r) => { r.facts.grades = [101]; },
    (r) => { r.facts.grades = [-1]; },
    (r) => { r.facts.grades = [99.5]; },
    (r) => { r.earned[0].id = 'nope'; },
    (r) => { r.earned[0].tier = 1; r.badges[0].tier = 1; },
    (r) => { r.earned[0].next = { need: 0, have: 0 }; },
    (r) => { r.earned[0].next = { need: 3, have: 3 }; },
    (r) => { r.earned[0].next = { need: 3, have: -1 }; },
    (r) => { r.earned[0].next = { need: 3.5, have: 1 }; },
    (r) => { r.ahead.push({ id: 'nope', need: 1, have: 0 }); },
    (r) => { r.ahead.push({ id: 'first-bug', need: 1, have: 0 }); },
    (r) => { r.ahead.push({ id: 'first-task', need: 1, have: 0 }); },
    (r) => { r.ahead[0].need = 0; },
    (r) => { r.ahead[1].have = 10; },
    (r) => { r.ahead[1].have = 0.5; },
    (r) => { r.badges = []; },
    (r) => { r.agents.first.name = ''; },
    (r) => { r.agents.first.percent = 101; },
    (r) => { r.agents.first.percent = -1; },
    (r) => { r.agents.first.percent = 50.5; },
    (r) => { r.agents.second = { name: 'GPT-6', percent: 1.5 }; },
    (r) => { r.agents.second = { name: 'GPT 6 ', percent: 1 }; },
    (r) => { r.agents = { first: null, second: { name: 'x', percent: 1 } }; },
    (r) => { r.ranks.factory.rank = 0; },
    (r) => { r.ranks.factory.rank = 2.5; },
    (r) => { r.ranks.society.percent = 0; },
    (r) => { r.ranks.society.percent = 101; },
    (r) => { r.ranks.hub = { rank: 1, percent: 0.5 }; },
    (r) => { r.streak.current = -1; },
    (r) => { r.streak.current = 0.5; },
    (r) => { r.feed.more = -1; },
    (r) => { r.feed.more = 1; },
    (r) => { r.feed.more = 0.5; },
  ];
  for (const [i, edit] of edits.entries()) refused(miraWith(edit), RangeError, `edit ${i}`);
});

test('R4.2: tiers, twice and a full wall', () => {
  const tiered = miraWith((r) => {
    r.badges = [{ id: 'builder', tier: 0 }];
    r.earned = [{ id: 'builder', tier: 0, next: null }];
    r.ahead = [];
  });
  assert.throws(() => passportWords(tiered), RangeError, 'the card refuses it first');
  const ids = ['first-task', 'first-bug', 'top-marks', 'builder', 'bug-hunter', 'all-rounder', 'guardian',
    'on-a-roll', 'pioneer', 'factory-top-3', 'society-top-3', 'hub-voice'];
  const untiered = new Set(['first-task', 'first-bug', 'all-rounder', 'pioneer']);
  const all = miraWith((r) => {
    r.badges = ids.map((id) => ({ id, tier: untiered.has(id) ? 0 : 3 }));
    r.earned = ids.map((id) => ({ id, tier: untiered.has(id) ? 0 : 3, next: null }));
    r.ahead = [];
  });
  assert.equal(words(all).count, '12 of 12');
  refused(miraWith((r) => { r.earned.push({ ...r.earned[0] }); }), RangeError, 'an earned id twice');
  refused(miraWith((r) => { r.earned[0].tier = 4; }), RangeError);
  const thirteen = miraWith((r) => { r.earned = Array(13).fill(null).map(() => ({ ...r.earned[0] })); });
  refused(thirteen, RangeError);
  const aheadThirteen = miraWith((r) => {
    r.ahead = Array(13).fill(null).map((_, i) => ({ id: ids[(i % 11) + 1], need: 5, have: 1 }));
  });
  refused(aheadThirteen, RangeError);
});

test('R4.4: the card\'s badges and earned hold the same, in any order', () => {
  const pair = (cardTier, earnedTier) => miraWith((r) => {
    r.badges = [{ id: 'builder', tier: cardTier }, { id: 'first-task', tier: 0 }];
    r.earned = [{ id: 'first-task', tier: 0, next: null }, { id: 'builder', tier: earnedTier, next: null }];
    r.ahead = r.ahead.filter((entry) => entry.id !== 'builder');
  });
  assert.equal(words(pair(2, 2)).count, '2 of 12');
  refused(pair(2, 1), RangeError, 'the same id with another tier');
  refused(miraWith((r) => {
    r.earned.push({ id: 'builder', tier: 1, next: { need: 50, have: 10 } });
    r.ahead = r.ahead.filter((entry) => entry.id !== 'builder');
  }), RangeError, 'an earned badge the card lacks');
  refused(miraWith((r) => { r.earned = []; r.ahead.push({ id: 'first-task', need: 1, have: 0 }); }), RangeError);
});

test('R4.5: the cleaned agent name, at its edges', () => {
  const named = (name) => miraWith((r) => { r.agents.first.name = name; });
  const tilde = String.fromCodePoint(0x7e);
  for (const name of ['a', 'a'.repeat(40), `<b>&"'${tilde}`, 'a b c', '!'.repeat(40)]) {
    assert.equal(words(named(name)).agents[0].name, name);
  }
  const bad = ['', 'a'.repeat(41), ' a', 'a ', 'a  b', ' ', `a${String.fromCodePoint(9)}b`,
    `a${String.fromCodePoint(0x7f)}`, `caf${String.fromCodePoint(0xe9)}`, `a${String.fromCodePoint(0xa0)}b`,
    String.fromCodePoint(0x1f600)];
  for (const name of bad) refused(named(name), RangeError, JSON.stringify(name));
});

test('R4.8: feed ids, times, areas and lines', () => {
  const item = (key, value, at = 1) => miraWith((r) => { r.feed.items[at][key] = value; });
  for (const id of ['x', 'x'.repeat(80), 'A-z:0._9', 'mira:1']) assert.doesNotThrow(() => words(item('id', id)));
  for (const id of ['', 'x'.repeat(81), 'a b', 'a/b', `caf${String.fromCodePoint(0xe9)}`, 'a+b']) {
    refused(item('id', id), RangeError, id);
  }
  for (const at of ['2026-12-06T10:24:00Z', '2026-02-29T10:00:00.000Z', '1969-12-31T23:59:59.999Z']) {
    refused(item('at', at), RangeError, at);
  }
  for (const area of ['factory', 'EARN', 'Hub', '']) refused(item('area', area), RangeError, area);
  const smile = String.fromCodePoint(0x1f600);
  for (const line of ['x', 'x'.repeat(160), smile.repeat(160), `<script>&"'`]) {
    assert.doesNotThrow(() => words(item('line', line)), JSON.stringify(line.slice(0, 8)));
  }
  const hidden = [0, 7, 10, 0x7f, 0x85, 0xad, 0x200b, 0x200e, 0x2028, 0x2029, 0xfeff, 0xe0001];
  for (const code of hidden) refused(item('line', `a${String.fromCodePoint(code)}b`), RangeError, code.toString(16));
  refused(item('line', ''), RangeError);
  refused(item('line', 'x'.repeat(161)), RangeError);
  refused(item('line', smile.repeat(161)), RangeError);
});

test('R4.8: newest first, the same time ordered by id in code units, no id twice', () => {
  const at = '2026-12-06T10:00:00.000Z';
  const pair = (a, b) => miraWith((r) => {
    r.feed.items[1] = { ...r.feed.items[1], id: a, at };
    r.feed.items[2] = { ...r.feed.items[2], id: b, at };
  });
  assert.doesNotThrow(() => words(pair('B', 'a')));
  assert.doesNotThrow(() => words(pair('mira:1', 'mira:2')));
  refused(pair('a', 'B'), RangeError, 'B comes before a in code units');
  refused(pair('mira:2', 'mira:1'), RangeError);
  refused(pair('mira:1', 'mira:1'), RangeError, 'an id twice');
  refused(miraWith((r) => { r.feed.items[2].id = 'mira:0'; }), RangeError, 'an id twice, at other times');
  refused(miraWith((r) => { r.feed.items[2].at = '2026-12-06T11:00:00.000Z'; }), RangeError, 'older before newer');
  const full = ada();
  assert.doesNotThrow(() => words(full));
  refused(miraWith((r) => { r.feed.items = full.feed.items.concat([{ ...full.feed.items[19], id: 'z:1' }]); }),
    RangeError, 'twenty-one items');
});

test('R4.8: more is a count, and 0 unless there are 20 items', () => {
  const r = ada();
  r.feed.more = 0;
  assert.equal(words(r).more, 0);
  r.feed.more = 1234;
  assert.equal(words(r).more, 1234);
  assert.ok(tile(r).endsWith('<li class="fp-more">+1,234</li></ol></section>'));
  refused({ ...ada(), feed: { ...ada().feed, more: -1 } }, RangeError);
  refused({ ...ada(), feed: { items: ada().feed.items.slice(1), more: 14 } }, RangeError);
});

test('W6: the frame, its options in order, and the page\'s place', () => {
  const m = members.find((x) => x.name === 'ada');
  const frame = frameMarkup(m, { base: '', ask: false });
  assert.ok(frame.startsWith('<div class="fp-backdrop"></div><div class="fp-stage"><div class="fp-side">'
    + `<div class="fp-passport ppc-big">${passportMarkup(m, { base: '', ask: false })}</div></div>`));
  const asked = frameMarkup(m, { base: BASE, ask: true });
  assert.ok(asked.includes('</div><div class="fp-ask" data-slot="ask"></div></div>'));
  assert.equal(frame.split('<div class="fp-ask"').length, 1);
  assert.ok(frame.includes(`<div class="fp-tile" data-state="loading" aria-busy="true">${skeletonMarkup()}</div>`));
  assert.ok(frame.endsWith('<button class="fp-close" type="button" aria-label="Close"><svg viewBox="0 0 24 24"'
    + ' aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">'
    + '<path d="M6 6l12 12M18 6L6 18"/></svg></button>'));
  assert.ok(!frame.includes('ppc-ask'), 'the card itself has no place');
  for (const options of [null, undefined, [], 'x']) assert.throws(() => frameMarkup(m, options), TypeError);
  assert.throws(() => frameMarkup(m, { base: 1, ask: true }), TypeError);
  assert.throws(() => frameMarkup(m, { ask: true }), TypeError);
  assert.throws(() => frameMarkup(m, { base: '', ask: 'yes' }), TypeError);
  assert.throws(() => frameMarkup(m, { base: '' }), TypeError);
  assert.throws(() => frameMarkup(m, { base: 'https://example.com', ask: 1 }), TypeError, 'types before the value');
  for (const base of ['https://app.joinhans.io/', 'http://app.joinhans.io', ' ', 'https://APP.joinhans.io']) {
    assert.throws(() => frameMarkup(m, { base, ask: true }), RangeError, base);
  }
  assert.throws(() => frameMarkup(null, { base: '', ask: true }), TypeError);
  assert.throws(() => frameMarkup({ ...m, name: 'Ada' }, { base: 1 }), RangeError, 'the member first');
  assert.doesNotThrow(() => frameMarkup(mira(), { base: BASE, ask: false }), 'a whole profile record is a member');
});

test('W7: the skeleton, the same each time', () => {
  const s = skeletonMarkup();
  assert.equal(s, skeletonMarkup());
  assert.equal(s.split('<li class="fp-medal fp-skel">').length - 1, 3);
  assert.equal(s.split('<li class="fp-stat fp-skel">').length - 1, 5);
  assert.equal(s.split('<li class="fp-badge fp-skel">').length - 1, 12);
  assert.equal(s.split('<li class="fp-event fp-skel">').length - 1, 5);
  assert.ok(s.endsWith('<div class="fp-failed"><button class="fp-retry" type="button">Try again</button></div>'));
  assert.ok(!/>\s+</.test(s), 'nothing between tags');
});

test('W9: a runner-up, ranks without a rank, an unlit streak and no grade', () => {
  const r = miraWith((x) => {
    x.agents = { first: { name: 'A', percent: 60 }, second: { name: 'B', percent: 39 } };
    x.ranks = { factory: rankRecord(2, 3), society: null, hub: rankRecord(10000, 100) };
    x.streak.current = 0;
  });
  const t = tile(r);
  assert.ok(t.includes('<ol class="fp-agent-list"><li class="fp-agent" data-place="first">'
    + '<span class="fp-agent-name" data-text="agent-0"></span><span class="fp-agent-pct">60%</span>'
    + '<span class="fp-bar"><span class="fp-bar-fill" data-fill="12"></span></span></li>'
    + '<li class="fp-agent" data-place="second"><span class="fp-agent-label">Runner-up</span>'
    + '<span class="fp-agent-name" data-text="agent-1"></span><span class="fp-agent-pct">39%</span>'
    + '<span class="fp-bar"><span class="fp-bar-fill" data-fill="7"></span></span></li></ol>'));
  assert.ok(t.includes('<ul class="fp-medals"><li class="fp-medal" data-board="factory" data-size="l" data-top3="true">'
    + '<span class="fp-medal-ring"><strong>#2</strong></span><span class="fp-medal-label">Factory</span>'
    + '<span class="fp-medal-top">Top 3%</span></li><li class="fp-medal" data-board="society" data-none="true">'
    + `<span class="fp-medal-ring"><strong>${DASH}</strong></span><span class="fp-medal-label">Society</span></li>`
    + '<li class="fp-medal" data-board="hub" data-size="s" data-top3="false"><span class="fp-medal-ring">'
    + '<strong>#10,000</strong></span><span class="fp-medal-label">Hub</span><span class="fp-medal-top">Top 100%</span>'
    + '</li></ul>'));
  assert.ok(t.includes('<li class="fp-stat" data-key="streak" data-lit="false"><svg class="fp-flame"'));
  assert.ok(t.includes('<strong class="fp-num" data-count="0">0</strong><span class="fp-label">Day streak</span>'));
  assert.ok(t.includes(`<li class="fp-stat" data-key="grade"><strong class="fp-num">${DASH}</strong>`));
  assert.equal(t.split('class="fp-flame"').length - 1, 1, 'one flame, on the streak');
  assert.equal(t.split('data-lit=').length - 1, 1, 'lit on the streak only');
});

test('W9: counts carry their value, and the shown words their commas', () => {
  const r = miraWith((x) => { x.facts.tasks = 24892; x.facts.grades = [7]; });
  const t = tile(r);
  assert.ok(t.includes('<li class="fp-stat" data-key="tasks"><strong class="fp-num" data-count="24892">24,892</strong>'
    + '<span class="fp-label">Tasks accepted</span></li>'));
  assert.ok(t.includes('<li class="fp-stat" data-key="grade"><strong class="fp-num" data-count="7">7</strong>'));
});

test('W9: an empty profile shows the quiet dash for agents and activity', () => {
  const t = tile(otto());
  const quiet = `<p class="fp-quiet">${DASH}</p>`;
  assert.ok(t.includes(`<section class="fp-sec fp-agents"><h3>Agent of choice</h3>${quiet}</section>`));
  assert.ok(t.endsWith(`<section class="fp-sec fp-feed"><h3>Activity</h3>${quiet}</section>`));
  assert.ok(t.includes('<span class="fp-count">0 of 12</span></div><ul class="fp-wall" data-slot="wall"></ul>'));
  assert.ok(!t.includes('<ol'), 'no list without entries');
});

test('W9: the feed in order, the area in lower case, and more with commas', () => {
  const t = tile(ada());
  const items = ada().feed.items;
  const feed = t.slice(t.indexOf('<ol class="fp-events">'));
  const expected = '<ol class="fp-events">' + items.map((item, i) => `<li class="fp-event" data-area="`
    + `${item.area === 'Earn' ? 'earn' : 'factory'}"><span class="fp-area">${item.area}</span>`
    + `<p class="fp-line" data-text="line-${i}"></p><time class="fp-ago" datetime="${item.at}">`
    + `${agoWords(item.at, NOW)}</time></li>`).join('') + '<li class="fp-more">+14</li></ol></section>';
  assert.equal(feed, expected);
  assert.ok(items.some((item) => item.area === 'Earn') && items.some((item) => item.area === 'Factory'));
});

test('W11, R5: agent names and feed lines never reach the markup', () => {
  const r = miraWith((x) => {
    x.agents = { first: { name: '<img src=x onerror=alert(1)>', percent: 50 },
      second: { name: '&amp; "q"', percent: 50 } };
    x.feed.items[0].line = '<script>alert(1)</script>';
  });
  const t = tile(r);
  for (const text of ['<img', 'onerror', '&amp;', '"q"', '<script', 'alert']) assert.ok(!t.includes(text), text);
  assert.ok(!tile(mira()).includes('Built CR-1'));
  assert.ok(!tile(mira()).includes('claude-fable-5-2'));
});

test('B8c: pure, the arguments left as they were, and an answer that shares nothing', () => {
  const r = ada();
  const before = structuredClone(r);
  const options = { now: NOW };
  const first = profileWords(r, options);
  assert.deepEqual(r, before);
  assert.deepEqual(options, { now: NOW });
  assert.deepEqual(profileWords(r, options), first);
  assert.equal(tileMarkup(r, options), tileMarkup(structuredClone(r), { now: NOW }));
  assert.deepEqual(r, before);
  const reached = new Set();
  const walk = (value) => {
    if (value === null || typeof value !== 'object' || reached.has(value)) return;
    reached.add(value);
    for (const child of Object.values(value)) walk(child);
  };
  walk(r);
  walk(options);
  const answer = [first, ...first.ranks, ...first.numbers, ...first.agents, ...first.feed,
    first.ranks, first.numbers, first.agents, first.feed];
  for (const part of answer) assert.ok(!reached.has(part), 'the answer shares no object with the arguments');
  const m = members.find((x) => x.name === 'zed');
  const member = structuredClone(m);
  frameMarkup(member, { base: BASE, ask: true });
  assert.deepEqual(member, m);
});

test('W8: the tile of each sample member checks as profileWords does', () => {
  for (const name of ['ada', 'kenji_m', 'mira', 'otto99', 'a_very_long_name_020', 'zed']) {
    const r = profileOf(name, NOW);
    assert.equal(tileMarkup(r, { now: NOW }).split('<section class="fp-sec').length - 1, 5, name);
    assert.equal(profileWords(r, { now: NOW }).label, `Full profile of @${name}`);
  }
});
