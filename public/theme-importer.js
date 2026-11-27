(() => {
  const STORAGE_KEY = 'spotifyLyricsTheme';
  const STYLE_ID = 'imported-better-lyrics-theme';
  const form = document.getElementById('theme-import-form');
  const input = document.getElementById('theme-repository');
  const status = document.getElementById('theme-import-status');
  const style = document.createElement('style');
  style.id = STYLE_ID;
  document.head.appendChild(style);

  const say = (message, isError = false) => {
    status.textContent = message;
    status.style.color = isError ? '#ff8a80' : '#b3ffcf';
  };

  function parseRepository(value) {
    let url;
    try { url = new URL(value); } catch { throw new Error('請輸入有效的 GitHub 專案連結'); }
    const parts = url.pathname.split('/').filter(Boolean);
    if (url.protocol !== 'https:' || url.hostname !== 'github.com' || parts.length < 2) {
      throw new Error('請輸入格式如 https://github.com/作者/主題專案 的連結');
    }
    const [owner, repo] = parts;
    if (!/^[\w.-]+$/.test(owner) || !/^[\w.-]+$/.test(repo)) throw new Error('GitHub 專案連結格式不正確');
    let branch = null;
    if (parts[2] === 'tree' && parts[3]) branch = parts[3];
    return { owner, repo: repo.replace(/\.git$/i, ''), branch };
  }

  function adaptThemeCss(css) {
    // Map the Better Lyrics lyric selectors onto this app's lyric markup.
    return css
      .replace(/^\s*\/\/[^\r\n]*/gm, '')
      .replace(/#blyrics-wrapper/g, ':is(.lyrics-container, body)')
      .replace(/\.blyrics-container/g, ':is(#lyrics-content, #lyrics-container, .lyrics-content)')
      .replace(/\.blyrics--line/g, '.lyrics-line')
      .replace(/\.blyrics--active/g, '.active')
      .replace(/\.blyrics--animating/g, '.active')
      .replace(/\.blyrics--word/g, '.lyric-word')
      .replace(/\.blyrics--translated/g, '.lyrics-translation')
      .replace(/\.blyrics--romanized/g, '.lyrics-romanized')
      .replace(/--blyrics-lyric-active-color/g, '--text')
      .replace(/--blyrics-lyric-inactive-color/g, '--text-dim')
      .replace(/--blyrics-font-size/g, '--imported-lyrics-font-size')
      .replace(/--blyrics-padding/g, '--imported-lyrics-padding')
      .replace(/:root/g, '.lyrics-container')
      .replace(/(^|\n)(\s*)\*\s*\{/g, '$1$2.lyrics-container, $2.lyrics-container * {')
      .replace(/(^|[,{]\s*)body(?=\s*[,:{])/g, '$1.lyrics-container');
  }

  async function fetchTheme(repository) {
    const apiUrl = `https://api.github.com/repos/${encodeURIComponent(repository.owner)}/${encodeURIComponent(repository.repo)}`;
    const repoResponse = await fetch(apiUrl, { headers: { Accept: 'application/vnd.github+json' } });
    if (!repoResponse.ok) throw new Error(repoResponse.status === 404 ? '找不到公開的 GitHub 專案' : `GitHub 回應錯誤 (${repoResponse.status})`);
    const repoData = await repoResponse.json();
    const branch = repository.branch || repoData.default_branch;
    const encodedBranch = branch.split('/').map(encodeURIComponent).join('/');
    const cssUrl = `https://raw.githubusercontent.com/${repository.owner}/${repository.repo}/${encodedBranch}/style.rics`;
    const cssResponse = await fetch(cssUrl);
    if (!cssResponse.ok) throw new Error('此專案找不到 style.rics，請確認它是 Better Lyrics 主題');
    const source = await cssResponse.text();
    if (!source.trim() || source.length > 1024 * 1024) throw new Error('主題樣式為空或超過 1 MB');
    const compileResponse = await fetch('/api/themes/compile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ source })
    });
    const compileData = await compileResponse.json().catch(() => ({}));
    if (!compileResponse.ok) {
      const detail = compileData.details?.[0];
      throw new Error(detail ? `主題編譯失敗：${detail}` : (compileData.error || '主題編譯失敗'));
    }
    let title = repository.repo;
    try {
      const metaResponse = await fetch(`https://raw.githubusercontent.com/${repository.owner}/${repository.repo}/${encodedBranch}/metadata.json`);
      if (metaResponse.ok) title = (await metaResponse.json()).title || title;
    } catch { /* Metadata is optional. */ }
    return {
      css: compileData.css,
      fallbackCss: adaptThemeCss(compileData.css),
      title,
      url: `https://github.com/${repository.owner}/${repository.repo}`
    };
  }

  function apply(theme) {
    const lyricsView = document.getElementById('lyrics-content');
    if (lyricsView?.matches('braccato-lyrics')) {
      lyricsView.theme = theme.css;
      style.textContent = '';
    } else {
      style.textContent = theme.fallbackCss || adaptThemeCss(theme.css || '');
    }
    document.documentElement.dataset.lyricsTheme = 'custom';
    input.value = theme.url;
  }

  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (saved?.css) apply(saved);
  } catch { localStorage.removeItem(STORAGE_KEY); }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const button = form.querySelector('[type="submit"]');
    button.disabled = true;
    say('正在載入主題…');
    try {
      const theme = await fetchTheme(parseRepository(input.value.trim()));
      apply(theme);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(theme));
      say(`已套用：${theme.title}`);
    } catch (error) {
      say(error.message || '主題匯入失敗，請檢查連結後重試', true);
    } finally { button.disabled = false; }
  });

  document.getElementById('theme-reset').addEventListener('click', () => {
    style.textContent = '';
    const lyricsView = document.getElementById('lyrics-content');
    if (lyricsView?.matches('braccato-lyrics')) lyricsView.theme = '';
    input.value = '';
    document.documentElement.removeAttribute('data-lyrics-theme');
    localStorage.removeItem(STORAGE_KEY);
    say('已重設為預設主題');
  });
})();
