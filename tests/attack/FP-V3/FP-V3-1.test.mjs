import assert from 'node:assert/strict';
import test from 'node:test';
import { members } from '../../../site/data/members.js';
import { mountProfile } from '../../../site/profile/mount.js';
import { makeStage } from '../../public/fake-dom.mjs';

for (const reduced of [false, true]) {
  test('N9: close during the ask hook returns to the page, reduced motion ' + reduced, () => {
    const env = makeStage();
    const { document, stage } = env;
    stage.reduced = reduced;
    document.body.style.setProperty('overflow', 'auto');
    const opener = document.body.appendChild(document.createElement('button'));
    opener.focus();
    const options = {
      member: name => members.find(record => record.name === name),
      now: () => 0,
      load: () => new Promise(() => {}),
    };
    const next = mountProfile(options, env);
    let caught = null, returned = false;
    const first = mountProfile({ ...options, ask() {
      try {
        first.close();
        returned = true;
      } catch (error) {
        caught = error.name;
        throw error; // Preserve how the page hook normally unwinds.
      }
      return null;
    } }, env);
    try {
      assert.doesNotThrow(() => first.open({ name: 'ada', trigger: opener }));
      stage.advance(reduced ? 0 : 300);
      assert.equal(document.body.querySelector('dialog.fp'), null);
      assert.equal(stage.timerCount(), 0);
      assert.equal(stage.listenerCount(), 0);
      assert.equal(document.body.style.getPropertyValue('overflow'), 'auto');
      assert.equal(document.activeElement, opener);
      assert.equal(next.open({ name: 'mira' }), true, 'a replacement can open once the close has finished');
      assert.deepEqual({ caught, returned }, { caught: null, returned: true },
        'close() must return to its caller even if the dialog has not yet been appended');
    } finally {
      first.destroy();
      next.destroy();
    }
  });
}
