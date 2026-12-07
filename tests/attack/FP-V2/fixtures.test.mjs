import assert from 'node:assert/strict';
import test from 'node:test';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';

const root = new URL('../../../', import.meta.url);

function filesUnder(path) {
  return readdirSync(new URL(path + '/', root), { withFileTypes: true }).flatMap(entry => {
    const name = path + '/' + entry.name;
    return entry.isDirectory() ? filesUnder(name) : [name];
  });
}

test('V2: every protected page, dataset, passport, public test and reference matches the competition seed', () => {
  const paths = [
    'site/index.html', 'site/demo.js', 'site/kit/page.css', 'site/kit/tokens.css', 'site/hansians.js',
    'site/data/members.js', 'site/data/profiles.js', 'site/profile/sample.html',
    ...['facts', 'reference', 'site/art', 'site/passport', 'tests/public'].flatMap(filesUnder),
  ];
  const hash = createHash('sha256');
  for (const path of paths.sort()) {
    hash.update(path).update('\0').update(readFileSync(new URL(path, root))).update('\0');
  }
  // Sorted B1 paths and original file bytes in the first competition commit, 3a9b0c1.
  assert.equal(paths.length, 53);
  assert.equal(hash.digest('hex'), '4671fdc400a9418fef05214b280ba3ebb1f67939e7b2ec4c1ce7e3fa15116061');
});
