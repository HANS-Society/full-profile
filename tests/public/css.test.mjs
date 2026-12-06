import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

// SPEC.md section 5: the K rules, read from site/profile/profile.css as text. The D and M rules are judged by eye.
const FILE = new URL('../../site/profile/profile.css', import.meta.url);
const TOKENS = new URL('../../site/kit/tokens.css', import.meta.url);

/**
 * K: the text with every comment taken out and every string emptied, so neither can hide or fake a rule. A string of
 * only letters, digits, - and _ is kept (the "failed" of [data-state="failed"]): it can hide nothing.
 */
function clean(css) {
  let out = '';
  for (let i = 0; i < css.length; i += 1) {
    const c = css[i];
    if (c === '/' && css[i + 1] === '*') {
      const end = css.indexOf('*/', i + 2);
      i = end === -1 ? css.length : end + 1;
      out += ' ';
    } else if (c === '"' || c === '\'') {
      let k = i + 1;
      while (k < css.length && css[k] !== c && css[k] !== '\n') k += css[k] === '\\' ? 2 : 1;
      const inner = css.slice(i + 1, k);
      out += c + (/^[\w-]*$/.test(inner) ? inner : '') + c;
      i = k;
    } else out += c;
  }
  return out;
}

/** The parts of `text` between the separators `ch` that stand outside brackets. */
function split(text, ch) {
  const parts = [];
  let depth = 0;
  let from = 0;
  for (let i = 0; i < text.length; i += 1) {
    if ('(['.includes(text[i])) depth += 1;
    else if (')]'.includes(text[i])) depth -= 1;
    else if (text[i] === ch && depth === 0) {
      parts.push(text.slice(from, i));
      from = i + 1;
    }
  }
  parts.push(text.slice(from));
  return parts.map((p) => p.trim()).filter(Boolean);
}

function closing(text, from) {
  let depth = 0;
  for (let i = from; i < text.length; i += 1) {
    if (text[i] === '{') depth += 1;
    else if (text[i] === '}' && (depth -= 1) === 0) return i;
  }
  return text.length;
}

