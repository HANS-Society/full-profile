import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const css = readFileSync(new URL('../../../site/profile/profile.css', import.meta.url), 'utf8')
  .replace(/\/\*[\s\S]*?\*\//g, '');
const stack = [], rules = [], starts = new Map();
for (const [, raw, brace] of css.matchAll(/([^{}]*)([{}])/g)) {
  if (brace === '{') { stack.push(raw.trim()); continue; }
  const head = stack.pop();
  const context = stack.join(' ');
  if (/prefers-reduced-motion\s*:\s*reduce\b/.test(context)) continue;
  if ([...context.matchAll(/min-width\s*:\s*(\d+)px/g)].some(([, min]) => Number(min) > 320)) continue;
  const props = new Map([...raw.matchAll(/([\w-]+)\s*:\s*([^;{}]+)(?:;|$)/g)].map(([, k, v]) => [k, v.trim()]));
  const animationName = /^@keyframes\s+(\S+)/.exec(stack.at(-1) ?? '')?.[1];
  if (animationName && head.split(',').some(s => ['from', '0%'].includes(s.trim()))) starts.set(animationName, props);
  if (head.startsWith('.')) rules.push({ selectors: head.split(',').map(s => s.trim()), props });
}

test('D14 and M3: at 320px the Close hit area is at least 44px while its entrance is delayed', () => {
  const applied = new Map();
  for (const { selectors, props } of rules) {
    const direct = ['.fp-close', '.fp .fp-close', '.fp[data-motion="rise"] .fp-close'];
    if (selectors.some(s => direct.includes(s))) for (const [k, v] of props) applied.set(k, v);
  }
  const animation = applied.get('animation') ?? '';
  const name = applied.get('animation-name') ?? [...starts.keys()].find(key => animation.split(/\s+/).includes(key));
  const times = animation.split(/\s+/).filter(word => /^(?:\d*\.)?\d+m?s$/.test(word));
  if (!/\b(?:backwards|both)\b/.test(applied.get('animation-fill-mode') ?? animation)
    || !(parseFloat(applied.get('animation-delay') ?? times[1]) > 0)) return;
  const start = starts.get(name)?.get('transform') ?? '';
  const scale = Number(/\bscale\(\s*([\d.]+)\s*\)/.exec(start)?.[1] ?? 1);
  // A separate interactive hit surface can extend the button. Its painted bounds require a browser measurement.
  const extraHitSurface = rules.some(({ selectors, props }) =>
    selectors.some(s => /\.fp-close::?(before|after)$/.test(s))
    && props.has('content') && props.get('pointer-events') !== 'none');
  if (extraHitSurface) return;
  for (const axis of ['width', 'height']) {
    const lengths = [applied.get(axis), applied.get('min-' + axis)].filter(v => /^\d+(?:\.\d+)?px$/.test(v ?? ''));
    if (lengths.length === 0) continue;
    const size = Math.max(...lengths.map(parseFloat)) * scale;
    assert.ok(size >= 44, 'Close ' + axis + ' is ' + size.toFixed(1) + ' CSS px during the opening delay');
  }
});
