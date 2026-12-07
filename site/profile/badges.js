// FP-2 builds this (tasks/FP-2.md). Keep the exports as they are.

// E2: the twelve badges in their order, with their names, whether they have tiers, and their lines.
const BADGES = [
  ['first-task', 'First task', false, 'Had a first task accepted'],
  ['first-bug', 'First bug', false, 'Found a first confirmed bug'],
  ['top-marks', 'Top marks', true, 'Built in a competition graded 97 or more'],
  ['builder', 'Builder', true, '10, 50 and 100 tasks accepted'],
  ['bug-hunter', 'Bug hunter', true, '5, 25 and 100 confirmed bugs'],
  ['all-rounder', 'All-rounder', false, 'Built, attacked and verified'],
  ['guardian', 'Guardian', true, 'Sent a confirmed security report'],
  ['on-a-roll', 'On a roll', true, 'Contributed 7, 30 and 100 days in a row'],
  ['pioneer', 'Pioneer', false, 'One of the first 100 to have a task accepted'],
  ['factory-top-3', 'Factory top 3', true, 'Top 3 on the Factory leaderboard'],
  ['society-top-3', 'Society top 3', true, 'Top 3 on the HANS Society leaderboard'],
  ['hub-voice', 'Hub voice', true, 'Top 3 voice in the Hub and the clubs'],
].map(([id, name, tiered, line]) => ({ id, name, tiered, line }));
const BY_ID = new Map(BADGES.map((badge) => [badge.id, badge]));
const TIER_WORDS = ['', ' I', ' II', ' III'];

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

function isOneOfTwelve(entry) {
  return BY_ID.has(entry.id);
}

/** 0 for a badge without tiers, 1 to 3 for one with tiers. */
function isItsTier({ id, tier }) {
  return BY_ID.get(id).tiered ? tier === 1 || tier === 2 || tier === 3 : tier === 0;
}

function hasNoTwice(list) {
  return new Set(list.map((entry) => entry.id)).size === list.length;
}

function isGoal(goal) {
  return isCount(goal.need) && goal.need >= 1 && isCount(goal.have) && goal.have < goal.need;
}

/** E1, in its order: the record, every type, then every value. */
function check(input) {
  needType(isRecord(input), 'input');
  const { badges, earned, ahead } = input;

  needType(Array.isArray(badges), 'badges');
  needType(badges.every(isRecord), 'badge');
  needType(badges.every((badge) => typeof badge.id === 'string'), 'badge id');
  needType(badges.every((badge) => isNumber(badge.tier)), 'badge tier');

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

  needValue(badges.length <= 12, 'badge count');
  needValue(badges.every(isOneOfTwelve), 'badge id');
  needValue(badges.every(isItsTier), 'badge tier');
  needValue(hasNoTwice(badges), 'badge twice');

  needValue(earned.length <= 12, 'earned count');
  needValue(earned.every(isOneOfTwelve), 'earned id');
  needValue(earned.every(isItsTier), 'earned tier');
  needValue(hasNoTwice(earned), 'earned twice');
  needValue(earned.every((entry) => entry.next === null || isGoal(entry.next)), 'earned next');

  needValue(ahead.length <= 12, 'ahead count');
  needValue(ahead.every(isOneOfTwelve), 'ahead id');
  needValue(hasNoTwice(ahead), 'ahead twice');
  needValue(ahead.every((entry) => !earned.some((badge) => badge.id === entry.id)), 'ahead earned');
  needValue(ahead.every(isGoal), 'ahead goal');

  needValue(badges.length === earned.length
    && badges.every(({ id, tier }) => earned.some((entry) => entry.id === id && entry.tier === tier)), 'card badges');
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

/** E5. The fill is worked out in whole numbers, so it stays exact for any two counts. */
function progressOf(goal) {
  if (!goal) return null;
  const { have, need } = goal;
  const fill = Number((BigInt(have) * 20n) / BigInt(need));
  return { have, need, fill, words: `${withCommas(have)} of ${withCommas(need)}` };
}

/** All twelve badges, earned or not, with their progress (SPEC.md E1 to E5). */
export function badgeWall(input) {
  check(input);
  const { badges, earned, ahead } = input;
  const shown = badges.map(({ id, tier }) => {
    const { name, line } = BY_ID.get(id);
    const { next } = earned.find((entry) => entry.id === id);
    return { id, earned: true, tier, label: name + TIER_WORDS[tier], line, progress: progressOf(next) };
  });
  const rest = BADGES.filter(({ id }) => !badges.some((badge) => badge.id === id)).map(({ id, name, line }) => ({
    id, earned: false, tier: 0, label: name, line, progress: progressOf(ahead.find((entry) => entry.id === id)),
  }));
  return shown.concat(rest);
}

/** The wall as markup: twelve list items (SPEC.md E6, E7). */
export function wallMarkup(input) {
  return badgeWall(input).map(({ id, earned, tier, label, line, progress }) => '<li class="fp-badge"'
    + ` data-id="${id}" data-earned="${earned}" data-tier="${tier}"><span class="fp-badge-pic">`
    + `<img src="art/badges/${id}.svg" alt=""></span><strong class="fp-badge-name">${label}</strong>`
    + (earned ? '' : `<span class="fp-badge-line">${line}</span>`)
    + (progress === null ? '' : '<span class="fp-progress"><span class="fp-bar">'
      + `<span class="fp-bar-fill" data-fill="${progress.fill}"></span></span>`
      + `<span class="fp-progress-words">${progress.words}</span></span>`)
    + '</li>').join('');
}
