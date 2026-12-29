'use strict';

const crypto = require('crypto');
const fs = require('fs/promises');
const path = require('path');
const { unzipSync } = require('fflate');

const ROOT = path.resolve(__dirname, '..');
const MODS_ROOT = path.join(ROOT, 'public', 'folium-mods');
const CATALOG_PATH = path.join(MODS_ROOT, 'market-catalog.json');
const MARKET_ORIGIN = 'https://folium-compound.cielaniska.top';
const CATALOG_URL = `${MARKET_ORIGIN}/catalog.json`;
const MAX_ZIP_SIZE = 32 * 1024 * 1024;
const MAX_UNPACKED_SIZE = 64 * 1024 * 1024;
const MAX_FILES = 300;

function safeId(value) {
  return typeof value === 'string' && /^[a-z0-9][a-z0-9-]{0,63}$/.test(value);
}

function safeRelativePath(value) {
  return typeof value === 'string' && value.length > 0 && !value.startsWith('/') &&
    value.split('/').every((part) => part && part !== '.' && part !== '..' && !part.includes('\\'));
}

async function get(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(60_000) });
  if (!response.ok) throw new Error(`${response.status} ${response.statusText}: ${url}`);
  return response;
}

function parseZip(bytes, expected) {
  if (bytes.length > MAX_ZIP_SIZE) throw new Error(`${expected.id}: ZIP exceeds ${MAX_ZIP_SIZE} bytes`);
  const digest = crypto.createHash('sha256').update(bytes).digest('hex');
  const expectedDigest = String(expected.download.sha256 || '').replace(/^sha256:/i, '').toLowerCase();
  if (!/^[a-f0-9]{64}$/.test(expectedDigest) || digest !== expectedDigest) {
    throw new Error(`${expected.id}: downloaded ZIP SHA-256 mismatch`);
  }

  let fileCount = 0;
  let unpackedSize = 0;
  const archive = unzipSync(new Uint8Array(bytes), {
    filter(file) {
      fileCount += 1;
      unpackedSize += file.originalSize || 0;
      return fileCount <= MAX_FILES && (file.originalSize || 0) <= MAX_UNPACKED_SIZE && unpackedSize <= MAX_UNPACKED_SIZE;
    }
  });
  if (fileCount > MAX_FILES || unpackedSize > MAX_UNPACKED_SIZE) {
    throw new Error(`${expected.id}: archive exceeds file or expanded size limits`);
  }

  const names = Object.keys(archive);
  const manifestPath = names.find((name) => name === 'mod.json' || name.endsWith('/mod.json'));
  if (!manifestPath) throw new Error(`${expected.id}: ZIP has no mod.json`);
  const moduleRoot = manifestPath === 'mod.json' ? '' : manifestPath.slice(0, -'mod.json'.length);
  let manifest;
  try {
    manifest = JSON.parse(Buffer.from(archive[manifestPath]).toString('utf8'));
  } catch {
    throw new Error(`${expected.id}: invalid mod.json`);
  }
  if (manifest.id !== expected.id || String(manifest.version) !== String(expected.version)) {
    throw new Error(`${expected.id}: ZIP mod id/version does not match market catalog`);
  }
  if (!manifest.client || !safeRelativePath(String(manifest.client).replace(/^\.\//, ''))) {
    throw new Error(`${expected.id}: missing or unsafe client entry`);
  }

  const files = new Map();
  for (const name of names) {
    if (!name.startsWith(moduleRoot)) continue;
    const relative = name.slice(moduleRoot.length);
    if (!safeRelativePath(relative)) throw new Error(`${expected.id}: unsafe path in ZIP: ${name}`);
    files.set(relative, Buffer.from(archive[name]));
  }
  const clientPath = String(manifest.client).replace(/^\.\//, '');
  if (!files.has('mod.json') || !files.has(clientPath)) throw new Error(`${expected.id}: required module files are missing`);
  return { manifest, files };
}

async function readLocalManifest(id) {
  try {
    const manifest = JSON.parse(await fs.readFile(path.join(MODS_ROOT, id, 'mod.json'), 'utf8'));
    return manifest.id === id ? manifest : null;
  } catch {
    return null;
  }
}

async function readLocalFiles(id, manifest) {
  const files = new Map();
  const moduleDir = path.join(MODS_ROOT, id);
  const client = String(manifest.client || '').replace(/^\.\//, '');
  if (safeRelativePath(client)) {
    try { files.set(client, await fs.readFile(path.join(moduleDir, ...client.split('/')))); } catch { /* missing entry */ }
  }
  async function visit(directory, prefix) {
    let entries;
    try { entries = await fs.readdir(directory, { withFileTypes: true }); } catch { return; }
    for (const item of entries) {
      const rel = prefix ? `${prefix}/${item.name}` : item.name;
      if (item.isDirectory()) await visit(path.join(directory, item.name), rel);
      else if (item.isFile() && (
        /(^|\/)(license(?:[-_. ].*)?|copying(?:[-_. ].*)?)$/i.test(rel) ||
        /\.(?:mjs|js)$/i.test(rel)
      )) {
        files.set(rel, await fs.readFile(path.join(directory, item.name)));
      }
    }
  }
  await visit(moduleDir, '');
  return files;
}

function detectRedistributableLicense(entry, manifest, files) {
  const texts = Array.from(files.entries())
    .filter(([name]) => /(^|\/)(license(?:[-_. ].*)?|copying(?:[-_. ].*)?)$/i.test(name))
    .map(([, bytes]) => bytes.toString('utf8'));
  const allLicenseText = texts.join('\n');
  if (/folia-only license|only in folia|no other reuploads|仅限 folia 使用|禁止将代码用于其他项目/i.test(allLicenseText)) {
    return { ok: false, license: '', reason: 'license restricts reuse to Folia' };
  }

  const declared = String(manifest.license || entry.license || '').trim();
  const candidates = [declared, ...texts];
  for (const candidate of candidates) {
    if (/^(MIT|Apache-2\.0|BSD-2-Clause|BSD-3-Clause|ISC|AGPL-3\.0(?:-only|-or-later)?|GPL-3\.0(?:-only|-or-later)?)$/i.test(candidate)) {
      return { ok: true, license: candidate };
    }
    if (/MIT License|Permission is hereby granted, free of charge/i.test(candidate)) return { ok: true, license: 'MIT' };
    if (/GNU AFFERO GENERAL PUBLIC LICENSE[\s\S]{0,120}Version 3/i.test(candidate)) return { ok: true, license: 'AGPL-3.0' };
    if (/GNU GENERAL PUBLIC LICENSE[\s\S]{0,120}Version 3/i.test(candidate)) return { ok: true, license: 'GPL-3.0' };
    if (/Apache License[\s\S]{0,120}Version 2\.0/i.test(candidate)) return { ok: true, license: 'Apache-2.0' };
    if (/Redistribution and use in source and binary forms, with or without modification/i.test(candidate)) return { ok: true, license: 'BSD' };
  }
  return { ok: false, license: '', reason: 'no compatible redistribution license found' };
}

function isVisualizer(files, manifest) {
  const clientPath = String(manifest.client || '').replace(/^\.\//, '');
  if (!safeRelativePath(clientPath) || !files.has(clientPath)) return false;
  const source = Array.from(files.entries())
    .filter(([name]) => /\.(?:mjs|js)$/i.test(name))
    .map(([, bytes]) => bytes.toString('utf8')).join('\n');
  return /visualizers\s*(?:\.\s*register|\[\s*['"]register['"]\s*\])/i.test(source) ||
    /registries\s*(?:\.\s*|\[\s*['"])visualizers['"]?\s*\]?/i.test(source) && /\bregister\s*\(/i.test(source);
}

async function installModule(entry, parsed) {
  const { manifest, files } = parsed;

  const target = path.resolve(MODS_ROOT, entry.id);
  if (!target.startsWith(`${MODS_ROOT}${path.sep}`)) throw new Error(`${entry.id}: invalid output path`);
  const stage = path.join(MODS_ROOT, `.sync-${entry.id}`);
  const backup = path.join(MODS_ROOT, `.sync-old-${entry.id}`);
  await fs.rm(stage, { recursive: true, force: true });
  await fs.rm(backup, { recursive: true, force: true });
  await fs.mkdir(stage, { recursive: true });
  for (const [relative, content] of files) {
    const output = path.resolve(stage, ...relative.split('/'));
    if (!output.startsWith(`${stage}${path.sep}`)) throw new Error(`${entry.id}: invalid extracted path`);
    await fs.mkdir(path.dirname(output), { recursive: true });
    await fs.writeFile(output, content);
  }
  try {
    await fs.rename(target, backup);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  try {
    await fs.rename(stage, target);
    await fs.rm(backup, { recursive: true, force: true });
  } catch (error) {
    await fs.rm(target, { recursive: true, force: true });
    try { await fs.rename(backup, target); } catch { /* first install has no prior directory */ }
    throw error;
  }
  return manifest;
}

async function main() {
  await fs.mkdir(MODS_ROOT, { recursive: true });
  const response = await get(CATALOG_URL);
  const catalog = await response.json();
  if (catalog.format !== 'folium-market-catalog' || !Array.isArray(catalog.mods)) {
    throw new Error('Folium market catalog has an unsupported format');
  }

  const modules = catalog.mods.filter((entry) =>
    entry.category === 'visualizer' &&
    entry.channel === 'release' &&
    ['official', 'community'].includes(entry.origin) &&
    entry.hasClient === true &&
    safeId(entry.id) &&
    typeof entry.version === 'string' &&
    entry.download && entry.download.url && entry.download.sha256
  ).sort((a, b) => a.id.localeCompare(b.id));

  let installed = 0;
  let unchanged = 0;
  let skipped = 0;
  const publicModules = [];
  for (const entry of modules) {
    const local = await readLocalManifest(entry.id);
    let manifest = local && String(local.version) === entry.version ? local : null;
    let files = manifest ? await readLocalFiles(entry.id, manifest) : null;
    let downloaded = null;
    if (!manifest || !files.has(String(manifest.client || '').replace(/^\.\//, ''))) {
      const downloadUrl = new URL(entry.download.url, MARKET_ORIGIN);
      if (downloadUrl.origin !== MARKET_ORIGIN || !/^\/downloads\/[a-z0-9._-]+\.zip$/i.test(downloadUrl.pathname)) {
        throw new Error(`${entry.id}: unsafe market download URL`);
      }
      if (Number(entry.download.size) > MAX_ZIP_SIZE) throw new Error(`${entry.id}: market ZIP exceeds size limit`);
      const downloadResponse = await get(downloadUrl.href);
      const bytes = Buffer.from(await downloadResponse.arrayBuffer());
      if (Number(entry.download.size) && bytes.length !== Number(entry.download.size)) {
        throw new Error(`${entry.id}: ZIP size does not match market catalog`);
      }
      downloaded = parseZip(bytes, entry);
      manifest = downloaded.manifest;
      files = downloaded.files;
    }
    if (!isVisualizer(files, manifest)) {
      skipped += 1;
      console.log(`Skip ${entry.id}: module does not register a visualizer.`);
      continue;
    }
    const license = detectRedistributableLicense(entry, manifest, files);
    if (!license.ok) {
      skipped += 1;
      console.log(`Skip ${entry.id}: ${license.reason}.`);
      continue;
    }
    const needsInstall = !local || String(local.version) !== entry.version ||
      !await fs.access(path.join(MODS_ROOT, entry.id, String(manifest.client).replace(/^\.\//, ''))).then(() => true, () => false);
    if (needsInstall) {
      await installModule(entry, downloaded || { manifest, files });
      installed += 1;
    } else {
      unchanged += 1;
    }
    publicModules.push({
      id: entry.id,
      name: entry.name || local?.name || entry.id,
      version: entry.version,
      author: entry.author || local?.author || '',
      description: entry.description || local?.description || '',
      license: license.license,
      client: String(entry.client || local?.client || 'client.mjs'),
      channel: entry.channel,
      origin: entry.origin,
      keyId: entry.keyId || '',
      sha256: entry.download.sha256,
      source: entry.source || '',
      sourceCommit: entry.sourceCommit || '',
      updatedAt: entry.updatedAt || entry.addedAt || ''
    });
  }

  const output = `${JSON.stringify({ format: 'spotify-v3-folium-market', modules: publicModules }, null, 2)}\n`;
  const old = await fs.readFile(CATALOG_PATH, 'utf8').catch(() => '');
  if (old !== output) await fs.writeFile(CATALOG_PATH, output, 'utf8');
  console.log(`Folium sync complete: ${installed} downloaded/updated, ${unchanged} unchanged, ${skipped} non-visualizer or license-ineligible items skipped, ${publicModules.length} release visualizers indexed.`);
}

main().catch((error) => {
  console.error(error.stack || error);
  process.exitCode = 1;
});
