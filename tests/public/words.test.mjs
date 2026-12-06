import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { agoWords, frameMarkup, profileWords, skeletonMarkup, tileMarkup } from '../../site/profile/words.js';
import { passportMarkup } from '../../site/passport/words.js';
import { members } from '../../site/data/members.js';
import { profileOf } from '../../site/data/profiles.js';

// SPEC.md sections 2 and 3. Every profile is profileOf(name, NOW), as the sample's (W12).
const BASE = 'https://app.joinhans.io';
const NOW = Date.parse('2026-12-06T12:00:00.000Z');
const at = (iso) => Date.parse(iso);
const mira = () => profileOf('mira', NOW);
const ada = () => profileOf('ada', NOW);
const byName = new Map(members.map((m) => [m.name, m]));
const DASH = '—';
const FLAME = '<svg class="fp-flame" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor"'
  + ' stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3c.5 3.5 5 5.5 5 10.5a5 5 0 0 1-10'
  + ' 0c0-2.7 1.6-4.3 2.6-5.3.3 1.8 1.2 2.8 2.4 3.3-.6-3.1-.6-5.6 0-8.5z"/></svg>';
const CLOSE = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"'
  + ' stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const bar = '<span class="fp-skel-bar"></span>';
const SKELETON = '<section class="fp-sec fp-ranks" aria-label="Ranks"><ul class="fp-medals">'
  + `<li class="fp-medal fp-skel"><span class="fp-medal-ring"></span>${bar}</li>`.repeat(3)
  + '</ul></section><section class="fp-sec fp-numbers" aria-label="Numbers"><ul class="fp-stats">'
  + `<li class="fp-stat fp-skel">${bar}${bar}</li>`.repeat(5)
  + `</ul></section><section class="fp-sec fp-agents"><h3>Agent of choice</h3><div class="fp-skel">${bar}${bar}</div>`
  + '</section><section class="fp-sec fp-badges"><div class="fp-head"><h3>Badges</h3></div><ul class="fp-wall">'
  + `<li class="fp-badge fp-skel"><span class="fp-badge-pic"></span>${bar}</li>`.repeat(12)
  + '</ul></section><section class="fp-sec fp-feed"><h3>Activity</h3><ol class="fp-events">'
  + `<li class="fp-event fp-skel">${bar}</li>`.repeat(5)
  + '</ol></section><div class="fp-failed"><button class="fp-retry" type="button">Try again</button></div>';

test('W1, W3 to W5: the words of mira\'s tile', () => {
  assert.deepEqual(profileWords(mira(), { now: NOW }), {
    label: 'Full profile of @mira',
    ranks: [
      { board: 'factory', label: 'Factory', rank: '#120', size: 'm', top: 'Top 65%', top3: false },
      { board: 'society', label: 'Society', rank: '#610', size: 'm', top: 'Top 50%', top3: false },
      { board: 'hub', label: 'Hub', rank: null, size: null, top: null, top3: false },
    ],
    numbers: [
      { key: 'tasks', label: 'Tasks accepted', value: 1, shown: '1' },
      { key: 'bugs', label: 'Bugs found', value: 0, shown: '0' },
      { key: 'reports', label: 'Security reports', value: 0, shown: '0' },
      { key: 'streak', label: 'Day streak', value: 2, shown: '2' },
      { key: 'grade', label: 'Best grade', value: null, shown: DASH },
    ],
    lit: true,
    agents: [{ place: 'first', name: 'claude-fable-5-2', percent: '100%', fill: 20 }],
    count: '1 of 12',
    feed: [
      { id: 'mira:0', at: '2026-12-06T11:58:48.000Z', area: 'Factory', line: 'Built CR-1 in CSV rows',
        ago: '1 min ago' },
      { id: 'mira:1', at: '2026-12-06T10:24:00.000Z', area: 'Factory', line: 'Found a bug in PC-2 of Passport card',
        ago: '1 h ago' },
      { id: 'mira:2', at: '2026-12-06T07:00:00.000Z', area: 'Earn',
        line: 'Earned 6,000 UBAI for Complete a browser scan', ago: '5 h ago' },
    ],
    more: 0,
  });
});

test('W5: ada\'s ranks, numbers and agents', () => {
  const w = profileWords(ada(), { now: NOW });
  assert.deepEqual(w.ranks.map((r) => [r.rank, r.size, r.top, r.top3]),
    [['#3', 'l', 'Top 2%', true], ['#1', 'l', 'Top 1%', true], ['#14', 'l', 'Top 4%', false]]);
  assert.deepEqual(w.numbers.map((n) => n.shown), ['64', '7', '0', '12', '100']);
  assert.deepEqual(w.agents, [{ place: 'first', name: 'Claude Fable 5.2', percent: '73%', fill: 14 },
    { place: 'second', name: 'GPT-6', percent: '26%', fill: 5 }]);
  assert.equal(w.feed.length, 20);
  assert.equal(w.more, 14);
  assert.equal(w.count, '10 of 12');
});

