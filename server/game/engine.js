// DUO CHAOS — authoritative room + match engine.
// In-memory rooms with snapshot persistence (see store.js) and server-driven phase timers.

import { MODES, MODE_IDS } from './modes/index.js';
import { sanitizeName, shuffle } from './helpers.js';

export const AVATARS = [
  'Felix', 'Luna', 'Omar', 'Mimi', 'Zaki', 'Nora', 'Rami', 'Hana',
  'Sami', 'Layla', 'Yara', 'Fadi', 'Jude', 'Kareem', 'Dana', 'Reem',
];
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CODE_LENGTH = 4;
const ROOM_TTL_MS = 1000 * 60 * 60 * 3; // idle rooms are dropped after 3h
const EMPTY_GRACE_MS = 1000 * 60 * 5;
// Test-only knob: scales every step deadline (DUO_TIMER_SCALE=0.01 lets the test suite exercise
// every timeout path in seconds instead of minutes). Always 1 in normal play.
const TIMER_SCALE = (() => {
  const n = Number(process.env.DUO_TIMER_SCALE);
  return Number.isFinite(n) && n > 0 ? n : 1;
})();

const rooms = new Map();
const timers = new Map();
let hooks = { onChange: () => {}, persist: () => {} };
let eventSeq = 0;
let persistTimer = null;

export function setHooks(h) {
  hooks = { ...hooks, ...h };
}

export function getRooms() {
  return rooms;
}

function newCode() {
  for (let attempt = 0; attempt < 1000; attempt++) {
    let code = '';
    for (let i = 0; i < CODE_LENGTH; i++) code += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
    if (!rooms.has(code)) return code;
  }
  throw new Error('Could not allocate a room code');
}

function normPid(pid) {
  const p = String(pid ?? '');
  return /^[A-Za-z0-9_-]{6,64}$/.test(p) ? p : null;
}

function normAvatar(avatar) {
  if (typeof avatar === 'string') {
    const a = avatar.trim();
    if (AVATARS.includes(a)) return a;
    // accept any safe seed/id (new client sends adventurer seeds)
    if (/^[A-Za-z0-9_-]{1,32}$/.test(a)) return a;
  }
  return AVATARS[0];
}

function normCode(code) {
  return String(code ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, CODE_LENGTH);
}

function touch(room) {
  room.updatedAt = Date.now();
}

function queuePersist() {
  if (persistTimer) return;
  persistTimer = setTimeout(() => {
    persistTimer = null;
    try {
      hooks.persist();
    } catch (err) {
      console.error('[persist] failed', err);
    }
  }, 400);
}

/** Notify sockets + schedule a snapshot save. */
function commit(room) {
  touch(room);
  hooks.onChange(room);
  queuePersist();
}

function makePlayer(pid, name, avatar, socketId) {
  return {
    pid,
    name: sanitizeName(name),
    avatar: normAvatar(avatar),
    ready: false,
    connected: true,
    score: 0,
    socketId: socketId || null,
    joinedAt: Date.now(),
  };
}

// ─────────────────────────────── room lifecycle ───────────────────────────────

