import test from 'node:test';
import assert from 'node:assert/strict';
import { badgeWall, wallMarkup } from '../../site/profile/badges.js';
import { profileOf } from '../../site/data/profiles.js';

// FP-2's own tests: SPEC.md section 4, one clause at a time.
const NOW = Date.parse('2026-12-06T12:00:00.000Z');
const ORDER = ['first-task', 'first-bug', 'top-marks', 'builder', 'bug-hunter', 'all-rounder', 'guardian', 'on-a-roll',
  'pioneer', 'factory-top-3', 'society-top-3', 'hub-voice'];
const UNTIERED = new Set(['first-task', 'first-bug', 'all-rounder', 'pioneer']);
const mira = () => profileOf('mira', NOW);
const ada = () => profileOf('ada', NOW);
/** A record of only the three keys E1 reads. */
const input = (badges, earned, ahead) => ({ badges, earned, ahead });
const none = () => input([], [], []);
/** Both functions throw `kind` for it. */
function refused(value, kind, what) {
  assert.throws(() => badgeWall(value), kind, what);
  assert.throws(() => wallMarkup(value), kind, what);
}
const goal = (need, have) => ({ need, have });

test('E3: twelve badges, in E2\'s order when none is earned', () => {
  const wall = badgeWall(none());
  assert.equal(wall.length, 12);
  assert.deepEqual(wall.map((b) => b.id), ORDER);
  assert.deepEqual(wall.map((b) => [b.earned, b.tier, b.progress]), Array(12).fill([false, 0, null]));
  assert.deepEqual(wall.map((b) => Object.keys(b).sort()),
    Array(12).fill(['earned', 'id', 'label', 'line', 'progress', 'tier']));
});

test('E3, E4: the earned first, in the card\'s order, then the others in E2\'s order', () => {
  const badges = [{ id: 'hub-voice', tier: 2 }, { id: 'pioneer', tier: 0 }, { id: 'builder', tier: 3 }];
  const earned = [{ id: 'builder', tier: 3, next: null }, { id: 'hub-voice', tier: 2, next: goal(3, 1) },
    { id: 'pioneer', tier: 0, next: null }];
  const wall = badgeWall(input(badges, earned, []));
  assert.deepEqual(wall.map((b) => b.id), ['hub-voice', 'pioneer', 'builder', 'first-task', 'first-bug', 'top-marks',
    'bug-hunter', 'all-rounder', 'guardian', 'on-a-roll', 'factory-top-3', 'society-top-3']);
  assert.deepEqual(wall.slice(0, 3), [
    { id: 'hub-voice', earned: true, tier: 2, label: 'Hub voice II', line: 'Top 3 voice in the Hub and the clubs',
      progress: { have: 1, need: 3, fill: 6, words: '1 of 3' } },
    { id: 'pioneer', earned: true, tier: 0, label: 'Pioneer', line: 'One of the first 100 to have a task accepted',
      progress: null },
    { id: 'builder', earned: true, tier: 3, label: 'Builder III', line: '10, 50 and 100 tasks accepted',
      progress: null },
  ]);
  assert.deepEqual(wall.slice(3).map((b) => b.earned), Array(9).fill(false));
});

test('E4: the tier words I, II and III, and none for tier 0', () => {
  for (const [tier, words] of [[1, 'Guardian I'], [2, 'Guardian II'], [3, 'Guardian III']]) {
    const wall = badgeWall(input([{ id: 'guardian', tier }], [{ id: 'guardian', tier, next: null }], []));
    assert.equal(wall[0].label, words);
    assert.equal(wall[0].tier, tier);
  }
  const all = badgeWall(input(ORDER.map((id) => ({ id, tier: UNTIERED.has(id) ? 0 : 1 })),
    ORDER.map((id) => ({ id, tier: UNTIERED.has(id) ? 0 : 1, next: null })), []));
  assert.deepEqual(all.map((b) => b.label), ['First task', 'First bug', 'Top marks I', 'Builder I', 'Bug hunter I',
    'All-rounder', 'Guardian I', 'On a roll I', 'Pioneer', 'Factory top 3 I', 'Society top 3 I', 'Hub voice I']);
});

