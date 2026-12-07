import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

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

test('D1, D17, D18: the backdrop, and the dialog\'s own backdrop transparent', () => {
  assert.equal(get('.fp-backdrop', 'background'),
    'radial-gradient(1000px 700px at 30% 20%, rgba(31, 79, 184, .22), transparent 70%), rgba(2, 5, 13, .62)');
  assert.equal(get('.fp-backdrop', 'backdrop-filter'), 'blur(14px) saturate(1.15)');
  assert.equal(get('.fp::backdrop', 'background'), 'transparent');
});

test('D2: the stage centred, its size, two columns 32 pixels apart, the side above the tile', () => {
  assert.equal(get('.fp-stage', 'width'), 'min(100% - 64px, 1160px)');
  assert.equal(get('.fp-stage', 'height'), 'min(100% - 128px, 760px)');
  assert.equal(get('.fp-stage', 'column-gap'), '32px');
  assert.equal(get('.fp-stage', 'margin'), 'auto');
  assert.ok(Number(get('.fp-side', 'z-index')) > Number(get('.fp-tile', 'z-index')));
});

test('D3: the page\'s button 16 pixels under the card, a grid of 44 pixels at 17 pixels', () => {
  assert.equal(get('.fp-ask', 'display'), 'grid');
  assert.equal(get('.fp-ask', 'min-height'), '44px');
  assert.equal(get('.fp-ask', 'font-size'), '17px');
  assert.equal(get('.fp-ask', 'margin-top'), '16px');
});

test('D4, D18: the tile\'s glass, corners, padding and scroll', () => {
  assert.equal(get('.fp-tile', 'background'),
    'var(--hv-glass-hi), linear-gradient(155deg, rgba(12, 26, 61, .94), rgba(7, 16, 39, .96))');
  assert.equal(get('.fp-tile', 'box-shadow'),
    'inset 0 0 0 1px var(--hv-line-2), inset 0 1px 0 rgba(235, 244, 255, .35), '
    + '0 40px 90px -40px rgba(0, 0, 0, .8), 0 0 60px -24px rgba(98, 160, 255, .3)');
  assert.equal(get('.fp-tile', 'border-radius'), '28px');
  assert.equal(get('.fp-tile', 'padding'), '28px 32px 32px');
  assert.equal(get('.fp-tile', 'overscroll-behavior'), 'contain');
  assert.equal(get('.fp-tile', 'scrollbar-width'), 'thin');
  assert.match(get('.fp-tile', 'scrollbar-color'), /^var\(--hv-line-2\)/);
});

test('D5: sections 24 pixels apart with a hairline, headings at 11 pixels, 14 above what they head', () => {
  assert.equal(get('.fp-sec + .fp-sec', 'border-top'), '1px solid var(--hv-line)');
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
  assert.equal(get(quiet, 'border'), '1px dashed var(--hv-line-2)');
  assert.equal(get(quiet, 'background'), 'none');
  assert.equal(get(quiet, 'box-shadow'), 'none');
  assert.match(get('.fp-medal-ring strong', 'font'), /^700 24px\/[\d.]+ var\(--hv-display\)$/);
  assert.equal(get('.fp-medal[data-size="m"] .fp-medal-ring strong', 'font-size'), '17px');
  assert.equal(get('.fp-medal[data-size="s"] .fp-medal-ring strong', 'font-size'), '12px');
});

test('D7: the chips, their columns at each width, the flame', () => {
  assert.equal(get('.fp-stat', 'border-radius'), '18px');
  assert.equal(get('.fp-stat', 'padding'), '14px 14px 12px');
  assert.equal(get('.fp-stats', 'grid-template-columns'), 'repeat(2, minmax(0, 1fr))');
  assert.equal(get('.fp-stat:nth-child(5)', 'grid-column'), '1 / -1');
  const wide = (w) => (within) => within.length === 1 && within[0] === `@media(min-width:${w}px)`;
  assert.equal(get('.fp-stats', 'grid-template-columns', wide(1024)), 'repeat(6, minmax(0, 1fr))');
  assert.equal(get('.fp-stats', 'grid-template-columns', wide(1200)), 'repeat(5, minmax(0, 1fr))');
  assert.equal(get('.fp-flame', 'top'), '12px');
  assert.equal(get('.fp-flame', 'right'), '12px');
  assert.equal(get('.fp-flame', 'width'), '20px');
  assert.equal(get('.fp-flame', 'color'), 'var(--hv-faint)');
  assert.equal(get('.fp-stat[data-lit="true"] .fp-flame', 'color'), 'var(--hv-ice)');
  assert.equal(get('.fp-stat[data-lit="true"] .fp-flame', 'filter'), 'drop-shadow(0 0 6px rgba(98, 160, 255, .85))');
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
  assert.equal(get('.fp-wall', 'grid-template-columns'), 'repeat(2, minmax(0, 1fr))');
  assert.equal(get('.fp-wall', 'grid-template-columns', wide(1024)), 'repeat(3, minmax(0, 1fr))');
  assert.equal(get('.fp-wall', 'grid-template-columns', wide(1200)), 'repeat(4, minmax(0, 1fr))');
  assert.equal(get('.fp-badge', 'padding'), '16px 12px 14px');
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
  assert.equal(get('.fp-close', 'box-shadow'), 'inset 0 0 0 1px var(--hv-line-2), 0 8px 20px -8px rgba(0, 0, 0, .7)');
  assert.equal(get('.fp-close:focus-visible', 'outline'), '2px solid var(--hv-sky)');
  assert.equal(get('.fp-close:focus-visible', 'outline-offset'), '2px');
  assert.equal(get('.fp-retry:focus-visible', 'outline'), '2px solid var(--hv-sky)');
  assert.equal(get('.fp-retry:focus-visible', 'outline-offset'), '3px');
  assert.equal(get('.fp-retry', 'background'),
    'linear-gradient(180deg, rgba(98, 160, 255, .34), rgba(31, 79, 184, .55))');
  assert.equal(get('.fp-tile[data-state="failed"] .fp-sec', 'opacity'), '.4');
});

