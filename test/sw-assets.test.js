'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const publicDir = path.join(__dirname, '..', 'public');
const swSource = fs.readFileSync(path.join(publicDir, 'sw.js'), 'utf8');

function staticAssets() {
  const match = swSource.match(/const STATIC_ASSETS = \[([\s\S]*?)\];/);
  assert.ok(match, 'sw.js 應有 STATIC_ASSETS 清單');
  return [...match[1].matchAll(/'(\/[^']*)'/g)].map(m => m[1]);
}

test('SW STATIC_ASSETS 每個路徑在 public/ 都實際存在（404 會拖垮快取）', () => {
  const assets = staticAssets();
  assert.ok(assets.length > 10, '清單不應為空');
  for (const asset of assets) {
    const file = asset === '/' ? path.join(publicDir, 'index.html') : path.join(publicDir, asset);
    assert.ok(fs.existsSync(file), `STATIC_ASSETS 含不存在的檔案: ${asset}`);
  }
  assert.ok(!assets.includes('/js/script.js'), '不存在的 /js/script.js 不應在清單內');
  assert.ok(assets.includes('/script.js'), '應快取真正的 /script.js');
  assert.ok(assets.includes('/js/modules/lyric-styles.js'), '應快取歌詞樣式模組');
});

test('SW 安裝逐檔容錯，不用全有全無的 cache.addAll', () => {
  assert.ok(!/cache\.addAll\s*\(/.test(swSource), '不應使用 cache.addAll（單檔 404 整批失敗）');
  assert.ok(swSource.includes('Promise.allSettled'), '應逐檔快取並容忍單檔失敗');
});
