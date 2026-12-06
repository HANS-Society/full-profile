# Profile facts

HANS is giving every member a public profile. A passport card shows when someone points at a member's name anywhere
in the app, and it opens into a full profile with their agent of choice, their activity, their place on the
leaderboards, their streak and their badges. This competition builds the logic behind those numbers: pure functions
over plain records, no page, no packages. HANS's server gathers the records and calls these functions.

Four files, nine functions. Each file is one build task, and the four are built at the same time.

## 1. Every function

B1. When more than one rule is broken, the rule that comes first in that function's list decides what is thrown. A
rule about the entries of a list is checked for every entry, in order, before the next rule is checked for any. A rule
that names several things ("an `a` or a `b` that is not a string") is one rule: whichever of them is broken, it
throws the same kind of error.

B2. Pure. The same arguments give the same answer on any machine: nothing depends on the locale, the time zone or the
clock, nothing global is read or changed, and the arguments are left as they were. There is no "now" but the one
passed in: `now` and `today` are arguments. The legacy `RegExp` statics (`RegExp.$1`, `RegExp.lastMatch` and the
like) do not count as global state here: a regular expression may be used, and changing them is not a finding.

B3. The data is what `JSON.parse` gives, built by HANS's server: records, lists, strings, numbers, booleans and `null`.
A record is an object that is not `null` and not an array; a list is an array. Keys this spec does not name are ignored.
`undefined` is a wrong type wherever the rule does not say that the value may be left out: a named key that is missing
or holds `undefined`, an argument that is not given, an entry of a list that is `undefined`. `NaN` and the infinities
are numbers, and never integers or counts: a rule that throws for them throws a `RangeError`. `-0` and `0` are the same
number here: an answer that holds one where this spec says the other is right. What a function does with any other value
(a `bigint`, a function, a `Map`, a `Date`, a class instance, an object with getters, a sparse array) is not specified
and is not a finding.

B4. A wrong type throws a `TypeError`. A value of the right type that a rule refuses throws a `RangeError`. The
message is free.

B5. A list longer than 10,000 entries throws a `RangeError`, at the place its function's rules name.

B6. Times and days. A time is a string of exactly the form `YYYY-MM-DDTHH:mm:ss.sssZ` that names a real instant in
the years 1970 to 9999: `new Date(t).toISOString()` gives `t` back, and the year is 1970 or later. So
`'2026-02-29T10:00:00.000Z'`, `'2026-12-04T24:00:00.000Z'`, `'2026-12-04T10:00:00Z'` and
`'1969-12-31T23:59:59.999Z'` are not times. A day is a string `YYYY-MM-DD` for which `YYYY-MM-DDT00:00:00.000Z` is
a time. Every day in this spec is a UTC day: the day of a time is its first ten characters, and the time zone of the
machine never counts. A later time is a later instant; for two times that is also their code unit order.

B7. A count is a safe integer that is 0 or more (`Number.isSafeInteger`). A name, a member's username, is a string
that matches `/^[a-z0-9_]{3,20}$/`. Code unit order is what `a < b` says of two strings, never a locale's order
(`localeCompare` and `Intl.Collator` are wrong here): `'B'` comes before `'a'`, and `'a'` before `'aa'`.

B8. Every answer is a new value: no list or record in it is an argument or part of one (Y5 is the one exception). No
packages: a file of `src/` imports nothing, not even another file of `src/`. A line of code is at most 120
characters.

## 2. `src/agents.js` (PF-1)

### 2.1 `agentOfChoice(tasks)`

Which AI model a member uses most in the Factory, and the runner-up. `tasks` is the member's Factory tasks, each a
record `{ status, model, at }`: `status` the task's state (`accepted` once its work is in), `model` the model the
member declared on the pull request, as they typed it, or `null`, and `at` the time it was accepted (for a task that
is not accepted, the time it last changed).

G1. A `tasks` that is not a list: `TypeError`.

G2. A `tasks` longer than 10,000 entries: `RangeError`.

