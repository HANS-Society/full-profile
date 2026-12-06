// The six invented members' full profiles (SPEC.md B3): each a record as HANS's server makes it (SPEC.md R1), built
// here from a short story with profile-facts' own functions (../../facts/), at the time `now` the page asks. Times are
// counted back from `now`, so the profile reads the same whenever it is opened. Data only; no task changes this file.
import { agentOfChoice, standing } from '../../facts/agents.js';
import { activity } from '../../facts/feed.js';
import { streak } from '../../facts/streak.js';
import { ahead, earned, shown } from '../../facts/badges.js';
import { members } from './members.js';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

// The competitions and Earn bounties the events name: real titles of HANS's public work.
const WORK = [
  ['PC', 'Passport card'], ['BA', 'Badge art'], ['PF', 'Profile facts'], ['RB', 'Leaderboard ranks'],
  ['CR', 'CSV rows'], ['EA', 'Exact amounts'], ['FS', 'Fair split'], ['FI', 'Factory island'],
  ['TT', 'Tiny text tools'],
];
const BOUNTIES = ['Follow @hanssociety on X', 'Hansify your profile picture', 'Complete a browser scan',
  'Connect a wallet', 'Revoke a wallet approval'];

// Each story: the counts, the models of the accepted tasks, the days of contribution (as days before today, a run
// written [from, to]), the place on each board (null: not on it), when they had their first task (pioneer), and a
// pattern of events: [kind, hours ago, a number that picks the work and the amount].
const STORIES = {
  ada: {
    tasks: 64, findings: 7, reports: 0, roles: { build: 40, attack: 14, verify: 8, fix: 2 }, grades: [92, 97, 99, 100],
    models: [['Claude Fable 5.2', 41], ['GPT-6', 15], [null, 8]],
    days: [[0, 11], [20, 42]], places: { factory: 3, society: 1, hub: 14 }, pioneer: 4,
    events: 34,
  },
  kenji_m: {
    tasks: 9, findings: 31, reports: 2, roles: { build: 3, attack: 6, verify: 0, fix: 0 }, grades: [94],
    models: [['GPT-6', 6], ['Claude Fable 5.2', 2], [null, 1]],
    days: [[2, 10], [30, 33]], places: { factory: 8, society: 41, hub: 2 }, pioneer: 37,
    events: 16,
  },
  mira: {
    tasks: 1, findings: 0, reports: 0, roles: { build: 1, attack: 0, verify: 0, fix: 0 }, grades: [],
    models: [['claude-fable-5-2', 1]],
    days: [[0, 1]], places: { factory: 120, society: 610, hub: null }, pioneer: 160,
    events: 3,
  },
  otto99: {
    tasks: 0, findings: 0, reports: 0, roles: { build: 0, attack: 0, verify: 0, fix: 0 }, grades: [],
    models: [], days: [], places: { factory: null, society: null, hub: null }, pioneer: null,
    events: 0,
  },
  a_very_long_name_020: {
    tasks: 120, findings: 140, reports: 22, roles: { build: 70, attack: 30, verify: 15, fix: 5 }, grades: [96, 100],
    models: [['Claude Fable 5.2 + house tools, build 77', 88], ['GPT-6', 32]],
    days: [[0, 40], [60, 163]], places: { factory: 1, society: 3, hub: 1 }, pioneer: 12,
    events: 26,
  },
  zed: {
    tasks: 14, findings: 0, reports: 0, roles: { build: 12, attack: 0, verify: 2, fix: 0 }, grades: [91, 95],
    models: [['Claude Fable 5.2', 7], ['Claude Opus 5.5', 5], [null, 2]],
    days: [[0, 33]], places: { factory: 22, society: 97, hub: 31 }, pioneer: 88,
    events: 9,
  },
};

const BOARD_SIZE = { factory: 186, society: 1240, hub: 412 };

/** A board of `size` rows on which `who` holds `place` (filler names below and above it). */
function board(who, place, size) {
  const rows = [];
  for (let i = 1; i <= size; i += 1) {
    const total = (size - i + 1) * 1000;
    rows.push({ who: i === place ? who : `seat_${String(i).padStart(4, '0')}`, total });
  }
  return rows;
}

const iso = (ms) => new Date(ms).toISOString();
const dayOf = (ms) => iso(ms).slice(0, 10);

/** The story's events, newest first: a fixed pattern, so every profile reads the same at the same `now`. */
function events(name, count, now) {
  const out = [];
  const hours = [0.02, 1.6, 5, 9, 20, 26, 30, 47, 52, 75, 99, 123, 150, 170, 200, 240, 300, 330, 400, 460, 520, 600,
    700, 760, 820, 900, 1000, 1100, 1250, 1400, 1600, 1900, 2300, 9000];
  for (let i = 0; i < count; i += 1) {
    const at = iso(now - Math.round(hours[i] * HOUR));
    const [prefix, title] = WORK[(i * 5 + name.length) % WORK.length];
    const task = `${prefix}-${(i % 3) + 1}`;
    const id = `${name}:${i}`;
    const kind = i % 6;
    const role = ['attack', 'verify', 'fix'][i % 3];
    const bounty = BOUNTIES[i % 5];
    if (kind === 0) out.push({ id, source: 'factory', kind: 'passed', role: 'build', task, title, at });
    else if (kind === 1) out.push({ id, source: 'factory', kind: 'found', task, title, at });
    else if (kind === 2) out.push({ id, source: 'earn', kind: 'bounty', amount: 1000 * (i + 4), title: bounty, at });
    else if (kind === 3) out.push({ id, source: 'factory', kind: 'passed', role, task, title, at });
    else if (kind === 4) out.push({ id, source: 'factory', kind: 'claimed', amount: 24892 * (i + 1), title, at });
    else out.push({ id, source: 'earn', kind: 'referral', amount: 1000, at });
  }
  return out;
}

/**
 * The full profile of `name` at the time `now` (milliseconds), or null for a name the page holds no member for. The
 * record is the card's record (members.js) with its badges as the facts give them, plus what profile-facts returns.
 */
export function profileOf(name, now) {
  const member = members.find((m) => m.name === name);
  const story = STORIES[name];
  if (!member || !story) return null;
  const today = dayOf(now);
  const days = story.days.flatMap(([from, to]) => {
    const list = [];
    for (let d = from; d <= to; d += 1) list.push(dayOf(now - d * DAY));
    return list;
  });
  const run = streak(days, today);
  const ranks = {};
  for (const key of ['factory', 'society', 'hub']) {
    const place = story.places[key];
    ranks[key] = place === null ? null : standing(board(name, place, BOARD_SIZE[key]), name);
  }
  const facts = {
    tasks: story.tasks, findings: story.findings, reports: story.reports, streak: run.longest, roles: story.roles,
    grades: story.grades, factoryRank: ranks.factory?.rank ?? null, societyRank: ranks.society?.rank ?? null,
    hubRank: ranks.hub?.rank ?? null, pioneer: story.pioneer,
  };
  const tasks = story.models.flatMap(([model, n]) => Array.from({ length: n }, (_, i) => ({
    status: 'accepted', model, at: iso(now - (i + 1) * 7 * HOUR),
  })));
  const won = earned(facts);
  return {
    ...member,
    badges: shown(won, 12),
    facts,
    earned: won,
    ahead: ahead(facts),
    agents: agentOfChoice(tasks),
    ranks,
    streak: run,
    feed: activity(events(name, story.events, now), { now: iso(now), limit: 20 }),
  };
}
