import { readFileSync } from 'node:fs';
import { makeStage } from '../../public/fake-dom.mjs';

const root = new URL('../../../site/', import.meta.url);
const html = readFileSync(new URL('profile/sample.html', root), 'utf8');
const rules = [];
for (const [, href] of html.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)) {
  const css = readFileSync(new URL(href, root), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const stack = [];
  for (const [, body, brace] of css.matchAll(/([^{}]*)([{}])/g)) {
    if (brace === '{') { stack.push(body.trim()); continue; }
    const head = stack.pop(), context = stack.join(' ');
    if (/keyframes|max-width\s*:\s*719px/i.test(context)) continue;
    const declarations = [...body.matchAll(/(?:^|;)\s*(animation(?:-[\w-]+)?)\s*:\s*([^;{}]+)/g)];
    if (!declarations.length) continue;
    for (const selector of head.split(',').map(s => s.trim())) rules.push({ selector, context, declarations });
  }
}

// A real sample dialog and its own linked styles, evaluated at 1440px. The live variant uses the same content.
export function profile(name, modal, reduced = false) {
  const { document } = makeStage();
  const frame = document.body.appendChild(document.createElement('section'));
  if (!modal) { document.body.setAttribute('class', 'sample'); frame.setAttribute('class', 'sample-frame'); }
  const markup = [...html.matchAll(/<dialog\b[^>]*>[\s\S]*?<\/dialog>/g)]
    .map(m => m[0]).find(s => s.startsWith('<dialog class="fp" open aria-label="Full profile of @' + name + '">'));
  if (!markup) throw Error('missing sample for ' + name);
  frame.innerHTML = markup;
  const dialog = frame.querySelector('dialog');
  if (modal) dialog.setAttribute('data-motion', 'grow');

  function matches(element, part) {
    if (part.includes(':not(:modal)') && modal) return false;
    part = part.replaceAll(':not(:modal)', '');
    if (part.includes(':modal') && (!modal || element !== dialog)) return false;
    part = part.replaceAll(':modal', '');
    for (const [, excluded] of part.matchAll(/:not\(([^()]+)\)/g)) {
      if (matches(element, excluded)) return false;
    }
    part = part.replace(/:not\([^()]+\)/g, '');
    if (part === '*' || !part) return true;
    return !/[:*+~>]/.test(part) && element.closest(part) === element;
  }

  function animation(element, pseudo = '') {
    if (!element) throw Error('missing target in ' + name);
    const result = new Map();
    for (const { selector, context, declarations } of rules) {
      if (reduced && context.includes('no-preference') || !reduced && /reduced-motion\s*:\s*reduce\b/.test(context)) {
        continue;
      }
      if ((/::(?:before|after)$/.exec(selector)?.[0] ?? '') !== pseudo) continue;
      const target = pseudo ? selector.slice(0, -pseudo.length) : selector;
      const parts = target.split(/\s+/);
      if (!matches(element, parts.pop())) continue;
      let ancestor = element.parentElement;
      if (!parts.reverse().every(part => {
        while (ancestor && !matches(ancestor, part)) ancestor = ancestor.parentElement;
        if (!ancestor) return false;
        ancestor = ancestor.parentElement;
        return true;
      })) continue;
      const weight = (target.replaceAll(':not(', '(').match(/[.\[:]/g) ?? []).length;
      for (const [, key, raw] of declarations) {
        const longhands = ['animation-name', 'animation-play-state', 'animation-duration', 'animation-iteration-count'];
        if (key !== 'animation' && !longhands.includes(key)) continue;
        const properties = key === 'animation' ? longhands : [key];
        for (const prop of properties) {
          if (weight < (result.get(prop)?.weight ?? -1)) continue;
          let value = raw.trim();
          if (key === 'animation') {
            if (prop === 'animation-name') value = raw.match(/\b(?:fp|ppc)-[\w-]+/)?.[0] ?? 'none';
            if (prop === 'animation-play-state') value = /\bpaused\b/.test(raw) ? 'paused' : 'running';
            if (prop === 'animation-duration') value = raw.match(/(?:^|\s)(\d*\.?\d+m?s)\b/)?.[1] ?? '0s';
            if (prop === 'animation-iteration-count') value = /(?:^|\s)0(?:\s|$)/.test(raw) ? '0' : '1';
          }
          result.set(prop, { weight, value });
        }
      }
    }
    if (result.get('animation-play-state')?.value === 'paused'
      || parseFloat(result.get('animation-duration')?.value) === 0
      || Number(result.get('animation-iteration-count')?.value) === 0) return 'none';
    return result.get('animation-name')?.value ?? 'none';
  }
  return { dialog, animation };
}