G3. An entry that is not a record, or whose `status` is not a string, whose `model` is neither a string nor `null`,
or whose `at` is not a string: `TypeError`.

G4. An entry whose `at` is not a time: `RangeError`.

G5. A task counts when its `status` is exactly `accepted` and its `model` has a cleaned name (G6) whose key (G7) is
not empty. Every other task is skipped, never refused.

G6. Cleaning. In `model`, every run of spaces (U+0020) and tabs (U+0009) becomes one space, then spaces are cut from
both ends. That is the cleaned name, unless it is empty, is longer than 40 characters, or holds a character outside
U+0020 to U+007E: then the model has no cleaned name. So `' Claude\tFable  5.2 '` is cleaned to
`'Claude Fable 5.2'`, and `'Claude\nFable'` has no cleaned name.

G7. The key of a cleaned name: `A` to `Z` become `a` to `z`; every run of characters that are not `a` to `z` or `0`
to `9` becomes one `-`; then `-` is cut from both ends. Tasks with the same key are the same agent:
`'Claude Fable 5.2'`, `'claude-fable-5-2'` and `'CLAUDE_FABLE_5.2'` are one agent, with the key
`'claude-fable-5-2'`. The key of `'...'` is empty.

G8. An agent's `name` is the cleaned name (the spelling) that the most of its counted tasks have. On a tie, the
spelling whose latest `at` is later; then the smaller spelling in code unit order.

G9. The agents are ordered: more counted tasks first; then the one whose latest `at`, over all its counted tasks, is
later; then the smaller key in code unit order.

G10. The answer is `{ total, agents, first, second }`: `total` the number of counted tasks, `agents` the number of
agents, and `first` and `second` the first two agents of G9's order, each `{ key, name, tasks, percent }`, or `null`
when there is no such agent. `tasks` is the agent's counted tasks, and `percent` is `tasks × 100 / total` rounded
down. When nothing counts: `{ total: 0, agents: 0, first: null, second: null }`.

| `status` | `model` | `at` |
|---|---|---|
| `'accepted'` | `'Claude Fable 5.2'` | `'2026-12-01T10:00:00.000Z'` |
| `'accepted'` | `'claude-fable-5-2'` | `'2026-12-03T09:00:00.000Z'` |
| `'accepted'` | `' Claude\tFable  5.2 '` | `'2026-11-20T08:00:00.000Z'` |
| `'accepted'` | `'GPT-6'` | `'2026-12-02T12:00:00.000Z'` |
| `'open'` | `'GPT-6'` | `'2026-12-04T12:00:00.000Z'` |
| `'accepted'` | `null` | `'2026-12-04T11:00:00.000Z'` |

gives `{ total: 4, agents: 2, first: { key: 'claude-fable-5-2', name: 'Claude Fable 5.2', tasks: 3, percent: 75 },
second: { key: 'gpt-6', name: 'GPT-6', tasks: 1, percent: 25 } }`. Two of the three tasks of the first agent are
spelled `'Claude Fable 5.2'` once cleaned, so that is its name.

### 2.2 `standing(rows, who)`

A member's place on one leaderboard. `rows` holds one record `{ who, total }` for each member on the board, in any
order: their name and their total (a count). `who` is the member whose place is asked.

S1. A `rows` that is not a list, or a `who` that is not a string: `TypeError`.

S2. A `rows` longer than 10,000 entries, or a `who` that is not a name: `RangeError`.

S3. An entry that is not a record, or whose `who` is not a string, or whose `total` is not a number: `TypeError`.

S4. An entry whose `who` is not a name, or whose `total` is not a count: `RangeError`.

S5. The same `who` in two entries: `RangeError`.

S6. A member's rank is 1 plus the number of entries with a larger total. So equal totals share a place, and the
next place is skipped: 1, 2, 2, 4.

S7. A `who` that no entry has gives `null`.

