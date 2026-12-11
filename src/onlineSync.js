// Zero-dependency MQTT 3.1.1 over WebSocket (WSS) + BroadcastChannel hybrid sync
// Enables real-time cross-device Online Multiplayer & Play a Friend without a custom backend.

const BROKERS = [
  'wss://broker.emqx.io:8084/mqtt',
  'wss://broker.hivemq.com:8884/mqtt',
];

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

function encodeUtf8(str) {
  const bytes = textEncoder.encode(str);
  const out = new Uint8Array(2 + bytes.length);
  out[0] = (bytes.length >> 8) & 0xff;
  out[1] = bytes.length & 0xff;
  out.set(bytes, 2);
  return out;
}

function encodeRemainingLength(len) {
  const out = [];
  let x = len;
  do {
    let d = x % 128;
    x = Math.floor(x / 128);
    if (x > 0) d |= 0x80;
    out.push(d);
  } while (x > 0);
  return new Uint8Array(out);
}

function concatBytes(...arrays) {
  const total = arrays.reduce((sum, a) => sum + a.length, 0);
  const res = new Uint8Array(total);
  let offset = 0;
  for (const a of arrays) {
    res.set(a, offset);
    offset += a.length;
  }
  return res;
}

function buildConnectPacket(clientId, willTopic, willPayload) {
  const proto = encodeUtf8('MQTT');
  const level = new Uint8Array([4]);
  const hasWill = Boolean(willTopic && willPayload);
  const flags = new Uint8Array([hasWill ? 0x06 : 0x02]);
  const keepAlive = new Uint8Array([0, 30]);
  const varHeader = concatBytes(proto, level, flags, keepAlive);

  const cidBytes = encodeUtf8(clientId);
  const payload = hasWill
    ? concatBytes(cidBytes, encodeUtf8(willTopic), encodeUtf8(willPayload))
    : cidBytes;

  const rem = encodeRemainingLength(varHeader.length + payload.length);
  return concatBytes(new Uint8Array([0x10]), rem, varHeader, payload);
}

function buildSubscribePacket(packetId, topics) {
  const pid = new Uint8Array([(packetId >> 8) & 0xff, packetId & 0xff]);
  const parts = [pid];
  for (const t of topics) {
    parts.push(encodeUtf8(t), new Uint8Array([0]));
  }
  const body = concatBytes(...parts);
  return concatBytes(new Uint8Array([0x82]), encodeRemainingLength(body.length), body);
}

function buildPublishPacket(topic, message) {
  const body = concatBytes(encodeUtf8(topic), textEncoder.encode(message));
  return concatBytes(new Uint8Array([0x30]), encodeRemainingLength(body.length), body);
}

class MqttWsClient {
  constructor({ clientId, willTopic = null, willPayload = null, onConnect, onMessage, onStatus }) {
    this.clientId = clientId;
    this.willTopic = willTopic;
    this.willPayload = willPayload;
    this.onConnect = onConnect;
    this.onMessage = onMessage;
    this.onStatus = onStatus;
    this.ws = null;
    this.closed = false;
    this.connected = false;
    this.brokerIdx = 0;
    this.packetId = 1;
    this.buffer = new Uint8Array(0);
    this.pingTimer = null;
    this.connectTimer = null;
    this.reconnectTimer = null;
    this.subscribedTopics = new Set();
    this.outbox = [];
  }

  connect() {
    if (this.closed) return;
    const url = BROKERS[this.brokerIdx % BROKERS.length];
    this.onStatus?.('connecting');
    try {
      const ws = new WebSocket(url, ['mqtt']);
      ws.binaryType = 'arraybuffer';
      this.ws = ws;

      clearTimeout(this.connectTimer);
      this.connectTimer = setTimeout(() => {
        if (!this.connected && !this.closed) {
          try { ws.close(); } catch {}
        }
      }, 5000);

      ws.onopen = () => {
        if (this.closed || this.ws !== ws) return;
        ws.send(buildConnectPacket(this.clientId, this.willTopic, this.willPayload));
      };

      ws.onmessage = (evt) => {
        if (this.closed || this.ws !== ws) return;
        const chunk = new Uint8Array(evt.data);
        this.buffer = concatBytes(this.buffer, chunk);
        this._drainBuffer();
      };

      ws.onerror = () => {};

      ws.onclose = () => {
        clearTimeout(this.connectTimer);
        clearInterval(this.pingTimer);
        const wasConnected = this.connected;
        this.connected = false;
        if (this.closed) return;
        this.onStatus?.(wasConnected ? 'reconnecting' : 'connecting');
        if (!wasConnected) this.brokerIdx += 1;
        clearTimeout(this.reconnectTimer);
        this.reconnectTimer = setTimeout(() => this.connect(), wasConnected ? 1200 : 800);
      };
    } catch {
      this.brokerIdx += 1;
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = setTimeout(() => this.connect(), 1500);
    }
  }

  _drainBuffer() {
    while (this.buffer.length >= 2) {
      const header = this.buffer[0];
      let multiplier = 1;
      let remLen = 0;
      let idx = 1;
      let completeHeader = false;
      while (idx < this.buffer.length) {
        const encodedByte = this.buffer[idx++];
        remLen += (encodedByte & 127) * multiplier;
        multiplier *= 128;
        if ((encodedByte & 128) === 0) {
          completeHeader = true;
          break;
        }
        if (idx > 4) break;
      }
      if (!completeHeader || this.buffer.length < idx + remLen) break;

      const body = this.buffer.slice(idx, idx + remLen);
      this.buffer = this.buffer.slice(idx + remLen);
      this._handlePacket(header, body);
    }
  }

