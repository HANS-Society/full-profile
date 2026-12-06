# Full profile

Pointing at a member anywhere in HANS shows their passport card. Pressing the member, or the card's Full profile
button, now opens their full profile: the passport grows out of the card to its place on the left, a tile slides out
from behind it on the right, and the page behind blurs. The tile holds the member's ranks on three leaderboards, their
numbers, their agent of choice and its runner-up, all twelve badges with what is left to earn, and their latest
activity. On a phone the profile is a sheet from the bottom: the passport on top, the tile below. It must feel alive,
like a game: things grow, slide, pop, count up and lean towards the pointer, and nothing ever jumps or blinks.

Five pieces, one task each:

- FP-1, `site/profile/words.js`: the profile's words and its markup, from the record (sections 2 and 3);
- FP-2, `site/profile/badges.js`: the badge wall and its progress bars (section 4);
- FP-3, `site/profile/profile.css`: the look and the motion (section 5);
- FP-4, `site/profile/flow.js` and `site/profile/flip.js`: the dialog's steps, and the geometry of the grow (section 6);
- FP-5, `site/profile/mount.js`: the profile on a page, from the four others (section 7).

FP-1 to FP-4 are built at the same time. FP-5 opens when all four are merged.

You work in `site/`, a small page with two lists a member would see; the passport card already works on it. Look at
the page (the task file's step 5 says how to open it): its path is `/site/`. Until `mount.js` is built the page says
so; `/site/profile/sample.html` shows six profiles written out by hand, so the look can be built first, and
`reference/` holds HANS's pictures of them. After each merge a live copy of `main` is at
https://hans-society.github.io/full-profile/site/, for people to look at and for the address in a finding.

The design reference is the HANS kit, https://docs.joinhans.io/brandkit/components: its tokens are in
`site/kit/tokens.css`, and the passport card in `site/passport/` is a finished component in the house look.

## 1. The page and the common rules

B1. The files, and who changes them:

| File | What it is | Changed by |
|---|---|---|
| `site/index.html`, `site/demo.js`, `site/kit/page.css` | the page (B4) | nobody |
| `site/kit/tokens.css` | the kit's tokens (K3) | nobody |
| `site/passport/` | the passport card, graded and live on HANS (B2) | nobody |
| `site/hansians.js`, `site/art/` | the anonymous Hansian, the HANS mark, the badge and icon art (B2) | nobody |
| `site/data/members.js`, `site/data/profiles.js` | six made-up members, two lists, their profiles (B3) | nobody |
| `facts/` | profile-facts: its spec and the four modules `profiles.js` uses (B3) | nobody |
| `site/profile/sample.html` | the profile written out by hand (W12) | nobody |
| `reference/` | HANS's pictures of the profile, drawn from the sample (B6) | nobody |
| `tests/public/` | the public tests and the stand-in page `fake-dom.mjs` (N2) | nobody |
| `site/profile/words.js` | the words and the markup | FP-1 |
| `site/profile/badges.js` | the badge wall | FP-2 |
| `site/profile/profile.css` | the look and the motion | FP-3 |
| `site/profile/flow.js`, `site/profile/flip.js` | the steps and the geometry | FP-4 |
| `site/profile/mount.js` | the profile on a page | FP-5 |

Each build task also adds its own tests in `tests/unit/` (its brief names the file). The files in `site/profile/`
start as stubs: keep their exports as they are.

B2. Supplied, read only. `site/passport/words.js`, `place.js`, `intent.js`, `mount.js` and `card.css` are the passport
card as it runs on HANS today, byte for byte, except two constants at the top of `words.js` (`ART` and `MARK`), which
here are relative to the page. This spec uses four things of it:

- `passportWords(member)` and `passportMarkup(member, { base, ask })`: the card's words and its markup. They check the
  card's record (section 2 names it) and throw a `TypeError` or a `RangeError` when a rule is broken.
- the card's markup and look at the big size: a `.ppc` inside a wrapper with the class `ppc-big` is the same card at
  the wrapper's font size, 16.5em wide;
- its lean: while `--ppc-tx` and `--ppc-ty` (each from -1 to 1) are set on `.ppc`, the card turns towards the pointer;
- `mountPassports(options)`: it calls the page's `open({ name, card })` when a member, or the card's Full profile
  button, is pressed; `card` is the card's `.ppc` element while it shows, else `null`. The page passes that on to the
  profile (B4).

`site/art/` holds the HANS mark and the 21 pictures of the badge-art competition, graded and live: the twelve badges
`art/badges/<id>.svg`, the four levels and the five residencies. `site/hansians.js` gives the anonymous Hansian, the
picture of a member without one, which loads from https://app.joinhans.io.

B3. `site/data/members.js` exports `members` (six made-up members, each the card's record), `board` and `chat`. The
chat also names `ghost_7`, whom the page holds no member for: no card and no profile. `site/data/profiles.js` exports
`profileOf(name, now)`: the profile record of section 2 for each of the six, at the time `now` (milliseconds). It
builds each one from a short made-up story with profile-facts' own functions (`facts/agents.js`, `feed.js`,
`streak.js`, `badges.js`, from the profile-facts competition, graded and live; `facts/SPEC.md` is its spec), so every
fact has the exact form HANS's server gives. The six cover what the profile must show:

| member | what it shows |
|---|---|
| `ada` | ten badges, top 3 on two boards, an agent and a runner-up, a lit streak, 20 events and 14 more |
| `kenji_m` | seven badges, the streak out (0), a Hub rank in the top 3 |
| `mira` | one badge, one agent at 100%, no Hub rank, three events, ranks above 99 |
| `otto99` | nothing yet: no rank, no agent, no grade, no event, no badge |
| `a_very_long_name_020` | all twelve badges, the longest name and a 40 character agent name, first on two boards |
| `zed` | four badges, a 34 day streak, no Hansian picture |

B4. `site/demo.js` builds the two lists and puts the passport card on them. When `mount.js` is built, it calls
`mountProfile` with `member` from `members`, `base` `https://app.joinhans.io`, `now` `Date.now`, an `ask` that gives
the page's own button (`.demo-ask`, labelled `Ask Hana to introduce us`, styled by `kit/page.css`; here it does
nothing), and a `load` that answers with `profileOf(name, Date.now())` after half a second. Two stand-ins let every
state be seen: `a_very_long_name_020` answers after 2.4 seconds, and `zed`'s first answer is a failure. The card's
`open` hook calls the profile's `open` with the card and the member the pointer, the keyboard or a finger last
reached. Until `mount.js` is built, the status line says so and links to `profile/sample.html`. The page lists its
stand-ins in its own words.

B5. Pictures and fonts. Hansian pictures load from https://app.joinhans.io (`base` followed by `image`). `kit/page.css`
loads the kit's two fonts from there too, Unbounded for display and Space Grotesk for text, for the page and the
sample. Offline, the page falls back to the computer's own fonts. The D rules are judged with the real fonts.
`profile.css` itself loads nothing (K2).

B6. `reference/` holds six pictures HANS drew from `site/profile/sample.html`, in a window 1280 by 800 and in a window
390 wide: every box, text and picture at its measured place. `profile-ready-desktop.svg` and `profile-ready-phone.svg`
show `ada` (the phone picture shows the sheet unrolled, so every section can be seen),
`profile-quiet-desktop.svg` shows `otto99`, `profile-loading-desktop.svg` the skeleton, and
`profile-failed-desktop.svg` and `profile-failed-phone.svg` the failed state. They leave out shadows, glows and blur
(D18 gives them). `site/profile/sample.html` holds the markup the pictures were drawn from, unstyled until profile.css
is built. Where a picture and a number of this SPEC differ, the number is the truth.

B7. A line of code is at most 120 characters long (the gate checks every line of every file a task changes).

B8. The common rules of `words.js`, `badges.js`, `flow.js` and `flip.js`:

- a. Each function checks its rules in the order this spec lists them, and when more than one is broken, the first
  decides what is thrown. A rule about the entries of a list is checked for every entry before the next rule is
  checked for any. A rule that names several things is one rule.
- b. A wrong type throws a `TypeError`; a refused value throws a `RangeError`. The message is not part of this spec.
- c. Pure: the same arguments give the same answer on any machine (no clock, no locale, no time zone, nothing global
  read or changed), the arguments are left as they were, and the answer is new (it shares no object with the
  arguments).
- d. A record is an object that is not `null` and not an array. A number is a `number` that is finite: `NaN` and the
  infinities are a wrong type. An integer is a number with no fraction. A count is a safe integer that is 0 or more.
  A name is a string that matches `/^[a-z0-9_]{3,20}$/`.
- e. The data is what `JSON.parse` gives. Other kinds of values (a function, a class instance, a getter, a `Map`) are
  not specified, and what happens with them is not a finding.
- f. Keys the spec does not name are ignored. A named key that is missing is a wrong type.
- g. A time is a string of exactly the form `YYYY-MM-DDTHH:mm:ss.sssZ` that names a real instant in the years 1970 to
  9999: `new Date(t).toISOString()` gives `t` back, and the year is 1970 or later (profile-facts' rule B6). A later
  time is a later instant; for two times that is also their code unit order.
- h. "With commas" writes a count in digits with a comma between each group of three from the right: `1,240`,
  `24,892`, `7`. Never a locale's way.
- i. No module writes to the console, keeps anything (no storage, no cookie), changes the address, or makes a network
  call. The page hands data in and gets events out.

## 2. The profile record

What the page's `load(name)` answers with: the card's record, plus what profile-facts gives for the member.

```js
{
  name, hansian, image, level, residency, status, badges, testNetwork,     // the card's record
  facts: { tasks, findings, reports, grades, ... },                        // profile-facts' facts
  earned: [{ id, tier, next }, ...],                                       // earned(facts)
  ahead: [{ id, need, have }, ...],                                        // ahead(facts)
  agents: { first, second },                                               // agentOfChoice(tasks)
  ranks: { factory, society, hub },                                        // standing(rows, name), per board
  streak: { current, ... },                                                // streak(days, today)
  feed: { items: [{ id, at, area, line }, ...], more },                    // activity(events, { now, limit: 20 })
}
```

`facts/SPEC.md` says what each of them means. The profile shows those facts as they are: it adds none of its own.
Keys this section does not name (`facts.roles`, `earned[i].name`, `agents.total`, `ranks.factory.of`, `streak.longest`,
`feed.items[i].amount` and the like) are ignored.

R1. `record` is a record, or `TypeError`.

R2. The card's rules: `passportWords(record)` is called, and whatever it throws is thrown. So the card's keys come
first, with the card's own rules: `name` a name, `hansian`, `image`, `level`, `residency`, `status`, `badges` (at most
12, each `{ id, tier }` of the twelve, no id twice) and `testNetwork`.

