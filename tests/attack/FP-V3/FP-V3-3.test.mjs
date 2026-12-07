import assert from 'node:assert/strict';
import test from 'node:test';
import { members } from '../../../site/data/members.js';
import { mountProfile } from '../../../site/profile/mount.js';
import { makeStage } from '../../public/fake-dom.mjs';

function restoredFocus({ moveFocus = false, explicit = false } = {}) {
  const env = makeStage();
  const { document, stage } = env;
  stage.reduced = true;
  const [opener, picker, trigger] = ['opener', 'picker', 'trigger'].map(id => {
    const button = document.body.appendChild(document.createElement('button'));
    button.setAttribute('id', id);
    return button;
  });
  opener.focus();
  const profile = mountProfile({
    member(name) {
      if (moveFocus) picker.focus();
      return members.find(record => record.name === name);
    },
    load: () => new Promise(() => {}),
    now: () => 0,
  }, env);
  try {
    const request = explicit ? { name: 'ada', trigger } : { name: 'ada' };
    assert.equal(document.activeElement, opener);
    assert.equal(profile.open(request), true);
    assert.equal(document.activeElement, document.body.querySelector('.fp-close'));
    profile.close();
    stage.advance(0);
    assert.equal(document.body.querySelector('dialog.fp'), null);
    return document.activeElement?.getAttribute('id');
  } finally {
    profile.destroy();
  }
}

test('N9: the fallback is focus at open entry, even when the member lookup moves focus', () => {
  assert.equal(restoredFocus(), 'opener', 'ordinary lookup');
  assert.equal(restoredFocus({ moveFocus: true, explicit: true }), 'trigger', 'explicit trigger takes precedence');
  assert.equal(restoredFocus({ moveFocus: true }), 'opener', 'a lookup must not replace the original return target');
});