test('D14: the phone sheet, 64 pixels under the top, its glass and padding', () => {
  assert.equal(get('.fp-stage', 'top', phone), '64px');
  assert.equal(get('.fp-stage', 'border-radius', phone), '24px 24px 0 0');
  assert.equal(get('.fp-stage', 'padding', phone), '24px 16px 32px');
  assert.equal(get('.fp-stage', 'overscroll-behavior', phone), 'contain');
  assert.equal(get('.fp-stage', 'box-shadow', phone), 'inset 0 0 0 1px var(--hv-line-2), '
    + 'inset 0 1px 0 rgba(235, 244, 255, .35), 0 -20px 60px -30px rgba(98, 160, 255, .35)');
  assert.equal(get('.fp-tile', 'margin-top', phone), '28px');
  assert.equal(get('.fp-tile', 'box-shadow', phone), 'none');
});

test('M1, M2: the opening\'s times, delays and easings', () => {
  const grow = motion(get('.fp[data-motion="grow"] .fp-passport', 'animation', calm));
  assert.deepEqual([grow.ms, grow.delay, grow.rest[0]], [420, 0, 'var(--hv-ease)']);
  assert.equal(framesOf(get('.fp[data-motion="grow"] .fp-passport', 'animation', calm)).from.transform,
    'translate(var(--fp-x), var(--fp-y)) scale(var(--fp-s))');
  const rise = get('.fp[data-motion="rise"] .fp-passport', 'animation', calm);
  assert.deepEqual([motion(rise).ms, motion(rise).delay], [420, 0]);
  assert.deepEqual(framesOf(rise).from, { opacity: '0', transform: 'translateY(24px) scale(.96)' });
  for (const kind of ['grow', 'rise']) {
    const at = (part) => motion(get(`.fp[data-motion="${kind}"] ${part}`, 'animation', calm));
    assert.deepEqual([at('.fp-backdrop').ms, at('.fp-backdrop').delay], [240, 0]);
    assert.deepEqual([at('.fp-tile').ms, at('.fp-tile').delay], [380, 140]);
    assert.deepEqual([at('.fp-ask').ms, at('.fp-ask').delay], [300, 280]);
    assert.deepEqual([at('.fp-close').ms, at('.fp-close').delay, at('.fp-close').rest[0]], [320, 200,
      'var(--hv-spring)']);
    for (const part of ['.fp-backdrop', '.fp-tile', '.fp-ask', '.fp-close']) {
      assert.ok(at(part).ms + at(part).delay <= 620, `${kind} ${part} ends by 620`);
    }
  }
  const tile = framesOf(get('.fp[data-motion="grow"] .fp-tile', 'animation', calm)).from;
  assert.deepEqual(tile, { opacity: '0', transform: 'translateX(-64px) scale(.96)' });
  const x = framesOf(get('.fp[data-motion="grow"] .fp-close', 'animation', calm)).from;
  assert.deepEqual(x, { opacity: '0', transform: 'rotate(-90deg) scale(.6)' });
});

