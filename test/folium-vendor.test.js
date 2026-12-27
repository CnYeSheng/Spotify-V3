'use strict';
/** Folium 模組本體 vendor（波2）：MOD_CATALOG 每種樣式都有
 * public/folium-mods/<modId>/ 本體（mod.json 可解析、id 相符、
 * client 入口存在、LICENSE 存在），NOTICE 逐模組登記來源，
 * SW 不 precache 模組檔（按需載入）。不執行模組程式碼。 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const H = require('../public/js/modules/folium-host.js');
const LyricStyles = require('../public/js/modules/lyric-styles.js');
const ROOT = path.join(__dirname, '..');
const notice = fs.readFileSync(path.join(ROOT, 'NOTICE'), 'utf8');

test('vendor：catalog 樣式皆在註冊表、modId 目錄與 manifest 完整', () => {
  const seenMods = new Set();
  for (const entry of H.MOD_CATALOG) {
    assert.ok(LyricStyles.getStyle(entry.styleId), entry.styleId + ' 在樣式註冊表');
    assert.equal(H.modForStyle(entry.styleId).modId, entry.modId);
    if (seenMods.has(entry.modId)) continue;
    seenMods.add(entry.modId);
    const dir = path.join(ROOT, 'public/folium-mods', entry.modId);
    const manifest = JSON.parse(fs.readFileSync(path.join(dir, 'mod.json'), 'utf8'));
    assert.equal(manifest.id, entry.modId, entry.modId + ' manifest id');
    assert.ok(manifest.folium === 1 || manifest.folium === 2, entry.modId + ' folium 版本');
    assert.ok(fs.existsSync(path.join(dir, manifest.client)), entry.modId + ' client 入口');
    const files = fs.readdirSync(dir);
    if (entry.modId === 'visualizer-motionlab') {
      // 上游無 LICENSE 檔，README 明載 MIT（見 NOTICE/docs）
      assert.ok(files.includes('README.md'), 'motionlab README 授權聲明');
    } else {
      assert.ok(files.some((f) => f.toUpperCase().includes('LICENSE')),
        entry.modId + ' LICENSE 存在');
    }
    assert.ok(notice.includes(entry.modId), entry.modId + ' NOTICE 登記');
    if (entry.sourceCommit) {
      assert.ok(notice.includes(entry.sourceCommit), entry.modId + ' NOTICE commit');
    }
  }
});

test('vendor：限制或未支援項目不在 catalog（流動字幕/多巴胺/空白/阿虞）', () => {
  for (const id of ['flowing-captions', 'flowing-captions-simple',
    'flowing-captions-full', 'dopamine', 'blank-stage', 'ayu']) {
    assert.equal(H.modForStyle(id), null, id + ' 維持既有渲染');
  }
  assert.equal(H.modForStyle('mega-screen').modId, 'cinerama');
  assert.equal(H.modForStyle('jump-jump').modId, 'visualizer-jump');
  assert.equal(H.modForStyle('stellar-stub').modId, 'stellar-stub');
});
