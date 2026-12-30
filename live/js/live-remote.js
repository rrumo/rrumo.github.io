/* 발굴단 GOTY 2026 — 무의존성 양방향 실시간 리모컨 브릿지
   전송 계층 3중화: 같은 기기 BroadcastChannel(0ms) + EMQX/HiveMQ MQTT over WSS 동시 이중화(무제한)
   보안: 방 코드(?room=)는 코드에 고정하지 않고 URL로만 주입. ?room= 미지정 시 네트워크 연결 0건. */
(function (W) {
  'use strict';

  const BROKERS = [
    { id: 'emqx', url: 'wss://broker.emqx.io:8084/mqtt' },
    { id: 'hivemq', url: 'wss://broker.hivemq.com:8884/mqtt' },
  ];
  const TOPIC_PREFIX = 'balguldan/goty26/live/';

  const enc = new TextEncoder();
  const dec = new TextDecoder();

  function encodeUtf8(str) {
    const b = enc.encode(str);
    const out = new Uint8Array(2 + b.length);
    out[0] = (b.length >> 8) & 0xff;
    out[1] = b.length & 0xff;
    out.set(b, 2);
    return out;
  }

  function encodeRemLen(len) {
    const bytes = [];
    let x = len;
    do {
      let d = x % 128;
      x = Math.floor(x / 128);
      if (x > 0) d |= 128;
      bytes.push(d);
    } while (x > 0);
    return new Uint8Array(bytes);
  }

  function concatBytes(...arrs) {
    let total = 0;
    for (const a of arrs) total += a.length;
    const out = new Uint8Array(total);
    let off = 0;
    for (const a of arrs) {
      out.set(a, off);
      off += a.length;
    }
    return out;
  }

  function pktConnect(clientId) {
    const proto = encodeUtf8('MQTT');
    const flags = new Uint8Array([4, 2, 0, 25]); // MQTT 3.1.1, CleanSession, KeepAlive 25s
    const payload = encodeUtf8(clientId);
    const body = concatBytes(proto, flags, payload);
    return concatBytes(new Uint8Array([0x10]), encodeRemLen(body.length), body);
  }

  function pktSubscribe(pid, topic) {
    const body = concatBytes(
      new Uint8Array([(pid >> 8) & 0xff, pid & 0xff]),
      encodeUtf8(topic),
      new Uint8Array([0])
    );
    return concatBytes(new Uint8Array([0x82]), encodeRemLen(body.length), body);
  }

  function pktPublish(topic, text) {
    const body = concatBytes(encodeUtf8(topic), enc.encode(text));
    return concatBytes(new Uint8Array([0x30]), encodeRemLen(body.length), body);
  }

  const PKT_PINGREQ = new Uint8Array([0xc0, 0x00]);

  function randomId(len = 12) {
    const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
    const arr = new Uint8Array(len);
    if (W.crypto && W.crypto.getRandomValues) {
      W.crypto.getRandomValues(arr);
    } else {
      for (let i = 0; i < len; i++) arr[i] = Math.floor(Math.random() * 256);
    }
    let out = '';
    for (let i = 0; i < len; i++) out += chars[arr[i] % chars.length];
    return out;
  }

  function generateRoomCode() {
    return `${randomId(4)}-${randomId(4)}-${randomId(4)}`;
  }

  function sanitizeRoom(raw) {
    return String(raw || '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, '')
      .slice(0, 48);
  }

  class MiniMqttClient {
    constructor(broker, topic, onMessage, onStatus) {
      this.broker = broker;
      this.topic = topic;
      this.onMessage = onMessage;
      this.onStatus = onStatus;
      this.ws = null;
      this.connected = false;
      this.destroyed = false;
      this.backoff = 1000;
      this.pingTimer = 0;
      this.reconnTimer = 0;
      this.rxBuf = new Uint8Array(0);
      this.connect();
    }

    setStatus(state) {
      this.connected = state === 'open';
      this.onStatus(this.broker.id, state);
    }

    connect() {
      if (this.destroyed) return;
      this.cleanupSocket();
      this.setStatus('connecting');
      let ws;
      try {
        ws = new WebSocket(this.broker.url, ['mqtt']);
        ws.binaryType = 'arraybuffer';
      } catch (_) {
        this.scheduleReconnect();
        return;
      }
      this.ws = ws;
      this.rxBuf = new Uint8Array(0);

      ws.onopen = () => {
        if (this.ws !== ws || this.destroyed) return;
        try {
          ws.send(pktConnect('bgt-' + randomId(10)));
        } catch (_) {
          this.scheduleReconnect();
        }
      };

      ws.onmessage = (ev) => {
        if (this.ws !== ws || this.destroyed) return;
        const chunk = new Uint8Array(ev.data);
        this.rxBuf = this.rxBuf.length ? concatBytes(this.rxBuf, chunk) : chunk;
        this.drainBuffer();
      };

      ws.onerror = () => {
        if (this.ws !== ws || this.destroyed) return;
        try { ws.close(); } catch (_) {}
      };

      ws.onclose = () => {
        if (this.ws !== ws || this.destroyed) return;
        this.setStatus('closed');
        this.scheduleReconnect();
      };
    }

    drainBuffer() {
      let buf = this.rxBuf;
      while (buf.length >= 2) {
        let mult = 1;
        let remLen = 0;
        let idx = 1;
        let complete = false;
        while (idx < buf.length && idx <= 4) {
          const byte = buf[idx++];
          remLen += (byte & 127) * mult;
          if ((byte & 128) === 0) {
            complete = true;
            break;
          }
          mult *= 128;
        }
        if (!complete || buf.length < idx + remLen) break;

        const pktType = buf[0] >> 4;
        const flags = buf[0] & 0x0f;
        const payloadStart = idx;
        const payloadEnd = idx + remLen;
        const body = buf.subarray(payloadStart, payloadEnd);
        buf = buf.subarray(payloadEnd);

        if (pktType === 2) {
          // CONNACK
          if (body.length >= 2 && body[1] === 0) {
            this.backoff = 1000;
            try {
              this.ws.send(pktSubscribe(1, this.topic));
            } catch (_) {}
          } else {
            try { this.ws.close(); } catch (_) {}
          }
        } else if (pktType === 9) {
          // SUBACK
          this.setStatus('open');
          clearInterval(this.pingTimer);
          this.pingTimer = W.setInterval(() => {
            if (this.ws && this.ws.readyState === 1) {
              try { this.ws.send(PKT_PINGREQ); } catch (_) {}
            }
          }, 19000);
        } else if (pktType === 3) {
          // PUBLISH
          if (body.length >= 2) {
            const tLen = (body[0] << 8) | body[1];
            const qos = (flags >> 1) & 3;
            const pStart = 2 + tLen + (qos > 0 ? 2 : 0);
            if (pStart <= body.length) {
              const text = dec.decode(body.subarray(pStart));
              try {
                const msg = JSON.parse(text);
                this.onMessage(msg, this.broker.id);
              } catch (_) {}
            }
          }
        }
      }
      this.rxBuf = buf;
    }

    publish(obj) {
      if (!this.connected || !this.ws || this.ws.readyState !== 1) return false;
      try {
        this.ws.send(pktPublish(this.topic, JSON.stringify(obj)));
        return true;
      } catch (_) {
        return false;
      }
    }

    cleanupSocket() {
      clearInterval(this.pingTimer);
      clearTimeout(this.reconnTimer);
      this.pingTimer = 0;
      this.reconnTimer = 0;
      if (this.ws) {
        try {
          this.ws.onopen = this.ws.onmessage = this.ws.onerror = this.ws.onclose = null;
          this.ws.close();
        } catch (_) {}
        this.ws = null;
      }
    }

    scheduleReconnect() {
      if (this.destroyed) return;
      clearTimeout(this.reconnTimer);
      const wait = this.backoff;
      this.backoff = Math.min(12000, this.backoff * 2);
      this.reconnTimer = W.setTimeout(() => this.connect(), wait);
    }

    destroy() {
      this.destroyed = true;
      this.cleanupSocket();
      this.setStatus('closed');
    }
  }

  function createChannel(roomCode, { role = 'stage', onMessage, onStatus } = {}) {
    const room = sanitizeRoom(roomCode);
    if (!room) return null;

    const senderId = `${role}-${randomId(8)}`;
    const topic = TOPIC_PREFIX + room;
    const seen = new Set();
    const seenOrder = [];
    const statuses = {};
    let bc = null;

    function remember(id) {
      if (!id) return false;
      if (seen.has(id)) return true;
      seen.add(id);
      seenOrder.push(id);
      if (seenOrder.length > 500) {
        seen.delete(seenOrder.shift());
      }
      return false;
    }

    function handleIncoming(msg, via) {
      if (!msg || typeof msg !== 'object') return;
      if (msg.sender === senderId) return;
      if (remember(msg.id)) return;
      if (typeof onMessage === 'function') onMessage(msg, via);
    }

    function emitStatus() {
      if (typeof onStatus === 'function') {
        const openCount = Object.values(statuses).filter((s) => s === 'open').length;
        onStatus({ room, openCount, statuses: { ...statuses } });
      }
    }

    if (typeof W.BroadcastChannel === 'function') {
      try {
        bc = new W.BroadcastChannel('balguldan-live-remote:' + room);
        bc.onmessage = (ev) => handleIncoming(ev.data, 'local');
      } catch (_) {}
    }

    const clients = BROKERS.map((b) => {
      statuses[b.id] = 'connecting';
      return new MiniMqttClient(
        b,
        topic,
        (msg, id) => handleIncoming(msg, id),
        (id, st) => {
          statuses[id] = st;
          emitStatus();
        }
      );
    });
    emitStatus();

    function send(type, payload = {}) {
      const msg = {
        id: randomId(12),
        sender: senderId,
        role,
        ts: Date.now(),
        type,
        payload,
      };
      remember(msg.id);
      let sent = false;
      if (bc) {
        try {
          bc.postMessage(msg);
          sent = true;
        } catch (_) {}
      }
      for (const c of clients) {
        if (c.publish(msg)) sent = true;
      }
      return sent;
    }

    function destroy() {
      if (bc) {
        try { bc.close(); } catch (_) {}
        bc = null;
      }
      for (const c of clients) c.destroy();
    }

    return { room, senderId, send, destroy, getStatuses: () => ({ ...statuses }) };
  }

  W.LiveRemoteTransport = {
    createChannel,
    generateRoomCode,
    sanitizeRoom,
    BROKERS,
  };
})(window);
