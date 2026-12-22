// DUO CHAOS server — Express (static client + health API) + Socket.IO realtime game transport.
import express from 'express';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Server } from 'socket.io';
import {
  createRoom,
  joinRoom,
  rejoinRoom,
  disconnectBySocket,
  leaveRoom,
  updatePlayer,
  setReady,
  setSettings,
  startMatch,
  rematch,
  backToLobby,
  handleAction,
  serialize,
  setHooks,
  getRooms,
  restoreRooms,
  cleanupRooms,
} from './game/engine.js';
import { loadRooms, saveRooms } from './store.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');
const PORT = Number(process.env.PORT) || 3000;

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: true, methods: ['GET', 'POST'] },
  pingInterval: 10000,
  pingTimeout: 8000,
});

app.disable('x-powered-by');

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, app: 'duo-chaos', rooms: getRooms().size, uptime: Math.round(process.uptime()) });
});

// Room preview used by the join screen (does NOT expose any private game data).
app.get('/api/rooms/:code', (req, res) => {
  const code = String(req.params.code || '').toUpperCase();
  const room = getRooms().get(code);
  if (!room) {
    res.status(404).json({ exists: false, error: 'Room not found' });
    return;
  }
  res.json({
    exists: true,
    phase: room.phase,
    full: room.players.length >= 2,
    players: room.players.map((p) => ({ name: p.name, avatar: p.avatar, connected: p.connected })),
  });
});

// ── hooks: broadcast snapshots + snapshot persistence ──
setHooks({
  onChange(room) {
    for (const player of room.players) {
      if (player.socketId) {
        io.to(player.socketId).emit('state', serialize(room, player.pid));
      }
    }
  },
  persist() {
    saveRooms(getRooms());
  },
});

// ── restore persisted rooms (after crash/restart or redeploy) ──
restoreRooms(loadRooms());

// ── serve built client in production ──
if (fs.existsSync(path.join(DIST, 'index.html'))) {
  app.use(express.static(DIST, { index: false, maxAge: '1h' }));
  app.use((req, res, next) => {
    if (req.method !== 'GET') return next();
    if (req.path.startsWith('/api') || req.path.startsWith('/socket.io')) return next();
    res.sendFile(path.join(DIST, 'index.html'));
  });
} else {
  app.get('/', (_req, res) => {
    res
      .status(200)
      .type('html')
      .send('<h1>DUO CHAOS server is running</h1><p>The client is not built yet. Run <code>npm run dev</code> (Vite on :5173) or <code>npm run build && npm start</code>.</p>');
  });
}

// ── sockets ──
const REACTIONS = ['😂', '😭', '🤯', '❤️', '🙄', '🔥'];
let reactionSeq = 0;

function reply(ack, payload) {
  if (typeof ack === 'function') ack(payload);
}

function fail(ack, error) {
  reply(ack, { ok: false, error });
}

