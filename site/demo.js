// The fixture page (SPEC.md B4): two lists a member would see, the passport card on both, and the full profile once
// profile/mount.js is built. No task changes this file.
import { HANSIAN_ART } from './hansians.js';
import { board, chat, members } from './data/members.js';
import { profileOf } from './data/profiles.js';
import { mountPassports } from './passport/mount.js';
import { mountProfile } from './profile/mount.js';

const BASE = 'https://app.joinhans.io';
const byName = new Map(members.map((m) => [m.name, m]));
const main = document.getElementById('demo');
const status = document.getElementById('status');

function picture(name) {
  const known = byName.get(name);
  const img = document.createElement('img');
  img.className = 'demo-pic';
  img.src = known && known.image ? BASE + known.image : HANSIAN_ART.anon.image;
  img.alt = '';
  img.width = 36;
  img.height = 36;
  img.setAttribute('data-passport', name);
  return img;
}

function handle(name) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'demo-name';
  button.textContent = `@${name}`;
  button.setAttribute('data-passport', name);
  return button;
}

function text(tag, className, words) {
  const el = document.createElement(tag);
  el.className = className;
  el.textContent = words;
  return el;
}

for (const row of board) {
  const li = document.createElement('li');
  li.className = 'demo-row';
  li.append(text('span', 'demo-rank', String(row.rank)), picture(row.name), handle(row.name),
    text('span', 'demo-total', row.total));
  document.getElementById('board').append(li);
}

for (const line of chat) {
  const li = document.createElement('li');
  li.className = 'demo-msg';
  const body = document.createElement('div');
  body.append(handle(line.name), text('p', 'demo-line', line.text));
  li.append(picture(line.name), body);
  document.getElementById('chat').append(li);
}

// The page's own button, in the card and under the passport. A stand-in here: it does nothing.
function askButton() {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'demo-ask';
  button.textContent = 'Ask Hana to introduce us';
  return button;
}

// The server, stood in for: a profile comes after half a second, @a_very_long_name_020's after 2.4 seconds, and
// @zed's first answer is a failure.
const asked = new Map();
function load(name) {
  const times = (asked.get(name) ?? 0) + 1;
  asked.set(name, times);
  return new Promise((resolve, reject) => {
    window.setTimeout(() => {
      if (name === 'zed' && times === 1) reject(new Error('stand-in failure'));
      else resolve(profileOf(name, Date.now()));
    }, name === 'a_very_long_name_020' ? 2400 : 500);
  });
}

// The member the pointer, the keyboard or a finger last reached: the profile grows from the card, or from this.
let trigger = null;
for (const type of ['pointerover', 'pointerdown', 'focusin', 'keydown']) {
  main.addEventListener(type, (event) => {
    const found = event.target instanceof Element ? event.target.closest('[data-passport]') : null;
    if (found && byName.has(found.getAttribute('data-passport'))) trigger = found;
  }, true);
}

let profile = null;
try {
  profile = mountProfile({
    member: (name) => byName.get(name) ?? null,
    load,
    ask: () => askButton(),
    now: () => Date.now(),
    base: BASE,
  });
} catch (error) {
  if (!String(error && error.message).startsWith('not built yet')) throw error;
  const link = document.createElement('a');
  link.href = 'profile/sample.html';
  link.textContent = 'profile/sample.html';
  status.append('The full profile is not built yet. Until it is, ', link, ' shows it by hand.');
}

mountPassports({
  root: main,
  member: (name) => byName.get(name) ?? null,
  ask: () => askButton(),
  open: ({ name, card }) => { if (profile) profile.open({ name, card, trigger }); },
  base: BASE,
});