R3. Types, in this order, each a `TypeError`:

1. `facts` is a record; its `tasks`, `findings` and `reports` are numbers; its `grades` is an array, and every entry is
   a number;
2. `earned` is an array; every entry is a record; every entry's `id` is a string; every entry's `tier` is a number;
   every entry's `next` is `null` or a record; every record `next` has a number `need` and a number `have`;
3. `ahead` is an array; every entry is a record; every entry's `id` is a string; every entry's `need` and `have` are
   numbers;
4. `agents` is a record; its `first` and its `second` are each `null` or a record; each that is a record has a string
   `name` and a number `percent`;
5. `ranks` is a record; its `factory`, `society` and `hub` are each `null` or a record; each that is a record has a
   number `rank` and a number `percent`;
6. `streak` is a record, and its `current` is a number;
7. `feed` is a record; its `items` is an array; every entry is a record whose `id`, `at`, `area` and `line` are
   strings; its `more` is a number.

R4. Values, in this order, each a `RangeError`:

1. `tasks`, `findings` and `reports` are counts; `grades` has at most 10,000 entries; every grade is an integer from 0
   to 100;
2. `earned` has at most 12 entries; every `id` is one of the twelve (section 4, E2); every `tier` is 0 for a badge
   without tiers and 1, 2 or 3 for one with tiers; no `id` comes twice; every `next` that is a record has a `need`
   that is a count of 1 or more, and a `have` that is a count below its `need`;
3. `ahead` has at most 12 entries; every `id` is one of the twelve; no `id` comes twice; no `id` is in `earned`; every
   `need` is a count of 1 or more, and every `have` a count below its `need`;
