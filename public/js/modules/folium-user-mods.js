/* Personal Folium ZIP installer. Module files stay in this browser's IndexedDB. */
(function () {
  'use strict';
  var DB_NAME = 'spotify-folium-user-mods-v1';
  var STORE = 'modules';
  var PREFIX = '/__folium_user__/';
  var MAX_ZIP = 20 * 1024 * 1024;
  var MAX_UNPACKED = 40 * 1024 * 1024;
  var MAX_FILES = 500;

  function openDb() {
    return new Promise(function (resolve, reject) {
      var request = indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = function () {
        if (!request.result.objectStoreNames.contains(STORE)) request.result.createObjectStore(STORE, { keyPath: 'id' });
      };
      request.onsuccess = function () { resolve(request.result); };
      request.onerror = function () { reject(request.error); };
    });
  }
  function transact(mode, action) {
    return openDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(STORE, mode);
        var store = tx.objectStore(STORE);
        var result;
        try { result = action(store); } catch (err) { db.close(); reject(err); return; }
        tx.oncomplete = function () { db.close(); resolve(result && result.result); };
        tx.onerror = tx.onabort = function () { db.close(); reject(tx.error || new Error('本機資料庫寫入失敗')); };
      });
    });
  }
  function list() {
    return openDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(STORE, 'readonly');
        var request = tx.objectStore(STORE).getAll();
        request.onsuccess = function () { resolve(request.result || []); };
        request.onerror = function () { reject(request.error); };
        tx.oncomplete = function () { db.close(); };
      });
    }).catch(function () { return []; });
  }
  function safePath(path) {
    return typeof path === 'string' && path && !path.startsWith('/') &&
      path.split('/').every(function (part) { return part && part !== '.' && part !== '..'; });
  }
  function normalizeArchive(files) {
    var names = Object.keys(files).filter(function (name) { return !name.endsWith('/'); });
    if (!names.length || names.length > MAX_FILES) throw new Error('ZIP 檔案數量不符合限制（最多 500 個）');
    var total = 0;
    names.forEach(function (name) {
      if (!safePath(name)) throw new Error('ZIP 含有不安全的檔案路徑');
      total += files[name].byteLength;
    });
    if (total > MAX_UNPACKED) throw new Error('解壓後檔案超過 40 MB');
    var manifestPath = names.find(function (name) { return name === 'mod.json' || name.endsWith('/mod.json'); });
    if (!manifestPath) throw new Error('找不到 mod.json');
    var root = manifestPath === 'mod.json' ? '' : manifestPath.slice(0, -'mod.json'.length);
    var manifest;
    try { manifest = JSON.parse(new TextDecoder().decode(files[manifestPath])); }
    catch (_) { throw new Error('mod.json 格式錯誤'); }
    if (![1, 2].includes(manifest.folium) || typeof manifest.id !== 'string' ||
        !/^[a-z0-9][a-z0-9-]{0,63}$/.test(manifest.id)) throw new Error('不支援的 Folium 版本或模組 ID');
    if (typeof manifest.client !== 'string') throw new Error('mod.json 必須指定 client 入口');
    var client = manifest.client.replace(/^\.\//, '');
    if (!safePath(client) || !/\.(mjs|js)$/.test(client)) throw new Error('client 入口必須是模組內的 .mjs 或 .js');
    var packed = {};
    names.forEach(function (name) {
      if (name.startsWith(root)) packed[name.slice(root.length)] = files[name];
    });
    if (!packed['mod.json'] || !packed[client]) throw new Error('ZIP 缺少 mod.json 或 client 入口檔');
    manifest.client = client;
    packed['mod.json'] = new TextEncoder().encode(JSON.stringify(manifest));
    return { id: manifest.id, name: String(manifest.name || manifest.id).slice(0, 80),
      description: String(manifest.description || '個人上傳的 Folium 歌詞動畫').slice(0, 500),
      version: String(manifest.version || '0.0.0').slice(0, 40), manifest: manifest, files: packed };
  }
  function register(item) {
    var styleId = (item.source === 'folium-market' ? 'market-' : 'user-') + item.id;
    if (window.FoliumHost.MOD_CATALOG.some(function (entry) { return entry.styleId === styleId; })) return;
    window.FoliumHost.MOD_CATALOG.push({ styleId: styleId, modId: item.id, name: item.name,
      license: String(item.manifest.license || '授權詳見模組資訊').slice(0, 80),
      author: item.manifest.author || (item.source === 'folium-market' ? 'Folium 市場' : '使用者'), version: item.version,
      basePath: PREFIX + encodeURIComponent(item.id) + '/' });
    window.LyricStyles.registerUserModule({ id: styleId, name: item.name,
      description: item.description, source: item.source });
  }
  function renderList(items) {
    var node = document.getElementById('folium-user-mod-list');
    if (!node) return;
    node.textContent = '';
    items.forEach(function (item) {
      var row = document.createElement('div');
      var label = document.createElement('span');
      label.textContent = item.name + ' · ' + item.version + (item.source === 'folium-market' ? ' · Folium 市場' : ' · 僅本機');
      var remove = document.createElement('button');
      remove.type = 'button'; remove.textContent = '移除'; remove.setAttribute('aria-label', '移除 ' + item.name);
      remove.addEventListener('click', function () {
        if (!window.confirm('移除這個只存在本機的動畫？')) return;
        transact('readwrite', function (store) { return store.delete(item.id); }).then(function () { window.location.reload(); });
      });
      row.append(label, remove); node.appendChild(row);
    });
    if (!items.length) node.textContent = '尚未安裝個人動畫';
  }
  function install() {
    var input = document.getElementById('folium-user-mod-file');
    if (!input) return;
    input.addEventListener('change', function () {
      var file = input.files && input.files[0];
      if (!file) return;
      input.disabled = true;
      Promise.resolve().then(function () {
        if (file.size > MAX_ZIP) throw new Error('ZIP 檔案不可超過 20 MB');
        return file.arrayBuffer();
      }).then(function (buffer) {
        var unpacked;
        var count = 0;
        var unpackedSize = 0;
        try {
          unpacked = window.fflate.unzipSync(new Uint8Array(buffer), { filter: function (entry) {
            count++;
            unpackedSize += entry.originalSize || 0;
            return count <= MAX_FILES && (entry.originalSize || 0) <= 10 * 1024 * 1024 && unpackedSize <= MAX_UNPACKED;
          } });
        }
        catch (_) { throw new Error('無法讀取 ZIP 檔'); }
        if (count > MAX_FILES || unpackedSize > MAX_UNPACKED) throw new Error('ZIP 解壓內容超過限制');
        var item = normalizeArchive(unpacked);
        return list().then(function (items) {
          if (items.some(function (old) { return old.id === item.id; })) throw new Error('這個模組已安裝；請先移除舊版本');
          item.source = 'local-upload';
          return transact('readwrite', function (store) { return store.put(item); }).then(function () { return item; });
        });
      }).then(function (item) {
        register(item);
        return list().then(function (items) {
          renderList(items);
          return item;
        });
      }).then(function (item) {
        document.dispatchEvent(new CustomEvent('folium-user-mods-changed'));
        window.alert('已安裝到此瀏覽器：' + item.name);
      }).catch(function (err) { window.alert(err.message || '安裝失敗'); })
        .finally(function () { input.disabled = false; input.value = ''; });
    });
  }

  function registerMarketEntries(entries) {
    if (!Array.isArray(entries)) return;
    var changed = false;
    entries.forEach(function (entry) {
      if (!entry || !/^[a-z0-9][a-z0-9-]{0,63}$/.test(entry.id || '') || !entry.client) return;
      if (window.FoliumHost.MOD_CATALOG.some(function (item) { return item.modId === entry.id || item.styleId === 'market-' + entry.id; })) return;
      var styleId = 'market-' + entry.id;
      window.FoliumHost.MOD_CATALOG.push({ styleId: styleId, modId: entry.id, name: entry.name || entry.id,
        author: entry.author || 'Folium 市場', version: entry.version || '',
        license: entry.license || '授權詳見模組資訊', basePath: 'folium-mods/' + entry.id + '/' });
      window.LyricStyles.registerUserModule({ id: styleId, name: entry.name || entry.id,
        description: entry.description || 'Folium 市場同步的歌詞動畫' });
      changed = true;
    });
    if (changed) document.dispatchEvent(new CustomEvent('folium-user-mods-changed'));
  }
  function loadMarketCatalog() {
    fetch(new URL('folium-mods/market-catalog.json', document.baseURI).href, { cache: 'no-store' })
      .then(function (response) { if (!response.ok) throw new Error('market catalog unavailable'); return response.json(); })
      .then(function (catalog) { registerMarketEntries(catalog.modules); })
      .catch(function () { /* 既有版本沒有同步目錄時，保留已打包模組照常使用。 */ });
  }
  window.FoliumUserMods = { list: list };
  list().then(function (items) {
    items.forEach(register);
    renderList(items);
    if (items.length) document.dispatchEvent(new CustomEvent('folium-user-mods-changed'));
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install, { once: true });
  else install();
  loadMarketCatalog();
})();