S8. Otherwise the answer is `{ rank, of, tied, top3, percent, ahead }`: `rank` as S6; `of` the number of entries;
`tied` how many other entries have the same total; `top3` is `rank <= 3`; `percent` is `rank × 100 / of` rounded up
(the "top 13%" figure); `ahead` is `null` at rank 1, and otherwise `{ who, gap }` of the entry with the smallest
total above the member's (when several have that total, the smallest `who` in code unit order), `gap` being its
total minus the member's.

With the rows `ann` 900, `bob` 700, `cal` 700, `cyd` 700, `dee` 650, `eve` 100, `fox` 50 and `gus` 0:

| `who` | answer |
|---|---|
| `'ann'` | `{ rank: 1, of: 8, tied: 0, top3: true, percent: 13, ahead: null }` |
| `'bob'` | `{ rank: 2, of: 8, tied: 2, top3: true, percent: 25, ahead: { who: 'ann', gap: 200 } }` |
| `'dee'` | `{ rank: 5, of: 8, tied: 0, top3: false, percent: 63, ahead: { who: 'bob', gap: 50 } }` |
| `'gus'` | `{ rank: 8, of: 8, tied: 0, top3: false, percent: 100, ahead: { who: 'fox', gap: 50 } }` |
| `'zed'` | `null` |

## 3. `src/feed.js` (PF-2)

### 3.1 `activity(events, options)`

A member's latest contributions across HANS, as the lines of their profile's feed. `events` is a list of records,
already only this member's: `{ id, source, kind, at, title, task, role, amount }` (E7 says which keys each kind
uses). `options` is `{ now, limit }`: `now` the time the page asks, `limit` how many lines it shows.

E1. An `events` that is not a list, an `options` that is not a record, an `options.now` that is not a string, or an
`options.limit` that is given and is not a number: `TypeError`. `limit` may be left out.

E2. An `events` longer than 10,000 entries, a `now` that is not a time, or a `limit` that is not an integer from 1
to 100: `RangeError`. A `limit` left out means 20.

E3. An entry that is not a record, or whose `id` is not a string, or whose `at` is not a string: `TypeError`.

E4. An entry whose `id` does not match `/^[A-Za-z0-9:._-]{1,80}$/`, or whose `at` is not a time: `RangeError`.

E5. The same `id` twice: the first entry with that `id` in the list is the only one read. Every later one is left
out, even when the first is left out by E6 or E7.

E6. An event whose `at` is more than 60,000 ms after `now` is left out. One from 1 to 60,000 ms after `now` stays,
and counts as happening at `now` for `ago` (E10); its `at` in the answer is as given.

E7. The line. An event is shown only when it fits a row of this table and has what that row needs. One that fits no
row, or lacks what its row needs, is left out. That is never an error, so a new kind of event on the server cannot
break a profile.

| `source` | `kind` | needs | `line` | `area` |
|---|---|---|---|---|
| `factory` | `passed` | `role` `build`, `task`, `title` | `Built {task} in {title}` | `Factory` |
| `factory` | `passed` | `role` `attack`, `task`, `title` | `Attacked {task} in {title}` | `Factory` |
| `factory` | `passed` | `role` `verify`, `task`, `title` | `Verified {task} in {title}` | `Factory` |
| `factory` | `passed` | `role` `fix`, `task`, `title` | `Fixed {task} in {title}` | `Factory` |
| `factory` | `found` | `task`, `title` | `Found a bug in {task} of {title}` | `Factory` |
| `factory` | `claimed` | `amount`, `title` | `Claimed {amount} UBAI from {title}` | `Factory` |
| `earn` | `bounty` | `amount`, `title` | `Earned {amount} UBAI for {title}` | `Earn` |
| `earn` | `referral` | `amount` | `Earned {amount} UBAI as a referral bonus` | `Earn` |

- `source`, `kind` and `role` are exactly the strings of the table.
- `task` is a string that matches `/^[A-Z][A-Z0-9]{0,9}-[A-Z0-9]{1,8}$/`, written as it is.
- `amount` is a count of 1 or more, written with a comma between groups of three digits, counted from the right:
  `5`, `950`, `24,892`, `1,000,000`.