test('E4: a badge not earned has its name, tier 0, and progress only from its ahead entry', () => {
  const wall = badgeWall(input([], [], [{ id: 'on-a-roll', need: 30, have: 23, tier: 2 }]));
  const roll = wall.find((b) => b.id === 'on-a-roll');
  assert.deepEqual(roll, { id: 'on-a-roll', earned: false, tier: 0, label: 'On a roll',
    line: 'Contributed 7, 30 and 100 days in a row', progress: { have: 23, need: 30, fill: 15, words: '23 of 30' } });
  assert.equal(wall.filter((b) => b.progress !== null).length, 1);
});

test('E5: the fill, rounded down, at its edges', () => {
  const fill = (need, have) => badgeWall(input([], [], [{ id: 'builder', need, have }]))[3].progress.fill;
  assert.equal(fill(1, 0), 0);
  assert.equal(fill(20, 1), 1);
  assert.equal(fill(20, 19), 19);
  assert.equal(fill(21, 1), 0);
  assert.equal(fill(100, 99), 19);
  assert.equal(fill(3, 1), 6);
  assert.equal(fill(3, 2), 13);
  assert.equal(fill(7, 6), 17);
  assert.equal(fill(Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER - 1), 19);
  assert.equal(fill(Number.MAX_SAFE_INTEGER, 0), 0);
  // 20 x have just under k x need: the fill is k - 1 (with floats, 20 x have would round up to k x need)
  assert.equal(fill(9007199254740989, 2251799813685247), 4);
  assert.equal(fill(9007199254740991, 4503599627370495), 9);
  assert.equal(fill(9007199254740991, 8556839292003941), 18);
});

test('E5: the words, with commas', () => {
  const words = (need, have) => badgeWall(input([], [], [{ id: 'guardian', need, have }]))[6].progress.words;
  assert.equal(words(1, 0), '0 of 1');
  assert.equal(words(1000, 999), '999 of 1,000');
  assert.equal(words(1000000, 12345), '12,345 of 1,000,000');
  assert.equal(words(Number.MAX_SAFE_INTEGER, 100000), '100,000 of 9,007,199,254,740,991');
});

test('E1: the record, then the types', () => {
  for (const value of [null, undefined, [], 'ada', 3, true]) refused(value, TypeError, String(value));
  const edits = [
    (r) => { delete r.badges; },
    (r) => { r.badges = {}; },
    (r) => { r.badges = [null]; },
    (r) => { r.badges = [['first-task', 0]]; },
    (r) => { r.badges = [{ id: 1, tier: 0 }]; },
    (r) => { r.badges = [{ tier: 0 }]; },
    (r) => { r.badges = [{ id: 'first-task', tier: '0' }]; },
    (r) => { r.badges = [{ id: 'first-task', tier: Number.NaN }]; },
    (r) => { r.badges = [{ id: 'first-task' }]; },
    (r) => { delete r.earned; },
    (r) => { r.earned = 'first-task'; },
    (r) => { r.earned[0] = null; },
    (r) => { r.earned[0].id = null; },
    (r) => { r.earned[0].tier = null; },
    (r) => { delete r.earned[0].next; },
    (r) => { r.earned[0].next = []; },
    (r) => { r.earned[0].next = { need: 1, have: '0' }; },
    (r) => { r.earned[0].next = { have: 0 }; },
    (r) => { delete r.ahead; },
    (r) => { r.ahead = null; },
    (r) => { r.ahead[0] = []; },
    (r) => { r.ahead[0].id = 7; },
    (r) => { r.ahead[0].need = Number.POSITIVE_INFINITY; },
    (r) => { delete r.ahead[0].have; },
  ];
  for (const [i, edit] of edits.entries()) {
    const r = mira();
    edit(r);
    refused(r, TypeError, `edit ${i}`);
  }
});