io.on('connection', (socket) => {
  socket.data.lastReactionAt = 0;

  const seat = (room, pid) => {
    socket.join(room.code);
    socket.data.code = room.code;
    socket.data.pid = pid;
  };

  const requireSeat = () => {
    const { code, pid } = socket.data;
    if (!code || !pid) return null;
    return { code, pid };
  };

  socket.on('room:create', (payload, ack) => {
    try {
      const pid = payload?.pid;
      if (socket.data.code) leaveCurrentSeat();
      const result = createRoom({ pid, name: payload?.name, avatar: payload?.avatar, socketId: socket.id });
      if (result.error) return fail(ack, result.error);
      seat(result.room, pid);
      reply(ack, { ok: true, code: result.room.code, state: serialize(result.room, pid) });
    } catch (err) {
      console.error('[room:create]', err);
      fail(ack, 'Could not create the room. Please try again.');
    }
  });

  socket.on('room:join', (payload, ack) => {
    try {
      const pid = payload?.pid;
      if (socket.data.code) leaveCurrentSeat(payload?.code);
      const result = joinRoom({ code: payload?.code, pid, name: payload?.name, avatar: payload?.avatar, socketId: socket.id });
      if (result.error) return fail(ack, result.error);
      seat(result.room, pid);
      reply(ack, { ok: true, code: result.room.code, state: serialize(result.room, pid) });
    } catch (err) {
      console.error('[room:join]', err);
      fail(ack, 'Could not join the room. Please try again.');
    }
  });

  socket.on('room:rejoin', (payload, ack) => {
    try {
      const pid = payload?.pid;
      const result = rejoinRoom({ code: payload?.code, pid, socketId: socket.id, name: payload?.name, avatar: payload?.avatar });
      if (result.error) return fail(ack, result.error);
      seat(result.room, pid);
      reply(ack, { ok: true, code: result.room.code, state: serialize(result.room, pid) });
    } catch (err) {
      console.error('[room:rejoin]', err);
      fail(ack, 'Could not reconnect to the room.');
    }
  });

  socket.on('room:leave', (_payload, ack) => {
    const s = requireSeat();
    if (s) {
      leaveRoom(s.code, s.pid);
      socket.leave(s.code);
      socket.data.code = null;
      socket.data.pid = null;
    }
    reply(ack, { ok: true });
  });

  socket.on('room:status', (payload, ack) => {
    try {
      const code = String(payload?.code || '').toUpperCase();
      const room = getRooms().get(code);
      if (!room) return reply(ack, { ok: true, exists: false });
      const existing = payload?.pid && room.players.some((p) => p.pid === payload.pid);
      reply(ack, {
        ok: true,
        exists: true,
        phase: room.phase,
        full: room.players.length >= 2,
        seated: !!existing,
        players: room.players.map((p) => ({ name: p.name, avatar: p.avatar })),
      });
    } catch {
      reply(ack, { ok: false });
    }
  });

  socket.on('player:update', (payload, ack) => {
    const s = requireSeat();
    if (!s) return fail(ack, 'You are not in a room.');
    const result = updatePlayer(s.code, s.pid, { name: payload?.name, avatar: payload?.avatar });
    if (result.error) return fail(ack, result.error);
    reply(ack, { ok: true });
  });

  socket.on('player:ready', (payload, ack) => {
    const s = requireSeat();
    if (!s) return fail(ack, 'You are not in a room.');
    setReady(s.code, s.pid, !!payload?.ready);
    reply(ack, { ok: true });
  });

  socket.on('room:settings', (payload, ack) => {
    const s = requireSeat();
    if (!s) return fail(ack, 'You are not in a room.');
    const result = setSettings(s.code, s.pid, { length: payload?.length });
    if (result.error) return fail(ack, result.error);
    reply(ack, { ok: true });
  });

  socket.on('game:start', (_payload, ack) => {
    const s = requireSeat();
    if (!s) return fail(ack, 'You are not in a room.');
    const result = startMatch(s.code, s.pid);
    if (result.error) return fail(ack, result.error);
    reply(ack, { ok: true });
  });

  socket.on('game:rematch', (_payload, ack) => {
    const s = requireSeat();
    if (!s) return fail(ack, 'You are not in a room.');
    const result = rematch(s.code, s.pid);
    if (result.error) return fail(ack, result.error);
    reply(ack, { ok: true });
  });

  socket.on('game:lobby', (_payload, ack) => {
    const s = requireSeat();
    if (!s) return fail(ack, 'You are not in a room.');
    backToLobby(s.code, s.pid);
    reply(ack, { ok: true });
  });

  socket.on('game:action', (payload, ack) => {
    const s = requireSeat();
    if (!s) return fail(ack, 'You are not in a room.');
    const ok = handleAction(s.code, s.pid, payload?.action);
    reply(ack, { ok });
  });

  socket.on('reaction', (payload) => {
    const s = requireSeat();
    if (!s) return;
    const emoji = payload?.emoji;
    if (!REACTIONS.includes(emoji)) return;
    const now = Date.now();
    if (now - socket.data.lastReactionAt < 250) return;
    socket.data.lastReactionAt = now;
    const room = getRooms().get(s.code);
    const player = room?.players.find((p) => p.pid === s.pid);
    if (!room || !player) return;
    io.to(room.code).emit('reaction', { id: ++reactionSeq, pid: s.pid, name: player.name, emoji });
  });

  socket.on('disconnect', () => {
    disconnectBySocket(socket.id);
  });

  function leaveCurrentSeat() {
    const s = requireSeat();
    if (s) {
      leaveRoom(s.code, s.pid);
      socket.leave(s.code);
      socket.data.code = null;
      socket.data.pid = null;
    }
  }
});

// ── housekeeping ──
setInterval(() => {
  try {
    cleanupRooms();
  } catch (err) {
    console.error('[cleanup]', err);
  }
}, 1000 * 60 * 10).unref();

function localAddresses() {
  const out = [];
  for (const list of Object.values(os.networkInterfaces())) {
    for (const net of list || []) {
      if (net.family === 'IPv4' && !net.internal) out.push(net.address);
    }
  }
  return out;
}

server.listen(PORT, '0.0.0.0', () => {
  console.log(`\n🎪 DUO CHAOS server running on http://localhost:${PORT}`);
  const hasDist = fs.existsSync(path.join(DIST, 'index.html'));
  if (hasDist) {
    for (const ip of localAddresses()) console.log(`   📱 On your Wi-Fi: http://${ip}:${PORT}`);
  } else {
    console.log('   Client not built. Dev mode: run "npm run dev" and open http://localhost:5173');
  }
  console.log('');
});