- `title` is a string, cleaned in this order. First, every run of white space becomes one space U+0020. White space
  is what `\s` matches in a regular expression with the `u` flag: tab, line feed, carriage return, U+00A0, U+2028,
  U+2029, U+3000, U+FEFF and the like. Then every character of the Unicode categories Cc and Cf that is left is
  taken out (the characters that `\p{Cc}` and `\p{Cf}` match with the `u` flag). Then every run of spaces that this
  left becomes one space, and a space at either end is cut. A title that is then empty does not fit. A title longer
  than 60 code points becomes its first 59 code points and `…` (U+2026), 60 in all; nothing is cut after that. A
  code point is what `for (const c of title)` gives: a character outside the Basic Multilingual Plane counts as one,
  and so does a lone surrogate. So `'a\tb'` is cleaned to `'a b'`, `'line\none'` to `'line one'`, `'a \u200b b'` to
  `'a b'`, and `' CSV\u00a0\u00a0rows '` to `'CSV rows'`.
- A key that a row needs and that is missing or of the wrong type means the event does not fit. Keys that a row does
  not need are not read.

E8. The order: the latest `at` first; equal times by `id` in code unit order.

E9. The answer is `{ items, more }`: `items` the first `limit` events of E8's order, and `more` how many the limit
left out (0 when none). An item is `{ id, at, area, line, amount, ago }`: `id` and `at` as given, `area` and `line`
from E7, `amount` the event's `amount` for the three rows that have one and `null` for the others, and `ago` from
E10.

E10. `ago`, from the milliseconds from `at` to `now`, taken as 0 when `at` is later: under 60 seconds `just now`;
under 60 minutes `{n} min ago`; under 24 hours `{n} h ago`; under 7 days `{n} d ago`, each n rounded down
(`1 min ago`, `59 min ago`, `23 h ago`, `6 d ago`). From 7 days on, the UTC date of `at`: the day of the month, a
space and the month, as `4 Dec`; and when its UTC year is not the UTC year of `now`, a space and the year, as
`30 Nov 2025`. The months are `Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec`.

With `now` `'2026-12-04T12:00:00.000Z'` and `limit` 4, these events

| `id` | `source` | `kind` | other keys | `at` |
|---|---|---|---|---|
| `f:1` | `factory` | `passed` | `role: 'build', task: 'CR-1', title: 'CSV rows'` | `'2026-12-04T11:58:30.000Z'` |
| `e:7` | `earn` | `bounty` | `amount: 24892, title: 'Post on X'` | `'2026-12-04T09:15:00.000Z'` |
| `f:2` | `factory` | `found` | `task: 'RB-1', title: 'Leaderboard ranks'` | `'2026-12-03T20:00:00.000Z'` |
| `f:3` | `factory` | `claimed` | `amount: 97000, title: 'Tiny text tools'` | `'2026-11-28T08:00:00.000Z'` |
| `e:8` | `earn` | `referral` | `amount: 1000` | `'2025-12-20T08:00:00.000Z'` |
| `x:1` | `hub` | `post` | | `'2026-12-04T11:00:00.000Z'` |

give `more: 1` (`e:8`, which would show `20 Dec 2025`; `x:1` fits no row) and these `items`:

| `id` | `area` | `line` | `amount` | `ago` |
|---|---|---|---|---|
| `f:1` | `Factory` | `Built CR-1 in CSV rows` | `null` | `1 min ago` |
| `e:7` | `Earn` | `Earned 24,892 UBAI for Post on X` | `24892` | `2 h ago` |
| `f:2` | `Factory` | `Found a bug in RB-1 of Leaderboard ranks` | `null` | `16 h ago` |
| `f:3` | `Factory` | `Claimed 97,000 UBAI from Tiny text tools` | `97000` | `6 d ago` |

