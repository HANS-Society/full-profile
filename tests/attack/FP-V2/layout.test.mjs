import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { CLOSE_MS, GROW_MS } from '../../../site/profile/flip.js';

const profile = name => readFileSync(new URL('../../../site/profile/' + name, import.meta.url), 'utf8');
const css = profile('profile.css').replace(/\/\*[\s\S]*?\*\//g, '');
const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selectors, body]) => ({
  selectors: selectors.split(',').map(selector => selector.trim()),
  declarations: Object.fromEntries([...body.matchAll(/([\w-]+)\s*:\s*([^;{}]+)(?:;|$)/g)]
    .map(([, name, value]) => [name, value.trim()])),
}));

function style(selector) {
  return Object.assign({}, ...rules.filter(rule => rule.selectors.includes(selector)).map(rule => rule.declarations));
}

test('K8b/D13: the retry button in the failed sample receives pointer presses through its overlay', () => {
  const sample = profile('sample.html');
  for (const state of ['loading', 'failed']) {
    const dialog = [...sample.matchAll(/<dialog\b[^>]*>[\s\S]*?<\/dialog>/g)]
      .map(match => match[0]).find(markup => markup.includes('data-state="' + state + '"'));
    assert.ok(dialog);
    assert.match(dialog, /<div class="fp-failed"><button class="fp-retry" type="button">Try again<\/button>/);
  }
  const overlay = style('.fp-tile[data-state="failed"] .fp-failed');
  assert.equal(style('.fp-failed').display, 'none');
  assert.ok(overlay.display && overlay.display !== 'none');
  assert.notEqual(style('.fp-retry')['pointer-events'] ?? overlay['pointer-events'] ?? 'auto', 'none');
});

test('M1/M3/M10: passport and sheet motion durations stay aligned with the geometry module clock', () => {
  for (const [motion, duration] of [['grow', GROW_MS], ['rise', GROW_MS], ['shrink', CLOSE_MS], ['fall', CLOSE_MS]]) {
    for (const part of ['passport', 'stage']) {
      const selector = '.fp[data-motion="' + motion + '"] .fp-' + part;
      const words = style(selector).animation?.split(/\s+/) ?? [];
      const token = words.find(word => /^\d*\.?\d+m?s$/.test(word));
      assert.ok(token, selector);
      assert.equal(parseFloat(token) * (token.endsWith('ms') ? 1 : 1000), duration, selector);
    }
  }
});