test('W3, W4, B8h: sizes, commas and the quiet dash', () => {
  const r = ada();
  r.ranks = { factory: { rank: 99, percent: 9 }, society: { rank: 100, percent: 10 },
    hub: { rank: 12345, percent: 100 } };
  r.facts = { ...r.facts, tasks: 1240, findings: 1000000, grades: [] };
  r.streak = { current: 0 };
  const w = profileWords(r, { now: NOW });
  assert.deepEqual(w.ranks.map((x) => [x.rank, x.size]), [['#99', 'l'], ['#100', 'm'], ['#12,345', 's']]);
  assert.deepEqual(w.numbers.map((n) => n.shown), ['1,240', '1,000,000', '0', '0', DASH]);
  assert.equal(w.lit, false);
});

test('W2: how long ago', () => {
  const now = at('2026-12-06T12:00:00.000Z');
  const cases = [['2026-12-06T11:59:30.000Z', 'just now'], ['2026-12-06T11:59:00.000Z', '1 min ago'],
    ['2026-12-06T11:00:00.000Z', '1 h ago'], ['2026-12-05T12:00:00.001Z', '23 h ago'],
    ['2026-12-01T12:00:00.000Z', '5 d ago'], ['2026-11-29T11:59:59.999Z', '29 Nov'],
    ['2025-12-30T00:00:00.000Z', '30 Dec 2025'], ['2026-12-07T00:00:00.000Z', 'just now']];
  for (const [when, words] of cases) assert.equal(agoWords(when, now), words, when);
});

test('W2: wrong types, then refused values', () => {
  assert.throws(() => agoWords(5, NOW), TypeError);
  assert.throws(() => agoWords('2026-12-06T12:00:00.000Z', '1'), TypeError);
  assert.throws(() => agoWords('2026-12-06T12:00:00.000Z', Number.NaN), TypeError);
  assert.throws(() => agoWords('2026-02-29T10:00:00.000Z', NOW), RangeError);
  assert.throws(() => agoWords('2026-12-06T12:00:00Z', NOW), RangeError);
  assert.throws(() => agoWords('2026-12-06T12:00:00.000Z', 1.5), RangeError);
  assert.throws(() => agoWords('2026-12-06T12:00:00.000Z', -1), RangeError);
});

test('R1 to R4: the record is checked, the card first, then the types, then the values', () => {
  assert.throws(() => profileWords(null, { now: NOW }), TypeError);
  assert.throws(() => profileWords({ ...mira(), name: 'Mira' }, { now: NOW }), RangeError, 'the card\'s rule');
  assert.throws(() => profileWords({ ...mira(), name: 'Mira', facts: null }, { now: NOW }), RangeError, 'card first');
  assert.throws(() => profileWords({ ...mira(), facts: { ...mira().facts, grades: [101] }, streak: null },
    { now: NOW }), TypeError, 'types before values');
  assert.throws(() => profileWords({ ...mira(), facts: { ...mira().facts, grades: [101] } }, { now: NOW }), RangeError);
  assert.throws(() => profileWords({ ...mira(), streak: { current: Number.POSITIVE_INFINITY } }, { now: NOW }),
    TypeError);
  assert.throws(() => profileWords({ ...mira(), agents: { first: null, second: { name: 'x', percent: 1 } } },
    { now: NOW }), RangeError, 'a runner-up without a first');
  assert.throws(() => profileWords({ ...mira(), ranks: { ...mira().ranks, hub: { rank: 0, percent: 1 } } },
    { now: NOW }), RangeError);
  assert.throws(() => profileWords({ ...mira(), badges: [] }, { now: NOW }), RangeError, 'the card holds the earned');
  assert.throws(() => profileWords(mira(), {}), TypeError);
  assert.throws(() => profileWords(mira(), { now: 2.5 }), RangeError);
});