### 3.2 `byDay(items, now)`

Puts `activity`'s items under headings for the page. `items` is a list of records with a time `at` (the items of an
`activity` answer); `now` is a time.

Y1. An `items` that is not a list, a `now` that is not a string, an entry that is not a record, or an entry whose
`at` is not a string: `TypeError`.

Y2. An `items` longer than 10,000 entries, a `now` that is not a time, or an entry whose `at` is not a time:
`RangeError`.

Y3. Each item goes in one section, by how many days the day of its `at` is before the day of `now`: `Today` for 0,
and for a day after the day of `now`; `Yesterday` for 1; `This week` for 2 to 6; `Earlier` for 7 or more. Days, not
hours: with `now` at 00:01, an item at 23:59 the day before is `Yesterday`.

Y4. The answer is a list of `{ title, items }`, one for each section that holds an item, in the order `Today`,
`Yesterday`, `This week`, `Earlier`. In a section the items keep their order in `items`. No items give `[]`.

Y5. The items in a section are the records of `items` themselves, not copies: the one exception to B8. The answer's
list, each `{ title, items }` and each of their `items` lists are new.

## 4. `src/streak.js` (PF-3)

`days` is a list of the days on which a member contributed, in any order, with repeats (one entry for each
contribution). `today` is a day: the day the page asks.

D1. A `days` that is not a list, a `today` that is not a string, for `heat` a `weeks` that is given and is not a
number, or an entry of `days` that is not a string: `TypeError`. `weeks` may be left out.

D2. A `days` longer than 10,000 entries, a `today` that is not a day, for `heat` a `weeks` that is not an integer
from 1 to 53, or an entry of `days` that is not a day: `RangeError`. A `weeks` left out means 12.

D3. Days after `today` are checked by D1 and D2, and then neither function counts them.

### 4.1 `streak(days, today)`

R1. A run is a set of consecutive days that are all in `days`. A repeated day counts once.

R2. The answer is `{ current, longest, active, last }`:

- `longest`: the length of the longest run, 0 when there is none;
- `current`: the length of the run that ends on `today`. When `today` is not in `days`, the length of the run that
  ends on the day before `today`, so a streak lasts to the end of the day after its last day. Otherwise 0;
- `active`: `true` when `today` is in `days`, else `false`;
- `last`: the latest day in `days`, or `null` when there is none.

With `today` `'2026-12-04'`:

| `days` | `current` | `longest` | `active` | `last` |
|---|---|---|---|---|
| `[]` | 0 | 0 | `false` | `null` |
| `['2026-12-04', '2026-12-03', '2026-12-03']` | 2 | 2 | `true` | `'2026-12-04'` |
| `['2026-12-03', '2026-12-02']` | 2 | 2 | `false` | `'2026-12-03'` |
| `['2026-12-02', '2026-11-28', '2026-11-29']` | 0 | 2 | `false` | `'2026-12-02'` |
| `['2026-12-05']` | 0 | 0 | `false` | `null` |

### 4.2 `heat(days, today, weeks)`

The grid of small squares on the profile: one column for each week, one cell for each day.

H1. `columns` has `weeks` columns, the oldest first. A column is one week, Monday to Sunday, as a list of 7 cells. The
last column is the week that holds `today`.

H2. A cell for a day after `today` is `null`. Every other cell is `{ day, count, level }`: `day` the day, `count` how
many entries of `days` are that day (here repeats count), and `level` 0 for a count of 0, 1 for 1, 2 for 2 or 3, 3
for 4 to 6, and 4 for 7 or more.

H3. The answer is `{ columns, total, best }`: `total` the sum of the counts of the cells, and `best` the `{ day,
count }` of the cell with the largest count (the earliest day on a tie), or `null` when `total` is 0.

`heat(['2026-12-03', '2026-12-03', '2026-11-30', '2026-11-01', '2026-12-05'], '2026-12-04', 1)` (a Friday) is

