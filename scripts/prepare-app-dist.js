#!/usr/bin/env node
/**
 * 產生 Tauri App 前端 dist-app/：
 * - 複製 public/ 全部資源（124 種樣式含 folium-mods）
 * - styles.css 內嵌進引用它的入口 HTML（App 內外部 CSS 載入曾異常，
 *   且頁面若落在 /api/* fallback 路徑，相對資源會解析錯位置）
 * - 入口 HTML 注入 <base href="/">，相對資源一律從根解析
 * - index.html 注入診斷小字（僅 Tauri 環境顯示）
 */
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const srcDir = path.join(root, 'public');
const distDir = path.join(root, 'dist-app');

const DIAGNOSTIC_SNIPPET = `<script>
(function () {
  var isTauri = Boolean(window.__TAURI__ || window.__TAURI_INTERNALS__ ||
    location.protocol === 'tauri:' || location.hostname === 'tauri.localhost');
  if (!isTauri) return;
  function show() {
    var el = document.getElementById('app-diagnostic');
    if (!el) {
      el = document.createElement('div');
      el.id = 'app-diagnostic';
      el.style.cssText = 'position:fixed;right:6px;bottom:4px;z-index:99998;' +
        'font:10px monospace;color:rgba(255,255,255,.55);pointer-events:none;text-align:right';
      document.body.appendChild(el);
    }
    var bg = '';
    try { bg = getComputedStyle(document.body).backgroundColor; } catch (e) {}
    el.textContent = 'diag sheets=' + document.styleSheets.length +
      ' bg=' + bg +
      ' router=' + Boolean(window.__apiRouter) +
      ' script=' + (typeof window.coverProxyUrl === 'function') +
      ' ' + location.protocol + '//' + location.host + location.pathname;
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { setTimeout(show, 800); });
  } else { setTimeout(show, 800); }
})();
</script>`;

function inlineStyles(html, css) {
  const escaped = css.replace(/<\/style/gi, '<\\/style');
  // 只換未被註解的 link（control.html 的引用在註解內，跳過含 <!-- 的行）
  return html.split('\n').map((line) => {
    if (line.includes('<!--')) return line;
    if (/<link[^>]+rel=["']stylesheet["'][^>]+href=["']styles\.css["']/.test(line) ||
        /<link[^>]+href=["']styles\.css["'][^>]+rel=["']stylesheet["']/.test(line)) {
      return '<style data-inlined="styles.css">\n' + escaped + '\n</style>';
    }
    return line;
  }).join('\n');
}

function prepare() {
  fs.rmSync(distDir, { recursive: true, force: true });
  fs.cpSync(srcDir, distDir, { recursive: true });

  const css = fs.readFileSync(path.join(srcDir, 'styles.css'), 'utf8');
  const entries = fs.readdirSync(distDir).filter((f) => f.endsWith('.html'));
  let inlined = [];
  for (const entry of entries) {
    const file = path.join(distDir, entry);
    let html = fs.readFileSync(file, 'utf8');
    const before = html;
    html = inlineStyles(html, css);
    if (html !== before) inlined.push(entry);
    if (!/<base\s/i.test(html)) {
      html = html.replace(/<head([^>]*)>/i, '<head$1>\n    <base href="/">');
    }
    if (entry === 'index.html' && !html.includes('app-diagnostic')) {
      html = html.replace(/<\/body>/i, DIAGNOSTIC_SNIPPET + '\n</body>');
    }
    fs.writeFileSync(file, html);
  }
  console.log(`[prepare-app-dist] dist-app ready, styles.css inlined into: ${inlined.join(', ') || '(none)'}`);
  return { inlined };
}

if (require.main === module) prepare();
module.exports = { prepare, inlineStyles, DIAGNOSTIC_SNIPPET };