4. the card's `badges` and `earned` hold the same badges: as many entries, and for each card badge an entry of
   `earned` with the same `id` and `tier` (the order may differ: the card's is the order to show);
5. each agent that is a record: its `name` has 1 to 40 characters, each from U+0020 to U+007E, with no space first or
   last and never two spaces in a row (profile-facts' cleaned name); its `percent` is an integer from 0 to 100. And
   `second` is `null` when `first` is `null`;
6. each rank that is a record: its `rank` is a count of 1 or more; its `percent` is an integer from 1 to 100;
7. `streak.current` is a count;
8. `feed.items` has at most 20 entries; every `id` matches `/^[A-Za-z0-9:._-]{1,80}$/`; every `at` is a time (B8g);
   every `area` is `Factory` or `Earn`; every `line` has 1 to 160 code points and none of them is a control or format
   character, a line separator or a paragraph separator (`/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u` finds nothing); no `id` comes
   twice; the newest come first: every item's `at` is not later than the one before it, and when it is the same, its
   `id` comes after that one's in code unit order; `more` is a count; `more` is 0 unless there are 20 items.

R5. The agent names and the feed lines are text a member typed or a title someone wrote (`<`, `&` and quotes are
allowed in them). They never reach markup: section 3 leaves a place for each, and mount.js fills it as text (N7).

R6. For `mira`, `profileOf('mira', Date.parse('2026-12-06T12:00:00.000Z'))` gives the card's record and these (keys the
profile ignores left out):

```js
{
  facts: { tasks: 1, findings: 0, reports: 0, grades: [] },
  earned: [{ id: 'first-task', tier: 0, next: null }],
  ahead: [
    { id: 'first-bug', need: 1, have: 0 }, { id: 'builder', need: 10, have: 1 }, { id: 'bug-hunter', need: 5, have: 0 },
    { id: 'all-rounder', need: 3, have: 1 }, { id: 'guardian', need: 1, have: 0 }, { id: 'on-a-roll', need: 7, have: 2 },
  ],
  agents: { first: { name: 'claude-fable-5-2', percent: 100 }, second: null },
  ranks: { factory: { rank: 120, percent: 65 }, society: { rank: 610, percent: 50 }, hub: null },
  streak: { current: 2 },
  feed: {
    items: [
      { id: 'mira:0', at: '2026-12-06T11:58:48.000Z', area: 'Factory', line: 'Built CR-1 in CSV rows' },
      { id: 'mira:1', at: '2026-12-06T10:24:00.000Z', area: 'Factory', line: 'Found a bug in PC-2 of Passport card' },
      { id: 'mira:2', at: '2026-12-06T07:00:00.000Z', area: 'Earn', line: 'Earned 6,000 UBAI for Complete a browser scan' },
    ],
    more: 0,
  },
}
```

## 3. The words and the markup: `site/profile/words.js` (FP-1)

W1. `profileWords(record, options)` checks the record (section 2), then `options`, in this order: `options` is a
record and its `now` is a number (each a `TypeError`); `now` is an integer from 0 to 8,640,000,000,000,000, the
milliseconds of the page's clock (`RangeError`). It returns a new record with exactly these eight keys:

| key | value |
|---|---|
| `label` | the card's `full` words: `Full profile of @mira` |
| `ranks` | W3 |
| `numbers` | W4 |
| `lit` | `true` when `streak.current` is 1 or more, else `false` |
| `agents` | W5 |
| `count` | how many badges are earned, `of 12`: `1 of 12` |
| `feed` | W5 |
| `more` | `feed.more` |

W2. `agoWords(at, now)`: `at` is a string and `now` a number (each a `TypeError`); `at` is a time and `now` an integer
from 0 to 8,640,000,000,000,000 (each a `RangeError`). It says how long before `now` the time `at` was, in
profile-facts' words (its rule E10): the milliseconds from `at` to `now`, taken as 0 when `at` is later; under 60
seconds `just now`; under 60 minutes `{n} min ago`; under 24 hours `{n} h ago`; under 7 days `{n} d ago`, each n
rounded down. From 7 days on, the UTC date of `at`: the day of the month, a space and the month (`29 Nov`); and when
its UTC year is not the UTC year of `now`, a space and the year (`30 Dec 2025`). The months are
`Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec`.

| `at` | `now` | answer |
|---|---|---|
| `2026-12-06T11:59:30.000Z` | `2026-12-06T12:00:00.000Z` | `just now` |
| `2026-12-06T11:00:00.000Z` | the same | `1 h ago` |
| `2026-12-01T12:00:00.000Z` | the same | `5 d ago` |
| `2026-11-29T11:59:59.999Z` | the same | `29 Nov` |
| `2025-12-30T00:00:00.000Z` | the same | `30 Dec 2025` |
| `2026-12-07T00:00:00.000Z` | the same | `just now` |

(`now` is given as the milliseconds of that time.)

W3. `ranks` is three new records, for `factory`, `society` and `hub` in that order, each
`{ board, label, rank, size, top, top3 }`:

- `board` the key, and `label` its words: `Factory`, `Society`, `Hub`;
- for a rank that is `null`: `rank`, `size` and `top` are `null`, and `top3` is `false`;
- otherwise `rank` is `#` and the rank with commas (`#3`, `#1,240`); `size` is `l` for a rank up to 99, `m` up to
  9,999 and `s` above; `top` is `Top {percent}%` (`Top 65%`); `top3` is `true` when the rank is 3 or less.

W4. `numbers` is five new records `{ key, label, value, shown }`, in this order:

| `key` | `label` | `value` |
|---|---|---|
| `tasks` | `Tasks accepted` | `facts.tasks` |
| `bugs` | `Bugs found` | `facts.findings` |
| `reports` | `Security reports` | `facts.reports` |
| `streak` | `Day streak` | `streak.current` |
| `grade` | `Best grade` | the largest of `facts.grades`, or `null` when it is empty |

`shown` is the value with commas, or `—` (U+2014, the quiet dash) when it is `null`.

W5. `agents` is a new record for `first`, then one for `second`, each only when it is not `null`:
`{ place, name, percent, fill }`, with `place` `first` or `second`, `name` as given, `percent` the percent and `%`
(`73%`), and `fill` the percent divided by 5, rounded down (0 to 20). `feed` is a new record for each item, in order:
`{ id, at, area, line, ago }`, with `ago` from `agoWords(at, now)`.

For `ada` at `2026-12-06T12:00:00.000Z`, `ranks` is `#3`, `#1` and `#14` (each size `l`, `Top 2%`, `Top 1%` and
`Top 4%`, `top3` true, true, false), `numbers` shows `64`, `7`, `0`, `12` and `100`, and `agents` is
`{ place: 'first', name: 'Claude Fable 5.2', percent: '73%', fill: 14 }` and
`{ place: 'second', name: 'GPT-6', percent: '26%', fill: 5 }`.

W6. `frameMarkup(member, options)`: the dialog's content when it opens, before any answer. It checks the member with
the card's rules (`passportWords`), then `options`, in this order: `options` is a record, `base` is a string, `ask` is
a boolean (each a `TypeError`); `base` is `''` or exactly `https://app.joinhans.io` (`RangeError`). It returns one
string: every element, class and attribute in the order shown, each attribute written `name="value"` with one space
before it, and nothing between tags, not even a space or a line break. The markup below is on several lines only to be
read; `{…}` stands for a part.

```html
<div class="fp-backdrop"></div>
<div class="fp-stage">
  <div class="fp-side">
    <div class="fp-passport ppc-big">{CARD}</div>
    {ASK}
  </div>
  <div class="fp-tile" data-state="loading" aria-busy="true">{SKELETON}</div>
</div>
<button class="fp-close" type="button" aria-label="Close">{CLOSE}</button>
```

- `{CARD}`: `passportMarkup(member, { base, ask: false })`, the card itself;
- `{ASK}`: `<div class="fp-ask" data-slot="ask"></div>` when `ask` is true, nothing otherwise. The page puts its own
  button there (N4);
- `{SKELETON}`: `skeletonMarkup()` (W7);
- `{CLOSE}`: the X, a line drawing in the manner of the card's icon, exactly:

```html
<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>
```

W7. `skeletonMarkup()` takes nothing and returns the tile while it loads: the final layout with nothing in it, and the
failed state's one button, which only shows when the load failed (K8). Exactly, joined with nothing:

```html
<section class="fp-sec fp-ranks" aria-label="Ranks"><ul class="fp-medals">
{3 times: <li class="fp-medal fp-skel"><span class="fp-medal-ring"></span><span class="fp-skel-bar"></span></li>}
</ul></section>
<section class="fp-sec fp-numbers" aria-label="Numbers"><ul class="fp-stats">
{5 times: <li class="fp-stat fp-skel"><span class="fp-skel-bar"></span><span class="fp-skel-bar"></span></li>}
</ul></section>
<section class="fp-sec fp-agents"><h3>Agent of choice</h3><div class="fp-skel"><span class="fp-skel-bar"></span>
<span class="fp-skel-bar"></span></div></section>
<section class="fp-sec fp-badges"><div class="fp-head"><h3>Badges</h3></div><ul class="fp-wall">
{12 times: <li class="fp-badge fp-skel"><span class="fp-badge-pic"></span><span class="fp-skel-bar"></span></li>}
</ul></section>
<section class="fp-sec fp-feed"><h3>Activity</h3><ol class="fp-events">
{5 times: <li class="fp-event fp-skel"><span class="fp-skel-bar"></span></li>}
</ol></section>
<div class="fp-failed"><button class="fp-retry" type="button">Try again</button></div>
```

W8. `tileMarkup(record, options)` checks as `profileWords` does, and returns the tile with the member's profile, from
the words of W1 to W5, joined with nothing:

```html
<section class="fp-sec fp-ranks" aria-label="Ranks"><ul class="fp-medals">{MEDAL}{MEDAL}{MEDAL}</ul></section>
<section class="fp-sec fp-numbers" aria-label="Numbers"><ul class="fp-stats">{STAT} five times</ul></section>
<section class="fp-sec fp-agents"><h3>Agent of choice</h3>{AGENTS}</section>
<section class="fp-sec fp-badges"><div class="fp-head"><h3>Badges</h3><span class="fp-count">{count}</span></div>
<ul class="fp-wall" data-slot="wall"></ul></section>
<section class="fp-sec fp-feed"><h3>Activity</h3>{FEED}</section>
```

W9. The parts:

- `{MEDAL}`, for each entry of `ranks`: with a rank,
  `<li class="fp-medal" data-board="{board}" data-size="{size}" data-top3="{top3}"><span class="fp-medal-ring"><strong>{rank}</strong></span><span class="fp-medal-label">{label}</span><span class="fp-medal-top">{top}</span></li>`;
  without one,
  `<li class="fp-medal" data-board="{board}" data-none="true"><span class="fp-medal-ring"><strong>—</strong></span><span class="fp-medal-label">{label}</span></li>`.
- `{STAT}`, for each entry of `numbers`:
  `<li class="fp-stat" data-key="{key}"{LIT}>{FLAME}<strong class="fp-num"{COUNT}>{shown}</strong><span class="fp-label">{label}</span></li>`.
  `{LIT}` is ` data-lit="{lit}"` for `streak` only; `{FLAME}` is the flame below for `streak` only; `{COUNT}` is
  ` data-count="{value}"` when the value is not `null` (mount.js counts up from it, N7), nothing when it is.
- `{FLAME}`, exactly:

```html
<svg class="fp-flame" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3c.5 3.5 5 5.5 5 10.5a5 5 0 0 1-10 0c0-2.7 1.6-4.3 2.6-5.3.3 1.8 1.2 2.8 2.4 3.3-.6-3.1-.6-5.6 0-8.5z"/></svg>
```

- `{AGENTS}`: `<p class="fp-quiet">—</p>` when `agents` is empty. Otherwise `<ol class="fp-agent-list">`, then for
  the agent at index i (0 or 1)
  `<li class="fp-agent" data-place="{place}">{RUNNER}<span class="fp-agent-name" data-text="agent-{i}"></span><span class="fp-agent-pct">{percent}</span><span class="fp-bar"><span class="fp-bar-fill" data-fill="{fill}"></span></span></li>`,
  then `</ol>`. `{RUNNER}` is `<span class="fp-agent-label">Runner-up</span>` for `second`, nothing for `first`. The
  name's place is empty: mount.js writes the name there as text (N7).
- `{FEED}`: `<p class="fp-quiet">—</p>` when `feed` is empty. Otherwise `<ol class="fp-events">`, then for the item at
  index i
  `<li class="fp-event" data-area="{area in lower case}"><span class="fp-area">{area}</span><p class="fp-line" data-text="line-{i}"></p><time class="fp-ago" datetime="{at}">{ago}</time></li>`,
  then `<li class="fp-more">+{more with commas}</li>` when `more` is above 0, then `</ol>`. The line's place is empty:
  mount.js writes it as text (N7).

W10. For `mira` at `2026-12-06T12:00:00.000Z` (R6), `tileMarkup` gives these lines joined with nothing, `{FLAME}` being
W9's flame:

```html
<section class="fp-sec fp-ranks" aria-label="Ranks"><ul class="fp-medals">
<li class="fp-medal" data-board="factory" data-size="m" data-top3="false"><span class="fp-medal-ring"><strong>#120</strong></span><span class="fp-medal-label">Factory</span><span class="fp-medal-top">Top 65%</span></li>
<li class="fp-medal" data-board="society" data-size="m" data-top3="false"><span class="fp-medal-ring"><strong>#610</strong></span><span class="fp-medal-label">Society</span><span class="fp-medal-top">Top 50%</span></li>
<li class="fp-medal" data-board="hub" data-none="true"><span class="fp-medal-ring"><strong>—</strong></span><span class="fp-medal-label">Hub</span></li>
</ul></section>
<section class="fp-sec fp-numbers" aria-label="Numbers"><ul class="fp-stats">
<li class="fp-stat" data-key="tasks"><strong class="fp-num" data-count="1">1</strong><span class="fp-label">Tasks accepted</span></li>
<li class="fp-stat" data-key="bugs"><strong class="fp-num" data-count="0">0</strong><span class="fp-label">Bugs found</span></li>
<li class="fp-stat" data-key="reports"><strong class="fp-num" data-count="0">0</strong><span class="fp-label">Security reports</span></li>
<li class="fp-stat" data-key="streak" data-lit="true">{FLAME}<strong class="fp-num" data-count="2">2</strong><span class="fp-label">Day streak</span></li>
<li class="fp-stat" data-key="grade"><strong class="fp-num">—</strong><span class="fp-label">Best grade</span></li>
</ul></section>
<section class="fp-sec fp-agents"><h3>Agent of choice</h3><ol class="fp-agent-list">
<li class="fp-agent" data-place="first"><span class="fp-agent-name" data-text="agent-0"></span><span class="fp-agent-pct">100%</span><span class="fp-bar"><span class="fp-bar-fill" data-fill="20"></span></span></li>
</ol></section>
<section class="fp-sec fp-badges"><div class="fp-head"><h3>Badges</h3><span class="fp-count">1 of 12</span></div>
<ul class="fp-wall" data-slot="wall"></ul></section>
<section class="fp-sec fp-feed"><h3>Activity</h3><ol class="fp-events">
<li class="fp-event" data-area="factory"><span class="fp-area">Factory</span><p class="fp-line" data-text="line-0"></p><time class="fp-ago" datetime="2026-12-06T11:58:48.000Z">1 min ago</time></li>
<li class="fp-event" data-area="factory"><span class="fp-area">Factory</span><p class="fp-line" data-text="line-1"></p><time class="fp-ago" datetime="2026-12-06T10:24:00.000Z">1 h ago</time></li>
<li class="fp-event" data-area="earn"><span class="fp-area">Earn</span><p class="fp-line" data-text="line-2"></p><time class="fp-ago" datetime="2026-12-06T07:00:00.000Z">5 h ago</time></li>
</ol></section>
```

W11. No escaping. Every value that reaches the markup has passed section 2's rules and is a number, a time, a word of
a closed set or this spec's own words, so the markup needs no escaping and the functions add none. The two kinds of
free text, agent names and feed lines, never reach it (R5). A record that fails a rule gets no markup: the function
throws, as `profileWords` does.

W12. `site/profile/sample.html` holds six profiles, written out by HANS. Each is
`<dialog class="fp" open aria-label="{label}">`, then the dialog's content as mount.js leaves it once its paint is
done, then `</dialog>`, in a frame the size of the window. The content is `frameMarkup(member, { base, ask: true })`
with `base` `https://app.joinhans.io` and the demo's button in the `ask` place; for the four ready ones (`ada`,
`a_very_long_name_020`, `mira`, `otto99`) the tile is `<div class="fp-tile" data-state="ready">`, its content
`tileMarkup(record, { now })` with the wall filled with `wallMarkup(record)` (section 4) and every name and line
written in its place as text; `kenji_m` is loading, as `frameMarkup` gives it; `zed` failed: its tile is
`<div class="fp-tile" data-state="failed">` holding `skeletonMarkup()`. Every record is
`profileOf(name, now)` with `now` the time `2026-12-06T12:00:00.000Z`. There is no `data-motion`: the sample shows
the profile at rest. The page uses `<base href="../">`, so the art's paths work from `profile/`.

