import '/vendor/braccato/element.js';

const currentContainer = document.getElementById('lyrics-content');
if (currentContainer && !currentContainer.matches('braccato-lyrics')) {
  const lyricsView = document.createElement('braccato-lyrics');
  lyricsView.id = currentContainer.id;
  lyricsView.className = currentContainer.className;
  lyricsView.setAttribute('aria-label', '同步歌詞');
  lyricsView.layout = 'scroll';
  lyricsView.host = { getScrollElement: () => lyricsView };
  currentContainer.replaceWith(lyricsView);

  lyricsView.addEventListener('braccato:line-click', (event) => {
    const timeSeconds = Number(event.detail?.timeS);
    if (Number.isFinite(timeSeconds) && window.player?.seekTo) {
      window.player.seekTo(Math.max(0, timeSeconds * 1000));
    }
  });

  try {
    const savedTheme = JSON.parse(localStorage.getItem('spotifyLyricsTheme') || 'null');
    if (typeof savedTheme?.css === 'string') lyricsView.theme = savedTheme.css;
    const fallbackStyle = document.getElementById('imported-better-lyrics-theme');
    if (fallbackStyle) fallbackStyle.textContent = '';
  } catch {
    // Ignore a stale or malformed local theme entry.
  }

  window.braccatoLyrics = lyricsView;
}
