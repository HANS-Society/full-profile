import assert from 'node:assert/strict';
import test from 'node:test';
import { members } from '../../../site/data/members.js';
import { profileOf } from '../../../site/data/profiles.js';
import { mountProfile } from '../../../site/profile/mount.js';
import { makeStage } from '../../public/fake-dom.mjs';

// SPEC.md N2: "mount.js uses only what this list names." For an element the list names getAttribute, setAttribute,
// removeAttribute, hasAttribute, style, innerHTML, textContent, children, parentElement, appendChild, remove(),
// contains, closest, querySelector, querySelectorAll, getBoundingClientRect, focus, addEventListener and
// removeEventListener, and for a dialog also showModal, close and open. The stand-in page here watches every read
// mount.js makes on the elements it finds in `document.body.children`: the page's own elements.
const N2 = new Set(['getAttribute', 'setAttribute', 'removeAttribute', 'hasAttribute', 'style', 'innerHTML',
  'textContent', 'children', 'parentElement', 'appendChild', 'remove', 'contains', 'closest', 'querySelector',
  'querySelectorAll', 'getBoundingClientRect', 'focus', 'addEventListener', 'removeEventListener', 'showModal', 'close',
  'open']);
const NOW = Date.parse('2026-12-06T12:00:00.000Z');

/** A proxy that passes every read on to `target` (methods bound to it), and calls `seen` with each string key. */
function watched(target, seen, get = (t, key) => Reflect.get(t, key, t)) {
  return new Proxy(target, {
    get(t, key) {
      if (typeof key === 'string') seen(key);
      const value = get(t, key);
      return typeof value === 'function' ? value.bind(t) : value;
    },
  });
}

test('N2: opening reads nothing the list does not name from the page\'s own elements', () => {
  const env = makeStage();
  const page = env.document.createElement('main');
  env.document.body.appendChild(page);
  const other = env.document.createElement('dialog');
  other.setAttribute('class', 'fp');
  env.document.body.appendChild(other);
  const unnamed = new Set();
  const note = (key) => { if (!N2.has(key)) unnamed.add(key); };
  const body = watched(env.document.body, () => {}, (t, key) => (key === 'children'
    ? t.children.map((child) => watched(child, note))
    : Reflect.get(t, key, t)));
  // The stand-in's document.body is read-only and cannot be reconfigured, so a proxy of env.document may not answer
  // `body` with another object (JavaScript throws a TypeError). The document mount.js gets is a proxy of an empty
  // object instead: `body` is the watched body, every other read is env.document's own.
  const rest = watched(env.document, () => {});
  const document = new Proxy({}, { get: (t, key) => (key === 'body' ? body : rest[key]) });
  const handle = mountProfile({
    member: (name) => members.find((m) => m.name === name) ?? null,
    load: (name) => Promise.resolve(profileOf(name, NOW)),
    now: () => NOW,
  }, { document, window: env.window });
  assert.equal(handle.open({ name: 'ada' }), true);
  handle.destroy();
  assert.deepEqual([...unnamed], [], `mount.js reads ${[...unnamed].join(' and ')} from the page's elements`);
});