export function createRoom({ pid, name, avatar, socketId }) {
  const p = normPid(pid);
  if (!p) return { error: 'معرّف اللاعب غير صالح.' };
  const code = newCode();
  const player = makePlayer(p, name, avatar, socketId);
  const room = {
    code,
    phase: 'lobby',
    hostPid: p,
    settings: { length: 6 },
    players: [player],
    match: null,
    event: null,
    winnerPids: [],
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
  rooms.set(code, room);
  commit(room);
  return { room };
}

export function joinRoom({ code, pid, name, avatar, socketId }) {
  const p = normPid(pid);
  if (!p) return { error: 'معرّف اللاعب غير صالح.' };
  const room = rooms.get(normCode(code));
  if (!room) return { error: 'لا توجد غرفة بهذا الرمز. تأكد منه ثم حاول مجدداً.' };

  const existing = room.players.find((pl) => pl.pid === p);
  if (existing) {
    existing.connected = true;
    existing.socketId = socketId || null;
    if (name) existing.name = sanitizeName(name);
    if (avatar) existing.avatar = normAvatar(avatar);
    commit(room);
    return { room };
  }
  if (room.phase !== 'lobby') return { error: 'المباراة بدأت بالفعل. اطلب رمز غرفة جديد!' };
  if (room.players.length >= 2) return { error: 'This room is already full — it is a duo thing. 😌' };

  room.players.push(makePlayer(p, name, avatar, socketId));
  commit(room);
  return { room };
}

export function rejoinRoom({ code, pid, socketId, name, avatar }) {
  const p = normPid(pid);
  if (!p) return { error: 'معرّف اللاعب غير صالح.' };
  const room = rooms.get(normCode(code));
  if (!room) return { error: 'That room has expired.' };
  const player = room.players.find((pl) => pl.pid === p);
  if (!player) return { error: 'You are not seated in that room.' };
  if (typeof name === 'string' && name.trim()) player.name = name.trim().slice(0, 16);
  if (typeof avatar === 'string' && avatar.trim()) player.avatar = avatar.trim().slice(0, 64);
  player.connected = true;
  player.socketId = socketId || null;
  commit(room);
  return { room };
}

/** Socket dropped: keep the seat, flag the player offline. */
export function disconnectBySocket(socketId) {
  for (const room of rooms.values()) {
    const player = room.players.find((pl) => pl.socketId === socketId);
    if (player) {
      player.connected = false;
      player.socketId = null;
      commit(room);
      return room;
    }
  }
  return null;
}

export function leaveRoom(code, pid) {
  const room = rooms.get(normCode(code));
  if (!room) return;
  const player = room.players.find((pl) => pl.pid === pid);
  if (!player) return;

  if (room.phase !== 'lobby' && room.players.length > 1) {
    // Walking out mid-match aborts it; the remaining friend lands back in the lobby.
    abortMatch(room);
    ctx.event(room, `${player.name} غادر الفوضى 🏃`, 'warn');
  }
  room.players = room.players.filter((pl) => pl.pid !== pid);
  if (room.players.length === 0) {
    destroyRoom(room.code);
    return;
  }
  if (room.hostPid === pid) room.hostPid = room.players[0].pid;
  if (room.phase === 'lobby') room.players.forEach((pl) => (pl.ready = false));
  commit(room);
}

function destroyRoom(code) {
  const t = timers.get(code);
  if (t) clearTimeout(t);
  timers.delete(code);
  rooms.delete(code);
  queuePersist();
}

function abortMatch(room) {
  clearTimer(room.code);
  room.phase = 'lobby';
  room.match = null;
  room.winnerPids = [];
  room.players.forEach((pl) => {
    pl.ready = false;
    pl.score = 0;
  });
}

export function updatePlayer(code, pid, { name, avatar }) {
  const room = rooms.get(normCode(code));
  if (!room || room.phase !== 'lobby') return { error: 'Names can only be changed in the lobby.' };
  const player = room.players.find((pl) => pl.pid === pid);
  if (!player) return { error: 'Player not found.' };
  if (name !== undefined) player.name = sanitizeName(name);
  if (avatar !== undefined) player.avatar = normAvatar(avatar);
  commit(room);
  return { room };
}

export function setReady(code, pid, ready) {
  const room = rooms.get(normCode(code));
  if (!room || room.phase !== 'lobby') return;
  const player = room.players.find((pl) => pl.pid === pid);
  if (!player) return;
  player.ready = !!ready;
  // Ready state is also a heartbeat: if their socket dropped but they are clearly here, restore it.
  if (player.ready) player.connected = true;
  commit(room);
}

export function setSettings(code, pid, settings) {
  const room = rooms.get(normCode(code));
  if (!room || room.phase !== 'lobby') return { error: 'Settings are locked right now.' };
  if (room.hostPid !== pid) return { error: 'فقط المضيف يمكنه تغيير طول المباراة.' };
  const length = Number(settings?.length);
  if (length === 4 || length === 6 || length === 7 || length === 8) {
    room.settings.length = (length === 8 || length === 7) ? 6 : length;
    commit(room);
    return { room };
  }
  return { error: 'طول مباراة غير مدعوم.' };
}

export function startMatch(code, pid) {
  const room = rooms.get(normCode(code));
  if (!room || room.phase !== 'lobby') return { error: 'أنت لست في اللوبي.' };
  if (room.hostPid !== pid) return { error: 'فقط المضيف يمكنه بدء الفوضى.' };
  if (room.players.length < 2) return { error: 'تحتاج صديقاً ثانياً أولاً. شارك رمز الغرفة!' };
  if (!room.players.every((pl) => pl.ready)) return { error: 'يجب أن يضغط اللاعبان على "جاهز" أولاً.' };
  beginMatch(room);
  return { room };
}

export function rematch(code, pid) {
  const room = rooms.get(normCode(code));
  if (!room || room.phase !== 'finished') return { error: 'لا توجد مباراة منتهية لإعادتها.' };
  if (room.hostPid !== pid) return { error: 'فقط المضيف يمكنه بدء جولة الإعادة.' };
  beginMatch(room);
  return { room };
}

export function backToLobby(code, pid) {
  const room = rooms.get(normCode(code));
  if (!room || room.phase !== 'finished') return;
  if (room.hostPid !== pid) return;
  abortMatch(room);
  room.event = null;
  commit(room);
}

function beginMatch(room) {
  clearTimer(room.code);
  // Test-only knob: DUO_FORCE_MODES="thisOrThat,whoKnowsWho" pins the round order (unknown ids are ignored).
  const forced = (process.env.DUO_FORCE_MODES || '')
    .split(',')
    .map((s) => s.trim())
    .filter((id) => MODE_IDS.includes(id));
  const length = forced.length ? forced.length : room.settings.length === 4 ? 4 : 6;
  const order = forced.length ? forced : shuffle(MODE_IDS).slice(0, length);
  room.players.forEach((pl) => (pl.score = 0));
  room.phase = 'playing';
  room.winnerPids = [];
  room.event = null;
  room.match = { order, index: 0, round: null, lastSummary: null, history: [] };
  startRound(room);
  commit(room);
}

// ─────────────────────────────── round flow ───────────────────────────────

function startRound(room) {
  const match = room.match;
  const modeId = match.order[match.index];
  const mode = MODES[modeId];
  const round = {
    modeId,
    index: match.index,
    number: match.index + 1,
    total: match.order.length,
    step: 'init',
    stepStartedAt: Date.now(),
    endsAt: null,
    stepSeq: 0,
    data: {},
    gains: Object.fromEntries(room.players.map((p) => [p.pid, 0])),
  };
  match.round = round;
  mode.create(room, round, ctx);
  if (round.step === 'init') throw new Error(`Mode ${modeId} did not initialise a step`);
  schedule(room);
}

function finishRound(room) {
  const round = room.match.round;
  if (!round) return;
  room.match.lastSummary = {
    roundNumber: round.number,
    total: round.total,
    modeId: round.modeId,
    modeName: MODES[round.modeId].name,
    modeEmoji: MODES[round.modeId].emoji,
    gains: { ...round.gains },
    scores: Object.fromEntries(room.players.map((p) => [p.pid, p.score])),
    note: round.data.summaryNote || null,
  };
  room.match.history = room.match.history || [];
  room.match.history.push({
    roundNumber: round.number,
    modeId: round.modeId,
    modeName: MODES[round.modeId].name,
    modeEmoji: MODES[round.modeId].emoji,
    gains: { ...round.gains },
  });
  round.endsAt = null;
  room.match.round = null;
  room.match.index += 1;
  if (room.match.index >= room.match.order.length) {
    finishMatch(room);
  } else {
    startRound(room);
  }
}

function finishMatch(room) {
  clearTimer(room.code);
  room.phase = 'finished';
  const max = Math.max(...room.players.map((p) => p.score));
  room.winnerPids = room.players.filter((p) => p.score === max).map((p) => p.pid);
  room.match.round = null;
  queuePersist();
}

// ─────────────────────────────── timers ───────────────────────────────

function clearTimer(code) {
  const t = timers.get(code);
  if (t) clearTimeout(t);
  timers.delete(code);
}

function schedule(room) {
  clearTimer(room.code);
  const round = room.match?.round;
  if (room.phase !== 'playing' || !round || round.endsAt == null) return;
  const delay = Math.max(0, round.endsAt - Date.now());
  const seq = round.stepSeq;
  const timer = setTimeout(() => {
    timers.delete(room.code);
    const current = room.match?.round;
    if (room.phase !== 'playing' || !current || current.stepSeq !== seq) return;
    if (current.endsAt != null && Date.now() < current.endsAt - 10) {
      schedule(room);
      return;
    }
    runTimeout(room, current);
  }, delay);
  timers.set(room.code, timer);
}

function runTimeout(room, round) {
  try {
    if (round.step === 'summary') {
      finishRound(room);
    } else {
      const mode = MODES[round.modeId];
      mode.timeout(room, round, ctx);
      // Safety net: a timeout handler must move the round forward.
      if (room.match?.round === round && round.step === 'summary') {
        // still fine: summary has its own deadline
      } else if (room.match?.round === round && round.endsAt != null && round.endsAt <= Date.now()) {
        console.error(`[timeout] ${round.modeId}.${round.step} did not advance the round; forcing a summary.`);
        ctx.summary(room, round);
      }
    }
  } catch (err) {
    console.error('[timeout] handler crashed', err);
    const cur = room.match?.round;
    if (cur === round) {
      if (round.step === 'summary') finishRound(room);
      else ctx.summary(room, round);
    }
  }
  commit(room);
  if (room.phase === 'playing') schedule(room);
}

// ─────────────────────────────── actions ───────────────────────────────

export function handleAction(code, pid, action) {
  const room = rooms.get(normCode(code));
  if (!room || room.phase !== 'playing') return false;
  const round = room.match?.round;
  if (!round || !action || typeof action.type !== 'string') return false;
  const mode = MODES[round.modeId];
  let changedFlag = false;
  try {
    changedFlag = mode.action(room, round, pid, action, ctx) === true;
  } catch (err) {
    console.error(`[action] ${round.modeId}.${round.step} crashed`, err);
    return false;
  }
  if (changedFlag) commit(room);
  return changedFlag;
}

// ─────────────────────────────── context handed to modes ───────────────────────────────

const ctx = {
  now: () => Date.now(),

  setStep(room, round, step, ms = null) {
    round.step = step;
    round.stepStartedAt = Date.now();
    const scaled = ms == null ? null : Math.max(40, Math.round(ms * TIMER_SCALE));
    round.endsAt = scaled == null ? null : round.stepStartedAt + scaled;
    round.stepSeq += 1;
    if (room.match?.round === round) schedule(room);
  },

  addScore(room, round, pid, n) {
    if (!n) return;
    const player = room.players.find((p) => p.pid === pid);
    if (!player) return;
    player.score += n;
    round.gains[pid] = (round.gains[pid] || 0) + n;
  },

  event(room, text, kind = 'info') {
    room.event = { id: ++eventSeq, text, kind };
  },

  /** Jump to the generic round-summary screen; the engine advances after the delay. */
  summary(room, round, note = null) {
    if (note) round.data.summaryNote = note;
    ctx.setStep(room, round, 'summary', 8000);
  },

  finishRound(room) {
    finishRound(room);
  },
};

// ─────────────────────────────── state snapshot ───────────────────────────────

export function serialize(room, pid) {
  const round = room.match?.round || null;
  const mode = round ? MODES[round.modeId] : null;
  let view = null;
  if (round && mode) {
    try {
      if (round.step === 'summary') {
        const gains = { ...round.gains };
        const max = Math.max(0, ...Object.values(gains));
        view = {
          kind: 'summary',
          modeId: round.modeId,
          gains,
          winnerPids: max > 0 ? Object.keys(gains).filter((p) => gains[p] === max) : [],
          note: round.data.summaryNote || null,
        };
      } else {
        view = mode.view(room, round, pid);
      }
    } catch (err) {
      console.error(`[view] ${round.modeId}.${round.step} failed`, err);
      view = { kind: 'error' };
    }
  }
  return {
    code: room.code,
    phase: room.phase,
    hostPid: room.hostPid,
    you: pid,
    serverNow: Date.now(),
    settings: { length: room.settings.length },
    players: room.players.map((p) => ({
      pid: p.pid,
      name: p.name,
      avatar: p.avatar,
      ready: p.ready,
      connected: p.connected,
      score: p.score,
      isHost: p.pid === room.hostPid,
    })),
    match: room.match
      ? {
          index: room.match.index,
          total: room.match.order.length,
          order: room.match.order.filter((id)=>MODES[id]).map((id) => ({
            id,
            name: MODES[id].name,
            emoji: MODES[id].emoji,
            tagline: MODES[id].tagline,
            description: MODES[id].description,
          })),
        }
      : null,
    round: round
      ? {
          number: round.number,
          total: round.total,
          modeId: round.modeId,
          mode: {
            id: mode.id,
            name: mode.name,
            emoji: mode.emoji,
            tagline: mode.tagline,
          },
          step: round.step,
          stepStartedAt: round.stepStartedAt,
          endsAt: round.endsAt,
          gains: { ...round.gains },
          view,
        }
      : null,
    lastSummary: room.match?.lastSummary || null,
    history: room.match?.history || [],
    event: room.event || null,
    winnerPids: room.winnerPids || [],
  };
}

// ─────────────────────────────── restore + cleanup ───────────────────────────────

export function restoreRooms(saved) {
  if (!Array.isArray(saved)) return;
  for (const room of saved) {
    if (!room || !room.code || !Array.isArray(room.players)) continue;
    rooms.set(room.code, room);
    for (const pl of room.players) {
      pl.socketId = null;
      pl.connected = false;
    }
    if (room.phase === 'playing' && room.match?.round) {
      // Make sure a restored round still has a valid timer target.
      schedule(room);
    }
  }
}

export function cleanupRooms() {
  const now = Date.now();
  for (const room of [...rooms.values()]) {
    const anyConnected = room.players.some((p) => p.connected);
    const idle = now - (room.updatedAt || room.createdAt || 0);
    if ((!anyConnected && idle > 1000 * 60 * 30) || (room.players.length === 0 && idle > EMPTY_GRACE_MS) || idle > ROOM_TTL_MS) {
      destroyRoom(room.code);
    }
  }
}