const declarations = (body) => split(body, ';').map((d) => {
  const colon = d.indexOf(':');
  const name = (colon < 0 ? d : d.slice(0, colon)).trim();
  return { name, prop: name.toLowerCase(), value: colon < 0 ? '' : d.slice(colon + 1).trim().replace(/\s+/g, ' ') };
});
const atName = (prelude) => prelude.slice(1).split(/[\s({]/)[0].toLowerCase();
/** One way of writing a selector: single spaces, no space around > + ~, attribute values in double quotes. */
const selectorText = (s) => s.replace(/\s+/g, ' ').replace(/\s*([>+~])\s*/g, '$1')
  .replace(/\[\s*([\w-]+)\s*=\s*(?:"([\w-]*)"|'([\w-]*)'|([\w-]+))\s*\]/g, (m, a, b, c, d) => `[${a}="${b ?? c ?? d}"]`)
  .trim();

/**
 * The sheet: style rules ({ selectors, body, declarations, within: the at-rule preludes around it, order }), at-rules,
 * keyframe frames and keyframe names, and any text that is neither.
 */
function read(css) {
  const sheet = { rules: [], atRules: [], frames: [], keyframes: new Set(), stray: [] };
  let order = 0;
  const walk = (text, within, frameOf) => {
    let i = 0;
    while (i < text.length) {
      const next = text.slice(i).search(/[{};]/);
      if (next === -1) {
        if (text.slice(i).trim()) sheet.stray.push(text.slice(i).trim());
        return;
      }
      const at = i + next;
      const prelude = text.slice(i, at).trim();
      if (text[at] !== '{') {
        if (prelude.startsWith('@')) sheet.atRules.push({ name: atName(prelude), prelude });
        else if (prelude || text[at] === '}') sheet.stray.push(prelude + text[at]);
        i = at + 1;
        continue;
      }
      const end = closing(text, at);
      const body = text.slice(at + 1, end);
      order += 1;
      if (frameOf) sheet.frames.push({ keyframes: frameOf, at: prelude, declarations: declarations(body) });
      else if (prelude.startsWith('@')) {
        const name = atName(prelude);
        sheet.atRules.push({ name, prelude, order });
        if (name.endsWith('keyframes')) {
          const called = prelude.replace(/^@[\w-]+/, '').trim();
          sheet.keyframes.add(called);
          walk(body, within, called);
        } else walk(body, [...within, prelude.replace(/\s+/g, '').toLowerCase()], null);
      } else {
        const selectors = split(prelude, ',').map(selectorText);
        sheet.rules.push({ selectors, body, declarations: declarations(body), within, order });
      }
      i = end + 1;
    }
  };
  walk(css, [], null);
  return sheet;
}

function file() {
  assert.ok(existsSync(FILE), 'site/profile/profile.css is missing');
  return readFileSync(FILE, 'utf8');
}
function sheet() {
  const s = read(clean(file()));
  assert.ok(s.rules.length > 0, 'profile.css has no rules yet: FP-3 builds it');
  return s;
}
const top = (s, selector) => s.rules.filter((r) => r.within.length === 0 && r.selectors.includes(selector));
/** The value the last declaration of `prop` in these rules gives, or undefined. */
const value = (rules, prop) => rules.flatMap((r) => r.declarations).filter((d) => d.prop === prop).at(-1)?.value;
const everyDeclaration = (s) => [...s.rules.flatMap((r) => r.declarations.map((d) => ({ ...d, rule: r }))),
  ...s.frames.flatMap((f) => f.declarations.map((d) => ({ ...d, frame: f })))];
/** A value with its strings, custom property names and fp- names taken out. */
const plain = (v) => v.replace(/"[^"]*"|'[^']*'/g, ' ').replace(/--[\w-]+/g, ' ').replace(/(?<![\w-])fp-[\w-]+/g, ' ');
/** A value with every function call written as F. */
function flat(v) {
  let s = v;
  while (/\([^()]*\)/.test(s)) s = s.replace(/[\w-]*\([^()]*\)/g, 'F');
  return s;
}

const SCOPED = /^\.fp(?:-[\w-]+)?(?![\w-])/;
const TRIPLES = new Set(['2,5,13', '7,16,39', '12,26,61', '31,79,184', '61,123,255', '98,160,255', '148,195,255',
  '207,227,255', '234,243,255', '238,244,255', '179,196,226', '125,144,182', '90,108,146', '220,235,255', '143,192,255',
  '0,0,0', '255,255,255', '235,244,255', '160,200,255', '10,22,52', '10,24,58', '120,170,255', '170,210,255',
  '140,190,255']);
const NAMED = new Set(('aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet '
  + 'brown burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan '
  + 'darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange darkorchid darkred '
  + 'darksalmon darkseagreen darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue '
  + 'dimgray dimgrey dodgerblue firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray '
  + 'green greenyellow grey honeydew hotpink indianred indigo ivory khaki lavender lavenderblush lawngreen '
  + 'lemonchiffon lightblue lightcoral lightcyan lightgoldenrodyellow lightgray lightgreen lightgrey lightpink '
  + 'lightsalmon lightseagreen lightskyblue lightslategray lightslategrey lightsteelblue lightyellow lime limegreen '
  + 'linen magenta maroon mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue '
  + 'mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin navajowhite navy '
  + 'oldlace olive olivedrab orange orangered orchid palegoldenrod palegreen paleturquoise palevioletred papayawhip '
  + 'peachpuff peru pink plum powderblue purple rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown '
  + 'seagreen seashell sienna silver skyblue slateblue slategray slategrey snow springgreen steelblue tan teal '
  + 'thistle tomato turquoise violet wheat white whitesmoke yellow yellowgreen accentcolor accentcolortext activetext '
  + 'buttonborder buttonface buttontext canvas canvastext field fieldtext graytext highlight highlighttext linktext '
  + 'mark marktext selecteditem selecteditemtext visitedtext').split(' '));
const RGB = /^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*(?:,\s*[\d.]+%?\s*)?\)/i;
const COLOUR_FUNCTIONS = new Set(['hsl', 'hsla', 'hwb', 'lab', 'lch', 'oklab', 'oklch', 'color', 'color-mix',
  'light-dark', 'device-cmyk', 'contrast-color']);
const UNITS = new Set(['px', 'em', '%', 'vw', 'vh', 'dvh', 'svh', 'fr', 'deg', 'turn', 's', 'ms']);
const LENGTHS = new Set(['px', 'em', 'vw', 'vh', 'dvh', 'svh']);
const MOVES = new Set(['opacity', 'transform', 'filter']);
const TIMING = new Set(['ease', 'linear', 'ease-in', 'ease-out', 'ease-in-out', 'step-start', 'step-end', 'F']);
const ANIMATION_WORDS = new Set([...TIMING, 'normal', 'reverse', 'alternate', 'alternate-reverse', 'none', 'forwards',
  'backwards', 'both', 'running', 'paused']);
const CALM = '(prefers-reduced-motion:no-preference)';
const REDUCED = '@media(prefers-reduced-motion:reduce)';
const moves = (d) => (d.prop === 'animation' || d.prop === 'transition') && d.value !== 'none';
/** K5b, K5c: a var() in a motion is the kit's easing; its times are written out, and none is below 0. */
const EASINGS = new Set(['--hv-ease', '--hv-spring']);
function timesWrittenOut(d) {
  const where = `${d.name}: ${d.value}`;
  const delay = d.prop === 'animation-delay' || d.prop === 'transition-delay';
  for (const m of d.value.matchAll(/var\(\s*(--[\w-]+)/g)) {
    assert.ok(!delay && EASINGS.has(m[1]), `${where}: var(${m[1]}): times are written out, never var()`);
  }
  assert.doesNotMatch(d.value, /(?<![\w.-])-(?:\d*\.)?\d+m?s(?![\w-])/i, `${where}: no delay is negative`);
}

test('K1: every selector starts with .fp or a .fp- class, and a sibling step lands on one too', () => {
  for (const rule of sheet().rules) {
    for (const selector of rule.selectors) {
      assert.match(selector, SCOPED, `"${selector}" does not start with .fp or .fp-…`);
      let depth = 0;
      for (let i = 0; i < selector.length; i += 1) {
        if ('(['.includes(selector[i])) depth += 1;
        else if (')]'.includes(selector[i])) depth -= 1;
        else if (depth === 0 && '+~'.includes(selector[i])) {
          const rest = selector.slice(i + 1).trim();
          assert.match(rest, SCOPED, `"${selector}": after ${selector[i]} it leaves the profile`);
        }
      }
    }
  }
});

test('K2: only @keyframes, @media and @supports; fp- keyframes; nothing loaded, forced, escaped or nested', () => {
  const css = clean(file());
  const s = sheet();
  for (const a of s.atRules) {
    assert.ok(['keyframes', 'media', 'supports'].includes(a.name), `@${a.name} is not allowed`);
  }
  for (const name of s.keyframes) assert.match(name, /^fp-[\w-]+$/, `@keyframes ${name}`);
  const loads = /\b(?:url|src|image|image-set|cross-fade|element|paint)\s*\(/i;
  assert.doesNotMatch(css, loads, 'the profile loads nothing of its own');
  assert.doesNotMatch(css, /!\s*important/i);
  assert.ok(!css.includes('\\'), 'no escape outside a string');
  for (const r of s.rules) assert.ok(!r.body.includes('{'), `${r.selectors.join(', ')}: a rule inside a rule`);
  assert.deepEqual(s.stray, [], 'text that is neither a rule nor an at-rule');
});

test('K3: colours only from the kit: tokens, listed rgb() triples, transparent, currentColor, inherit', () => {
  const tokens = new Set([...clean(readFileSync(TOKENS, 'utf8')).matchAll(/(--hv-[\w-]+)\s*:/g)].map((m) => m[1]));
  for (const d of everyDeclaration(sheet())) {
    const where = `${d.name}: ${d.value}`;
    if (d.name.startsWith('--')) assert.match(d.name, /^--fp-[\w-]+$/, `${where}: its own properties are --fp-`);
    for (const m of d.value.matchAll(/var\(\s*(--[\w-]+)/g)) {
      assert.ok(tokens.has(m[1]) || m[1].startsWith('--fp-'), `${where}: ${m[1]} is not a kit token`);
    }
    assert.ok(!d.value.includes('#'), `${where}: no hex colour`);
    for (const m of d.value.matchAll(/([\w-]+)\(/g)) {
      assert.ok(!COLOUR_FUNCTIONS.has(m[1].toLowerCase()), `${where}: ${m[1]}() is not allowed`);
    }
    assert.doesNotMatch(d.value, /(?:hue-rotate|invert)\s*\(/i, `${where}: a filter that changes the colours`);
    for (const m of d.value.matchAll(/\brgba?\(/gi)) {
      const call = RGB.exec(d.value.slice(m.index));
      assert.ok(call, `${where}: rgb() and rgba() are written with commas and whole numbers`);
      const triple = `${call[1]},${call[2]},${call[3]}`;
      assert.ok(TRIPLES.has(triple), `${where}: ${triple} is not a listed triple`);
    }
    for (const m of plain(d.value).matchAll(/(?<![\w-])([a-z][a-z-]*)(?![\w(-])/gi)) {
      assert.ok(!NAMED.has(m[1].toLowerCase()), `${where}: ${m[1]} is a colour name`);
    }
  }
});

test('K4: only the listed units, and a zero length is written 0', () => {
  for (const d of everyDeclaration(sheet())) {
    for (const m of plain(d.value).matchAll(/(?<![\w.-])(-?(?:\d*\.)?\d+(?:e[+-]?\d+)?)([a-z]+|%)?/gi)) {
      if (!m[2]) continue;
      const unit = m[2].toLowerCase();
      assert.ok(UNITS.has(unit), `${d.name}: ${d.value}: ${m[0]} is not allowed`);
      assert.ok(!(LENGTHS.has(unit) && Number(m[1]) === 0), `${d.name}: ${d.value}: a zero length is written 0`);
    }
  }
});

test('K5: keyframes and transitions move only opacity, transform and filter', () => {
  const s = sheet();
  for (const f of s.frames) {
    for (const d of f.declarations) {
      const ok = MOVES.has(d.prop) || d.prop === 'animation-timing-function';
      assert.ok(ok, `@keyframes ${f.keyframes} ${f.at}: ${d.prop}`);
    }
  }
  for (const d of everyDeclaration(s)) {
    const longhand = ['transition-property', 'transition-duration'].includes(d.prop);
    assert.ok(!longhand, `${d.prop} is written in the transition shorthand`);
    if (d.prop === 'transition-delay') timesWrittenOut(d);
    if (d.prop !== 'transition' || d.value === 'none') continue;
    timesWrittenOut(d);
    for (const item of split(d.value, ',')) {
      const words = flat(item).split(/\s+/)
        .filter((w) => /^[a-z-]+$/i.test(w) && !TIMING.has(w) && !['normal', 'allow-discrete'].includes(w));
      assert.equal(words.length, 1, `transition: ${item} names one property`);
      assert.ok(MOVES.has(words[0]), `transition: ${item}`);
    }
  }
});

test('K5: every animation names a keyframes of the file and lasts as long as it may', () => {
  const s = sheet();
  for (const d of everyDeclaration(s)) {
    if (/^animation-(?:name|duration|iteration-count|timeline|range|range-start|range-end|composition)$/.test(d.prop)) {
      assert.fail(`${d.prop} is written in the animation shorthand`);
    }
    if (d.prop === 'animation-delay') timesWrittenOut(d);
    if (d.prop !== 'animation' || d.value === 'none') continue;
    timesWrittenOut(d);
    for (const item of split(d.value, ',')) {
      const words = flat(item).split(/\s+/);
      const times = words.filter((w) => /^(?:\d*\.)?\d+m?s$/.test(w));
      const counts = words.filter((w) => w === 'infinite' || /^(?:\d*\.)?\d+$/.test(w));
      const names = words.filter((w) => !times.includes(w) && !counts.includes(w) && !ANIMATION_WORDS.has(w));
      assert.equal(names.length, 1, `animation: ${item} names one @keyframes`);
      assert.ok(s.keyframes.has(names[0]), `animation: ${item}: no @keyframes ${names[0]} in the file`);
      assert.ok(times.length > 0, `animation: ${item} has a duration`);
      const ms = times[0].endsWith('ms') ? Number.parseFloat(times[0]) : Number.parseFloat(times[0]) * 1000;
      assert.ok(counts.length === 0 || counts[0] === 'infinite' || Number(counts[0]) === 1, `animation: ${item}`);
      if (counts[0] === 'infinite') assert.ok(ms >= 1200 && ms <= 8000, `animation: ${item}: 1.2 to 8 seconds`);
      else assert.ok(ms >= 120 && ms <= 700, `animation: ${item}: 120 to 700 milliseconds`);
    }
  }
});

test('K6: everything that moves waits for no-preference; with reduced motion, nothing moves', () => {
  const s = sheet();
  for (const r of s.rules) {
    for (const d of r.declarations.filter(moves)) {
      const calm = r.within.some((w) => w.startsWith('@media') && w.includes(CALM));
      assert.ok(calm, `${r.selectors.join(', ')} { ${d.prop}: ${d.value} } is not inside @media ${CALM}`);
    }
  }
  const inside = s.rules.filter((r) => r.within.includes(REDUCED));
  assert.ok(inside.length > 0, 'an @media (prefers-reduced-motion: reduce) block');
  const stops = (selector, prop) => inside.some((r) => r.selectors.includes(selector) && value([r], prop) === 'none');
  for (const selector of ['.fp', '.fp *']) {
    for (const prop of ['animation', 'transition']) assert.ok(stops(selector, prop), `${selector} { ${prop}: none }`);
  }
  for (const r of inside) {
    for (const d of r.declarations.filter(moves)) assert.fail(`the reduced motion block sets ${d.prop}: ${d.value}`);
  }
});

test('K7: the X and Try again are big enough to press and show their focus; only .fp is fixed', () => {
  const s = sheet();
  const px = (v) => /^((?:\d*\.)?\d+)px$/.exec(v ?? '')?.[1];
  const close = top(s, '.fp-close');
  for (const [a, b] of [['width', 'min-width'], ['height', 'min-height']]) {
    const sizes = [value(close, a), value(close, b)].map(px).filter(Boolean);
    assert.ok(sizes.some((n) => Number(n) >= 44), `.fp-close: ${a} or ${b} at least 44px`);
  }
  assert.ok(Number(px(value(top(s, '.fp-retry'), 'min-height'))) >= 44, '.fp-retry: min-height at least 44px');
  const unseen = (o) => o.split(/\s+/).some((w) => ['0', 'none', 'hidden'].includes(w.toLowerCase()));
  for (const selector of ['.fp-close:focus-visible', '.fp-retry:focus-visible']) {
    const outline = value(top(s, selector), 'outline');
    assert.ok(outline && !unseen(outline), `${selector} { outline: ${outline} }`);
  }
  for (const d of everyDeclaration(s).filter((x) => x.prop === 'position')) {
    assert.match(d.value, /^[a-z-]+$/, `position: ${d.value} is written out`);
    if (d.value === 'fixed') assert.ok(d.rule?.selectors.every((x) => x === '.fp'), 'position: fixed only on .fp');
  }
});

test('K8a: a closed dialog stays hidden; an open one shows', () => {
  const s = sheet();
  for (const r of s.rules.filter((x) => x.selectors.includes('.fp'))) {
    assert.equal(value([r], 'display'), undefined, '.fp sets no display: [open] does');
  }
  assert.ok(value(top(s, '.fp[open]'), 'display'), '.fp[open] sets display');
});

test('K8b, K8c: Try again only when the load failed; the card\'s own button is hidden', () => {
  const s = sheet();
  assert.equal(value(top(s, '.fp-failed'), 'display'), 'none', '.fp-failed { display: none }');
  const shown = '.fp-tile[data-state="failed"] .fp-failed';
  const failed = value(s.rules.filter((r) => r.selectors.includes(shown)), 'display');
  assert.ok(failed && failed !== 'none', `.fp-tile[data-state="failed"] .fp-failed { display: ${failed} }`);
  assert.equal(value(top(s, '.fp .ppc-full'), 'visibility'), 'hidden', '.fp .ppc-full { visibility: hidden }');
});

test('K8d, K8e: the passport\'s size, and the widths the layout changes at', () => {
  const s = sheet();
  assert.equal(value(top(s, '.fp-passport'), 'font-size'), 'clamp(14px, min(3.5vh - 8px, 2.5vw - 4px), 22px)');
  const phone = s.rules.filter((r) => r.selectors.includes('.fp-passport')
    && r.within.some((w) => w.startsWith('@media') && w.includes('(max-width:719px)')));
  assert.equal(value(phone, 'font-size'), '16px', '@media (max-width: 719px) { .fp-passport { font-size: 16px } }');
  const allowed = /\((?:max-width:719px|min-width:(?:720|1024|1200)px)\)/g;
  for (const a of s.atRules.filter((x) => x.name === 'media')) {
    const query = a.prelude.replace(/\s+/g, '').toLowerCase().replace(allowed, '');
    assert.ok(!query.includes('width'), `${a.prelude}: a width that is not listed`);
  }
});

test('K8f: the bars fill from the left, in steps set by data-fill', () => {
  const s = sheet();
  for (let n = 0; n <= 20; n += 1) {
    const t = value(top(s, `.fp-bar-fill[data-fill="${n}"]`), 'transform');
    const m = /^scaleX\(\s*((?:\d*\.)?\d+)\s*\)$/.exec(t ?? '');
    assert.ok(m && Number(m[1]) === n / 20, `.fp-bar-fill[data-fill="${n}"] { transform: scaleX(${n / 20}) }: ${t}`);
  }
  const origin = value(s.rules.filter((r) => r.selectors.includes('.fp-bar-fill')), 'transform-origin');
  assert.match(origin ?? '', /^(?:left|0)(?:\s|$)/, `.fp-bar-fill { transform-origin: ${origin} }`);
});

test('D17, the parts a test can read: the dialog sets the browser\'s own look aside; its buttons take its font', () => {
  const s = sheet();
  const dialog = top(s, '.fp');
  const want = { margin: ['0'], padding: ['0'], border: ['0', 'none'], background: ['none', 'transparent'],
    width: ['100%'], height: ['100%'], 'max-width': ['none'], 'max-height': ['none'], color: ['var(--hv-paper)'] };
  for (const [prop, ok] of Object.entries(want)) {
    const v = value(dialog, prop);
    assert.ok(ok.includes(v), `.fp { ${prop}: ${v} } (${ok.join(' or ')})`);
  }
  const font = {};
  for (const d of dialog.flatMap((r) => r.declarations)) {
    if (d.prop === 'font') {
      const m = /(?:^|\s)((?:\d*\.)?\d+px)(?:\/((?:\d*\.)?\d+))?\s+(.+)$/.exec(d.value);
      Object.assign(font, { size: m?.[1], height: m?.[2] ?? 'normal', family: m?.[3] });
    } else if (d.prop === 'font-size') font.size = d.value;
    else if (d.prop === 'line-height') font.height = d.value;
    else if (d.prop === 'font-family') font.family = d.value;
  }
  assert.deepEqual(font, { size: '15px', height: '1.45', family: 'var(--hv-body)' }, '.fp: Space Grotesk, 15px, 1.45');
  for (const button of ['.fp-close', '.fp-retry']) {
    const rules = s.rules.filter((r) => r.within.length === 0
      && (r.selectors.includes(button) || r.selectors.includes('.fp button')));
    const list = rules.flatMap((r) => r.declarations);
    const at = list.findIndex((d) => d.prop === 'font' && d.value === 'inherit');
    assert.ok(at >= 0, `${button} { font: inherit }`);
    const before = list.slice(0, at).filter((d) => d.prop.startsWith('font-') || d.prop === 'line-height');
    assert.deepEqual(before.map((d) => d.prop), [], `${button}: font: inherit comes before its own size`);
  }
});

test('K9: the file is at most 24,000 bytes', () => {
  sheet();
  const bytes = readFileSync(FILE).length;
  assert.ok(bytes <= 24000, `${bytes} bytes`);
});
