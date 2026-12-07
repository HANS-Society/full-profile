// FP-1 builds this (tasks/FP-1.md). Keep the exports as they are.
import { passportMarkup, passportWords } from '../passport/words.js';

const BADGES = new Set(['first-task', 'first-bug', 'top-marks', 'builder', 'bug-hunter', 'all-rounder', 'guardian',
  'on-a-roll', 'pioneer', 'factory-top-3', 'society-top-3', 'hub-voice']);
const UNTIERED = new Set(['first-task', 'first-bug', 'all-rounder', 'pioneer']);
const BOARDS = [['factory', 'Factory'], ['society', 'Society'], ['hub', 'Hub']];
const AREAS = { Factory: 'factory', Earn: 'earn' };
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const BASE = 'https://app.joinhans.io';
const LAST_MS = 8640000000000000;
const MINUTE = 60000;
const HOUR = 3600000;
const DAY = 86400000;
const TIME_SHAPE = 'dddd-dd-ddTdd:dd:dd.dddZ';
const UNSEEN = /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u;
const DASH = String.fromCodePoint(0x2014);
const QUIET = `<p class="fp-quiet">${DASH}</p>`;
const CLOSE = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"'
  + ' stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const FLAME = '<svg class="fp-flame" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor"'
  + ' stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3c.5 3.5 5 5.5 5 10.5a5 5 0 0 1-10'
  + ' 0c0-2.7 1.6-4.3 2.6-5.3.3 1.8 1.2 2.8 2.4 3.3-.6-3.1-.6-5.6 0-8.5z"/></svg>';
const BAR = '<span class="fp-skel-bar"></span>';
const SKELETON = '<section class="fp-sec fp-ranks" aria-label="Ranks"><ul class="fp-medals">'
  + `<li class="fp-medal fp-skel"><span class="fp-medal-ring"></span>${BAR}</li>`.repeat(3)
  + '</ul></section><section class="fp-sec fp-numbers" aria-label="Numbers"><ul class="fp-stats">'
  + `<li class="fp-stat fp-skel">${BAR}${BAR}</li>`.repeat(5)
  + `</ul></section><section class="fp-sec fp-agents"><h3>Agent of choice</h3><div class="fp-skel">${BAR}${BAR}</div>`
  + '</section><section class="fp-sec fp-badges"><div class="fp-head"><h3>Badges</h3></div><ul class="fp-wall">'
  + `<li class="fp-badge fp-skel"><span class="fp-badge-pic"></span>${BAR}</li>`.repeat(12)
  + '</ul></section><section class="fp-sec fp-feed"><h3>Activity</h3><ol class="fp-events">'
  + `<li class="fp-event fp-skel">${BAR}</li>`.repeat(5)
  + '</ol></section><div class="fp-failed"><button class="fp-retry" type="button">Try again</button></div>';

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isNumber(value) {
  return typeof value === 'number' && Number.isFinite(value);
}

function isCount(value) {
  return Number.isSafeInteger(value) && value >= 0;
}

function needType(valid, what) {
  if (!valid) throw new TypeError('Invalid type for ' + what);
}

function needValue(valid, what) {
  if (!valid) throw new RangeError('Invalid value for ' + what);
}

/** B8g: exactly YYYY-MM-DDTHH:mm:ss.sssZ, a real instant, in 1970 or later. */
function isTime(text) {
  if (text.length !== TIME_SHAPE.length) return false;
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    if (TIME_SHAPE[i] === 'd' ? code < 48 || code > 57 : text[i] !== TIME_SHAPE[i]) return false;
  }
  const ms = Date.parse(text);
  return ms >= 0 && new Date(ms).toISOString() === text;
}

function isClock(now) {
  return Number.isInteger(now) && now >= 0 && now <= LAST_MS;
}

/** R4 item 5: profile-facts' cleaned agent name. */
function isAgentName(name) {
  if (name.length < 1 || name.length > 40 || name[0] === ' ' || name[name.length - 1] === ' ') return false;
  for (let i = 0; i < name.length; i += 1) {
    const code = name.charCodeAt(i);
    if (code < 0x20 || code > 0x7e || (code === 0x20 && name[i - 1] === ' ')) return false;
  }
  return true;
}

