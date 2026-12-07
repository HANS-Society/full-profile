import assert from 'node:assert/strict';
import test from 'node:test';
import { members } from '../../../site/data/members.js';
import { profileOf } from '../../../site/data/profiles.js';
import { mountProfile } from '../../../site/profile/mount.js';
import { makeStage } from '../../public/fake-dom.mjs';

const now = Date.UTC(2026, 11, 6, 12);
const settle = () => new Promise(resolve => setImmediate(resolve));

for (const reduced of [false, true]) {
  test('N6–N9: Zed’s previous retry cannot update a new visit from his other list entry, reduced=' + reduced,
    async t => {
      const { document, window, stage } = makeStage({ view: { width: reduced ? 320 : 1440, height: 800 } });
      stage.reduced = reduced;
      const body = document.body;
      body.style.setProperty('overflow', 'auto');
      const board = body.appendChild(document.createElement('button'));
      const chat = body.appendChild(document.createElement('button'));
      const loads = [];
      const controller = mountProfile({
        member: name => members.find(entry => entry.name === name),
        now: () => now,
        load: name => new Promise((resolve, reject) => loads.push({ name, resolve, reject })),
      }, { document, window });
      t.after(() => controller.destroy());

      assert.ok(controller.open({ name: 'zed', trigger: board }));
      loads[0].reject(new Error('temporarily unavailable'));
      await settle();
      const original = body.querySelector('dialog.fp');
      const retry = original.querySelector('.fp-retry');
      assert.equal(document.activeElement, retry);
      stage.click(retry);
      assert.equal(original.querySelector('.fp-tile').getAttribute('aria-busy'), 'true');
      assert.equal(document.activeElement, original.querySelector('.fp-close'));
      controller.close();
      stage.advance(300);
      assert.equal(document.activeElement, board);

      assert.ok(controller.open({ name: 'zed', trigger: chat }));
      const next = body.querySelector('dialog.fp');
      assert.notEqual(original, next);
      const tile = next.querySelector('.fp-tile');
      if (reduced) {
        loads[1].reject(new Error('first visit expired'));
        await settle();
        assert.equal(tile.getAttribute('data-state'), 'loading');
        assert.equal(tile.getAttribute('aria-busy'), 'true');
      }
      loads[2].resolve(profileOf('zed', now));
      await settle();
      const wall = next.querySelector('[data-slot="wall"]');
      if (!reduced) {
        loads[1].resolve(profileOf('zed', now));
        await settle();
        assert.equal(next.querySelector('[data-slot="wall"]'), wall, 'the retired answer must not repaint');
      }
      assert.equal(tile.getAttribute('data-state'), 'ready');
      assert.equal(next.querySelector('.fp-count').textContent, '4 of 12');
      assert.deepEqual(loads.map(load => load.name), ['zed', 'zed', 'zed']);
      stage.escape();
      stage.advance(300);
      assert.equal(document.activeElement, chat);
      assert.equal(body.style.getPropertyValue('overflow'), 'auto');
      assert.equal(body.querySelector('dialog.fp'), null);
      assert.equal(stage.timerCount() + stage.frameCount(), 0);
    });
}
