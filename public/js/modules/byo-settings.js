// BYO Spotify Client ID 設定介面（網頁版與 Tauri App 共用）。
// 憑證存 localStorage；登入時經 byo-login.html 以 POST 送後端，不進 URL。
(function () {
  'use strict';
  var ID_KEY = 'spotifyByoClientId', SECRET_KEY = 'spotifyByoClientSecret';
  function get(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function set(k, v) { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch (e) {} }

  var btn = document.createElement('button');
  btn.textContent = '🔑 自帶 Client ID';
  btn.title = '使用自己的 Spotify Developer App 登入';
  btn.style.cssText = 'position:fixed;left:12px;bottom:36px;z-index:9998;background:#1db954;color:#000;border:0;border-radius:999px;padding:6px 14px;font-size:13px;cursor:pointer;opacity:.9';
  btn.onclick = open;
  document.addEventListener('DOMContentLoaded', function () { document.body.appendChild(btn); });

  function open() {
    var old = document.getElementById('byo-modal'); if (old) old.remove();
    var wrap = document.createElement('div');
    wrap.id = 'byo-modal';
    wrap.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.7);display:flex;align-items:center;justify-content:center;padding:16px';
    wrap.innerHTML =
      '<div style="background:#181818;color:#fff;max-width:560px;width:100%;max-height:90vh;overflow:auto;border-radius:12px;padding:20px;font-size:14px;line-height:1.7">' +
      '<h3 style="margin:0 0 8px">使用自己的 Spotify App 登入（BYO Client ID）</h3>' +
      '<p>公開版受 Spotify 限制，站方 App 只能加 5 位使用者。填入你自己的 Spotify Developer App 憑證，就能用你自己的額度登入。</p>' +
      '<ol style="padding-left:20px">' +
      '<li>到 <a href="https://developer.spotify.com/dashboard" target="_blank" rel="noopener" style="color:#1db954">developer.spotify.com/dashboard</a> 登入（需 Spotify Premium），點 Create app。</li>' +
      '<li>Redirect URI 填入：<br><code id="byo-redirect" style="word-break:break-all">載入中…</code> <button id="byo-copy" type="button">複製</button></li>' +
      '<li>勾選 Web API，儲存後到 Settings 複製 Client ID 與 Client Secret。</li>' +
      '<li>到 User Management 把你自己的 Spotify 帳號 email 加進白名單。</li>' +
      '<li>把 ID/Secret 填在下面儲存，再重新登入。</li></ol>' +
      '<label>Client ID<br><input id="byo-id" style="width:100%;padding:8px;border-radius:6px;border:1px solid #444;background:#121212;color:#fff" autocomplete="off"></label><br>' +
      '<label>Client Secret<br><input id="byo-secret" type="password" style="width:100%;padding:8px;border-radius:6px;border:1px solid #444;background:#121212;color:#fff" autocomplete="off"></label>' +
      '<p id="byo-status" style="color:#1db954"></p>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
      '<button id="byo-save" type="button">儲存並重新登入</button>' +
      '<button id="byo-clear" type="button">清除（改回預設憑證）</button>' +
      '<button id="byo-close" type="button">關閉</button></div>' +
      '<p style="color:#b3b3b3">Secret 只存在這台裝置的瀏覽器，登入時以 POST 送到後端換 token，不會出現在網址或公開頁面。</p></div>';
    document.body.appendChild(wrap);
    var idInput = wrap.querySelector('#byo-id'), secretInput = wrap.querySelector('#byo-secret');
    idInput.value = get(ID_KEY);
    if (get(SECRET_KEY)) secretInput.placeholder = '已儲存（輸入新值可覆寫）';
    fetch('/api/byo-config').then(function (r) { return r.json(); }).then(function (j) {
      wrap.querySelector('#byo-redirect').textContent = j.redirectUri || '(後端未回傳)';
    }).catch(function () {
      wrap.querySelector('#byo-redirect').textContent = '(連不上後端，請稍後再開)';
    });
    wrap.querySelector('#byo-copy').onclick = function () {
      var t = wrap.querySelector('#byo-redirect').textContent;
      if (navigator.clipboard) navigator.clipboard.writeText(t);
      wrap.querySelector('#byo-status').textContent = '已複製 Redirect URI';
    };
    wrap.querySelector('#byo-save').onclick = function () {
      var id = idInput.value.trim();
      var secret = secretInput.value.trim() || get(SECRET_KEY);
      if (!/^[A-Za-z0-9]{16,64}$/.test(id) || !/^[A-Za-z0-9]{16,128}$/.test(secret)) {
        wrap.querySelector('#byo-status').textContent = '格式不正確，請確認複製完整';
        return;
      }
      set(ID_KEY, id); set(SECRET_KEY, secret);
      try { localStorage.removeItem('spotifySessionId'); } catch (e) {}
      location.href = (window.__apiRouter && window.__apiRouter.authUrl)
        ? window.__apiRouter.authUrl() : '/byo-login.html';
    };
    wrap.querySelector('#byo-clear').onclick = function () {
      set(ID_KEY, ''); set(SECRET_KEY, '');
      idInput.value = ''; secretInput.value = ''; secretInput.placeholder = '';
      wrap.querySelector('#byo-status').textContent = '已清除，之後登入改用站方預設憑證';
    };
    wrap.querySelector('#byo-close').onclick = function () { wrap.remove(); };
    wrap.addEventListener('click', function (e) { if (e.target === wrap) wrap.remove(); });
  }
})();
