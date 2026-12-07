import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const root = new URL('../../../site/', import.meta.url);
const sample = readFileSync(new URL('profile/sample.html', root), 'utf8');

// Follow the first bar in Kenji's published sample through its actual ancestor elements.
function sampleBar() {
  const path = [];
  for (const [, close, tag, text] of sample.matchAll(/<(\/?)([a-z][\w-]*)\b([^>]*)>/gi)) {
    if (close) {
      while (path.length && path.pop().tag !== tag) {}
      continue;
    }
    if (/^(?:img|link|meta|input|br|hr|base)$/i.test(tag)) continue;
    const attrs = Object.fromEntries([...text.matchAll(/([\w-]+)(?:="([^"]*)")?/g)].map(([, k, v]) => [k, v ?? '']));
    path.push({ tag, attrs });
    if (tag === 'span' && attrs.class === 'fp-skel-bar' && path.some(x => x.attrs['data-state'] === 'loading')
      && path.some(x => x.attrs['aria-label'] === 'Full profile of @kenji_m')) return path;
  }
  assert.fail('the published loading sample has no skeleton bar');
}

// The sample is an open, nonmodal dialog without data-motion. Match simple ancestor and attribute guards too.
function matchesPart(part, node) {
  if (/:not\(([^()]+)\)/g.test(part)) {
    for (const [, excluded] of part.matchAll(/:not\(([^()]+)\)/g)) if (matchesPart(excluded, node)) return false;
    part = part.replace(/:not\([^()]+\)/g, '');
  }
  if (part.includes(':modal')) return false;
  for (const [, key, value] of part.matchAll(/\[([\w-]+)(?:=["']?([\w-]+)["']?)?\]/g)) {
    if (!(key in node.attrs) || (value !== undefined && node.attrs[key] !== value)) return false;
  }
  const classes = (node.attrs.class ?? '').split(/\s+/);
  if ([...part.matchAll(/\.([\w-]+)/g)].some(([, cls]) => !classes.includes(cls))) return false;
  const tag = /^([a-z][\w-]*)/i.exec(part)?.[1];
  return !tag || tag === node.tag;
}

function matchesTarget(selector, path) {
  if (!/::?after$/.test(selector)) return false;
  const parts = selector.replace(/::?after$/, '').trim().split(/\s+/);
  let i = path.length - 1;
  if (!matchesPart(parts.pop(), path[i--])) return false;
  for (const part of parts.reverse()) {
    while (i >= 0 && !matchesPart(part, path[i])) i--;
    if (i-- < 0) return false;
  }
  return true;
}

test('W12: normal motion does not start the sample loading bar’s own infinite sweep', () => {
  const path = sampleBar();
  const winner = new Map();
  for (const [, href] of sample.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)) {
    const css = readFileSync(new URL(href, root), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    const stack = [];
    for (const [, body, brace] of css.matchAll(/([^{}]*)([{}])/g)) {
      if (brace === '{') { stack.push(body.trim()); continue; }
      const selectorList = stack.pop();
      if (stack.some(s => /keyframes|prefers-reduced-motion\s*:\s*reduce\b|max-width\s*:\s*719px/.test(s))) continue;
      for (const selector of selectorList.split(',').map(s => s.trim())) {
        if (!matchesTarget(selector, path)) continue;
        const compound = selector.replace(/::?after$/, '').replace(/:(?:not|is)\(/g, '(');
        const weight = (compound.match(/\.|\[|:/g) ?? []).length;
        for (const [, property, value] of body.matchAll(/([\w-]+)\s*:\s*([^;{}]+)(?:;|$)/g)) {
          if (weight >= (winner.get(property)?.weight ?? -1)) winner.set(property, { weight, value: value.trim() });
        }
      }
    }
  }
  const get = key => winner.get(key)?.value;
  if (get('animation-name') === 'none' || get('animation-play-state') === 'paused') return;
  if (get('animation-iteration-count') === '0' || /^(?:0|0s|0ms)$/.test(get('animation-duration') ?? '')) return;
  if (get('visibility') === 'hidden') return;
  if (['none', 'normal'].includes(get('content')) || get('display') === 'none' || get('opacity') === '0') return;
  assert.doesNotMatch(get('animation') ?? '', /\binfinite\b/, 'the stationary sample starts ' + get('animation'));
});
