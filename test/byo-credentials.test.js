'use strict';
const test = require('node:test');
const assert = require('node:assert');
const byo = require('../utils/byoCredentials');

test('validate accepts spotify-shaped credentials', () => {
  const v = byo.validateByoCredentials('a'.repeat(32), 'B1'.repeat(16));
  assert.equal(v.ok, true);
});
test('validate rejects bad format / injection', () => {
  assert.equal(byo.validateByoCredentials('x', 'y'.repeat(32)).ok, false);
  assert.equal(byo.validateByoCredentials('a'.repeat(32) + '&scope=x', 'y'.repeat(32)).ok, false);
  assert.equal(byo.validateByoCredentials(null, undefined).ok, false);
});
test('secret encrypt/decrypt roundtrip, ciphertext hides plain', () => {
  const enc = byo.encryptSecret('supersecretvalue123456');
  assert.ok(!enc.includes('supersecret'));
  assert.equal(byo.decryptSecret(enc), 'supersecretvalue123456');
  assert.equal(byo.decryptSecret(enc + 'x'), null);
});
test('pending auth is single-use and expires', () => {
  const store = new byo.PendingAuthStore(1000);
  const id = store.create({ clientId: 'a'.repeat(32), clientSecret: 'b'.repeat(32) });
  assert.equal(store.take(id).clientId, 'a'.repeat(32));
  assert.equal(store.take(id), null);
  const old = new byo.PendingAuthStore(-1);
  assert.equal(old.take(old.create({ clientId: 'x', clientSecret: 'y' })), null);
});
test('rate limiter blocks after limit', () => {
  const rl = new byo.RateLimiter(2, 60000);
  assert.equal(rl.allow('1.2.3.4'), true);
  assert.equal(rl.allow('1.2.3.4'), true);
  assert.equal(rl.allow('1.2.3.4'), false);
  assert.equal(rl.allow('5.6.7.8'), true);
});
test('resolveCredentials: BYO wins, default fallback unchanged', () => {
  const defaults = { clientId: 'site-id', clientSecret: 'site-secret' };
  assert.deepEqual(byo.resolveCredentials(null, defaults),
    { clientId: 'site-id', clientSecret: 'site-secret', byo: false });
  const session = { byoClientId: 'user-id',
    byoClientSecretEnc: byo.encryptSecret('user-secret-1234567890') };
  const r = byo.resolveCredentials(session, defaults);
  assert.equal(r.clientId, 'user-id');
  assert.equal(r.clientSecret, 'user-secret-1234567890');
  assert.equal(r.byo, true);
  const broken = { byoClientId: 'user-id', byoClientSecretEnc: 'v1.bad.bad.bad' };
  assert.equal(byo.resolveCredentials(broken, defaults).byo, false);
});