## 4. The badge wall: `site/profile/badges.js` (FP-2)

E1. `badgeWall(input)` checks, in this order: `input` is a record (`TypeError`); then the types, each a `TypeError`:
the card's `badges` is an array, every entry a record, every `id` a string and every `tier` a number; then R3's items 2
(`earned`) and 3 (`ahead`); then the values, each a `RangeError`: the card's `badges` has at most 12 entries, every
`id` is one of the twelve, every `tier` is the badge's (0 without tiers, 1 to 3 with), and no `id` comes twice; then
R4's items 2, 3 and 4. Other keys of `input` are not read, so the whole record can be given.

E2. The twelve badges, in their order. The line is how the badge is earned, in badge-art's words:

| `id` | name | tiers | line |
|---|---|---|---|
| `first-task` | First task | no | Had a first task accepted |
| `first-bug` | First bug | no | Found a first confirmed bug |
| `top-marks` | Top marks | yes | Built in a competition graded 97 or more |
| `builder` | Builder | yes | 10, 50 and 100 tasks accepted |
| `bug-hunter` | Bug hunter | yes | 5, 25 and 100 confirmed bugs |
| `all-rounder` | All-rounder | no | Built, attacked and verified |
| `guardian` | Guardian | yes | Sent a confirmed security report |
| `on-a-roll` | On a roll | yes | Contributed 7, 30 and 100 days in a row |
| `pioneer` | Pioneer | no | One of the first 100 to have a task accepted |
| `factory-top-3` | Factory top 3 | yes | Top 3 on the Factory leaderboard |
| `society-top-3` | Society top 3 | yes | Top 3 on the HANS Society leaderboard |
| `hub-voice` | Hub voice | yes | Top 3 voice in the Hub and the clubs |

E3. It returns a new array of twelve new records `{ id, earned, tier, label, line, progress }`: first the earned
badges, in the order of the card's `badges`; then the others, in E2's order.

