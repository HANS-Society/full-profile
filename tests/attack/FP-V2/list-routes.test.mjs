import assert from 'node:assert/strict';
import test from 'node:test';
import { board, chat, members } from '../../../site/data/members.js';
import { profileOf } from '../../../site/data/profiles.js';
import { mountPassports } from '../../../site/passport/mount.js';
import { mountProfile } from '../../../site/profile/mount.js';
import { makeStage } from '../../public/fake-dom.mjs';

const now = Date.UTC(2026, 11, 6, 12);
const byName = new Map(members.map(member => [member.name, member]));

for (const mode of ['card', 'tap']) {
  test('V1: open and dismiss every entry in both fixture lists via ' + mode, async t => {
    const view = mode === 'card' ? { width: 1440, height: 900 } : { width: 320, height: 720 };
    const { document, window, stage } = makeStage({ view });
    stage.reduced = mode === 'tap';
    const root = document.body.appendChild(document.createElement('main'));
    const env = { document, window };
    const member = name => byName.get(name) ?? null;
    const loaded = [];
    const profile = mountProfile({
      member, now: () => now, load: async name => {
        loaded.push(name);
        return profileOf(name, now);
      },
    }, env);
    let trigger;
    const cards = mountPassports({ root, member, open: request => profile.open({ ...request, trigger }) }, env);
    t.after(() => { cards.destroy(); profile.destroy(); });
    for (const rows of [board, chat]) {
      const list = root.appendChild(document.createElement('ul'));
      for (const { name } of rows) {
        trigger = list.appendChild(document.createElement(mode === 'card' ? 'img' : 'button'));
        trigger.setAttribute('data-passport', name);
        stage.box(trigger, { left: 32, top: 160, width: 40, height: 40 });
        const before = loaded.length;
        if (mode === 'tap') {
          stage.tap(trigger);
        } else {
          stage.pointTo(trigger);
          stage.advance(150);
          const popup = document.body.querySelector('.ppc-pop');
          if (member(name)) {
            assert.ok(popup && !popup.hidden, name);
            const button = popup.querySelector('.ppc-full');
            stage.pointTo(button);
            stage.click(button);
          } else {
            assert.ok(!popup || popup.hidden, name);
          }
        }
        const dialog = document.body.querySelector('dialog.fp');
        if (!member(name)) {
          assert.equal(dialog, null, name);
          assert.equal(loaded.length, before);
        } else {
          await new Promise(resolve => setImmediate(resolve));
          assert.equal(loaded.length, before + 1, name);
          assert.equal(loaded.at(-1), name);
          assert.equal(dialog.getAttribute('aria-label'), 'Full profile of @' + name);
          assert.equal(dialog.querySelector('.fp-tile').getAttribute('data-state'), 'ready');
          assert.equal(dialog.querySelector('.fp-count').textContent, member(name).badges.length + ' of 12');
          stage.advance(1000);
          if (mode === 'tap') stage.tap(dialog.querySelector('.fp-backdrop'));
          else stage.escape();
          stage.advance(300);
          assert.equal(document.body.querySelector('dialog.fp'), null);
          assert.equal(document.body.style.getPropertyValue('overflow'), '');
        }
        stage.pointTo(null);
        stage.focus(null);
        stage.advance(600);
      }
    }
  });
}