test('E1: every type before any value', () => {
  refused({ ...mira(), badges: [{ id: 'nope', tier: 0 }], earned: [{ id: 'first-task', tier: 0 }] }, TypeError);
  const ahead = [{ id: 'x', need: '1', have: 0 }];
  refused({ ...mira(), badges: Array(13).fill({ id: 'first-task', tier: 0 }), ahead }, TypeError);
  refused({ ...mira(), earned: [{ id: 'nope', tier: 0, next: null }], ahead: [null] }, TypeError);
});

test('E1: the values of the card\'s badges, of earned and of ahead', () => {
  const edits = [
    (r) => { r.badges = ORDER.concat('first-task').map((id) => ({ id, tier: UNTIERED.has(id) ? 0 : 1 })); },
    (r) => { r.badges = [{ id: 'nope', tier: 0 }]; },
    (r) => { r.badges = [{ id: 'first-task', tier: 1 }]; },
    (r) => { r.badges = [{ id: 'builder', tier: 0 }]; },
    (r) => { r.badges = [{ id: 'builder', tier: 4 }]; },
    (r) => { r.badges = [{ id: 'builder', tier: 1.5 }]; },
    (r) => { r.badges.push({ id: 'first-task', tier: 0 }); },
    (r) => { r.earned[0].id = 'nope'; },
    (r) => { r.earned[0].tier = 1; },
    (r) => { r.earned.push({ id: 'first-task', tier: 0, next: null }); },
    (r) => { r.earned[0].next = goal(0, 0); },
    (r) => { r.earned[0].next = goal(2, 2); },
    (r) => { r.earned[0].next = goal(2, -1); },
    (r) => { r.earned[0].next = goal(2.5, 1); },
    (r) => { r.earned[0].next = goal(2, 0.5); },
    (r) => { r.ahead.push({ id: 'nope', need: 1, have: 0 }); },
    (r) => { r.ahead.push({ ...r.ahead[0] }); },
    (r) => { r.ahead.push({ id: 'first-task', need: 1, have: 0 }); },
    (r) => { r.ahead[0].need = 0; },
    (r) => { r.ahead[0].have = r.ahead[0].need; },
    (r) => { r.ahead[0].have = -1; },
    (r) => { r.ahead[0].need = 2 ** 53; },
  ];
  for (const [i, edit] of edits.entries()) {
    const r = mira();
    edit(r);
    refused(r, RangeError, `edit ${i}`);
  }
  const thirteen = ORDER.concat('first-task').map((id) => ({ id, need: 2, have: 1 }));
  refused(input([], [], thirteen), RangeError, 'ahead has at most 12 entries');
});

test('E1: the card and earned must hold the same badges, in any order', () => {
  const card = [{ id: 'builder', tier: 2 }, { id: 'first-task', tier: 0 }];
  const earned = [{ id: 'first-task', tier: 0, next: null }, { id: 'builder', tier: 2, next: goal(100, 64) }];
  assert.deepEqual(badgeWall(input(card, earned, [])).slice(0, 2).map((b) => b.id), ['builder', 'first-task']);
  refused(input(card, earned.slice(0, 1), []), RangeError, 'one earned badge missing');
  refused(input(card.slice(0, 1), earned, []), RangeError, 'one card badge missing');
  refused(input(card, [earned[0], { ...earned[1], tier: 3 }], []), RangeError, 'the same id with another tier');
  refused(input([], earned.slice(0, 1), []), RangeError);
  refused(input(card.slice(0, 1), [{ id: 'pioneer', tier: 0, next: null }], []), RangeError, 'another badge');
  const twice = [{ id: 'pioneer', tier: 0 }, { id: 'pioneer', tier: 0 }];
  const two = [{ id: 'pioneer', tier: 0, next: null }, { id: 'first-bug', tier: 0, next: null }];
  refused(input(twice, two, []), RangeError, 'a card badge twice, as many as earned');
});

