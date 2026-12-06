import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { badgeWall, wallMarkup } from '../../site/profile/badges.js';
import { profileOf } from '../../site/data/profiles.js';

// SPEC.md section 4.
const NOW = Date.parse('2026-12-06T12:00:00.000Z');
const ORDER = ['first-task', 'first-bug', 'top-marks', 'builder', 'bug-hunter', 'all-rounder', 'guardian', 'on-a-roll',
  'pioneer', 'factory-top-3', 'society-top-3', 'hub-voice'];

test('E3 to E5, E7: mira\'s wall', () => {
  const wall = badgeWall(profileOf('mira', NOW));
  assert.equal(wall.length, 12);
  assert.deepEqual(wall.map((b) => b.id), ORDER);
  assert.deepEqual(wall[0], { id: 'first-task', earned: true, tier: 0, label: 'First task',
    line: 'Had a first task accepted', progress: null });
  assert.deepEqual(wall[1], { id: 'first-bug', earned: false, tier: 0, label: 'First bug',
    line: 'Found a first confirmed bug', progress: { have: 0, need: 1, fill: 0, words: '0 of 1' } });
  assert.deepEqual(wall.map((b) => b.progress?.words ?? null),
    [null, '0 of 1', null, '1 of 10', '0 of 5', '1 of 3', '0 of 1', '2 of 7', null, null, null, null]);
  assert.deepEqual(wall.map((b) => b.progress?.fill ?? null), [null, 0, null, 2, 0, 6, 0, 5, null, null, null, null]);
  assert.deepEqual(wall.slice(1).map((b) => b.earned), Array(11).fill(false));
});

test('E2, E4: every line, every name', () => {
  const lines = badgeWall(profileOf('otto99', NOW)).map((b) => [b.label, b.line]);
  assert.deepEqual(lines, [
    ['First task', 'Had a first task accepted'], ['First bug', 'Found a first confirmed bug'],
    ['Top marks', 'Built in a competition graded 97 or more'], ['Builder', '10, 50 and 100 tasks accepted'],
    ['Bug hunter', '5, 25 and 100 confirmed bugs'], ['All-rounder', 'Built, attacked and verified'],
    ['Guardian', 'Sent a confirmed security report'], ['On a roll', 'Contributed 7, 30 and 100 days in a row'],
    ['Pioneer', 'One of the first 100 to have a task accepted'], ['Factory top 3', 'Top 3 on the Factory leaderboard'],
    ['Society top 3', 'Top 3 on the HANS Society leaderboard'], ['Hub voice', 'Top 3 voice in the Hub and the clubs'],
  ]);
});

test('E3, E4: earned first, in the card\'s order, with their tiers and what the next tier needs', () => {
  const ada = profileOf('ada', NOW);
  const wall = badgeWall(ada);
  assert.deepEqual(wall.slice(0, 10).map((b) => b.id), ada.badges.map((b) => b.id));
  assert.deepEqual(wall.slice(10).map((b) => b.id), ['guardian', 'hub-voice']);
  assert.deepEqual(wall.slice(0, 4).map((b) => b.label), ['Society top 3 III', 'Top marks III', 'Builder II',
    'Factory top 3 I']);
  assert.deepEqual(wall[2].progress, { have: 64, need: 100, fill: 12, words: '64 of 100' });
  assert.equal(wall[11].progress, null, 'hub-voice has no count to show');
});

test('E5: fill steps of 5%, rounded down; words with commas', () => {
  const input = { badges: [], earned: [], ahead: [{ id: 'builder', need: 10, have: 7 },
    { id: 'bug-hunter', need: 5000, have: 1234 }, { id: 'on-a-roll', need: 7, have: 6 }] };
  const wall = badgeWall(input);
  const by = (id) => wall.find((b) => b.id === id).progress;
  assert.deepEqual(by('builder'), { have: 7, need: 10, fill: 14, words: '7 of 10' });
  assert.deepEqual(by('bug-hunter'), { have: 1234, need: 5000, fill: 4, words: '1,234 of 5,000' });
  assert.equal(by('on-a-roll').fill, 17);
});