  _handlePacket(header, body) {
    const type = header & 0xf0;
    if (type === 0x20) {
      if (body.length >= 2 && body[1] === 0) {
        clearTimeout(this.connectTimer);
        this.connected = true;
        this.onStatus?.('connected');
        if (this.subscribedTopics.size > 0) {
          this.ws?.send(buildSubscribePacket(++this.packetId, Array.from(this.subscribedTopics)));
        }
        while (this.outbox.length > 0 && this.ws?.readyState === WebSocket.OPEN) {
          const item = this.outbox.shift();
          try {
            this.ws.send(buildPublishPacket(item.topic, item.payload));
          } catch {
            this.outbox.unshift(item);
            break;
          }
        }
        clearInterval(this.pingTimer);
        this.pingTimer = setInterval(() => {
          if (this.ws?.readyState === WebSocket.OPEN) {
            this.ws.send(new Uint8Array([0xc0, 0x00]));
          }
        }, 20000);
        this.onConnect?.();
      }
    } else if (type === 0x30) {
      if (body.length < 2) return;
      const qos = (header >> 1) & 0x03;
      const topicLen = (body[0] << 8) | body[1];
      let pos = 2 + topicLen;
      if (pos > body.length) return;
      const topic = textDecoder.decode(body.slice(2, pos));
      if (qos > 0) pos += 2;
      const payload = textDecoder.decode(body.slice(pos));
      this.onMessage?.(topic, payload);
    }
  }

  subscribe(topic) {
    this.subscribedTopics.add(topic);
    if (this.connected && this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(buildSubscribePacket(++this.packetId, [topic]));
    }
  }

  publish(topic, obj) {
    const payload = typeof obj === 'string' ? obj : JSON.stringify(obj);
    if (!this.connected || this.ws?.readyState !== WebSocket.OPEN) {
      if (this.outbox.length >= 50) this.outbox.shift();
      this.outbox.push({ topic, payload });
      return false;
    }
    try {
      this.ws.send(buildPublishPacket(topic, payload));
      return true;
    } catch {
      if (this.outbox.length >= 50) this.outbox.shift();
      this.outbox.push({ topic, payload });
      return false;
    }
  }

  close() {
    this.closed = true;
    clearTimeout(this.connectTimer);
    clearTimeout(this.reconnectTimer);
    clearInterval(this.pingTimer);
    if (this.ws) {
      try {
        if (this.ws.readyState === WebSocket.OPEN) {
          this.ws.send(new Uint8Array([0xe0, 0x00]));
        }
        this.ws.close();
      } catch {}
      this.ws = null;
    }
  }
}

export function createRoomSession({ roomCode, clientId, onStatus, onMessage }) {
  const topic = `veritas/chess/room/v1/${roomCode}`;
  const seen = new Set();
  let seq = 0;

  let bc = null;
  if (typeof BroadcastChannel !== 'undefined') {
    try {
      bc = new BroadcastChannel(`chess_room_${roomCode}`);
      bc.onmessage = (e) => handleRaw(e.data);
    } catch {}
  }

  function handleRaw(data) {
    if (!data || typeof data !== 'object') return;
    if (data.clientId === clientId) return;
    if (data.msgId) {
      if (seen.has(data.msgId)) return;
      seen.add(data.msgId);
      if (seen.size > 400) {
        const first = seen.values().next().value;
        seen.delete(first);
      }
    }
    onMessage?.(data);
  }

  const willPayload = JSON.stringify({ type: 'leave', clientId, msgId: `${clientId}-lwt` });
  const mqtt = new MqttWsClient({
    clientId: `vrt_${clientId}_${Math.random().toString(36).slice(2, 6)}`,
    willTopic: topic,
    willPayload,
    onStatus,
    onConnect: () => {
      onStatus?.('connected');
    },
    onMessage: (_t, raw) => {
      try {
        handleRaw(JSON.parse(raw));
      } catch {}
    },
  });

  mqtt.subscribe(topic);
  mqtt.connect();

  return {
    send(payload) {
      const msg = { ...payload, clientId, msgId: `${clientId}-${++seq}` };
      try { bc?.postMessage(msg); } catch {}
      mqtt.publish(topic, msg);
    },
    close() {
      try {
        const bye = { type: 'leave', clientId, msgId: `${clientId}-${++seq}` };
        bc?.postMessage(bye);
        mqtt.publish(topic, bye);
      } catch {}
      try { bc?.close(); } catch {}
      mqtt.close();
    },
  };
}

export function createLobbySession({ clientId, onStatus, onMessage }) {
  const topic = 'veritas/chess/lobby/v1';
  const seen = new Set();
  let seq = 0;

  let bc = null;
  if (typeof BroadcastChannel !== 'undefined') {
    try {
      bc = new BroadcastChannel('veritas_chess_lobby_v1');
      bc.onmessage = (e) => handleRaw(e.data);
    } catch {}
  }

  function handleRaw(data) {
    if (!data || typeof data !== 'object') return;
    if (data.clientId === clientId) return;
    if (data.msgId) {
      if (seen.has(data.msgId)) return;
      seen.add(data.msgId);
      if (seen.size > 300) {
        const first = seen.values().next().value;
        seen.delete(first);
      }
    }
    onMessage?.(data);
  }

  const mqtt = new MqttWsClient({
    clientId: `vrtl_${clientId}_${Math.random().toString(36).slice(2, 6)}`,
    onStatus,
    onMessage: (_t, raw) => {
      try {
        handleRaw(JSON.parse(raw));
      } catch {}
    },
  });

  mqtt.subscribe(topic);
  mqtt.connect();

  return {
    send(payload) {
      const msg = { ...payload, clientId, msgId: `${clientId}-${++seq}` };
      try { bc?.postMessage(msg); } catch {}
      mqtt.publish(topic, msg);
    },
    close() {
      try { bc?.close(); } catch {}
      mqtt.close();
    },
  };
}