test('R4.5, R4.8: agent names and feed lines', () => {
  const agent = (name) => ({ ...mira(), agents: { first: { name, percent: 100 }, second: null } });
  assert.doesNotThrow(() => profileWords(agent('a'.repeat(40)), { now: NOW }));
  for (const name of ['', 'a'.repeat(41), ' GPT-6', 'GPT-6 ', 'GPT  6', 'café', 'a\tb']) {
    assert.throws(() => profileWords(agent(name), { now: NOW }), RangeError, JSON.stringify(name));
  }
  const line = (text) => {
    const r = mira();
    r.feed.items[1].line = text;
    return r;
  };
  assert.doesNotThrow(() => profileWords(line('<b>&"é'.padEnd(160, 'x')), { now: NOW }));
  for (const text of ['', 'x'.repeat(161), 'a\nb', 'a\u200bb', 'a\u2028b']) {
    assert.throws(() => profileWords(line(text), { now: NOW }), RangeError, JSON.stringify(text));
  }
  const order = mira();
  [order.feed.items[0], order.feed.items[1]] = [order.feed.items[1], order.feed.items[0]];
  assert.throws(() => profileWords(order, { now: NOW }), RangeError, 'newest first');
  const more = mira();
  more.feed.more = 1;
  assert.throws(() => profileWords(more, { now: NOW }), RangeError, 'more only with 20 items');
});

test('W6: the frame, with and without the page\'s place', () => {
  const m = byName.get('mira');
  const card = passportMarkup(m, { base: BASE, ask: false });
  const frame = (ask) => '<div class="fp-backdrop"></div><div class="fp-stage"><div class="fp-side">'
    + `<div class="fp-passport ppc-big">${card}</div>${ask ? '<div class="fp-ask" data-slot="ask"></div>' : ''}</div>`
    + `<div class="fp-tile" data-state="loading" aria-busy="true">${SKELETON}</div></div>`
    + `<button class="fp-close" type="button" aria-label="Close">${CLOSE}</button>`;
  assert.equal(frameMarkup(m, { base: BASE, ask: true }), frame(true));
  assert.equal(frameMarkup(m, { base: BASE, ask: false }), frame(false));
  assert.throws(() => frameMarkup(m, { base: BASE }), TypeError);
  assert.throws(() => frameMarkup(m, { base: 'https://example.com', ask: true }), RangeError);
  assert.throws(() => frameMarkup({ ...m, level: 7 }, null), RangeError, 'the member first');
});

test('W7: the skeleton', () => {
  assert.equal(skeletonMarkup(), SKELETON);
});

test('W8 to W10: mira\'s tile, exactly', () => {
  const expected = [
    '<section class="fp-sec fp-ranks" aria-label="Ranks"><ul class="fp-medals">',
    '<li class="fp-medal" data-board="factory" data-size="m" data-top3="false"><span class="fp-medal-ring"><strong>#120'
      + '</strong></span><span class="fp-medal-label">Factory</span><span class="fp-medal-top">Top 65%</span></li>',
    '<li class="fp-medal" data-board="society" data-size="m" data-top3="false"><span class="fp-medal-ring"><strong>#610'
      + '</strong></span><span class="fp-medal-label">Society</span><span class="fp-medal-top">Top 50%</span></li>',
    `<li class="fp-medal" data-board="hub" data-none="true"><span class="fp-medal-ring"><strong>${DASH}</strong></span>`
      + '<span class="fp-medal-label">Hub</span></li>',
    '</ul></section>',
    '<section class="fp-sec fp-numbers" aria-label="Numbers"><ul class="fp-stats">',
    '<li class="fp-stat" data-key="tasks"><strong class="fp-num" data-count="1">1</strong><span class="fp-label">'
      + 'Tasks accepted</span></li>',
    '<li class="fp-stat" data-key="bugs"><strong class="fp-num" data-count="0">0</strong><span class="fp-label">'
      + 'Bugs found</span></li>',
    '<li class="fp-stat" data-key="reports"><strong class="fp-num" data-count="0">0</strong><span class="fp-label">'
      + 'Security reports</span></li>',
    `<li class="fp-stat" data-key="streak" data-lit="true">${FLAME}<strong class="fp-num" data-count="2">2</strong>`
      + '<span class="fp-label">Day streak</span></li>',
    `<li class="fp-stat" data-key="grade"><strong class="fp-num">${DASH}</strong>`
      + '<span class="fp-label">Best grade</span></li>',
    '</ul></section>',
    '<section class="fp-sec fp-agents"><h3>Agent of choice</h3><ol class="fp-agent-list">',
    '<li class="fp-agent" data-place="first"><span class="fp-agent-name" data-text="agent-0"></span><span '
      + 'class="fp-agent-pct">100%</span><span class="fp-bar"><span class="fp-bar-fill" data-fill="20"></span></span>'
      + '</li>',
    '</ol></section>',
    '<section class="fp-sec fp-badges"><div class="fp-head"><h3>Badges</h3><span class="fp-count">1 of 12</span></div>',
    '<ul class="fp-wall" data-slot="wall"></ul></section>',
    '<section class="fp-sec fp-feed"><h3>Activity</h3><ol class="fp-events">',
    '<li class="fp-event" data-area="factory"><span class="fp-area">Factory</span><p class="fp-line" '
      + 'data-text="line-0"></p><time class="fp-ago" datetime="2026-12-06T11:58:48.000Z">1 min ago</time></li>',
    '<li class="fp-event" data-area="factory"><span class="fp-area">Factory</span><p class="fp-line" '
      + 'data-text="line-1"></p><time class="fp-ago" datetime="2026-12-06T10:24:00.000Z">1 h ago</time></li>',
    '<li class="fp-event" data-area="earn"><span class="fp-area">Earn</span><p class="fp-line" data-text="line-2"></p>'
      + '<time class="fp-ago" datetime="2026-12-06T07:00:00.000Z">5 h ago</time></li>',
    '</ol></section>',
  ].join('');
  assert.equal(tileMarkup(mira(), { now: NOW }), expected);
});

