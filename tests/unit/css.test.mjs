import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { profile } from '../attack/FP-V3/sample-motion.mjs';

// FP-3's own tests: the D and M rules of SPEC.md section 5 that the file states in words a test can read.
const CSS = readFileSync(new URL('../../site/profile/profile.css', import.meta.url), 'utf8');
const CALM = '(prefers-reduced-motion:no-preference)';
const PHONE = '(max-width:719px)';

/** The rules: { selectors, decls: Map, within: [at-rule preludes, spaces taken out] }, comments taken out. */
function read(css) {
  const text = css.replace(/\/\*[\s\S]*?\*\//g, ' ');
  const rules = [];
  const frames = new Map();
  const walk = (body, within, frame) => {
    let i = 0;
    while (i < body.length) {
      const open = body.indexOf('{', i);
      if (open < 0) return;
      const prelude = body.slice(i, open).trim();
      let depth = 0;
      let end = open;
      for (; end < body.length; end += 1) {
        if (body[end] === '{') depth += 1;
        else if (body[end] === '}' && (depth -= 1) === 0) break;
      }
      const inner = body.slice(open + 1, end);
      if (prelude.startsWith('@keyframes')) {
        const name = prelude.slice(10).trim();
        frames.set(name, []);
        walk(inner, within, name);
      } else if (prelude.startsWith('@')) walk(inner, [...within, prelude.replace(/\s+/g, '')], null);
      else {
        const decls = new Map(inner.split(';').map((d) => d.trim()).filter(Boolean)
          .map((d) => [d.slice(0, d.indexOf(':')).trim(), d.slice(d.indexOf(':') + 1).trim().replace(/\s+/g, ' ')]));
        const selectors = prelude.split(',').map((x) => x.trim().replace(/\s+/g, ' '));
        if (frame) frames.get(frame).push({ at: prelude, decls });
        else rules.push({ selectors, decls, within });
      }
      i = end + 1;
    }
  };
  walk(text, [], null);
  return { rules, frames };
}
const sheet = read(CSS);
/** The last value `prop` gets for `selector`, in rules whose at-rules all pass `where`. */
function get(selector, prop, where = (within) => within.length === 0) {
  const found = sheet.rules.filter((r) => r.selectors.includes(selector) && where(r.within) && r.decls.has(prop));
  return found.at(-1)?.decls.get(prop);
}
const calm = (within) => within.length === 1 && within[0] === `@media${CALM}`;
const calmPhone = (within) => within.length === 1 && within[0].includes(CALM) && within[0].includes(PHONE);
const phone = (within) => within.length === 1 && within[0] === `@media${PHONE}`;
/** An animation value as { name, ms, delay, rest }: times in milliseconds. */
function motion(value) {
  const words = value.replace(/var\([^)]*\)/g, (v) => v.replace(/\s/g, '')).split(' ');
  const times = words.filter((w) => /^(?:\d*\.)?\d+m?s$/.test(w))
    .map((w) => (w.endsWith('ms') ? Number.parseFloat(w) : Number.parseFloat(w) * 1000));
  const rest = words.filter((w) => !/^(?:\d*\.)?\d+m?s$/.test(w));
  return { name: rest[0], ms: times[0], delay: times[1] ?? 0, rest: rest.slice(1) };
}
/** The frames of the @keyframes an animation names, as { at: decls }. */
const framesOf = (value) => Object.fromEntries(sheet.frames.get(motion(value).name)
  .flatMap((f) => f.at.split(',').map((at) => [at.trim(), Object.fromEntries(f.decls)])));

