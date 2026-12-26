import { wsUrl } from '@/config/env';
import { fetchAccessToken } from '@/api/auth';

// Close codes the server uses on purpose; we must not auto-reconnect on these.
export const CLOSE = {
  NORMAL: 1000,
  UNAUTHENTICATED: 4401,
  FORBIDDEN: 4403,
  REPLACED: 4409,
  REMOVED: 4410,
};

const FINAL_CODES = new Set([CLOSE.NORMAL, CLOSE.FORBIDDEN, CLOSE.REPLACED, CLOSE.REMOVED]);

/**
 * A reconnecting WebSocket for one room. Auth rides on the httpOnly cookie;
 * if the server says 4401 we refresh the token once (which also refreshes
 * the cookie) and retry with ?token= as a fallback for cross-site setups.
 */
export default class RoomSocket {
  constructor(roomId, { onMessage, onStatus }) {
    this.roomId = roomId;
    this.onMessage = onMessage;
    this.onStatus = onStatus;
    this.ws = null;
    this.queue = [];
    this.closedByUs = false;
    this.attempt = 0;
    this.authRetried = false;
    this.heartbeat = null;
    this.retryTimer = null;
  }

  async open(withToken = false) {
    if (this.closedByUs) return;
    let path = `/ws/room/${this.roomId}/`;
    if (withToken) {
      const token = await fetchAccessToken();
      if (token) path += `?token=${encodeURIComponent(token)}`;
    }
    const ws = new WebSocket(wsUrl(path));
    this.ws = ws;
    this.onStatus?.(this.attempt === 0 ? 'connecting' : 'reconnecting');

    ws.onopen = () => {
      this.attempt = 0;
      this.flush();
      clearInterval(this.heartbeat);
      this.heartbeat = setInterval(() => this.send({ type: 'ping', t: Date.now() }), 20000);
    };
    ws.onmessage = (event) => {
      let msg;
      try { msg = JSON.parse(event.data); } catch { return; }
      if (msg.type === 'pong') return;
      this.onMessage?.(msg);
    };
    ws.onclose = (event) => {
      clearInterval(this.heartbeat);
      if (this.ws !== ws) return; // superseded
      if (this.closedByUs) return;

      if (event.code === CLOSE.UNAUTHENTICATED && !this.authRetried) {
        this.authRetried = true;
        this.open(true);
        return;
      }
      if (FINAL_CODES.has(event.code) || event.code === CLOSE.UNAUTHENTICATED) {
        this.onStatus?.('closed', event.code);
        return;
      }
      const delay = Math.min(15000, 1000 * 2 ** this.attempt) + Math.random() * 400;
      this.attempt += 1;
      this.onStatus?.('reconnecting');
      this.retryTimer = setTimeout(() => this.open(this.authRetried), delay);
    };
  }

  /** Network is back: skip the remaining backoff and reconnect now. */
  reconnectNow() {
    if (this.closedByUs || this.ws?.readyState === WebSocket.OPEN || this.ws?.readyState === WebSocket.CONNECTING) return;
    clearTimeout(this.retryTimer);
    this.attempt = 0;
    this.open(this.authRetried);
  }

  send(msg) {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(msg));
    } else if (msg.type !== 'ping' && msg.type !== 'signal') {
      // Signals are tied to a peer connection that will be rebuilt on reconnect.
      this.queue.push(msg);
    }
  }

  flush() {
    const pending = this.queue.splice(0);
    pending.forEach((m) => this.send(m));
  }

  close() {
    this.closedByUs = true;
    clearInterval(this.heartbeat);
    clearTimeout(this.retryTimer);
    if (this.ws && this.ws.readyState <= WebSocket.OPEN) this.ws.close(CLOSE.NORMAL, 'leave');
    this.ws = null;
  }
}