test('M3, M10: the phone\'s sheet, and the closing\'s times', () => {
  for (const kind of ['grow', 'rise']) {
    const up = motion(get(`.fp[data-motion="${kind}"] .fp-stage`, 'animation', calmPhone));
    assert.deepEqual([up.ms, up.delay], [420, 0]);
  }
  for (const kind of ['shrink', 'fall']) {
    const down = motion(get(`.fp[data-motion="${kind}"] .fp-stage`, 'animation', calmPhone));
    assert.deepEqual([down.ms, down.delay], [300, 0]);
    for (const part of ['.fp-backdrop', '.fp-close', '.fp-ask']) {
      const out = get(`.fp[data-motion="${kind}"] ${part}`, 'animation', calm);
      assert.deepEqual([motion(out).ms, framesOf(out).to.opacity], [300, '0'], `${kind} ${part}`);
    }
    assert.equal(motion(get(`.fp[data-motion="${kind}"] .fp-tile`, 'animation', calm)).ms, 220);
    assert.equal(motion(get(`.fp[data-motion="${kind}"] .fp-passport`, 'animation', calm)).ms, 300);
  }
  const shrink = get('.fp[data-motion="shrink"] .fp-passport', 'animation', calm);
  assert.equal(framesOf(shrink).to.transform, 'translate(var(--fp-x), var(--fp-y)) scale(var(--fp-s))');
  assert.deepEqual(framesOf(get('.fp[data-motion="fall"] .fp-passport', 'animation', calm)).to,
    { opacity: '0', transform: 'translateY(24px) scale(.96)' });
});

test('M4, M5: the answer: sections 60 apart, medals 80 apart, the earned badges 70 apart from 240', () => {
  const ready = '.fp-tile[data-state="ready"]';
  const sec = motion(get(`${ready} .fp-sec`, 'animation', calm));
  assert.deepEqual([sec.ms, sec.delay], [360, 0]);
  for (let n = 2; n <= 5; n += 1) {
    assert.equal(get(`${ready} .fp-sec:nth-child(${n})`, 'animation-delay', calm), `${(n - 1) * 60}ms`);
  }
  const medal = motion(get(`${ready} .fp-medal`, 'animation', calm));
  assert.deepEqual([medal.ms, medal.delay, medal.rest[0]], [420, 0, 'var(--hv-spring)']);
  for (let n = 2; n <= 3; n += 1) {
    assert.equal(get(`${ready} .fp-medal:nth-child(${n})`, 'animation-delay', calm), `${(n - 1) * 80}ms`);
  }
  const fill = motion(get(`${ready} .fp-bar-fill`, 'animation', calm));
  assert.deepEqual([fill.ms, fill.delay], [600, 300]);
  const earned = `${ready} .fp-badge[data-earned="true"]`;
  const pop = get(earned, 'animation', calm);
  assert.deepEqual([motion(pop).ms, motion(pop).delay], [420, 240]);
  assert.deepEqual(framesOf(pop).from, { opacity: '0', transform: 'rotate(-8deg) scale(.4)' });
  for (let n = 2; n <= 12; n += 1) {
    assert.equal(get(`${earned}:nth-child(${n})`, 'animation-delay', calm), `${240 + (n - 1) * 70}ms`);
  }
});

test('M6 to M9: the hover moves, the band, the flame and the sweep', () => {
  assert.equal(get('.fp-badge[data-earned="true"]:hover .fp-badge-pic', 'transform', calm),
    'translateY(-3px) rotate(-6deg) scale(1.06)');
  assert.equal(get('.fp-medal:not(.fp-skel):hover .fp-medal-ring', 'transform', calm), 'translateY(-3px) scale(1.04)');
  assert.equal(get('.fp-close:hover svg', 'transform', calm), 'rotate(90deg)');
  assert.equal(get('.fp-retry:hover', 'transform', calm), 'translateY(-2px)');
  assert.equal(get('.fp-retry:hover', 'filter', calm), 'brightness(1.15)');
  const band = get('.fp-tile[data-state="ready"] .fp-medal[data-top3="true"] .fp-medal-ring::before',
    'animation', calm);
  assert.equal(motion(band).ms, 6000);
  assert.ok(motion(band).delay >= 1000);
  assert.deepEqual([framesOf(band)['0%'].transform, framesOf(band)['25%'].transform],
    ['translateX(-120%)', 'translateX(120%)']);
  const flame = get('.fp-stat[data-lit="true"] .fp-flame', 'animation', calm);
  assert.deepEqual([motion(flame).ms, motion(flame).rest], [1600, ['ease-in-out', 'infinite']]);
  const sweep = get('.fp-tile[data-state="loading"] .fp-skel-bar::after', 'animation', calm);
  assert.deepEqual([motion(sweep).ms, motion(sweep).rest], [1600, ['linear', 'infinite']]);
});

test('M12: no hover move and no transform change outside the calm @media', () => {
  for (const r of sheet.rules) {
    if (r.selectors.some((s) => s.includes(':hover') || s.includes(':focus')) && r.decls.has('transform')) {
      assert.ok(r.within.some((w) => w.includes(CALM)), `${r.selectors.join(', ')} moves under reduced motion`);
    }
  }
});
