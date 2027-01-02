'use strict';
// BYO Spotify credentials: validation, at-rest encryption, pending-auth store.
// Secrets are never logged or returned to the frontend.
const crypto = require('crypto');

const CLIENT_ID_RE = /^[A-Za-z0-9]{16,64}$/;
const CLIENT_SECRET_RE = /^[A-Za-z0-9]{16,128}$/;

function validateByoCredentials(clientId, clientSecret) {
  if (typeof clientId !== 'string' || !CLIENT_ID_RE.test(clientId.trim())) {
    return { ok: false, error: 'Client ID 格式不正確' };
  }
  if (typeof clientSecret !== 'string' || !CLIENT_SECRET_RE.test(clientSecret.trim())) {
    return { ok: false, error: 'Client Secret 格式不正確' };
  }
  return { ok: true, clientId: clientId.trim(), clientSecret: clientSecret.trim() };
}

function encryptionKey() {
  const material = process.env.BYO_ENCRYPTION_KEY || process.env.SPOTIFY_CLIENT_SECRET || '';
  if (material) return crypto.createHash('sha256').update('byo:' + material).digest();
  // No stable key configured: per-process key (BYO sessions need re-login after restart).
  if (!encryptionKey._ephemeral) encryptionKey._ephemeral = crypto.randomBytes(32);
  return encryptionKey._ephemeral;
}

function encryptSecret(plain) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', encryptionKey(), iv);
  const enc = Buffer.concat([cipher.update(String(plain), 'utf8'), cipher.final()]);
  return ['v1', iv.toString('base64url'), cipher.getAuthTag().toString('base64url'),
    enc.toString('base64url')].join('.');
}

function decryptSecret(payload) {
  try {
    const [ver, iv, tag, enc] = String(payload).split('.');
    if (ver !== 'v1') return null;
    const decipher = crypto.createDecipheriv('aes-256-gcm', encryptionKey(),
      Buffer.from(iv, 'base64url'));
    decipher.setAuthTag(Buffer.from(tag, 'base64url'));
    return Buffer.concat([decipher.update(Buffer.from(enc, 'base64url')),
      decipher.final()]).toString('utf8');
  } catch { return null; }
}

// Pending BYO auth attempts: opaque id -> credentials, single use, 10 min TTL.
class PendingAuthStore {
  constructor(ttlMs = 10 * 60 * 1000) { this.map = new Map(); this.ttlMs = ttlMs; }
  create(creds) {
    const id = crypto.randomBytes(18).toString('base64url');
    this.map.set(id, { ...creds, expiresAt: Date.now() + this.ttlMs });
    return id;
  }
  take(id) {
    const entry = this.map.get(id);
    if (!entry) return null;
    this.map.delete(id);
    return entry.expiresAt > Date.now() ? entry : null;
  }
  prune() {
    const now = Date.now();
    for (const [id, e] of this.map) if (e.expiresAt <= now) this.map.delete(id);
  }
}

// Simple per-IP rate limiter for the BYO auth endpoint.
class RateLimiter {
  constructor(limit = 10, windowMs = 10 * 60 * 1000) {
    this.limit = limit; this.windowMs = windowMs; this.hits = new Map();
  }
  allow(key) {
    const now = Date.now();
    const arr = (this.hits.get(key) || []).filter(t => now - t < this.windowMs);
    if (arr.length >= this.limit) { this.hits.set(key, arr); return false; }
    arr.push(now); this.hits.set(key, arr); return true;
  }
}

// Choose credentials for token exchange/refresh: BYO session creds win,
// otherwise fall back to the site defaults (unchanged legacy behaviour).
function resolveCredentials(session, defaults) {
  if (session && session.byoClientId && session.byoClientSecretEnc) {
    const secret = decryptSecret(session.byoClientSecretEnc);
    if (secret) return { clientId: session.byoClientId, clientSecret: secret, byo: true };
  }
  return { clientId: defaults.clientId, clientSecret: defaults.clientSecret, byo: false };
}

module.exports = { validateByoCredentials, encryptSecret, decryptSecret,
  PendingAuthStore, RateLimiter, resolveCredentials };