test('E1: other keys are not read, so the whole record can be given', () => {
  const r = ada();
  assert.deepEqual(badgeWall(r), badgeWall(input(r.badges, r.earned, r.ahead)));
  const odd = { ...input([], [], []), name: 'NOT A NAME', facts: null, level: 99 };
  assert.equal(badgeWall(odd).length, 12);
});

test('E6: the markup of an earned badge, of one with a line, and of one with progress', () => {
  const badges = [{ id: 'bug-hunter', tier: 1 }];
  const earned = [{ id: 'bug-hunter', tier: 1, next: goal(25, 7) }];
  const markup = wallMarkup(input(badges, earned, [{ id: 'builder', need: 1000, have: 999 }]));
  const items = markup.split('</li>').slice(0, -1).map((item) => item + '</li>');
  assert.equal(items.length, 12);
  assert.equal(items.join(''), markup, 'nothing between the items');
  assert.equal(items[0], '<li class="fp-badge" data-id="bug-hunter" data-earned="true" data-tier="1"><span '
    + 'class="fp-badge-pic"><img src="art/badges/bug-hunter.svg" alt=""></span><strong class="fp-badge-name">'
    + 'Bug hunter I</strong><span class="fp-progress"><span class="fp-bar"><span class="fp-bar-fill" data-fill="5">'
    + '</span></span><span class="fp-progress-words">7 of 25</span></span></li>');
  assert.equal(items[4], '<li class="fp-badge" data-id="builder" data-earned="false" data-tier="0"><span '
    + 'class="fp-badge-pic"><img src="art/badges/builder.svg" alt=""></span><strong class="fp-badge-name">Builder'
    + '</strong><span class="fp-badge-line">10, 50 and 100 tasks accepted</span><span class="fp-progress"><span '
    + 'class="fp-bar"><span class="fp-bar-fill" data-fill="19"></span></span><span class="fp-progress-words">'
    + '999 of 1,000</span></span></li>');
  assert.equal(items[2], '<li class="fp-badge" data-id="first-bug" data-earned="false" data-tier="0"><span '
    + 'class="fp-badge-pic"><img src="art/badges/first-bug.svg" alt=""></span><strong class="fp-badge-name">First bug'
    + '</strong><span class="fp-badge-line">Found a first confirmed bug</span></li>');
});

test('E6: each item matches its wall entry', () => {
  for (const name of ['ada', 'kenji_m', 'mira', 'otto99', 'a_very_long_name_020', 'zed']) {
    const r = profileOf(name, NOW);
    const items = wallMarkup(r).split('</li>').slice(0, -1);
    const wall = badgeWall(r);
    assert.equal(items.length, 12, name);
    items.forEach((item, i) => {
      const b = wall[i];
      assert.ok(item.startsWith(`<li class="fp-badge" data-id="${b.id}" data-earned="${b.earned}"`
        + ` data-tier="${b.tier}">`
        + `<span class="fp-badge-pic"><img src="art/badges/${b.id}.svg" alt=""></span>`
        + `<strong class="fp-badge-name">${b.label}</strong>`), `${name} ${b.id}`);
      assert.equal(item.includes('fp-badge-line'), !b.earned, `${name} ${b.id} line`);
      assert.equal(item.includes('fp-progress'), b.progress !== null, `${name} ${b.id} progress`);
    });
  }
});

test('B8c: pure, the input left as it was, and an answer that shares nothing', () => {
  const r = ada();
  const before = structuredClone(r);
  const wall = badgeWall(r);
  assert.deepEqual(r, before);
  assert.deepEqual(badgeWall(r), wall);
  assert.equal(wallMarkup(r), wallMarkup(structuredClone(r)));
  assert.deepEqual(r, before);
  const parts = new Set([r, r.badges, r.earned, r.ahead, ...r.badges, ...r.earned, ...r.ahead,
    ...r.earned.map((e) => e.next).filter(Boolean)]);
  for (const b of wall) {
    assert.ok(!parts.has(b));
    if (b.progress) assert.ok(!parts.has(b.progress));
  }
  assert.notEqual(badgeWall(r), wall);
});