test('E6, E7: the markup', () => {
  const markup = wallMarkup(profileOf('mira', NOW));
  assert.ok(markup.startsWith('<li class="fp-badge" data-id="first-task" data-earned="true" data-tier="0"><span '
    + 'class="fp-badge-pic"><img src="art/badges/first-task.svg" alt=""></span><strong class="fp-badge-name">First task'
    + '</strong></li><li class="fp-badge" data-id="first-bug" data-earned="false" data-tier="0"><span '
    + 'class="fp-badge-pic">'
    + '<img src="art/badges/first-bug.svg" alt=""></span><strong class="fp-badge-name">First bug</strong><span '
    + 'class="fp-badge-line">Found a first confirmed bug</span><span class="fp-progress"><span class="fp-bar"><span '
    + 'class="fp-bar-fill" data-fill="0"></span></span><span class="fp-progress-words">0 of 1</span></span></li>'));
  assert.equal(markup.match(/<li /g).length, 12);
  assert.ok(markup.endsWith('<li class="fp-badge" data-id="hub-voice" data-earned="false" data-tier="0"><span '
    + 'class="fp-badge-pic"><img src="art/badges/hub-voice.svg" alt=""></span><strong class="fp-badge-name">Hub voice'
    + '</strong><span class="fp-badge-line">Top 3 voice in the Hub and the clubs</span></li>'));
});

test('E1: types first, then values; the card and earned must agree', () => {
  const mira = () => profileOf('mira', NOW);
  assert.throws(() => badgeWall(null), TypeError);
  assert.throws(() => badgeWall({ ...mira(), ahead: null }), TypeError);
  assert.throws(() => badgeWall({ ...mira(), earned: [{ id: 'first-task', tier: '0', next: null }] }), TypeError);
  assert.throws(() => badgeWall({ ...mira(), ahead: [{ id: 'first-task', need: 1, have: 0 }] }), RangeError,
    'ahead holds an earned badge');
  assert.throws(() => badgeWall({ ...mira(), badges: [{ id: 'first-bug', tier: 0 }] }), RangeError);
  assert.throws(() => badgeWall({ ...mira(), ahead: [{ id: 'builder', need: 10, have: 10 }] }), RangeError);
  assert.throws(() => badgeWall({ ...mira(), badges: [{ id: 'nope', tier: 0 }], ahead: 5 }), TypeError,
    'every type before any value');
  assert.throws(() => wallMarkup({ ...mira(), earned: [{ id: 'first-task', tier: 1, next: null }] }), RangeError);
});

test('E1, B8c: only the three keys are read; pure', () => {
  const input = { badges: [{ id: 'pioneer', tier: 0 }], earned: [{ id: 'pioneer', tier: 0, next: null }], ahead: [] };
  const copy = structuredClone(input);
  const a = badgeWall(input);
  assert.deepEqual(badgeWall(input), a);
  assert.notEqual(badgeWall(input)[0], a[0]);
  assert.deepEqual(input, copy);
  assert.equal(a[0].id, 'pioneer');
});

test('W12: the sample\'s walls are wallMarkup of each ready profile', () => {
  const html = readFileSync(new URL('../../site/profile/sample.html', import.meta.url), 'utf8');
  const name = /aria-label="Full profile of @([a-z0-9_]+)">/.source;
  const wall = new RegExp(`${name}.*?<ul class="fp-wall" data-slot="wall">(.*?)</ul></section>`, 'gs');
  const walls = [...html.matchAll(wall)];
  assert.deepEqual(walls.map((w) => w[1]), ['ada', 'a_very_long_name_020', 'mira', 'otto99']);
  for (const [, name, wall] of walls) assert.equal(wall, wallMarkup(profileOf(name, NOW)), name);
});
