const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');

test('LICENSE is the full AGPL-3.0 text', () => {
  const license = read('LICENSE');
  assert.match(license, /GNU AFFERO GENERAL PUBLIC LICENSE/);
  assert.match(license, /Version 3, 19 November 2007/);
  assert.match(license, /13\. Remote Network Interaction/);
  assert.ok(license.length > 30000, 'license text should be complete');
});

test('NOTICE attributes Folia and lists ported files section', () => {
  const notice = read('NOTICE');
  assert.match(notice, /chthollyphile\/folia-major/);
  assert.match(notice, /AGPL/);
  assert.match(notice, /Ported files:/);
});

test('package.json declares AGPL-3.0-only', () => {
  const pkg = JSON.parse(read('package.json'));
  assert.strictEqual(pkg.license, 'AGPL-3.0-only');
});

test('README and page link to source code (AGPL section 13)', () => {
  assert.match(read('README.md'), /AGPL-3\.0/);
  assert.match(read('public/index.html'), /https:\/\/github\.com\/CnYeSheng\/Spotify-V3/);
});
