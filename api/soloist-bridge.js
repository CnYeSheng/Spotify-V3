const fs = require('fs');
const os = require('os');
const path = require('path');
const WebSocket = require('ws');

function getDataDirectory() {
    if (process.env.SOLOIST_DATA_DIR) return process.env.SOLOIST_DATA_DIR;
    if (process.platform === 'win32') {
        const localAppData = process.env.LOCALAPPDATA;
        return localAppData ? path.join(localAppData, 'soloist', 'data') : null;
    }
    if (process.platform === 'darwin') return path.join(os.homedir(), 'Library', 'Application Support', 'soloist');
    if (process.env.STATE_DIRECTORY) return process.env.STATE_DIRECTORY;
    return path.join(process.env.XDG_DATA_HOME || path.join(os.homedir(), '.local', 'share'), 'soloist');
}

function isLoopback(address) {
    return address === 'localhost' || address === '::1' || /^127\./.test(address);
}

class SoloistBridge {
    constructor() {
        this.socket = null;
        this.state = null;
        this.auth = null;
        this.connecting = null;
    }

    async connect() {
        if (this.socket?.readyState === WebSocket.OPEN) return true;
        if (this.connecting) return this.connecting;

        this.connecting = (async () => {
            const directory = getDataDirectory();
            if (!directory) return false;
            let address;
            let port;
            try {
                [address, port] = await Promise.all([
                    fs.promises.readFile(path.join(directory, 'ws.addr'), 'utf8'),
                    fs.promises.readFile(path.join(directory, 'ws.port'), 'utf8')
                ]);
            } catch {
                return false;
            }
            address = address.trim();
            port = Number(port.trim());
            if (!isLoopback(address) || !Number.isInteger(port) || port < 1 || port > 65535) return false;

            const connectAddress = address === 'localhost' ? '127.0.0.1' : address;
            return new Promise((resolve) => {
                let settled = false;
                const socket = new WebSocket(`ws://${connectAddress.includes(':') ? `[${connectAddress}]` : connectAddress}:${port}`, {
                    handshakeTimeout: 2500
                });
                const timer = setTimeout(() => {
                    if (!settled) {
                        settled = true;
                        socket.terminate();
                        resolve(false);
                    }
                }, 3000);
                socket.once('open', () => {
                    this.socket = socket;
                    settled = true;
                    clearTimeout(timer);
                    socket.on('message', (raw) => this.handleMessage(raw.toString()));
                    socket.on('close', () => {
                        if (this.socket === socket) {
                            this.socket = null;
                            this.auth = null;
                            this.state = null;
                        }
                    });
                    socket.on('error', () => {});
                    this.send('get_state');
                    this.send('get_auth_state');
                    resolve(true);
                });
                socket.once('error', () => {
                    clearTimeout(timer);
                    if (!settled) {
                        settled = true;
                        resolve(false);
                    }
                });
            });
        })();

        try {
            return await this.connecting;
        } finally {
            this.connecting = null;
        }
    }

    handleMessage(raw) {
        let event;
        try { event = JSON.parse(raw); } catch { return; }
        if (event.type === 'auth_state') this.auth = event;
        if (event.type === 'playback_state') this.state = event;
        if (!this.state && event.type !== 'playback_state') return;
        if (event.type === 'track_changed') this.state.item = event.item;
        if (event.type === 'playback_changed') this.state.status = event.status;
        if (event.type === 'position_sync') this.state.position = event.position;
        if (event.type === 'volume_changed') this.state.volume = event.volume;
        if (event.type === 'options_changed') this.state.options = event.options;
        if (event.type === 'device_changed') {
            this.state.is_active = event.is_active;
            if (event.device_name) this.auth = { ...this.auth, device_name: event.device_name };
        }
    }

    send(command, fields = {}) {
        if (this.socket?.readyState !== WebSocket.OPEN) return false;
        this.socket.send(JSON.stringify({ ...fields, type: 'command', command }));
        return true;
    }

    async getState() {
        await this.connect();
        if (this.socket?.readyState === WebSocket.OPEN) {
            this.send('get_state');
            this.send('get_auth_state');
            for (let attempt = 0; this.auth === null && attempt < 5; attempt += 1) {
                await new Promise(resolve => setTimeout(resolve, 100));
            }
        }
        let state = this.state;
        if (state?.position) {
            const now = Date.now();
            const elapsed = Math.max(0, now - Number(state.position.timestamp_ms || now));
            state = {
                ...state,
                position: {
                    ...state.position,
                    position_ms: Number(state.position.position_ms || 0) + elapsed * Number(state.position.speed || 0),
                    timestamp_ms: now
                }
            };
        }
        return { connected: this.socket?.readyState === WebSocket.OPEN, auth: this.auth, state };
    }

    async command(command, fields = {}) {
        const allowed = new Set(['activate', 'deactivate', 'play', 'pause', 'skip_next', 'skip_prev', 'seek', 'set_volume', 'set_shuffle', 'set_repeat_context', 'set_repeat_track', 'add_to_queue']);
        if (!allowed.has(command)) return false;
        if (!await this.connect() || this.auth?.logged_in !== true) return false;
        return this.send(command, fields);
    }
}

module.exports = new SoloistBridge();
