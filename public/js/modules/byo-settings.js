// BYO Spotify Client ID 設定介面（網頁版與 Tauri App 共用）。
// 憑證存 localStorage；登入時經 byo-login.html 以 POST 送後端，不進 URL。
(function () {
  'use strict';
  var ID_KEY = 'spotifyByoClientId', SECRET_KEY = 'spotifyByoClientSecret';
  function get(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function set(k, v) { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch (e) {} }
  function configured() { return !!(get(ID_KEY) && get(SECRET_KEY)); }

  var KEY_SVG = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="7.5" cy="15.5" r="4.5"/><path d="M11 12 21 2"/><path d="m16 7 3 3"/></svg>';

  var style = document.createElement('style');
  style.textContent = [
    '.byo-fab{position:fixed;left:14px;bottom:38px;z-index:9998;display:inline-flex;align-items:center;gap:7px;',
    'padding:8px 15px;border-radius:999px;cursor:pointer;font-size:13px;font-weight:600;letter-spacing:.01em;',
    'color:#fff;background:rgba(18,18,18,.55);border:1px solid rgba(255,255,255,.16);',
    'backdrop-filter:blur(16px) saturate(1.4);-webkit-backdrop-filter:blur(16px) saturate(1.4);',
    'box-shadow:0 8px 28px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,255,255,.12);',
    'transition:transform .25s cubic-bezier(.16,1,.3,1),background .25s,border-color .25s,box-shadow .25s}',
    '.byo-fab:hover{background:rgba(30,30,30,.72);border-color:rgba(29,185,84,.55);transform:translateY(-1px);',
    'box-shadow:0 12px 32px rgba(0,0,0,.5),0 0 0 1px rgba(29,185,84,.15),inset 0 1px 0 rgba(255,255,255,.14)}',
    '.byo-fab:active{transform:translateY(0) scale(.97)}',
    '.byo-fab:focus-visible{outline:2px solid #1db954;outline-offset:2px}',
    '.byo-fab svg{color:#1ed760;flex-shrink:0}',
    '.byo-dot{width:7px;height:7px;border-radius:50%;background:#1ed760;box-shadow:0 0 8px rgba(30,215,96,.9);flex-shrink:0}',
    '.byo-overlay{position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.65);',
    'backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);',
    'display:flex;align-items:center;justify-content:center;padding:16px;box-sizing:border-box;',
    'opacity:0;transition:opacity .3s}',
    '.byo-overlay.show{opacity:1}',
    '.byo-card{position:relative;width:100%;max-width:560px;max-height:90vh;overflow:auto;box-sizing:border-box;',
    'background:rgba(18,18,18,.88);backdrop-filter:blur(28px);-webkit-backdrop-filter:blur(28px);',
    'border:1px solid rgba(255,255,255,.12);border-radius:24px;padding:28px 26px 22px;color:#fff;',
    'font-size:14px;line-height:1.7;box-shadow:0 24px 60px rgba(0,0,0,.6),inset 0 1px 0 rgba(255,255,255,.1);',
    'transform:scale(.94) translateY(14px);opacity:0;transition:transform .35s cubic-bezier(.16,1,.3,1),opacity .35s}',
    '.byo-overlay.show .byo-card{transform:none;opacity:1}',
    '.byo-glow{position:absolute;top:-60px;right:-40px;width:180px;height:180px;pointer-events:none;border-radius:50%;',
    'background:radial-gradient(circle,rgba(29,185,84,.28) 0%,rgba(29,185,84,0) 70%)}',
    '.byo-head{display:flex;align-items:center;gap:12px;margin-bottom:6px}',
    '.byo-head-icon{width:40px;height:40px;border-radius:13px;flex-shrink:0;display:flex;align-items:center;justify-content:center;',
    'background:rgba(29,185,84,.14);border:1px solid rgba(29,185,84,.3);color:#1ed760}',
    '.byo-title{font-size:18px;font-weight:700;margin:0;letter-spacing:-.01em}',
    '.byo-sub{color:#b3b3b3;margin:0 0 16px}',
    '.byo-steps{list-style:none;counter-reset:byo;margin:0 0 18px;padding:0;display:grid;gap:10px}',
    '.byo-steps li{counter-increment:byo;position:relative;padding-left:38px;color:#e8e8e8}',
    '.byo-steps li::before{content:counter(byo);position:absolute;left:0;top:1px;width:24px;height:24px;border-radius:50%;',
    'display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;color:#000;background:#1ed760}',
    '.byo-steps a{color:#1ed760;text-decoration:none;font-weight:600}',
    '.byo-steps a:hover{text-decoration:underline}',
    '.byo-uri{display:flex;align-items:center;gap:8px;margin-top:6px;flex-wrap:wrap}',
    '.byo-uri code{flex:1;min-width:0;word-break:break-all;background:rgba(255,255,255,.07);',
    'border:1px solid rgba(255,255,255,.12);border-radius:10px;padding:7px 11px;font-size:12.5px;color:#fff}',
    '.byo-field{display:block;margin-bottom:14px;font-weight:600;font-size:13px;color:#e8e8e8}',
    '.byo-field input{display:block;width:100%;box-sizing:border-box;margin-top:6px;padding:11px 13px;border-radius:12px;',
    'border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.06);color:#fff;font-size:14px;outline:none;',
    'transition:border-color .2s,box-shadow .2s,background .2s}',
    '.byo-field input:focus{border-color:#1db954;background:rgba(255,255,255,.09);box-shadow:0 0 0 3px rgba(29,185,84,.25)}',
    '.byo-field input::placeholder{color:#8a8a8a}',
    '.byo-status{min-height:22px;margin:2px 0 10px;color:#1ed760;font-weight:600}',
    '.byo-actions{display:flex;gap:9px;flex-wrap:wrap}',
    '.byo-btn{border-radius:999px;padding:10px 18px;font-size:13.5px;font-weight:700;cursor:pointer;',
    'transition:transform .2s,background .2s,border-color .2s,box-shadow .2s}',
    '.byo-btn:active{transform:scale(.97)}',
    '.byo-btn:focus-visible{outline:2px solid #1db954;outline-offset:2px}',
    '.byo-btn-primary{background:#1db954;color:#000;border:1px solid #1db954;box-shadow:0 6px 20px rgba(29,185,84,.35)}',
    '.byo-btn-primary:hover{background:#1ed760;transform:translateY(-1px)}',
    '.byo-btn-ghost{background:rgba(255,255,255,.07);color:#fff;border:1px solid rgba(255,255,255,.18)}',
    '.byo-btn-ghost:hover{background:rgba(255,255,255,.13);border-color:rgba(255,255,255,.3)}',
    '.byo-btn-copy{padding:7px 14px;font-size:12.5px;flex-shrink:0}',
    '.byo-note{color:#a7a7a7;font-size:12.5px;margin:16px 0 0}',
    '@media (max-width:520px){.byo-card{padding:22px 18px 18px;border-radius:20px}',
    '.byo-actions .byo-btn{flex:1;text-align:center}.byo-fab{left:10px;bottom:34px;padding:7px 13px}}'
  ].join('');
  document.head.appendChild(style);

  var btn = document.createElement('button');
  btn.className = 'byo-fab';
  btn.title = '使用自己的 Spotify Developer App 登入';
  function renderBtn() {
    btn.innerHTML = KEY_SVG + '<span>' + (configured() ? '自帶 Client ID · 已設定' : '自帶 Client ID') + '</span>' +
      (configured() ? '<span class="byo-dot" aria-hidden="true"></span>' : '');
  }
  renderBtn();
  btn.onclick = open;
  document.addEventListener('DOMContentLoaded', function () { document.body.appendChild(btn); });

  function open() {
    var old = document.getElementById('byo-modal'); if (old) old.remove();
    var wrap = document.createElement('div');
    wrap.id = 'byo-modal';
    wrap.className = 'byo-overlay';
    wrap.innerHTML =
      '<div class="byo-card" role="dialog" aria-modal="true" aria-label="BYO Client ID 設定">' +
      '<div class="byo-glow"></div>' +
      '<div class="byo-head"><div class="byo-head-icon">' + KEY_SVG.replace('15', '19').replace('15', '19') + '</div>' +
      '<h3 class="byo-title">使用自己的 Spotify App 登入</h3></div>' +
      '<p class="byo-sub">公開版受 Spotify 限制，站方 App 只能加 5 位使用者。填入你自己的 Spotify Developer App 憑證，就能用你自己的額度登入。</p>' +
      '<ol class="byo-steps">' +
      '<li>到 <a href="https://developer.spotify.com/dashboard" target="_blank" rel="noopener">developer.spotify.com/dashboard</a> 登入（需 Spotify Premium），點 Create app。</li>' +
      '<li>Redirect URI 填入：<span class="byo-uri"><code id="byo-redirect">載入中…</code>' +
      '<button id="byo-copy" type="button" class="byo-btn byo-btn-ghost byo-btn-copy">複製</button></span></li>' +
      '<li>勾選 Web API，儲存後到 Settings 複製 Client ID 與 Client Secret。</li>' +
      '<li>到 User Management 把你自己的 Spotify 帳號 email 加進白名單。</li>' +
      '<li>把 ID / Secret 填在下面儲存，再重新登入。</li></ol>' +
      '<label class="byo-field">Client ID<input id="byo-id" autocomplete="off" spellcheck="false" placeholder="32 位英數字"></label>' +
      '<label class="byo-field">Client Secret<input id="byo-secret" type="password" autocomplete="off" spellcheck="false" placeholder="32 位英數字"></label>' +
      '<p id="byo-status" class="byo-status"></p>' +
      '<div class="byo-actions">' +
      '<button id="byo-save" type="button" class="byo-btn byo-btn-primary">儲存並重新登入</button>' +
      '<button id="byo-clear" type="button" class="byo-btn byo-btn-ghost">清除（改回預設憑證）</button>' +
      '<button id="byo-close" type="button" class="byo-btn byo-btn-ghost">關閉</button></div>' +
      '<p class="byo-note">Secret 只存在這台裝置的瀏覽器，登入時以 POST 送到後端換 token，不會出現在網址或公開頁面。</p></div>';
    document.body.appendChild(wrap);
    requestAnimationFrame(function () { wrap.classList.add('show'); });
    function close() {
      wrap.classList.remove('show');
      setTimeout(function () { wrap.remove(); }, 300);
    }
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
      renderBtn();
      try { localStorage.removeItem('spotifySessionId'); } catch (e) {}
      location.href = (window.__apiRouter && window.__apiRouter.authUrl)
        ? window.__apiRouter.authUrl() : '/byo-login.html';
    };
    wrap.querySelector('#byo-clear').onclick = function () {
      set(ID_KEY, ''); set(SECRET_KEY, '');
      idInput.value = ''; secretInput.value = ''; secretInput.placeholder = '32 位英數字';
      renderBtn();
      wrap.querySelector('#byo-status').textContent = '已清除，之後登入改用站方預設憑證';
    };
    wrap.querySelector('#byo-close').onclick = close;
    wrap.addEventListener('click', function (e) { if (e.target === wrap) close(); });
  }
})();