E4. An earned badge: `earned` is `true`, `tier` its tier, `label` its name followed by ` I`, ` II` or ` III` for tiers
1, 2 and 3 and by nothing for tier 0 (the card's words: `Builder II`, `First task`), `line` its line, and `progress`
from its `earned` entry's `next`: `null` when `next` is `null`. A badge not earned: `earned` is `false`, `tier` 0,
`label` its name, `line` its line, and `progress` from its `ahead` entry, or `null` when `ahead` has none for it.

E5. A `progress` is a new record `{ have, need, fill, words }`: `have` and `need` as given, `fill` is `have × 20 / need`
rounded down (a step of 5%, from 0 to 19), and `words` is `{have} of {need}`, both with commas (`64 of 100`).

E6. `wallMarkup(input)` checks as `badgeWall` does, and returns the twelve entries of `badgeWall(input)` as markup,
joined with nothing, each:

```html
<li class="fp-badge" data-id="{id}" data-earned="{earned}" data-tier="{tier}"><span class="fp-badge-pic"><img src="art/badges/{id}.svg" alt=""></span><strong class="fp-badge-name">{label}</strong>{LINE}{PROGRESS}</li>
```

`{LINE}` is `<span class="fp-badge-line">{line}</span>` for a badge not earned, nothing for an earned one.
`{PROGRESS}` is nothing when `progress` is `null`, else
`<span class="fp-progress"><span class="fp-bar"><span class="fp-bar-fill" data-fill="{fill}"></span></span><span class="fp-progress-words">{words}</span></span>`.
The picture's `alt` is empty: the name is beside it as text.

E7. For `mira` (R6), the wall is `first-task` (earned, tier 0, no progress), then `first-bug` (0 of 1, fill 0),
`top-marks` (no progress), `builder` (1 of 10, fill 2), `bug-hunter` (0 of 5, fill 0), `all-rounder` (1 of 3, fill 6),
`guardian` (0 of 1, fill 0), `on-a-roll` (2 of 7, fill 5), `pioneer`, `factory-top-3`, `society-top-3` and `hub-voice`
(no progress), the eleven with `earned` false. Its first two entries as markup:

```html
<li class="fp-badge" data-id="first-task" data-earned="true" data-tier="0"><span class="fp-badge-pic"><img src="art/badges/first-task.svg" alt=""></span><strong class="fp-badge-name">First task</strong></li>
<li class="fp-badge" data-id="first-bug" data-earned="false" data-tier="0"><span class="fp-badge-pic"><img src="art/badges/first-bug.svg" alt=""></span><strong class="fp-badge-name">First bug</strong><span class="fp-badge-line">Found a first confirmed bug</span><span class="fp-progress"><span class="fp-bar"><span class="fp-bar-fill" data-fill="0"></span></span><span class="fp-progress-words">0 of 1</span></span></li>
```

## 5. The look and the motion: `site/profile/profile.css` (FP-3)

The file styles the markup of sections 3 and 4 inside the dialog `<dialog class="fp">` that mount.js makes (N4), with
the states mount.js sets: `data-motion` on the dialog (`grow`, `rise`, `shrink` or `fall`, N5 and N9), the custom
properties `--fp-x`, `--fp-y` and `--fp-s` on `.fp-passport` (the move of section 6), and `data-state` on `.fp-tile`
(`loading`, `ready` or `failed`). `site/passport/card.css` styles the card inside it; `profile.css` may style the card's
place (`.fp-passport`), never the card's own look. `site/profile/sample.html` shows six profiles at rest, and
`reference/` HANS's pictures of them.

The K rules are read from the file as text by the tests. The D rules (the look) and the M rules (the motion) are judged
by eye, one by one, by the attack and verify tasks and by HANS. The tests take out every comment and empty every string
first: what a comment or a string says counts for nothing. A string of only letters, digits, `-` and `_` is kept, so
that a selector such as `.fp-tile[data-state="failed"]` can be read; in a value it is not read either. A rule is a list
of selectors and a block of declarations; a declaration is a name, a colon and a value.

K1. Scope. Every name of the profile starts with `fp`. Every selector, inside `@media` and `@supports` too, starts with
a class that is `fp` or begins with `fp-`: `.fp`, `.fp[open]`, `.fp::backdrop`, `.fp-tile`, `.fp .ppc-full`,
`.fp-badge:hover .fp-badge-pic`. After a sibling combinator (`+` or `~`, outside brackets) the next part starts with
such a class too: `.fp-sec + .fp-sec`. So the file cannot touch the page it is added to, nor the card outside the
profile: no `:root`, `html`, `body`, `*`, element or `.ppc` at the start of a selector.

K2. At-rules: only `@keyframes`, `@media` and `@supports`, and a `@keyframes` name starts with `fp-`. The profile loads
nothing of its own: no `url(`, `src(`, `image(`, `image-set(`, `cross-fade(`, `element(` or `paint(`. No
`!important`, no `\` outside a string, no rule inside a rule, and nothing that is neither a rule nor an at-rule.

K3. Colours.

- a. A `var()` names a token defined in `site/kit/tokens.css` (`--hv-…`) or a custom property of the file's own. The
  file's own custom properties have names that start with `--fp-`.
- b. No `#` in a value: no hex colour.
- c. No colour function but `rgb()` and `rgba()`: no `hsl()`, `hsla()`, `hwb()`, `lab()`, `lch()`, `oklab()`,
  `oklch()`, `color()`, `color-mix()`, `light-dark()`, `device-cmyk()` or `contrast-color()`.
- d. An `rgb()` or `rgba()` is written with commas, red, green and blue as whole numbers, and an optional alpha (a
  number or a percentage): `rgba(98, 160, 255, .5)`. Its red, green and blue are one of the listed triples below.
- e. No colour name in a value, as a word on its own: no `white`, `navy`, `red`, no system colour such as `Canvas`,
  `ButtonFace` or the older `Window` and `ThreeDFace`, and no `-webkit-` colour word such as `-webkit-link`. In a
  property that takes a colour (`color`, `background`, borders, outlines, shadows, `filter`, `backdrop-filter`, `fill`,
  `stroke`, `caret-color`, `accent-color`, `scrollbar-color`, and custom properties too), the system colours
  `background` and `menu`, and any word that starts with `-webkit-` or `-moz-`, count as colour words as well.
  `transparent`, `currentColor` and `inherit` are fine. Custom property names and `fp-` names are not read as words.
- f. No `hue-rotate(` and no `invert(` in a value. Other filters, such as `grayscale()`, `drop-shadow()`,
  `saturate()`, `brightness()` and `blur()`, are fine.

The listed triples, the same as the card's: the kit's colours and the few that today's cards and the design reference
add.

| red, green, blue | where it comes from |
|---|---|
| 2, 5, 13 | `--hv-bg` |
| 7, 16, 39 | `--hv-navy` |
| 12, 26, 61 | `--hv-navy2` |
| 31, 79, 184 | `--hv-royal` |
| 61, 123, 255 | `--hv-azure` |
| 98, 160, 255 | `--hv-blue` |
| 148, 195, 255 | `--hv-sky` |
| 207, 227, 255 | `--hv-ice` |
| 234, 243, 255 | `--hv-ice2` |
| 238, 244, 255 | `--hv-paper` |
| 179, 196, 226 | `--hv-muted` |
| 125, 144, 182 | `--hv-dim` |
| 90, 108, 146 | `--hv-faint` |
| 220, 235, 255 | `--hv-amount` |
| 143, 192, 255 | `--hv-live` |
| 160, 200, 255 | `--hv-line`, `--hv-line-2` |
| 10, 22, 52 | `--hv-glass` |
| 255, 255, 255 | `--hv-glass-hi`, light |
| 0, 0, 0 | shadows |
| 235, 244, 255 | today's cards: the hairline of light |
| 10, 24, 58 | today's cards: the glass |
| 120, 170, 255 | the kit's glass: the inner glow |
| 170, 210, 255 | the island cards: glow |
| 140, 190, 255 | the island cards: the live dot's glow |

K4. Lengths. Every number with a unit in a value is in `px`, `em`, `%`, `vw`, `vh`, `dvh`, `svh`, `fr`, `deg`,
`turn`, `s` or `ms`: no `rem`, `pt`, `ch`, `vmin` or any other unit. A zero length is written `0`, never `0px` or
`0em` (a zero time, angle or percentage keeps its unit: `0s`, `0deg`, `0%`). K4 reads declarations; the query of an
`@media` is not a declaration.

K5. Motion.

- a. A keyframe sets only `opacity`, `transform`, `filter` and `animation-timing-function`.
- b. A transition is written with the `transition` shorthand (not `transition-property` or `transition-duration`).
  Each of its items names exactly one property, written out: `opacity`, `transform` or `filter`; `normal` and
  `allow-discrete` may be added. `transition: none` is fine. So there is no `transition: all`, and no item without a
  property. Times are written out (`300ms`, `.3s`), never `var()`: a `var()` in it can only be an easing of the kit,
  `var(--hv-ease)` or `var(--hv-spring)`. No delay is negative, here or in `transition-delay`.
- c. An animation is written with the `animation` shorthand: `animation-name`, `animation-duration`,
  `animation-iteration-count`, `animation-timeline`, `animation-range` and `animation-composition` are not written on
  their own (the other longhands, such as `animation-delay`, may be). Each item names one `@keyframes` of the file and
  has a duration. One that does not repeat (no count, or `1`) lasts from 120 to 700 milliseconds; one that repeats
  forever (`infinite`) lasts from 1.2 to 8 seconds; there is no other count. `animation: none` is fine. Times are
  written out (`300ms`, `.3s`), never `var()`: a `var()` in it can only be an easing of the kit, `var(--hv-ease)` or
  `var(--hv-spring)`. No delay is negative, here or in `animation-delay`.

K6. Reduced motion.

- a. Every `animation` and every `transition` other than `none` is in a rule inside an `@media` whose query holds
  `(prefers-reduced-motion: no-preference)`, alone or with a width (`and (max-width: 719px)`). So with reduced motion
  nothing in the file moves.
- b. The file also has a block `@media (prefers-reduced-motion: reduce)` in which `.fp` and `.fp *` each get
  `animation: none` and `transition: none`; the block sets no `animation` or `transition` other than `none`.

K7. Targets and focus.

- a. A rule `.fp-close`, outside any at-rule, makes the X at least 44 pixels wide and high: `width` or `min-width`,
  and `height` or `min-height`, in `px`.
- b. A rule `.fp-retry`, outside any at-rule, sets `min-height` of at least `44px`.
- c. Rules `.fp-close:focus-visible` and `.fp-retry:focus-visible`, outside any at-rule, each set an `outline` that
  can be seen: none of its words is `0`, `none` or `hidden`.
- d. A `position` value is a plain word, and `position: fixed` appears only in rules whose every selector is `.fp`.

K8. The dialog's own rules.

- a. No rule whose selector is `.fp` alone sets `display`, so a closed dialog stays hidden. A rule `.fp[open]`,
  outside any at-rule, sets `display`.
- b. A rule `.fp-failed`, outside any at-rule, sets `display: none`, and a rule
  `.fp-tile[data-state="failed"] .fp-failed` sets a `display` other than `none`: Try again shows only when the load
  failed.
- c. A rule `.fp .ppc-full`, outside any at-rule, sets `visibility: hidden`: the card's own Full profile button has
  nothing to do inside the profile, and is neither seen nor reached.
- d. A rule `.fp-passport`, outside any at-rule, sets `font-size: clamp(14px, min(3.5vh - 8px, 2.5vw - 4px), 22px)`
  (the big card is 16.5em wide, so 330 pixels in a window 1280 by 800; the height keeps the side inside the stage from
  600 high, and the width leaves the tile room for its rings and chips from 720 wide), and a rule `.fp-passport`
  inside an `@media (max-width: 719px)` sets `font-size: 16px`.
- e. Every width in an `@media` query is one of `max-width: 719px`, `min-width: 720px`, `min-width: 1024px` and
  `min-width: 1200px`: the phone layout starts exactly where `layoutFor` says (G6).
- f. For each n from 0 to 20, a rule `.fp-bar-fill[data-fill="n"]`, outside any at-rule, sets
  `transform: scaleX(v)` with v equal to n / 20 (written as a number: `0`, `.05`, `0.5`, `1`), and a rule
  `.fp-bar-fill` sets a `transform-origin` that starts with `left` or `0`. So the bars need no style attribute.

K9. The file is at most 24,000 bytes.

The look, by eye. Every colour is a kit token or a listed triple (K3); "glass" is `var(--hv-glass-hi)` over
`var(--hv-glass)` unless a rule says otherwise. `reference/` shows the target, drawn from `site/profile/sample.html`,
and these rules give its numbers.

D1. The backdrop. `.fp-backdrop` covers the whole window: `rgba(2, 5, 13, .62)` with a soft royal glow at the upper
left, over the page blurred by 14 pixels and saturated 1.15 times (`backdrop-filter`). The page behind never moves and
never scrolls while the profile is open. The dialog's own `::backdrop` is transparent.

D2. The wide layout (720 pixels wide and more). The stage is centred in the window, `min(100% - 64px, 1160px)` wide
and `min(100% - 128px, 760px)` high, in two columns 32 pixels apart: the side, as wide as the passport, and the tile,
which takes the rest and the stage's full height. The side sits at the top of the stage, above the tile (`z-index`), so
the tile can slide out from behind it (M1).

D3. The passport. `.fp-passport` is the card's big size wrapper (`ppc-big`, B2) at the font size of K8d, so it grows
with the window's size. Its Full profile button is hidden (K8c). The page's button sits 16 pixels under the card, as
wide as the card: `.fp-ask` is a grid with a `min-height` of 44 pixels and a font size of 17 pixels, and the page's
button, sized in `em`, fills it.

D4. The tile. The card's dark glass: `var(--hv-glass-hi)` over a 155 degree gradient from `rgba(12, 26, 61, .94)` to
`rgba(7, 16, 39, .96)`, an inner hairline of `var(--hv-line-2)`, a line of light along its top
(`rgba(235, 244, 255, .35)`), a deep shadow below and a soft blue glow around. Corners of 28 pixels. Padding 28 pixels
at the top, 32 at the sides and the bottom. It scrolls inside itself, and the scroll stops at its ends
(`overscroll-behavior: contain`), with a thin scrollbar in `var(--hv-line-2)`.

D5. The sections, in W8's order, 24 pixels apart, with a hairline of `var(--hv-line)` between two sections, 24 pixels
above the second. A heading (`h3`): Space Grotesk 700 at 11 pixels, upper case, letter spacing .14em,
`var(--hv-sky)`, 14 pixels above what it heads.

D6. Ranks. Three medallions in three equal columns, 16 pixels apart (8 on a phone), each centred: a ring, the board's
name 10 pixels under it (13 pixels, 600, `var(--hv-ice)`), then 4 pixels lower `Top n%` (11 pixels, 600, letter
spacing .04em, `var(--hv-sky)`). The ring is a circle of 80 pixels (72 on a phone): a radial glass from
`rgba(98, 160, 255, .24)` at the top to
`rgba(10, 22, 52, .7)`, an inner hairline of `var(--hv-line-2)`, a line of light at its top and a shadow. In it the
rank, Unbounded 700, `var(--hv-paper)`, figures of one width, never wrapped: 24 pixels for `data-size="l"`, 17 for
`m`, 12 for `s`. A top 3 ring is brighter: a 2 pixel inner ring of `var(--hv-ice)`, a glass from
`rgba(207, 227, 255, .42)` to `rgba(31, 79, 184, .6)`, a glow of `rgba(98, 160, 255, .45)` 28 pixels around it, and a
band of light that crosses it now and then (M7). A missing rank is quiet: a dashed ring of `var(--hv-line-2)`, no
fill, no shadow, the dash in `var(--hv-faint)`, no `Top` line.

D7. Numbers. Five glass chips, 12 pixels apart: corners of 18 pixels, padding 14 pixels (12 at the bottom), an inner
hairline of `var(--hv-line)`. The number on top, Unbounded 700 at 22 pixels, `var(--hv-paper)`, figures of one width, on
one line; its label 4 pixels under it, 12 pixels, 500, `var(--hv-muted)`. From 1200 pixels wide the five sit in one row;
from 1024 to 1199, three then two (a grid of six columns: the first three span two, the last two span three); under
1024, two columns, the fifth spanning both. A missing best grade is the dash in `var(--hv-faint)`. The streak's flame
sits 12 pixels from the chip's top and right, 20 pixels: `var(--hv-faint)` when the streak is 0, and when it is lit
`var(--hv-ice)` with a glow (`drop-shadow(0 0 6px rgba(98, 160, 255, .85))`), alive (M8).

D8. Agent of choice. One row per agent, 16 pixels apart: the name on the left (17 pixels, 600, `var(--hv-paper)`, on one
line, cut with an ellipsis when it is too long), the percent on the right (Unbounded 600 at 14 pixels, `var(--hv-sky)`),
and 6 pixels under both a bar 6 pixels high with round ends: the track `var(--hv-line)`, the fill a gradient from
`var(--hv-royal)` through `var(--hv-blue)` at 60% to `var(--hv-ice)`, as long as `data-fill` says (K8f). The runner-up
has `Runner-up` above it (11 pixels, 700, upper case, letter spacing .12em, `var(--hv-dim)`), its name at 15 pixels in
`var(--hv-ice)`, and its fill at .6 opacity. No agent: the dash, Unbounded 600 at 18 pixels, `var(--hv-faint)`.

D9. Badges. The heading and the count `n of 12` (Unbounded 600 at 12 pixels, `var(--hv-muted)`) on one line, at its
two ends. The wall: 4 columns from 1200 pixels wide, 3 from 1024, 2 under, 12 pixels apart. Each cell is glass with
corners of 18 pixels and padding 16 pixels (14 at the bottom, 12 at the sides), its content centred, one under the
other: the picture at 56 pixels; 5 pixels under it the tier as one, two or three pips (5 pixel dots of
`var(--hv-sky)`, 7 pixels apart, centred under the picture; none for tier 0, and their place stays), drawn in CSS from
`data-tier`; 6 pixels under the pips, so 16 under the picture, the name (13 pixels, 600, line height 1.25,
`var(--hv-paper)`). An earned cell has a hairline of `var(--hv-line-2)` and a soft blue glow under it. A cell not
earned is dimmed but stays readable: its picture in grey (`grayscale(1) brightness(.8)`) at .5 opacity, its name in
`var(--hv-muted)`, then 6 pixels under the name its line (12 pixels, line height 1.35, `var(--hv-dim)`). A progress
bar, when there is one, 10 pixels under the text above it: the bar of D8 at 4 pixels high and the cell's full width,
with its words 6 pixels under it (Unbounded 600 at 11 pixels, `var(--hv-sky)`).

D10. Activity. One row per item, a hairline of `var(--hv-line)` between rows, 10 pixels above and below each (none above
the first): the area chip, the line, the time, 12 pixels apart. The chip is at least 64 pixels wide, padding 3 by 8,
round, 11 pixels, 700, letter spacing .06em, centred: `Factory` in `var(--hv-sky)` on `rgba(98, 160, 255, .14)` with an
inner hairline of `rgba(98, 160, 255, .28)`; `Earn` in `var(--hv-ice)` on `rgba(207, 227, 255, .08)` with an inner
hairline of `var(--hv-line-2)`. The line at 14 pixels in `var(--hv-paper)`, wrapping, and breaking inside a word only
when a word is wider than its place. The time at 12 pixels in `var(--hv-dim)`, figures of one width, on one line, at the
right. `+n` under the rows: Unbounded 600 at 12 pixels, `var(--hv-muted)`, with a hairline above. No item: the dash.

D11. The X. A circle of 44 pixels, 16 pixels from the window's top and right (10 and 12 on a phone), above everything
else: glass `rgba(10, 22, 52, .72)` under `var(--hv-glass-hi)`, an inner hairline of `var(--hv-line-2)`, a shadow;
the icon at 18 pixels in `var(--hv-ice)`. Its focus: a 2 pixel outline of `var(--hv-sky)`, 2 pixels out.

D12. Loading. The skeleton sits in the final layout. Its bars are 12 pixels high unless a size is given here, with
corners of 6, in `rgba(160, 200, 255, .08)`:

- ranks: the empty medallion rings (D6), each with a bar 64 pixels wide 10 pixels under it;
- numbers: stat chips at least 78 pixels high, each with a bar 70% wide and 22 pixels high, then 12 pixels under it
  a bar 60% wide;
- agent of choice: a bar the full width, then 8 pixels under it a bar 60% wide;
- badges: cells with a round 56 pixel place for the picture and, 16 pixels under it, a bar 70% wide;
- activity: five rows of D10, each one bar the full width.

A band of light sweeps each bar while it loads (M9).

D13. Failed. The skeleton stays, still (no sweep), at .4 opacity, and one `Try again` sits in the middle of the tile:
at least 44 pixels high, 24 pixels of padding at the sides, round, Space Grotesk 600 at 14 pixels in
`var(--hv-ice2)`, on a gradient from `rgba(98, 160, 255, .34)` to `rgba(31, 79, 184, .55)` with an inner hairline, a
line of light at its top and a blue glow below. Its focus: a 2 pixel outline of `var(--hv-sky)`, 3 pixels out. No
other words: no error message.

D14. The phone (under 720 pixels wide). The stage becomes a sheet: the window's full width, from 64 pixels under the
window's top down to its bottom, corners of 24 pixels at the top, the tile's glass and light (D4), padding 24 pixels
at the top, 16 at the sides and 32 at the bottom. The whole sheet scrolls, and its scroll stops at its ends. In it,
centred, the passport at 16 pixels to the em (264 wide) and the page's button under it, then 28 pixels lower the
tile's sections, which lose the tile's own glass, padding and scroll. Every target is at least 44 pixels. The band of
backdrop above the sheet closes the profile when pressed (N9).

D15. Nothing clips or overlaps, in every state, at every width from 320 pixels and every height from 600: the 20
character name in the passport, the 40 character agent name (cut with its ellipsis, never wrapped), ranks up to
`#99,999` in their ring, numbers up to `99,999` in their chip, a feed line of 160 characters, twelve badges with three
pips each.

D16. How close it comes to the house look, against `site/profile/sample.html`, `reference/` and the card beside it,
is graded by HANS at the end, by eye.

D17. The dialog. `.fp` sets margin 0, padding 0, border 0, background none, width and height 100%, max-width and
max-height none. Its text is `var(--hv-body)` 15 pixels, line height 1.45 unless a rule says otherwise, in
`var(--hv-paper)`. Every button in it sets `font: inherit` before its own size. (The page around it gives no reset:
without these, a browser draws its own dialog, with a margin, a border, a light background and its own font.)

D18. Shadows, glows and bands of light, as the reference draws them (each a `box-shadow` or a `background`, its
layers in this order):

- the backdrop: `radial-gradient(1000px 700px at 30% 20%, rgba(31, 79, 184, .22), transparent 70%)` over
  `rgba(2, 5, 13, .62)`, with `backdrop-filter: blur(14px) saturate(1.15)`;
- the tile: `inset 0 0 0 1px var(--hv-line-2)`, `inset 0 1px 0 rgba(235, 244, 255, .35)`,
  `0 40px 90px -40px rgba(0, 0, 0, .8)`, `0 0 60px -24px rgba(98, 160, 255, .3)`;
- the phone sheet: `inset 0 0 0 1px var(--hv-line-2)`, `inset 0 1px 0 rgba(235, 244, 255, .35)`,
  `0 -20px 60px -30px rgba(98, 160, 255, .35)`, over a 155 degree gradient from `rgba(12, 26, 61, .96)` to
  `rgba(7, 16, 39, .98)`;
- a ring: `inset 0 0 0 1px var(--hv-line-2)`, `inset 0 1px 0 rgba(235, 244, 255, .3)`,
  `0 12px 26px -14px rgba(0, 0, 0, .85)`, over `radial-gradient(circle at 50% 28%, rgba(98, 160, 255, .24),
  rgba(10, 22, 52, .7) 72%)`;
- a top 3 ring: `inset 0 0 0 2px var(--hv-ice)`, `inset 0 1px 0 rgba(255, 255, 255, .6)`,
  `0 0 28px rgba(98, 160, 255, .45)`, over `radial-gradient(circle at 50% 26%, rgba(207, 227, 255, .42),
  rgba(31, 79, 184, .6) 74%)`;
- a stat chip: `inset 0 0 0 1px var(--hv-line)`, `inset 0 1px 0 rgba(235, 244, 255, .18)`;
- a badge cell: `inset 0 0 0 1px var(--hv-line)`, `inset 0 1px 0 rgba(235, 244, 255, .16)`; earned:
  `inset 0 0 0 1px var(--hv-line-2)`, `inset 0 1px 0 rgba(235, 244, 255, .3)`,
  `0 14px 30px -18px rgba(98, 160, 255, .6)`;
- the X: `inset 0 0 0 1px var(--hv-line-2)`, `0 8px 20px -8px rgba(0, 0, 0, .7)`;
- Try again: `inset 0 0 0 1px var(--hv-line-2)`, `inset 0 1px 0 rgba(235, 244, 255, .35)`,
  `0 12px 30px -12px rgba(61, 123, 255, .6)`, over a 180 degree gradient (D13);
- the band of light on a top 3 ring: `linear-gradient(100deg, transparent 40%, rgba(255, 255, 255, .34) 50%,
  transparent 60%)` on a box 20% larger than the ring on every side, clipped by the ring, from `translateX(-120%)` to
  `translateX(120%)` (M7);
- the sweep on a skeleton bar: `linear-gradient(90deg, transparent, rgba(207, 227, 255, .12), transparent)` the size
  of the bar, clipped by it, from `translateX(-100%)` to `translateX(100%)` (M9).

The motion, by eye. Times are milliseconds from the moment named, easings by token. The page's numbers (`GROW_MS`,
`CLOSE_MS`, `COUNT_MS`) are section 6's.