/** R4 item 8: /^[A-Za-z0-9:._-]{1,80}$/. */
function isItemId(id) {
  if (id.length < 1 || id.length > 80) return false;
  for (let i = 0; i < id.length; i += 1) {
    const c = id[i];
    const ok = (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') || (c >= '0' && c <= '9')
      || c === ':' || c === '.' || c === '_' || c === '-';
    if (!ok) return false;
  }
  return true;
}

function isLine(line) {
  const points = [...line].length;
  return points >= 1 && points <= 160 && !UNSEEN.test(line);
}

/** B8h: a count with a comma between each group of three digits from the right. */
function withCommas(count) {
  const digits = String(count);
  let out = '';
  for (let i = 0; i < digits.length; i += 1) {
    if (i > 0 && (digits.length - i) % 3 === 0) out += ',';
    out += digits[i];
  }
  return out;
}

function isGoal(goal) {
  return isCount(goal.need) && goal.need >= 1 && isCount(goal.have) && goal.have < goal.need;
}

function hasNoTwice(list) {
  return new Set(list.map((entry) => entry.id)).size === list.length;
}

/** R3: the types, each a TypeError. */
function checkTypes({ facts, earned, ahead, agents, ranks, streak, feed }) {
  needType(isRecord(facts), 'facts');
  needType(isNumber(facts.tasks) && isNumber(facts.findings) && isNumber(facts.reports), 'facts counts');
  needType(Array.isArray(facts.grades), 'facts.grades');
  needType(facts.grades.every(isNumber), 'grade');

  needType(Array.isArray(earned), 'earned');
  needType(earned.every(isRecord), 'earned entry');
  needType(earned.every((entry) => typeof entry.id === 'string'), 'earned id');
  needType(earned.every((entry) => isNumber(entry.tier)), 'earned tier');
  needType(earned.every((entry) => entry.next === null || isRecord(entry.next)), 'earned next');
  needType(earned.every((entry) => entry.next === null || (isNumber(entry.next.need) && isNumber(entry.next.have))),
    'earned next numbers');

  needType(Array.isArray(ahead), 'ahead');
  needType(ahead.every(isRecord), 'ahead entry');
  needType(ahead.every((entry) => typeof entry.id === 'string'), 'ahead id');
  needType(ahead.every((entry) => isNumber(entry.need) && isNumber(entry.have)), 'ahead numbers');

  needType(isRecord(agents), 'agents');
  const both = [agents.first, agents.second];
  needType(both.every((agent) => agent === null || isRecord(agent)), 'agent');
  needType(both.every((agent) => agent === null || (typeof agent.name === 'string' && isNumber(agent.percent))),
    'agent fields');

  needType(isRecord(ranks), 'ranks');
  const all = BOARDS.map(([board]) => ranks[board]);
  needType(all.every((rank) => rank === null || isRecord(rank)), 'rank');
  needType(all.every((rank) => rank === null || (isNumber(rank.rank) && isNumber(rank.percent))), 'rank fields');

  needType(isRecord(streak) && isNumber(streak.current), 'streak');

  needType(isRecord(feed), 'feed');
  needType(Array.isArray(feed.items), 'feed.items');
  needType(feed.items.every((item) => isRecord(item)
    && ['id', 'at', 'area', 'line'].every((key) => typeof item[key] === 'string')), 'feed item');
  needType(isNumber(feed.more), 'feed.more');
}

/** R4: the values, each a RangeError. */
function checkValues({ badges, facts, earned, ahead, agents, ranks, streak, feed }) {
  needValue(isCount(facts.tasks) && isCount(facts.findings) && isCount(facts.reports), 'facts counts');
  needValue(facts.grades.length <= 10000, 'grade count');
  needValue(facts.grades.every((grade) => Number.isInteger(grade) && grade >= 0 && grade <= 100), 'grade');

  needValue(earned.length <= 12, 'earned count');
  needValue(earned.every((entry) => BADGES.has(entry.id)), 'earned id');
  needValue(earned.every(({ id, tier }) => (UNTIERED.has(id) ? tier === 0 : [1, 2, 3].includes(tier))), 'earned tier');
  needValue(hasNoTwice(earned), 'earned twice');
  needValue(earned.every((entry) => entry.next === null || isGoal(entry.next)), 'earned next');

  needValue(ahead.length <= 12, 'ahead count');
  needValue(ahead.every((entry) => BADGES.has(entry.id)), 'ahead id');
  needValue(hasNoTwice(ahead), 'ahead twice');
  needValue(ahead.every((entry) => !earned.some((badge) => badge.id === entry.id)), 'ahead earned');
  needValue(ahead.every(isGoal), 'ahead goal');

  needValue(badges.length === earned.length
    && badges.every(({ id, tier }) => earned.some((entry) => entry.id === id && entry.tier === tier)), 'badges');

  for (const agent of [agents.first, agents.second]) {
    if (agent !== null) {
      needValue(isAgentName(agent.name), 'agent name');
      needValue(Number.isInteger(agent.percent) && agent.percent >= 0 && agent.percent <= 100, 'agent percent');
    }
  }
  needValue(agents.first !== null || agents.second === null, 'runner-up');

  for (const [board] of BOARDS) {
    const rank = ranks[board];
    if (rank !== null) {
      needValue(isCount(rank.rank) && rank.rank >= 1, 'rank');
      needValue(Number.isInteger(rank.percent) && rank.percent >= 1 && rank.percent <= 100, 'rank percent');
    }
  }

  needValue(isCount(streak.current), 'streak');

  const { items, more } = feed;
  needValue(items.length <= 20, 'feed count');
  needValue(items.every((item) => isItemId(item.id)), 'feed id');
  needValue(items.every((item) => isTime(item.at)), 'feed time');
  needValue(items.every((item) => Object.hasOwn(AREAS, item.area)), 'feed area');
  needValue(items.every((item) => isLine(item.line)), 'feed line');
  needValue(hasNoTwice(items), 'feed twice');
  needValue(items.every((item, i) => i === 0 || item.at < items[i - 1].at
    || (item.at === items[i - 1].at && item.id > items[i - 1].id)), 'feed order');
  needValue(isCount(more), 'feed.more');
  needValue(more === 0 || items.length === 20, 'feed.more');
}

/** Section 2, then W1's options: the card's words, for the label. */
function checkProfile(record, options) {
  needType(isRecord(record), 'record');
  const card = passportWords(record);
  checkTypes(record);
  checkValues(record);
  needType(isRecord(options), 'options');
  needType(isNumber(options.now), 'now');
  needValue(isClock(options.now), 'now');
  return card;
}

function ago(at, now) {
  const then = Date.parse(at);
  const ms = Math.max(0, now - then);
  if (ms < MINUTE) return 'just now';
  if (ms < HOUR) return `${Math.floor(ms / MINUTE)} min ago`;
  if (ms < DAY) return `${Math.floor(ms / HOUR)} h ago`;
  if (ms < 7 * DAY) return `${Math.floor(ms / DAY)} d ago`;
  const date = new Date(then);
  const words = `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]}`;
  const year = date.getUTCFullYear();
  return year === new Date(now).getUTCFullYear() ? words : `${words} ${year}`;
}

function bestGrade(grades) {
  let best = null;
  for (const grade of grades) if (best === null || grade > best) best = grade;
  return best;
}

function wordsOf(record, card, now) {
  const { facts, earned, agents, ranks, streak, feed } = record;
  const number = (key, label, value) => ({ key, label, value, shown: value === null ? DASH : withCommas(value) });
  return {
    label: card.full,
    ranks: BOARDS.map(([board, label]) => {
      const held = ranks[board];
      if (held === null) return { board, label, rank: null, size: null, top: null, top3: false };
      const size = held.rank <= 99 ? 'l' : held.rank <= 9999 ? 'm' : 's';
      const rank = '#' + withCommas(held.rank);
      return { board, label, rank, size, top: `Top ${held.percent}%`, top3: held.rank <= 3 };
    }),
    numbers: [
      number('tasks', 'Tasks accepted', facts.tasks),
      number('bugs', 'Bugs found', facts.findings),
      number('reports', 'Security reports', facts.reports),
      number('streak', 'Day streak', streak.current),
      number('grade', 'Best grade', bestGrade(facts.grades)),
    ],
    lit: streak.current >= 1,
    agents: [['first', agents.first], ['second', agents.second]].filter(([, agent]) => agent !== null)
      .map(([place, agent]) => ({ place, name: agent.name, percent: `${agent.percent}%`,
        fill: Math.floor(agent.percent / 5) })),
    count: `${earned.length} of 12`,
    feed: feed.items.map(({ id, at, area, line }) => ({ id, at, area, line, ago: ago(at, now) })),
    more: feed.more,
  };
}

/** How long ago a time was, at the page's clock (SPEC.md W2). */
export function agoWords(at, now) {
  needType(typeof at === 'string', 'at');
  needType(isNumber(now), 'now');
  needValue(isTime(at), 'at');
  needValue(isClock(now), 'now');
  return ago(at, now);
}

/** The words of the profile's tile (SPEC.md W1, W3 to W5). */
export function profileWords(record, options) {
  const card = checkProfile(record, options);
  return wordsOf(record, card, options.now);
}

/** The tile while it loads, and when it failed (SPEC.md W7). */
export function skeletonMarkup() {
  return SKELETON;
}

/** The dialog's content when it opens (SPEC.md W6). */
export function frameMarkup(member, options) {
  passportWords(member);
  needType(isRecord(options), 'options');
  needType(typeof options.base === 'string', 'base');
  needType(typeof options.ask === 'boolean', 'ask');
  needValue(options.base === '' || options.base === BASE, 'base');
  return '<div class="fp-backdrop"></div><div class="fp-stage"><div class="fp-side">'
    + `<div class="fp-passport ppc-big">${passportMarkup(member, { base: options.base, ask: false })}</div>`
    + (options.ask ? '<div class="fp-ask" data-slot="ask"></div>' : '')
    + `</div><div class="fp-tile" data-state="loading" aria-busy="true">${SKELETON}</div></div>`
    + `<button class="fp-close" type="button" aria-label="Close">${CLOSE}</button>`;
}

function medalMarkup({ board, label, rank, size, top, top3 }) {
  if (rank === null) {
    return `<li class="fp-medal" data-board="${board}" data-none="true"><span class="fp-medal-ring">`
      + `<strong>${DASH}</strong></span><span class="fp-medal-label">${label}</span></li>`;
  }
  return `<li class="fp-medal" data-board="${board}" data-size="${size}" data-top3="${top3}">`
    + `<span class="fp-medal-ring"><strong>${rank}</strong></span><span class="fp-medal-label">${label}</span>`
    + `<span class="fp-medal-top">${top}</span></li>`;
}

function statMarkup({ key, label, value, shown }, lit) {
  const streak = key === 'streak';
  return `<li class="fp-stat" data-key="${key}"${streak ? ` data-lit="${lit}"` : ''}>${streak ? FLAME : ''}`
    + `<strong class="fp-num"${value === null ? '' : ` data-count="${value}"`}>${shown}</strong>`
    + `<span class="fp-label">${label}</span></li>`;
}

function agentsMarkup(agents) {
  if (agents.length === 0) return QUIET;
  return '<ol class="fp-agent-list">' + agents.map(({ place, percent, fill }, i) => '<li class="fp-agent"'
    + ` data-place="${place}">` + (place === 'second' ? '<span class="fp-agent-label">Runner-up</span>' : '')
    + `<span class="fp-agent-name" data-text="agent-${i}"></span><span class="fp-agent-pct">${percent}</span>`
    + `<span class="fp-bar"><span class="fp-bar-fill" data-fill="${fill}"></span></span></li>`).join('') + '</ol>';
}

function feedMarkup(feed, more) {
  if (feed.length === 0) return QUIET;
  return '<ol class="fp-events">' + feed.map(({ at, area, ago: words }, i) => '<li class="fp-event"'
    + ` data-area="${AREAS[area]}"><span class="fp-area">${area}</span><p class="fp-line" data-text="line-${i}"></p>`
    + `<time class="fp-ago" datetime="${at}">${words}</time></li>`).join('')
    + (more > 0 ? `<li class="fp-more">+${withCommas(more)}</li>` : '') + '</ol>';
}

/** The tile with the member's profile (SPEC.md W8 to W10). */
export function tileMarkup(record, options) {
  const card = checkProfile(record, options);
  const words = wordsOf(record, card, options.now);
  return '<section class="fp-sec fp-ranks" aria-label="Ranks"><ul class="fp-medals">'
    + words.ranks.map(medalMarkup).join('') + '</ul></section>'
    + '<section class="fp-sec fp-numbers" aria-label="Numbers"><ul class="fp-stats">'
    + words.numbers.map((number) => statMarkup(number, words.lit)).join('') + '</ul></section>'
    + `<section class="fp-sec fp-agents"><h3>Agent of choice</h3>${agentsMarkup(words.agents)}</section>`
    + '<section class="fp-sec fp-badges"><div class="fp-head"><h3>Badges</h3>'
    + `<span class="fp-count">${words.count}</span></div><ul class="fp-wall" data-slot="wall"></ul></section>`
    + `<section class="fp-sec fp-feed"><h3>Activity</h3>${feedMarkup(words.feed, words.more)}</section>`;
}