test('W9: a runner-up, the quiet sections and more than twenty items', () => {
  const tile = tileMarkup(ada(), { now: NOW });
  assert.ok(tile.includes('<li class="fp-agent" data-place="second"><span class="fp-agent-label">Runner-up</span>'
    + '<span class="fp-agent-name" data-text="agent-1"></span><span class="fp-agent-pct">26%</span>'));
  assert.ok(tile.endsWith('<li class="fp-more">+14</li></ol></section>'));
  assert.equal(tile.match(/class="fp-event"/g).length, 20);
  const otto = tileMarkup(profileOf('otto99', NOW), { now: NOW });
  assert.ok(otto.includes(`<h3>Agent of choice</h3><p class="fp-quiet">${DASH}</p></section>`));
  assert.ok(otto.endsWith(`<h3>Activity</h3><p class="fp-quiet">${DASH}</p></section>`));
  assert.equal(otto.match(/data-none="true"/g).length, 3);
});

test('W11, R5: a member\'s text never reaches the markup', () => {
  const r = mira();
  r.agents.first.name = '<img src=x onerror=alert(1)>';
  r.feed.items[0].line = '<script>alert(1)</script> & more';
  const tile = tileMarkup(r, { now: NOW });
  assert.ok(!tile.includes('<img') && !tile.includes('<script') && !tile.includes('&'));
  assert.equal(profileWords(r, { now: NOW }).agents[0].name, r.agents.first.name, 'the words keep it, as text');
});

test('B8c: pure, and the arguments are left as they were', () => {
  const r = ada();
  const copy = structuredClone(r);
  const options = { now: NOW };
  const first = profileWords(r, options);
  assert.deepEqual(profileWords(r, options), first);
  assert.notEqual(profileWords(r, options).feed, first.feed);
  assert.equal(tileMarkup(r, options), tileMarkup(r, options));
  assert.deepEqual(r, copy);
  assert.deepEqual(options, { now: NOW });
});

test('W12: the sample holds frameMarkup and tileMarkup of each profile', () => {
  const html = readFileSync(new URL('../../site/profile/sample.html', import.meta.url), 'utf8');
  const dialog = /<dialog class="fp" open aria-label="Full profile of @([a-z0-9_]+)">(.*?)<\/dialog>/gs;
  const dialogs = [...html.matchAll(dialog)];
  assert.deepEqual(dialogs.map((d) => d[1]), ['ada', 'a_very_long_name_020', 'mira', 'otto99', 'kenji_m', 'zed']);
  const ASK = '<button class="demo-ask" type="button">Ask Hana to introduce us</button>';
  for (const [, name, inside] of dialogs) {
    const frame = frameMarkup(byName.get(name), { base: BASE, ask: true });
    const open = /<div class="fp-tile" data-state="(\w+)"(?: aria-busy="true")?>/.source;
    const tile = new RegExp(`${open}(.*)</div></div><button class="fp-close"`, 's').exec(inside);
    assert.ok(tile, name);
    const rest = inside.replace(tile[0], `<div class="fp-tile" data-state="loading" aria-busy="true">${SKELETON}</div>`
      + '</div><button class="fp-close"').replace(ASK, '');
    assert.equal(rest, frame, `${name}: the frame`);
    if (tile[1] !== 'ready') {
      assert.equal(tile[2], SKELETON, `${name}: the skeleton`);
      continue;
    }
    const blank = tile[2].replace(/(<ul class="fp-wall" data-slot="wall">).*?(<\/ul><\/section>)/s, '$1$2')
      .replace(/(data-text="[a-z]+-\d+">)[^<]*/g, '$1');
    assert.equal(blank, tileMarkup(profileOf(name, NOW), { now: NOW }), `${name}: the tile`);
  }
});
