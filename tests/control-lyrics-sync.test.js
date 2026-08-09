// 控制台歌詞同步的無登入回歸測試：驗證同分頁訊息與遠端 SSE 都會送達頁面。
const assert = require('assert');
const fs = require('fs');
const vm = require('vm');

const managerCode = fs.readFileSync('public/spotify-player-manager.js', 'utf8');

class FakeChannel {
    constructor() { this.onmessage = null; }
    postMessage() {}
}

class FakeEventSource {
    close() {}
}

const context = {
    console: { log() {}, warn() {}, error() {} },
    URLSearchParams,
    Date,
    setTimeout,
    clearTimeout,
    BroadcastChannel: FakeChannel,
    EventSource: FakeEventSource,
    window: { location: { origin: 'http://localhost', search: '' } }
};
vm.createContext(context);
vm.runInContext(managerCode, context);

const manager = context.window.spotifyManager;
const wordLyrics = [{
    time: 1000,
    text: 'Hello world',
    words: [
        { text: 'Hello ', time: 1000, duration: 400 },
        { text: 'world', time: 1400, duration: 500 }
    ]
}];
const received = [];
manager.onControlMessage = message => received.push(message);

// 同一瀏覽器由 control.html 發出的 BroadcastChannel 訊息。
manager.controlChannel.onmessage({ data: {
    type: 'control-sync',
    manualLyrics: { lyrics: wordLyrics, lyricsType: 'synced' }
} });
assert.strictEqual(received.length, 1);
assert.strictEqual(received[0].manualLyrics.lyricsType, 'synced');
assert.strictEqual(received[0].manualLyrics.lyrics[0].words.length, 2);

// 另一裝置經 SSE 傳來的事件也必須立即交給目前頁面。
manager.sessionId = 'local-session';
manager.connectSSE();
manager.sseSource.onmessage({ data: JSON.stringify({
    type: 'sync-event',
    event: {
        type: 'control-sync',
        senderSessionId: 'remote-session',
        manualLyrics: { lyrics: wordLyrics, lyricsType: 'synced' }
    }
}) });
assert.strictEqual(received.length, 2);
assert.strictEqual(received[1].manualLyrics.lyrics[0].words[1].text, 'world');

console.log('✓ control lyric and word-level lyric sync messages are delivered');