/** A padding or margin shorthand as its four sides. */
function box(value) {
  const [a, b = a, c = a, d = b] = (value ?? '').split(' ');
  return [a, b, c, d].join(' ');
}
/** How many columns a grid-template-columns value makes. */
function columns(value) {
  const repeat = /^repeat\((\d+),/.exec(value ?? '');
  return repeat ? Number(repeat[1]) : (value ?? '').replace(/\([^()]*\)/g, '').split(' ').filter(Boolean).length;
}
/** An animation's delay: its own animation-delay, else the one its shorthand gives. */
function delayOf(selector, where) {
  return get(selector, 'animation-delay', where) ?? `${motion(get(selector, 'animation', where) ?? '').delay}ms`;
}
const outlined = (value, width) => (value ?? '').includes(width) && (value ?? '').includes('var(--hv-sky)')
  && !/\b(?:none|hidden|dashed|dotted)\b/.test(value ?? '');

test('D1, D17, D18: the backdrop, and the dialog\'s own backdrop transparent', () => {
  assert.equal(get('.fp-backdrop', 'background'),
    'radial-gradient(1000px 700px at 30% 20%, rgba(31, 79, 184, .22), transparent 70%), rgba(2, 5, 13, .62)');
  assert.equal(get('.fp-backdrop', 'backdrop-filter'), 'blur(14px) saturate(1.15)');
  assert.equal(get('.fp::backdrop', 'background'), 'transparent');
});

test('D2: the stage centred, its size, two columns 32 pixels apart, the side above the tile', () => {
  assert.equal(get('.fp-stage', 'width'), 'min(100% - 64px, 1160px)');
  assert.equal(get('.fp-stage', 'height'), 'min(100% - 128px, 760px)');
  assert.match(get('.fp-stage', 'column-gap') ?? get('.fp-stage', 'gap') ?? '', /(?:^| )32px$/);
  assert.ok(Number(get('.fp-side', 'z-index') ?? 0) > Number(get('.fp-tile', 'z-index') ?? 0));
});

test('D3: the page\'s button 16 pixels under the card, a grid of 44 pixels at 17 pixels', () => {
  assert.equal(get('.fp-ask', 'display'), 'grid');
  assert.equal(get('.fp-ask', 'min-height'), '44px');
  assert.equal(get('.fp-ask', 'font-size'), '17px');
});

test('D4, D18: the tile\'s glass, corners, padding and scroll', () => {
  assert.equal(get('.fp-tile', 'background'),
    'var(--hv-glass-hi), linear-gradient(155deg, rgba(12, 26, 61, .94), rgba(7, 16, 39, .96))');
  assert.equal(get('.fp-tile', 'box-shadow'),
    'inset 0 0 0 1px var(--hv-line-2), inset 0 1px 0 rgba(235, 244, 255, .35), '
    + '0 40px 90px -40px rgba(0, 0, 0, .8), 0 0 60px -24px rgba(98, 160, 255, .3)');
  assert.equal(get('.fp-tile', 'border-radius'), '28px');
  assert.equal(box(get('.fp-tile', 'padding')), '28px 32px 32px 32px');
  assert.equal(get('.fp-tile', 'overscroll-behavior'), 'contain');
  assert.equal(get('.fp-tile', 'scrollbar-width'), 'thin');
  assert.match(get('.fp-tile', 'scrollbar-color'), /^var\(--hv-line-2\)/);
});

test('D5: sections 24 pixels apart with a hairline, headings at 11 pixels, 14 above what they head', () => {
  assert.match(get('.fp-sec + .fp-sec', 'border-top'), /^1px \w+ var\(--hv-line\)$/);
  assert.equal(get('.fp-sec + .fp-sec', 'margin-top'), '24px');
  assert.equal(get('.fp-sec + .fp-sec', 'padding-top'), '24px');
  assert.equal(get('.fp-sec h3', 'font-size'), '11px');
  assert.equal(get('.fp-sec h3', 'font-weight'), '700');
  assert.equal(get('.fp-sec h3', 'text-transform'), 'uppercase');
  assert.equal(get('.fp-sec h3', 'letter-spacing'), '.14em');
  assert.equal(get('.fp-sec h3', 'color'), 'var(--hv-sky)');
  assert.equal(get('.fp-sec h3', 'margin-bottom'), '14px');
});

test('D6, D18: the rings: sizes, glass, the top 3 ring, the quiet ring, the rank sizes', () => {
  assert.equal(get('.fp-medal-ring', 'width'), '80px');
  assert.equal(get('.fp-medal-ring', 'height'), '80px');
  assert.equal(get('.fp-medal-ring', 'width', phone), '72px');
  assert.equal(get('.fp-medal-ring', 'height', phone), '72px');
  assert.equal(get('.fp-medals', 'gap'), '16px');
  assert.equal(get('.fp-medals', 'gap', phone), '8px');
  assert.equal(get('.fp-medal-ring', 'box-shadow'), 'inset 0 0 0 1px var(--hv-line-2), '
    + 'inset 0 1px 0 rgba(235, 244, 255, .3), 0 12px 26px -14px rgba(0, 0, 0, .85)');
  assert.equal(get('.fp-medal-ring', 'background'),
    'radial-gradient(circle at 50% 28%, rgba(98, 160, 255, .24), rgba(10, 22, 52, .7) 72%)');
  const top3 = '.fp-medal[data-top3="true"] .fp-medal-ring';
  assert.equal(get(top3, 'box-shadow'),
    'inset 0 0 0 2px var(--hv-ice), inset 0 1px 0 rgba(255, 255, 255, .6), 0 0 28px rgba(98, 160, 255, .45)');
  assert.equal(get(top3, 'background'),
    'radial-gradient(circle at 50% 26%, rgba(207, 227, 255, .42), rgba(31, 79, 184, .6) 74%)');
  const quiet = '.fp-medal[data-none="true"] .fp-medal-ring';
  assert.match(get(quiet, 'border'), /dashed/);
  assert.match(get(quiet, 'border'), /var\(--hv-line-2\)/);
  assert.equal(get(quiet, 'background'), 'none');
  assert.equal(get(quiet, 'box-shadow'), 'none');
  const rank = get('.fp-medal-ring strong', 'font');
  for (const part of ['700', '24px', 'var(--hv-display)']) assert.ok(rank.includes(part), rank);
  assert.equal(get('.fp-medal[data-size="m"] .fp-medal-ring strong', 'font-size'), '17px');
  assert.equal(get('.fp-medal[data-size="s"] .fp-medal-ring strong', 'font-size'), '12px');
});

test('D7: the chips, their columns at each width, the flame', () => {
  assert.equal(get('.fp-stat', 'border-radius'), '18px');
  assert.equal(box(get('.fp-stat', 'padding')), '14px 14px 12px 14px');
  assert.equal(columns(get('.fp-stats', 'grid-template-columns')), 2);
  assert.match(get('.fp-stat:nth-child(5)', 'grid-column'), /^(?:1 \/ -1|span 2|1 \/ 3|1 \/ span 2)$/);
  const wide = (w) => (within) => within.length === 1 && within[0] === `@media(min-width:${w}px)`;
  assert.equal(columns(get('.fp-stats', 'grid-template-columns', wide(1024))), 6);
  assert.equal(columns(get('.fp-stats', 'grid-template-columns', wide(1200))), 5);
  assert.equal(get('.fp-flame', 'top'), '12px');
  assert.equal(get('.fp-flame', 'right'), '12px');
  assert.equal(get('.fp-flame', 'width'), '20px');
  assert.equal(get('.fp-flame', 'color'), 'var(--hv-faint)');
  assert.equal(get('.fp-stat[data-lit="true"] .fp-flame', 'color'), 'var(--hv-ice)');
  assert.equal(get('.fp-stat[data-lit="true"] .fp-flame', 'filter'), 'drop-shadow(0 0 6px rgba(98, 160, 255, .85))');
});

test('D7, D15: a streak of 99,999 ends clear of its flame, and every chip still holds 99,999', () => {
  // 99,999 in Unbounded 700 at 22px, figures of one width, -.02em: 89.8px (measured from the kit's font file).
  // A chip holds it in its width less 2 x 14px; the streak (the fourth chip) also keeps 22px for its flame
  // (12 + 20 from the right, less the padding, plus 4px of air).
  const NUMBER = 89.8;
  /** Each track's width: `minmax(<min>, <n>fr)` tracks, sized as a grid sizes them for `content` pixels. */
  function tracks(value, content, gap = 12) {
    const plain = value.replace(/repeat\((\d+), (minmax\([^()]*\))\)/g, (m, n, t) => `${t} `.repeat(n));
    const list = [...plain.matchAll(/minmax\((0|\d+px), ([\d.]+)fr\)/g)]
      .map((m) => ({ min: Number.parseFloat(m[1]), fr: Number(m[2]), fixed: false }));
    const free = content - gap * (list.length - 1);
    for (let changed = true; changed;) {
      changed = false;
      const flex = list.filter((t) => !t.fixed);
      const unit = (free - list.filter((t) => t.fixed).reduce((a, t) => a + t.min, 0))
        / flex.reduce((a, t) => a + t.fr, 0);
      for (const t of flex) if (t.min > t.fr * unit) changed = t.fixed = true;
      if (!changed) for (const t of flex) t.size = t.fr * unit;
    }
    return list.map((t) => (t.fixed ? t.min : t.size));
  }
  const room = (width, streak) => width - 28 - (streak ? 22 : 0);
  const at = (w) => (within) => within.length === 1 && within[0] === w;
  const five = get('.fp-stats', 'grid-template-columns', at('@media(min-width:1200px)'));
  assert.equal(columns(five), 5);
  // five in a row at 1200 by 900: 677px inside the tile (equal chips there were 125.8px), 701 from 1224
  for (const content of [677, 701, 900]) {
    const widths = tracks(five, content);
    assert.equal(Math.round(widths.reduce((a, b) => a + b, 0) + 48), content);
    widths.forEach((w, i) => assert.ok(room(w, i === 3) >= NUMBER, `chip ${i + 1}: ${w} of ${content}`));
  }
  assert.deepEqual(tracks(five, 900).map(Math.round), [170, 170, 170, 170, 170], 'equal once there is room');
  // two columns under 1024 (the streak in the second): 320 wide is 288px inside the sheet, 273 with a scroll bar
  const two = get('.fp-stats', 'grid-template-columns');
  assert.equal(columns(two), 2);
  for (const content of [273, 288, 328, 687]) {
    const [first, second] = tracks(two, content);
    assert.ok(room(first, false) >= NUMBER && room(second, true) >= NUMBER, `${first}, ${second} of ${content}`);
  }
  assert.deepEqual(tracks(two, 328), [158, 158], 'equal once there is room');
});

test('D8: a name cut with an ellipsis, the bar\'s gradient, the runner-up at .6', () => {
  assert.equal(get('.fp-agent-name', 'text-overflow'), 'ellipsis');
  assert.equal(get('.fp-agent-name', 'white-space'), 'nowrap');
  assert.equal(get('.fp-bar-fill', 'background'),
    'linear-gradient(90deg, var(--hv-royal), var(--hv-blue) 60%, var(--hv-ice))');
  assert.equal(get('.fp-bar', 'background'), 'var(--hv-line)');
  assert.equal(get('.fp-agent[data-place="second"] .fp-bar-fill', 'opacity'), '.6');
  assert.equal(get('.fp-progress .fp-bar', 'height'), '4px');
});

test('D9, D18: the wall\'s columns, the cells, the pips 7 pixels apart, the dimmed badge', () => {
  const wide = (w) => (within) => within.length === 1 && within[0] === `@media(min-width:${w}px)`;
  assert.equal(columns(get('.fp-wall', 'grid-template-columns')), 2);
  assert.equal(columns(get('.fp-wall', 'grid-template-columns', wide(1024))), 3);
  assert.equal(columns(get('.fp-wall', 'grid-template-columns', wide(1200))), 4);
  assert.equal(box(get('.fp-badge', 'padding')), '16px 12px 14px 12px');
  assert.equal(get('.fp-badge', 'box-shadow'),
    'inset 0 0 0 1px var(--hv-line), inset 0 1px 0 rgba(235, 244, 255, .16)');
  assert.equal(get('.fp-badge[data-earned="true"]', 'box-shadow'), 'inset 0 0 0 1px var(--hv-line-2), '
    + 'inset 0 1px 0 rgba(235, 244, 255, .3), 0 14px 30px -18px rgba(98, 160, 255, .6)');
  assert.equal(get('.fp-badge[data-tier="2"] .fp-badge-pic::after', 'box-shadow'), '7px 0 var(--hv-sky)');
  assert.equal(get('.fp-badge[data-tier="3"] .fp-badge-pic::after', 'box-shadow'),
    '-7px 0 var(--hv-sky), 7px 0 var(--hv-sky)');
  assert.equal(get('.fp-badge[data-earned="false"] .fp-badge-pic img', 'filter'), 'grayscale(1) brightness(.8)');
  assert.equal(get('.fp-badge[data-earned="false"] .fp-badge-pic img', 'opacity'), '.5');
});

test('D11, D13: the X and Try again, their focus outlines', () => {
  assert.equal(get('.fp-close', 'top'), '16px');
  assert.equal(get('.fp-close', 'right'), '16px');
  assert.equal(get('.fp-close', 'top', phone), '10px');
  assert.equal(get('.fp-close', 'right', phone), '12px');
  assert.equal(get('.fp-close::before', 'box-shadow'),
    'inset 0 0 0 1px var(--hv-line-2), 0 8px 20px -8px rgba(0, 0, 0, .7)');
  assert.ok(outlined(get('.fp-close:focus-visible', 'outline'), '2px'));
  assert.equal(get('.fp-close:focus-visible', 'outline-offset'), '2px');
  assert.ok(outlined(get('.fp-retry:focus-visible', 'outline'), '2px'));
  assert.equal(get('.fp-retry:focus-visible', 'outline-offset'), '3px');
  assert.equal(get('.fp-retry', 'background'),
    'linear-gradient(180deg, rgba(98, 160, 255, .34), rgba(31, 79, 184, .55))');
  assert.equal(get('.fp-tile[data-state="failed"] .fp-sec', 'opacity'), '.4');
});

test('D14: the phone sheet, 64 pixels under the top, its glass and padding', () => {
  assert.equal(get('.fp-stage', 'top', phone), '64px');
  assert.equal(get('.fp-stage', 'border-radius', phone), '24px 24px 0 0');
  assert.equal(box(get('.fp-stage', 'padding', phone)), '24px 16px 32px 16px');
  assert.equal(get('.fp-stage', 'overscroll-behavior', phone), 'contain');
  assert.equal(get('.fp-stage', 'box-shadow', phone), 'inset 0 0 0 1px var(--hv-line-2), '
    + 'inset 0 1px 0 rgba(235, 244, 255, .35), 0 -20px 60px -30px rgba(98, 160, 255, .35)');
  assert.equal(get('.fp-tile', 'box-shadow', phone), 'none');
});

/** The custom properties the dialog sets, wide (`.fp` outside any at-rule) or on a phone (also those of the phone). */
function layoutVars(onPhone) {
  const own = (rules) => rules.flatMap((r) => [...r.decls].filter(([k]) => k.startsWith('--fp-')));
  const wide = own(sheet.rules.filter((r) => r.selectors.includes('.fp') && r.within.length === 0));
  const small = own(sheet.rules.filter((r) => r.selectors.includes('.fp') && phone(r.within)));
  return Object.fromEntries(onPhone ? [...wide, ...small] : wide);
}
/** Arithmetic of + - * / and brackets on plain numbers. */
function evaluate(text) {
  const tokens = text.match(/-?(?:\d*\.)?\d+|[-+*/()]/g);
  let at = 0;
  const atom = () => {
    const t = tokens[at++];
    if (t === '(') {
      const v = sum();
      at += 1;
      return v;
    }
    return Number(t);
  };
  const product = () => {
    let v = atom();
    while (tokens[at] === '*' || tokens[at] === '/') v = tokens[at++] === '*' ? v * atom() : v / atom();
    return v;
  };
  const sum = () => {
    let v = product();
    while (tokens[at] === '+' || tokens[at] === '-') v = tokens[at++] === '+' ? v + product() : v - product();
    return v;
  };
  return sum();
}
/** A value with its var()s put in and each calc() worked out: `translateY(calc(24px * 1))` is `translateY(24px)`. */
function settle(value, vars) {
  let v = value.replace(/var\((--[\w-]+)\)/g, (m, name) => vars[name] ?? m);
  for (let start = v.lastIndexOf('calc('); start >= 0; start = v.lastIndexOf('calc(')) {
    let depth = 0;
    let end = start + 4;
    for (; end < v.length; end += 1) {
      if (v[end] === '(') depth += 1;
      else if (v[end] === ')' && (depth -= 1) === 0) break;
    }
    const inner = v.slice(start + 5, end);
    const unit = /px|%/.exec(inner)?.[0] ?? '';
    const n = Math.round(evaluate(inner.replace(/px|%/g, '')) * 1e6) / 1e6;
    v = v.slice(0, start) + `${n}${unit}` + v.slice(end + 1);
  }
  return v.replace(/(?<![\d.])0?\.(\d)/g, '0.$1');
}
const FLIP = { '--fp-x': '755px', '--fp-y': '56px', '--fp-s': '0.7273' };
/** The animation an element gets for this motion and layout: the phone's own rule first, if any, else the calm one. */
function moveOf(selector, onPhone) {
  const any = (within) => within.length === 1 && within[0].includes(CALM) && !within[0].includes(PHONE);
  return (onPhone ? get(selector, 'animation', calmPhone) : undefined) ?? get(selector, 'animation', any);
}
/** The frame (from or to) an animation starts or ends at, worked out for the layout: { opacity, transform }. */
function frameAt(value, key, onPhone) {
  if (value === undefined || value === 'none') return { opacity: '1', transform: 'none' };
  const vars = { ...layoutVars(onPhone), ...FLIP };
  const frame = framesOf(value)[key] ?? {};
  return { opacity: settle(frame.opacity ?? '1', vars), transform: settle(frame.transform ?? 'none', vars) };
}
const still = (f) => f.opacity === '1' && /^(?:none|(?:translate[XY]?\(0(?:px|%)?(?:, 0px)?\)|scale\(1\)|\s)+)$/
  .test(f.transform);

test('M1, M2: the opening\'s times, delays and easings', () => {
  const grow = moveOf('.fp[data-motion="grow"] .fp-passport', false);
  assert.deepEqual([motion(grow).ms, motion(grow).delay, motion(grow).rest[0]], [420, 0, 'var(--hv-ease)']);
  assert.equal(frameAt(grow, 'from', false).transform, 'translate(755px, 56px) scale(0.7273)');
  assert.equal(frameAt(grow, 'from', false).opacity, '1', 'the same card, growing, with no fade');
  const rise = moveOf('.fp[data-motion="rise"] .fp-passport', false);
  assert.deepEqual([motion(rise).ms, motion(rise).delay], [420, 0]);
  assert.deepEqual(frameAt(rise, 'from', false), { opacity: '0', transform: 'translateY(24px) scale(0.96)' });
  for (const kind of ['grow', 'rise']) {
    const at = (part) => motion(moveOf(`.fp[data-motion="${kind}"] ${part}`, false));
    assert.deepEqual([at('.fp-backdrop').ms, at('.fp-backdrop').delay], [240, 0]);
    assert.deepEqual([at('.fp-tile').ms, at('.fp-tile').delay], [380, 140]);
    assert.deepEqual([at('.fp-ask').ms, at('.fp-ask').delay], [300, 280]);
    assert.deepEqual([at('.fp-close').ms, at('.fp-close').delay, at('.fp-close').rest[0]],
      [320, 200, 'var(--hv-spring)']);
    for (const part of ['.fp-backdrop', '.fp-tile', '.fp-ask', '.fp-close']) {
      assert.ok(at(part).ms + at(part).delay <= 620, `${kind} ${part} ends by 620`);
    }
  }
  assert.deepEqual(frameAt(moveOf('.fp[data-motion="grow"] .fp-tile', false), 'from', false),
    { opacity: '0', transform: 'translateX(-64px) scale(0.96)' });
  assert.ok(still(frameAt(moveOf('.fp[data-motion="grow"] .fp-stage', false), 'from', false)), 'no sheet when wide');
});

test('D14, M3: the Close artwork turns in while the 44px button stays full size', () => {
  for (const axis of ['width', 'height']) {
    assert.equal(get('.fp-close', axis, phone) ?? get('.fp-close', axis), '44px');
  }
  for (const kind of ['grow', 'rise']) {
    const button = `.fp[data-motion="${kind}"] .fp-close`;
    const fade = moveOf(button, true);
    assert.equal(frameAt(fade, 'from', true).opacity, '0');
    for (const frame of Object.values(framesOf(fade))) assert.equal(frame.transform, undefined);
    for (const selector of [`${button}::before`, `${button} svg path`]) {
      const turn = moveOf(selector, true);
      assert.deepEqual([motion(turn).ms, motion(turn).delay], [320, 200]);
      assert.equal(frameAt(turn, 'from', true).transform, 'rotate(-90deg) scale(0.6)');
    }
  }
});

test('M3, M10: the phone\'s sheet carries the passport and the tile; the closing\'s times', () => {
  for (const kind of ['grow', 'rise']) {
    const up = moveOf(`.fp[data-motion="${kind}"] .fp-stage`, true);
    assert.deepEqual([motion(up).ms, motion(up).delay], [420, 0]);
    assert.equal(frameAt(up, 'from', true).transform, 'translateY(100%)');
    for (const part of ['.fp-passport', '.fp-tile']) {
      const own = frameAt(moveOf(`.fp[data-motion="${kind}"] ${part}`, true), 'from', true);
      assert.ok(still(own), `${kind}: on a phone ${part} does not move on its own: ${JSON.stringify(own)}`);
    }
  }
  for (const kind of ['shrink', 'fall']) {
    const down = moveOf(`.fp[data-motion="${kind}"] .fp-stage`, true);
    assert.deepEqual([motion(down).ms, motion(down).delay], [300, 0]);
    assert.equal(frameAt(down, 'to', true).transform, 'translateY(100%)');
    for (const part of ['.fp-backdrop', '.fp-close', '.fp-ask']) {
      const out = moveOf(`.fp[data-motion="${kind}"] ${part}`, false);
      assert.deepEqual([motion(out).ms, framesOf(out).to.opacity], [300, '0'], `${kind} ${part}`);
    }
    assert.equal(motion(moveOf(`.fp[data-motion="${kind}"] .fp-tile`, false)).ms, 220);
    assert.equal(motion(moveOf(`.fp[data-motion="${kind}"] .fp-passport`, false)).ms, 300);
    for (const part of ['.fp-passport', '.fp-tile']) {
      assert.ok(still(frameAt(moveOf(`.fp[data-motion="${kind}"] ${part}`, true), 'to', true)), `${kind} ${part}`);
    }
  }
  assert.equal(frameAt(moveOf('.fp[data-motion="shrink"] .fp-passport', false), 'to', false).transform,
    'translate(755px, 56px) scale(0.7273)');
  assert.deepEqual(frameAt(moveOf('.fp[data-motion="fall"] .fp-passport', false), 'to', false),
    { opacity: '0', transform: 'translateY(24px) scale(0.96)' });
});

test('M4, M5: the answer: sections 60 apart, medals 80 apart, the earned badges 70 apart from 240', () => {
  const ready = '.fp-tile[data-state="ready"]';
  const sec = motion(get(`${ready} .fp-sec`, 'animation', calm));
  assert.deepEqual([sec.ms, sec.delay], [360, 0]);
  for (let n = 2; n <= 5; n += 1) {
    assert.equal(delayOf(`${ready} .fp-sec:nth-child(${n})`, calm), `${(n - 1) * 60}ms`);
  }
  const medal = motion(get(`${ready} .fp-medal`, 'animation', calm));
  assert.deepEqual([medal.ms, medal.delay, medal.rest[0]], [420, 0, 'var(--hv-spring)']);
  for (let n = 2; n <= 3; n += 1) {
    assert.equal(delayOf(`${ready} .fp-medal:nth-child(${n})`, calm), `${(n - 1) * 80}ms`);
  }
  const fill = motion(get(`${ready} .fp-bar-fill`, 'animation', calm));
  assert.deepEqual([fill.ms, fill.delay], [600, 300]);
  const earned = `${ready} .fp-badge[data-earned="true"]`;
  const pop = get(earned, 'animation', calm);
  assert.deepEqual([motion(pop).ms, motion(pop).delay], [420, 240]);
  assert.deepEqual(framesOf(pop).from, { opacity: '0', transform: 'rotate(-8deg) scale(.4)' });
  for (let n = 2; n <= 12; n += 1) {
    assert.equal(delayOf(`${earned}:nth-child(${n})`, calm), `${240 + (n - 1) * 70}ms`);
  }
});

test('M6 to M9: the hover moves, the band, the flame and the sweep', () => {
  const has = (value, parts) => parts.every((part) => (value ?? '').includes(part));
  assert.ok(has(get('.fp-badge[data-earned="true"]:hover .fp-badge-pic', 'transform', calm),
    ['translateY(-3px)', 'rotate(-6deg)', 'scale(1.06)']));
  assert.ok(has(get('.fp-medal:not(.fp-skel):hover .fp-medal-ring', 'transform', calm),
    ['translateY(-3px)', 'scale(1.04)']));
  assert.equal(get('.fp-close:hover svg', 'transform', calm), 'rotate(90deg)');
  assert.equal(get('.fp-retry:hover', 'transform', calm), 'translateY(-2px)');
  assert.equal(get('.fp-retry:hover', 'filter', calm), 'brightness(1.15)');
  const band = get('.fp-tile[data-state="ready"] .fp-medal[data-top3="true"] .fp-medal-ring::before',
    'animation', calm);
  assert.equal(motion(band).ms, 6000);
  assert.ok(motion(band).delay >= 1000);
  const frames = framesOf(band);
  assert.deepEqual([(frames['0%'] ?? frames.from).transform, frames['25%'].transform],
    ['translateX(-120%)', 'translateX(120%)']);
  const flame = get('.fp-stat[data-lit="true"] .fp-flame', 'animation', calm);
  assert.equal(motion(flame).ms, 1600);
  assert.ok(has(flame, ['ease-in-out', 'infinite']));
  const sweep = get('.fp-tile[data-state="loading"] .fp-skel-bar::after', 'animation', calm);
  assert.equal(motion(sweep).ms, 1600);
  assert.ok(has(sweep, ['linear', 'infinite']));
});

test('W12: the open nonmodal sample keeps tile contents, medal shine and loading bars still', () => {
  const sampleTile = '.fp[open]:not(:modal) .fp-tile[data-state]';
  for (const target of ['*', '*::before', '*::after']) {
    assert.equal(get(`${sampleTile} ${target}`, 'animation', calm), 'none', target);
  }
});

test('W12: only a live portrait with normal motion breathes', () => {
  for (const modal of [false, true]) {
    for (const reduced of [false, true]) {
      const { dialog, animation } = profile('ada', modal, reduced);
      const portrait = dialog.querySelector('.ppc-portrait').querySelector('img');
      assert.equal(animation(portrait), modal && !reduced ? 'ppc-breathe' : 'none');
    }
  }
});

test('M12: no hover move and no transform change outside the calm @media', () => {
  for (const r of sheet.rules) {
    if (r.selectors.some((s) => s.includes(':hover') || s.includes(':focus')) && r.decls.has('transform')) {
      assert.ok(r.within.some((w) => w.includes(CALM)), `${r.selectors.join(', ')} moves under reduced motion`);
    }
  }
});

test('M6, D11: the X turns on any focus, after a click too; its outline stays on :focus-visible', () => {
  // The dialog moves the focus to Close when it opens (K8); after a click the browser does not count that focus as
  // :focus-visible, so the turn must also come on :focus.
  for (const sel of ['.fp-close:hover svg', '.fp-close:focus svg', '.fp-close:focus-visible svg']) {
    assert.equal(get(sel, 'transform', calm), 'rotate(90deg)', sel);
  }
  assert.ok(sheet.rules.some((r) => r.selectors.includes('.fp-close:focus svg')
    && r.selectors.includes('.fp-close:hover svg')), 'one rule: the pointer and the focus turn it alike');
  assert.equal(get('.fp-close svg', 'transition', calm), 'transform 240ms var(--hv-spring)');
  assert.equal(get('.fp-close:focus', 'outline'), undefined, 'no outline for a pointer focus');
  assert.ok(outlined(get('.fp-close:focus-visible', 'outline'), '2px'));
});