M1. Opening, wide, from a card or a member (`data-motion="grow"`). At 0 the dialog shows. The backdrop fades in over
240 (`--hv-ease`). The passport moves from the box it grows from to its place over `GROW_MS`, 420 (`--hv-ease`): it
starts at `translate(var(--fp-x), var(--fp-y)) scale(var(--fp-s))` and ends at rest, around its centre, with no fade:
it is the same card, growing. The tile slides out from behind the passport: from 64 pixels towards the passport, at
.96 and transparent, to its place, over 380 from 140 (`--hv-ease`). The page's button rises 12 pixels and fades in
over 300 from 280. The X is transparent from 0, like the tile, and turns in from -90 degrees and .6 while it fades in,
over 320 from 200 (`--hv-spring`). All of it has ended by 620.

M2. Opening with nothing to grow from (`data-motion="rise"`): the passport rises 24 pixels and grows from .96 while it
fades in, over 420 (`--hv-ease`); the rest as M1.

M3. The phone. The sheet rises from below the window to its place over 420 (`--hv-ease`), carrying the passport and
the tile, which do not move on their own; inside it the page's button still rises 12 pixels and fades in over 300 from
280; the backdrop and the X as M1. Closing, the sheet goes back down over 300, while the backdrop, the X and the
page's button fade out over 300 (M10).