```js
{
  columns: [[
    { day: '2026-11-30', count: 1, level: 1 }, { day: '2026-12-01', count: 0, level: 0 },
    { day: '2026-12-02', count: 0, level: 0 }, { day: '2026-12-03', count: 2, level: 2 },
    { day: '2026-12-04', count: 0, level: 0 }, null, null,
  ]],
  total: 3,
  best: { day: '2026-12-03', count: 2 },
}
```

## 5. `src/badges.js` (PF-4)

The badges a member has earned, and the ones they are closest to.

F1. The twelve badges, in table order:

| `id` | `name` | counts | earned when | tiers 1, 2, 3 |
|---|---|---|---|---|
| `first-task` | `First task` | `tasks` | 1 or more | none |
| `first-bug` | `First bug` | `findings` | 1 or more | none |
| `top-marks` | `Top marks` | the best of `grades` | 97 or more | 97, 99, 100 |
| `builder` | `Builder` | `tasks` | 10 or more | 10, 50, 100 |
| `bug-hunter` | `Bug hunter` | `findings` | 5 or more | 5, 25, 100 |
| `all-rounder` | `All-rounder` | `roles` | `build`, `attack` and `verify` each 1 or more | none |
| `guardian` | `Guardian` | `reports` | 1 or more | 1, 5, 20 |
| `on-a-roll` | `On a roll` | `streak` | 7 or more | 7, 30, 100 |
| `pioneer` | `Pioneer` | `pioneer` | from 1 to 100 | none |
| `factory-top-3` | `Factory top 3` | `factoryRank` | from 1 to 3 | third, second, first place |
| `society-top-3` | `Society top 3` | `societyRank` | from 1 to 3 | third, second, first place |
| `hub-voice` | `Hub voice` | `hubRank` | from 1 to 3 | third, second, first place |

`facts` is a record of what HANS knows about the member:

- `tasks` their accepted tasks, `findings` their confirmed findings, `reports` their confirmed security reports, and
  `streak` their longest streak in days (`longest` of section 4): four counts;
- `roles`: a record of four counts, `build`, `attack`, `verify` and `fix`, their accepted tasks of each kind;
- `grades`: a list of integers from 0 to 100, the grades of the graded competitions in which they built a task;
- `factoryRank` their place on the Factory leaderboard, `societyRank` on the HANS Society leaderboard, `hubRank`
  among the posters of the Hub and the club chats over the last 30 days, and `pioneer` n when they were the n-th
  member ever to have a Factory task accepted: each `null` (no place) or a safe integer of 1 or more.

F2. For `earned` and `ahead`, a `TypeError`, checked in this order: `facts` is not a record; `tasks`, `findings`,
`reports` or `streak` is not a number; `roles` is not a record; `roles.build`, `roles.attack`, `roles.verify` or
`roles.fix` is not a number; `grades` is not a list; an entry of `grades` is not a number; `factoryRank`,
`societyRank`, `hubRank` or `pioneer` is neither `null` nor a number.

F3. Then a `RangeError`, checked in this order: one of the four counts is not a count; one of the four counts of
`roles` is not a count; `grades` is longer than 10,000 entries; an entry of `grades` is not an integer from 0 to 100;
one of the four places is not a safe integer of 1 or more.

### 5.1 `earned(facts)`

N1. The answer is a list of the badges earned, in table order, each `{ id, name, tier, next }`.

N2. `tier` is 0 for a badge without tiers. For a badge with tiers it is the highest tier reached, 1 to 3: the count,
or the best grade, is at or above that tier's number. For the three place badges, third place is tier 1, second
place tier 2 and first place tier 3.

N3. `next` is `{ tier, need, have }` for `builder`, `bug-hunter`, `guardian` and `on-a-roll` below tier 3: `tier`
the next tier, `need` its number, and `have` the count now. It is `null` for every other badge, and at tier 3.

### 5.2 `ahead(facts)`

P1. The badges not earned yet that a count leads to, in table order, each `{ id, name, tier, need, have }`. Only
these seven can be in it, and each of them is in it exactly when `earned` does not hold it:

| `id` | `tier` | `need` | `have` |
|---|---|---|---|
| `first-task` | 0 | 1 | `tasks` |
| `first-bug` | 0 | 1 | `findings` |
| `builder` | 1 | 10 | `tasks` |
| `bug-hunter` | 1 | 5 | `findings` |
| `all-rounder` | 0 | 3 | how many of `roles.build`, `roles.attack` and `roles.verify` are 1 or more |
| `guardian` | 1 | 1 | `reports` |
| `on-a-roll` | 1 | 7 | `streak` |

`top-marks`, `pioneer` and the three place badges are never in it.

With `facts` `{ tasks: 12, findings: 3, reports: 0, streak: 8, roles: { build: 9, attack: 3, verify: 0, fix: 0 },
grades: [92, 99], factoryRank: 2, societyRank: 14, hubRank: null, pioneer: 41 }`:

| `earned` | `tier` | `next` |
|---|---|---|
| `first-task` | 0 | `null` |
| `first-bug` | 0 | `null` |
| `top-marks` | 2 | `null` |
| `builder` | 1 | `{ tier: 2, need: 50, have: 12 }` |
| `on-a-roll` | 1 | `{ tier: 2, need: 30, have: 8 }` |
| `pioneer` | 0 | `null` |
| `factory-top-3` | 2 | `null` |

and `ahead` is `bug-hunter` (tier 1, need 5, have 3), `all-rounder` (tier 0, need 3, have 2) and `guardian` (tier 1,
need 1, have 0), each with its `name`.

### 5.3 `shown(badges, n)`

Which badges a passport card shows. `badges` is a list of `{ id, tier }`, as `earned` gives them (other keys are
ignored). `n` is how many.

K1. A `badges` that is not a list, an `n` that is given and is not a number, an entry that is not a record, or an
entry whose `id` is not a string or whose `tier` is not a number: `TypeError`. `n` may be left out.

K2. Then a `RangeError`, checked in this order: more than 12 entries; an entry whose `id` is not one of the twelve,
or whose `tier` the badge does not have (1, 2 or 3 for a badge with tiers, 0 for a badge without); the same `id` in
two entries; an `n` that is not an integer from 0 to 12. An `n` left out means 2.

K3. The order: the higher tier first, a badge without tiers counting as tier 1; then this order of ids:
`society-top-3`, `factory-top-3`, `hub-voice`, `top-marks`, `guardian`, `bug-hunter`, `builder`, `on-a-roll`,
`all-rounder`, `pioneer`, `first-bug`, `first-task`.

K4. The answer is the first `n` badges of K3's order, each a new record `{ id, tier }`.

For the `earned` answer of 5.2's example, `shown` gives `[{ id: 'factory-top-3', tier: 2 }, { id: 'top-marks',
tier: 2 }]`, and with `n` 12 then `builder`, `on-a-roll`, `pioneer`, `first-bug`, `first-task`.

## 6. Together

T1. Every `id` in an answer of `earned` or `ahead` is in F1's table, with that badge's `name`. For one `facts`, no
`id` is in both answers. `shown` accepts the badges of every `earned` answer, with every `n` from 0 to 12.

T2. `facts.streak` is `streak(days, today).longest`: with that number as `streak`, `on-a-roll` is earned exactly when
`longest` is 7 or more.

T3. The `total` of `heat(days, today, weeks)`, the sum of its counts, is the number of entries of `days` from the day
of its first cell to `today`.

T4. `streak(days, today).active` is `true` exactly when the cell of `today` in `heat(days, today, weeks)` has a count
of 1 or more.

T5. For every `tasks`, `agentOfChoice(tasks).total` is at most the number of entries whose `status` is `accepted`.

T6. What `activity` gives, `byDay` keeps in order: for every answer `{ items }` of `activity(events, options)`, the
items of `byDay(items, options.now)`, section after section, are `items`, in the same order.