M4. The answer (`data-state="ready"`). The five sections rise 12 pixels and fade in over 360 (`--hv-ease`), 60 apart in
order (0, 60, 120, 180, 240). The medallions pop: from .4, turned -8 degrees and transparent, over 420
(`--hv-spring`), 80 apart. The numbers count up from 0 to their value over `COUNT_MS`, 900, slowing to a stop
(`countAt`, done by mount.js, N7), once for each answer. The bars fill from the left, from nothing to their length,
over 600 from 300 (`--hv-ease`).

M5. The earned badges pop in sequence, in the wall's order: each from .4, turned -8 degrees and transparent, to rest,
over 420 (`--hv-spring`), the first at 240 and each next one 70 later (the twelfth at 1,010). The badges not earned
arrive with their section, without a pop.

M6. Under the pointer. An earned badge's picture leans: turned -6 degrees, 3 pixels up and 1.06 times larger, over 220
(`--hv-spring`), and settles back when the pointer leaves; a badge not earned does not lean. A medallion's ring lifts
3 pixels and grows to 1.04 the same way. The X's icon turns 90 degrees under the pointer and on focus, over 240
(`--hv-spring`). Try again lifts 2 pixels and brightens 1.15 times (180 `--hv-spring`, 160 `--hv-ease`). The big
passport leans towards the pointer as the small card does (B2, N10).

M7. A top 3 ring: a band of light crosses it in the first quarter of a 6 second loop, then rests, starting 1 second
after it arrived.

M8. A lit streak's flame sways from -3 to 3 degrees and stretches up to 1.1 times its height, around its base, on a 1.6
second loop (`ease-in-out`), for as long as the profile is open. An unlit flame is still.

M9. While the tile loads, a band of light sweeps each skeleton bar from left to right on a 1.6 second loop
(`linear`). When the load fails it stops.

M10. Closing, wide, when the trigger is still on the page with a size (`data-motion="shrink"`): the passport shrinks
back to the trigger over `CLOSE_MS`, 300 (`--hv-ease`), ending at `translate(var(--fp-x), var(--fp-y))
scale(var(--fp-s))` computed from the trigger's box; the tile tucks back behind it over 220; the backdrop, the X and
the page's button fade out over 300. At 300 the dialog is gone. Otherwise (`data-motion="fall"`): the passport drops 24
pixels, shrinks to .96 and fades out over 300; the rest the same. A close before the opening ends starts from the
resting place; that one jump is allowed.

M11. What never happens. Nothing moves the layout: only `opacity`, `transform` and `filter` move (K5). Nothing that can
be seen fades under .35 opacity and back within half a second: nothing blinks. Nothing loops faster than 1.2 seconds.
No entrance runs twice for one answer, and the page behind never moves. The passport ends its grow exactly at its
place, with no jump. Nothing waits for its motion: the X, Esc and the backdrop work from the first frame. The answer
replacing the skeleton (M4, M5) and `Try again` coming back after a failed retry are not blinks.

M12. Reduced motion (`prefers-reduced-motion: reduce`). Nothing moves at all: no grow, rise, slide, sheet, stagger,
pop, count (the numbers show their value at once), fill, sweep, flame, shine, lean or hover move. The profile appears
at once and goes at once (section 6's times become 0). The backdrop is still blurred, and every state still shows.

A hint, not a rule: put each entrance with `backwards` fill mode, not `both` or `forwards`, and the lean on another
element than the pop: an animation that holds its last frame holds its `transform`, which would stop a hover move on the
same element. The closing motions hold theirs (`forwards`) until the dialog goes. A closing motion has its own
`@keyframes` name: an animation whose name stays the same keeps running and does not start again, even with
`reverse`.

## 6. The steps and the geometry: `site/profile/flow.js` and `site/profile/flip.js` (FP-4)

`startFlow()` and `nextFlow(state, event)`: a pure state machine the page drives, so that one profile is open at a
time, a stale answer never paints over a newer one, and closing always ends. `flip`, `countAt` and `layoutFor`: the
numbers of the motion, as pure functions.

S1. A state is a record `{ phase, name, data, seq }`:

- `phase`: `closed` (no profile), `opening` (the passport is growing), `open`, or `closing` (it runs back);
- `name`: the member's name, `null` when `closed`;
- `data`: `none` when `closed`; otherwise `loading`, `ready` or `failed`;
- `seq`: a count that grows by one with each load the flow asks for, and never goes back, so an answer can say which
  load it answers.

S2. `startFlow()` returns a new `{ phase: 'closed', name: null, data: 'none', seq: 0 }` each time.

S3. `nextFlow` checks the state first, in this order:

1. `state` is a record; `phase` is a string; `name` is `null` or a string; `data` is a string; `seq` is a number (each
   a `TypeError`);
2. `phase` is one of the four; `data` is one of the four; when `phase` is `closed`, `name` is `null` and `data` is
   `none`, and otherwise `name` is a name and `data` is not `none`; `seq` is a count (each a `RangeError`).

S4. Then the event, a record with a `type`:

1. `event` is a record and its `type` a string (`TypeError`);
2. `type` is one of `open`, `grown`, `answer`, `retry`, `close` and `shut` (`RangeError`);
3. for `open`, `name` is a string and `motion` a boolean; for `answer`, `seq` is a number and `ok` a boolean; for
   `close`, `motion` is a boolean (each a `TypeError`);
4. for `open`, `name` is a name; for `answer`, `seq` is a count (each a `RangeError`).

Other keys, and these keys on other types, are not read.

S5. The machine. "Same" means the given state, unchanged, with nothing to do. `n` is the given `seq`.

| event | from `closed` | from `opening` | from `open` | from `closing` |
|---|---|---|---|---|
| `open` | `opening`, the event's `name`, `loading`, `n + 1`; load; paint `open`; after `grown` | same | same | same |
| `grown` | same | `open`, the rest kept | same | same |
| `answer` | same | when `data` is `loading` and the event's `seq` is `n`: `data` `ready` (`ok` true) or `failed`, paint the same word; else same | as `opening` | same |
| `retry` | same | when `data` is `failed`: `data` `loading`, `n + 1`; load; paint `loading`; else same | as `opening` | same |
| `close` | same | `closing`, the rest kept; paint `close`; after `shut` | as `opening` | same |
| `shut` | same | same | same | `closed`, `null`, `none`, `n` kept; paint `shut` |

So a second open while one is open does nothing, an answer to an older load (a smaller `seq`) or one that comes while
closing does nothing, and a press on Try again while it loads does nothing.

S6. It returns a new record `{ state, load, paint, after }`:

- `state`: the new state;
- `load`: `{ name, seq }` with the new state's name and seq when the cell says "load", else `null`: the page calls
  `load(name)` and later feeds its answer with that `seq`;
- `paint`: `open`, `ready`, `failed`, `loading`, `close` or `shut` when the cell says so, else `null`;
- `after`: `{ type: 'grown', ms }` after an `open`, with `ms` `GROW_MS` when the event's `motion` is true and 0 when
  it is false; `{ type: 'shut', ms }` after a `close`, with `CLOSE_MS` or 0 the same way; else `null`. The page feeds
  an event of that type once `ms` have passed.

S7. The given state and event are never changed (B8c).

G1. `flip.js` exports `GROW_MS = 420`, `CLOSE_MS = 300`, `COUNT_MS = 900` and `PHONE_BELOW = 720`.

G2. `flip(from, to)`: the move that puts the box `to` (where the passport is) on the box `from` (where it grows from or
shrinks to). A box is a record with the numbers `left`, `top`, `width` and `height`, in pixels of the window. It
checks, in this order: `from` is `null` or a box; `to` is a box (each a `TypeError`); `from`'s `width` and `height`
are 0 or more when it is a box; `to`'s `width` and `height` are above 0 (each a `RangeError`).

G3. It returns `null` when `from` is `null` or its `width` or `height` is 0: there is nothing to grow from. Otherwise
a new record `{ x, y, s }`:

- `x` is the centre of `from` minus the centre of `to`, across (`from.left + from.width / 2 - (to.left + to.width /
  2)`), and `y` the same down; each rounded with `Math.round`, and a `-0` becomes `0`;
- `s` is `from.width / to.width`, rounded to four decimal places (`Math.round(s × 10000) / 10000`), then held between
  0.01 and 4.

With `transform-origin` at the centre, `translate(x px, y px) scale(s)` puts the passport over the box it grows from.

| `from` (left, top, width, height) | `to` | answer |
|---|---|---|
| 900, 200, 264, 400 | 96, 64, 363, 560 | `{ x: 755, y: 56, s: 0.7273 }` (754.5 rounds up) |
| 40, 300, 120, 24 | 96, 64, 363, 560 | `{ x: -177, y: -32, s: 0.3306 }` |
| 100, 100, 2, 2 | 0, 0, 1000, 1000 | `{ x: -399, y: -399, s: 0.01 }` |
| 0, 0, 0, 40 | 96, 64, 363, 560 | `null` |

G4. `flip` is pure (B8c), and the page sets its answer as `--fp-x: {x}px`, `--fp-y: {y}px` and `--fp-s: {s}` (N5).

G5. `countAt(target, ms)`: the number a count-up shows `ms` milliseconds after it started. `target` and `ms` are
numbers (each a `TypeError`); `target` is a count (`RangeError`). Let p be `ms / COUNT_MS` held between 0 and 1. At p
1 the answer is `target`; otherwise it is `Math.round(target × (1 - (1 - p)³))`: fast at first, slowing to a stop.

| `target` | `ms` | answer |
|---|---|---|
| 64 | 0 | 0 |
| 64 | 450 | 56 |
| 1000 | 300 | 704 |
| 64 | 900 | 64 |
| 64 | 5000 | 64 |
| 7 | -20 | 0 |

G6. `layoutFor(width)`: `width` is a number (`TypeError`) of 0 or more (`RangeError`); the answer is `'sheet'` when it
is below `PHONE_BELOW` and `'split'` otherwise. `layoutFor(719)` is `'sheet'`, `layoutFor(720)` is `'split'`.

## 7. The profile on a page: `site/profile/mount.js` (FP-5)

N1. `mountProfile(options, env)`. `env` is optional: `{ document, window }`, the page's own when missing (so tests
can drive it). `options` is checked in this order, before anything else:

1. `options` is a record; `member`, `load` and `now` are functions; `ask` is missing, `null` or a function; `base` is
   missing or a string (each a `TypeError`);
2. `base` is `''` or exactly `https://app.joinhans.io` (`RangeError`). Missing means `''`.

The options:

- `member(name)`: the card's record for a name, or `null` (the page already holds its members);
- `load(name)`: a promise of the member's profile record (section 2), from HANS's server; it may also throw;
- `ask(member)`: an element to put under the passport, for the page's own button, or `null` for none (the same hook
  as the card's);
- `now()`: the page's clock, in milliseconds, for the times of the feed.

It returns `{ open(request), close(), destroy() }`, and adds nothing to the page and listens to nothing until `open`
is called.

N2. The DOM. mount.js uses only what this list names. The stand-in page `tests/public/fake-dom.mjs` has exactly this:
writing anything else there throws a `TypeError`, and reading anything else gives `undefined`.

- `document`: `createElement(name)`, `body`, `activeElement`;
- `window`: `innerWidth`, `innerHeight`, `matchMedia(query).matches`, `setTimeout(callback, ms)`, `clearTimeout(id)`,
  `requestAnimationFrame(callback)` (the callback gets the frame's time), `cancelAnimationFrame(id)`;
- an element: `getAttribute`, `setAttribute`, `removeAttribute`, `hasAttribute`, `style` (`setProperty`,
  `getPropertyValue`, `removeProperty`), `innerHTML`, `textContent`, `children`, `parentElement`, `appendChild`,
  `remove()`, `contains(node)`, `closest(selector)`, `querySelector(selector)`, `querySelectorAll(selector)` (a
  NodeList: index, `item`, `forEach`, `for…of`), `getBoundingClientRect()` (`left`, `top`, `width`, `height`),
  `focus()`, `addEventListener`, `removeEventListener`;
- a dialog element also: `showModal()`, `close()`, `open`;
- a selector: one compound of a tag name, `.class`, `[name]` and `[name="value"]` parts, such as `.fp-close` or
  `[data-text="line-0"]`;
- an event: `type`, `target`, `relatedTarget`, `pointerType`, `clientX`, `clientY`, `key`, `defaultPrevented`,
  `preventDefault()`, `stopPropagation()`;
- the events it listens for: `click`, `keydown`, `cancel`, `pointermove` and `pointerout`.

N3. `open(request)`: `request` is a record with a string `name`, and its `card` and `trigger` are each missing,
`null` or an object (else a `TypeError`). `card` is the passport card's `.ppc` element the profile grows from, and
`trigger` the member's element on the page (their picture or name) it closes back to. It returns `true` when the
profile opens, and `false`, doing nothing, when: `destroy()` was called; a profile is already open or closing (one at
a time); `name` is not a name; or `member(name)` throws, or gives anything but a record that passes the card's rules
and has that `name`. Opening feeds `nextFlow` an `open` event with `motion` true unless reduced motion is on (asked
with `window.matchMedia('(prefers-reduced-motion: reduce)').matches`, each time it is needed), and acts on the answer
(N11).

N4. The paint `open`. mount.js makes one `<dialog>` with `document.createElement('dialog')`, gives it
`class="fp"` and `aria-label` the card's `full` words (`Full profile of @ada`), and writes its content once as
`innerHTML = frameMarkup(member, { base, ask })`, `ask` being true when `ask(member)` gave an element (an object). That
element is put in `[data-slot="ask"]` with `appendChild`, as it is: it stays in the tab order, since the profile holds
every action for keyboard and touch. It appends the dialog to `document.body` and calls `showModal()`, so the page
behind is inert and the focus is held inside; it then sets `overflow: hidden` on `document.body` with
`style.setProperty`, keeping the value it had to put back (N9), so the page does not scroll.

N5. The grow, right after `showModal()`. The box it grows from is the `card`'s box when the card is given and its
width and height are above 0; else the `trigger`'s box, the same way; else there is none. With reduced motion off: when
`layoutFor(window.innerWidth)` is `'split'`, there is a box to grow from, and `.fp-passport` has a width and height
above 0, it sets `--fp-x`, `--fp-y` and `--fp-s` on `.fp-passport` from `flip(from, passport's box)` (G4), then
`data-motion="grow"` on the dialog; otherwise `data-motion="rise"`. With reduced motion on, no `data-motion` is set.
Then the focus goes to `.fp-close`.

N6. Loading. For each `load` the flow asks for, mount.js calls `load(name)` once, with the name only. When it throws,
when its promise rejects, or when it gives anything but a record whose `name` is the name and that passes section 2 at
the time `now()` (as `profileWords` checks it), the answer is a failure: it feeds `{ type: 'answer', seq, ok: false }`,
`seq` being the load's. Otherwise `ok: true`. Every answer is fed, even a late one: the flow drops what is stale. An
answer that comes after `destroy()` is dropped.

N7. The paint `ready`, with the record of that answer and the time `t` that `now()` gave for it:

1. `.fp-tile` gets `innerHTML = tileMarkup(record, { now: t })`, `data-state="ready"`, and loses `aria-busy`;
2. `[data-slot="wall"]` gets `innerHTML = wallMarkup(record)`;
3. each `[data-text="agent-i"]` gets the agent's `name` as `textContent`, and each `[data-text="line-i"]` the feed
   item's `line`, in `profileWords`' order;
4. when `passportMarkup(record, { base, ask: false })` differs from the card the profile shows, `.fp-passport` gets
   `innerHTML` with it: the record is newer than the page's member;
5. with reduced motion off, the count-up: every `[data-count]` element shows `0` at once, then on each animation frame
   `countAt(value, frame time - first frame time)` with commas, until the frame where it reaches `COUNT_MS`, which
   shows the final value and asks for no other frame. One frame request at a time. With reduced motion on, the numbers
   stay as the markup wrote them.

Nothing else is ever written as markup, and nothing else as text: the stand-in records every write. Markup comes only
from `frameMarkup`, `tileMarkup`, `wallMarkup` and `passportMarkup`; text only from the agent names, the feed lines and
the counted numbers.

N8. The paints `failed` and `loading`. `failed`: `.fp-tile` gets `data-state="failed"` and loses `aria-busy`, and when
the focus is on the X it moves to `.fp-retry`. A click on `.fp-retry` feeds `retry`. `loading`: the focus moves to the
X first (Try again is about to hide), then `.fp-tile` gets `data-state="loading"` and `aria-busy="true"`.

N9. Closing. A click on `.fp-close` (or inside it), a click on `.fp-backdrop`, a `keydown` of `Escape` in the dialog
(with `preventDefault()`), the dialog's `cancel` event (with `preventDefault()`, so the browser does not close it under
the motion) and the page's `close()` each feed `{ type: 'close', motion }`, `motion` true unless reduced motion is on.
The paint `close`: the lean settles (N10); with reduced motion on, the dialog loses `data-motion`; otherwise, when the
layout is `'split'`, the `trigger` is still in `document.body` with a width and height above 0, and the passport's box
at rest has a size, it sets `--fp-x`, `--fp-y` and `--fp-s` from `flip(trigger's box, passport's box at rest)` and
`data-motion="shrink"`; else `data-motion="fall"`. The passport's box at rest is the box from the open (N5), or a box
measured after `data-motion` is removed; a box measured while the grow still runs is not. The paint `shut`: the timer
and any frame request are stopped, every listener is removed, `close()` is called on the dialog and it is removed from
the page, `overflow` on `document.body` is put back as it was (removed when it had none), and the focus goes back to the
`trigger`; or, when no trigger was given, to the element that had the focus when `open` was called (not the body); only
when that element is still in `document.body`.

N10. The lean. On `pointermove` in the dialog over `.fp-passport`, not of type `touch`, and only with reduced motion
off (asked each time): from the box of the card's `.ppc` inside it, `tx` is 2 × (`clientX` minus the box's left) / its
width − 1, and `ty` is 2 × (`clientY` minus the box's top) / its height − 1, each held between -1 and 1 and rounded to
two decimal places, set on that `.ppc` with `style.setProperty('--ppc-tx', …)` and `style.setProperty('--ppc-ty', …)`,
written as plain numbers (`0.5`, `-1`). When the pointer leaves `.fp-passport` (a `pointerout` to an element outside
it, or to nothing, when it leaves the window), both are set to `0`.

N11. What mount.js does with each answer of `nextFlow`, in this order: when `after` is not `null`, it clears its timer
and sets one with `window.setTimeout(…, after.ms)` that feeds an event of `after.type`; when `paint` is not `null`, it
paints (N4 to N9); when `load` is not `null`, it loads (N6). One timer at most. mount.js listens on its dialog only,
never on `document`, `window` or the page, and only while the dialog is on the page.

N12. `destroy()` takes away the dialog at once if there is one (as the paint `shut`, with no motion), and every
listener, timer and frame request; `overflow` and the focus are put back as N9 says. After it, `open` returns `false`
and `close` does nothing, and a second `destroy()` does nothing.

## 8. Together (FP-V1)

V1. The page works end to end with the five merged pieces: each of the six members opened from the card's Full profile
button and from a press on their name or picture, in both lists, and `ghost_7` (no card, no profile); the keyboard
(Tab to a name, Enter, Tab inside the profile, Esc, the focus back on the name); touch; a press on the backdrop; Try
again on `zed`; `a_very_long_name_020` closed while it loads and `ada` opened at once (`ada`'s profile paints, never
the late one); reduced motion; a window 320 pixels wide and one 1440 wide; every D and M rule.

V2. The files B1 marks "nobody" are as they were.

V3. K1 to K9 still hold after every fix, and every public test passes.

One thing the page does by design: when the profile closes, the focus goes back to the member's name, and the card's
own rule shows the card for a name that takes the focus. That is the card working as it should, not a finding.
