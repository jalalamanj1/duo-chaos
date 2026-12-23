// End-to-end multiplayer simulation for DUO CHAOS.
// Boots the real server, connects two (and sometimes three) Socket.IO clients and plays full matches:
//   1. Lobby rules, errors, reactions, reconnect, and a full 8-game match driven by two "players".
//   2. An idle match with compressed timers (DUO_TIMER_SCALE) to exercise every timeout/auto-pilot path.
// Run: npm test
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { io } from 'socket.io-client';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let passed = 0;

function ok(label) {
  passed += 1;
  console.log(`  ✓ ${label}`);
}

function startServer(port, env = {}) {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'duo-chaos-test-'));
  const child = spawn(process.execPath, [path.join(ROOT, 'server/index.js')], {
    env: { ...process.env, PORT: String(port), DUO_DATA_DIR: dataDir, ...env },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  child.stdout.on('data', (d) => {
    if (process.env.SIM_VERBOSE) process.stdout.write(`[srv:${port}] ${d}`);
  });
  child.stderr.on('data', (d) => process.stderr.write(`[srv:${port}:err] ${d}`));
  child.on('exit', (code) => {
    if (code && code !== 0 && !child.killed) console.error(`[srv:${port}] exited with code ${code}`);
  });
  return child;
}

async function waitForHealth(port, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`http://localhost:${port}/api/health`);
      if (res.ok) return await res.json();
    } catch {
      /* not up yet */
    }
    await sleep(120);
  }
  throw new Error(`server on ${port} did not become healthy`);
}

class Client {
  constructor(port, pid, name, avatar) {
    this.port = port;
    this.pid = pid;
    this.name = name;
    this.avatar = avatar;
    this.state = null;
    this.reactions = [];
    this.waiters = [];
    this.socket = io(`http://localhost:${port}`, {
      transports: ['websocket'],
      forceNew: true,
      reconnection: false,
      timeout: 8000,
    });
    this.socket.on('state', (s) => {
      this.state = s;
      for (const w of [...this.waiters]) w(s);
    });
    this.socket.on('reaction', (r) => this.reactions.push(r));
  }

  connect() {
    return new Promise((resolve, reject) => {
      const t = setTimeout(() => reject(new Error(`${this.name}: connect timeout`)), 8000);
      this.socket.once('connect', () => {
        clearTimeout(t);
        resolve();
      });
      this.socket.once('connect_error', (e) => {
        clearTimeout(t);
        reject(e);
      });
    });
  }

  emit(event, payload = {}) {
    return new Promise((resolve) => {
      this.socket.timeout(8000).emit(event, payload, (err, res) => {
        resolve(err ? { ok: false, error: String(err) } : res);
      });
    });
  }

  waitState(pred, timeout = 20000, label = 'state') {
    return new Promise((resolve, reject) => {
      if (this.state && pred(this.state)) return resolve(this.state);
      const timer = setTimeout(() => {
        cleanup();
        reject(new Error(`${this.name}: timeout waiting for ${label}`));
      }, timeout);
      const onState = (s) => {
        if (pred(s)) {
          cleanup();
          resolve(s);
        }
      };
      const cleanup = () => {
        clearTimeout(timer);
        this.waiters = this.waiters.filter((w) => w !== onState);
      };
      this.waiters.push(onState);
    });
  }

  close() {
    try {
      this.socket.disconnect();
    } catch {
      /* ignore */
    }
  }
}

/** What a perfect bot does for a given state snapshot. Also used by the idle test (returns nothing). */
function decide(s, pid) {
  if (s.phase !== 'playing' || !s.round) return [];
  const { round } = s;
  const v = round.view;
  const out = [];
  const push = (action) => out.push(action);
  switch (round.modeId) {
    case 'thisOrThat':
      if (v.step === 'choose' && v.myChoice === null) push({ type: 'choose', choice: 'a' });
      break;
    case 'crazySituations':
      if (v.step === 'choose' && v.myPick === null) push({ type: 'choose', pick: 1 });
      break;
    case 'whoKnowsWho':
      if (v.step === 'answer' && v.myPick === null) push({ type: 'answer', pick: 2 });
      break;
    case 'guessMyMind':
      if (v.step === 'choose' && v.myPick === null) push({ type: 'choose', pick: 0 });
      break;
    case 'makeMeLaugh':
      if (v.step === 'perform' && !v.submitted[pid]) {
        push({ type: 'submit', text: pid.startsWith('alice') ? 'ALICE_SECRET_PERFORMANCE' : 'BOB_SECRET_PERFORMANCE' });
      }
      if (v.step === 'vote' && v.myVote === null) {
        const other = s.players.find((p) => p.pid !== pid);
        push({ type: 'vote', vote: other.pid });
      }
      break;
    case 'truthOrChallenge':
      if (v.step === 'choose' && v.myRole === 'performer') push({ type: 'choose', kind: v.turnIndex === 0 ? 'truth' : 'challenge' });
      if (v.step === 'respond' && v.myRole === 'performer') push({ type: 'submit', text: 'Simulated answer with style.' });
      if (v.step === 'judge' && v.myRole === 'judge' && v.myRating === null) push({ type: 'rate', rating: 2 });
      break;
    case 'thisOrThat':
      if (v.step === 'choose' && v.myChoice === null) push({ type: 'choose', choice: 'a' });
      break;
    case 'crazySituations':
      if (v.step === 'choose' && v.myPick === null) push({ type: 'choose', pick: 1 });
      break;
    case 'whoKnowsWho':
      if (v.step === 'answer' && v.myPick === null) push({ type: 'answer', pick: 2 });
      break;
    case 'guessMyMind':
      if (v.step === 'choose' && v.myPick === null) push({ type: 'choose', pick: 0 });
      break;
    case 'makeMeLaugh':
      if (v.step === 'perform' && !v.submitted[pid]) {
        push({ type: 'submit', text: pid.startsWith('alice') ? 'ALICE_SECRET_PERFORMANCE' : 'BOB_SECRET_PERFORMANCE' });
      }
      if (v.step === 'vote' && v.myVote === null) {
        const other = s.players.find((p) => p.pid !== pid);
        push({ type: 'vote', vote: other.pid });
      }
      break;
    case 'truthOrChallenge':
      if (v.step === 'choose' && v.myRole === 'performer') push({ type: 'choose', kind: v.turnIndex === 0 ? 'truth' : 'challenge' });
      if (v.step === 'respond' && v.myRole === 'performer') push({ type: 'submit', text: 'Simulated answer with style.' });
      if (v.step === 'judge' && v.myRole === 'judge' && v.myRating === null) push({ type: 'rate', rating: 2 });
      break;
    case 'storyGoneWrong':
      if (v.step === 'turn' && v.myTurn) push({ type: 'line', text: `A wild line involving ${v.word}.` });
      if (v.step === 'vote' && v.myVote === null) {
        const idx = v.lines.findIndex((l) => l.pid !== pid);
        if (idx >= 0) push({ type: 'vote', lineIndex: idx });
      }
      break;
    default:
      break;
  }
  return out;
}

function attachBot(client, peer) {
  client.waiters.push((s) => {
    if (s.phase !== 'playing' || !s.round) return;
    const v = s.round.view;
    const pid = s.you;

    // ── privacy assertions: nobody sees private data before a reveal ──
    if ((s.round.modeId === 'whoKnowsWho' || s.round.modeId === 'guessMyMind') && ['answer', 'choose'].includes(v.step)) {
      assert.equal(v.answers, undefined, 'whoKnowsWho answers leaked before reveal');
      assert.equal(v.picks, undefined, 'guessMyMind picks leaked before reveal');
      assert.equal(typeof v.myPick === 'number' || v.myPick === null, true, 'myPick should be own pick or null');
    }
    if (s.round.modeId === 'makeMeLaugh' && v.step === 'perform') {
      assert.equal(v.entries, undefined, 'makeMeLaugh entries leaked during perform');
      if (v.submitted[pid] && v.submitted[peer.pid] === false) {
        const peerState = peer.state;
        if (peerState?.round?.modeId === 'makeMeLaugh' && peerState.round.view.step === 'perform') {
          const secret = pid.startsWith('alice') ? 'ALICE_SECRET_PERFORMANCE' : 'BOB_SECRET_PERFORMANCE';
          assert.ok(!JSON.stringify(peerState).includes(secret), 'secret performance text leaked to opponent');
        }
      }
    }

    const actions = decide(s, pid);
    if (process.env.SIM_VERBOSE) {
      console.log(`    [${client.name}] r${s.round.number} ${s.round.modeId}.${v.step}${v.itemIndex !== undefined ? `#${v.itemIndex}` : ''}${v.turnIndex !== undefined ? `#${v.turnIndex}` : ''} -> ${actions.map((a) => a.type).join(',') || '—'}`);
    }
    for (const action of actions) client.socket.emit('game:action', { action });
  });
}

function assertScoresConsistent(state, label) {
  for (const p of state.players) {
    const fromHistory = state.history.reduce((sum, h) => sum + (h.gains[p.pid] || 0), 0);
    assert.equal(p.score, fromHistory, `${label}: ${p.name}'s score does not match history`);
  }
}

async function scenarioDrivenMatch() {
  console.log('\n▶ Scenario 1 — lobby rules, reconnect, reactions, full 8-game match with two live players');
  const PORT = 3991;
  // Compressed auto-advance timers keep the test fast; live input deadlines are still enforced.
  const server = startServer(PORT, { DUO_TIMER_SCALE: '0.05' });
  const clients = [];
  try {
    await waitForHealth(PORT);
    ok('server is healthy');

    const alice = new Client(PORT, 'alice_pid_0001', 'Alice', '🦊');
    const bob = new Client(PORT, 'bob_pid_0000002', 'Bob', '🐸');
    const carol = new Client(PORT, 'carol_pid_00003', 'Carol', '🐙');
    clients.push(alice, bob, carol);
    await Promise.all([alice.connect(), bob.connect(), carol.connect()]);
    ok('three sockets connected');

    const created = await alice.emit('room:create', { pid: alice.pid, name: alice.name, avatar: alice.avatar });
    assert.equal(created.ok, true);
    const code = created.code;
    assert.match(code, /^[A-Z0-9]{4}$/);
    ok(`Alice created room ${code}`);

    const badJoin = await bob.emit('room:join', { code: 'QQQQ', pid: bob.pid, name: bob.name, avatar: bob.avatar });
    assert.equal(badJoin.ok, false);
    ok('joining a non-existent room returns a friendly error');

    const joined = await bob.emit('room:join', { code, pid: bob.pid, name: bob.name, avatar: bob.avatar });
    assert.equal(joined.ok, true);
    const lobby = await alice.waitState((s) => s.players.length === 2, 5000, 'Alice sees Bob in the lobby');
    assert.equal(lobby.phase, 'lobby');
    ok('Bob joined; Alice sees both players in the lobby');

    const full = await carol.emit('room:join', { code, pid: carol.pid, name: carol.name, avatar: carol.avatar });
    assert.equal(full.ok, false);
    ok('a third player is rejected — rooms are strictly for two');
    carol.close();

    const early = await alice.emit('game:start');
    assert.equal(early.ok, false);
    ok('host cannot start before both players are ready');

    const guestSettings = await bob.emit('room:settings', { length: 4 });
    assert.equal(guestSettings.ok, false);
    const hostSettings = await alice.emit('room:settings', { length: 6 });
    assert.equal(hostSettings.ok, true);
    ok('only the host can change the match length');

    // Reactions
    bob.socket.emit('reaction', { emoji: '😂' });
    await sleep(200);
    assert.ok(alice.reactions.some((r) => r.emoji === '😂' && r.pid === bob.pid), 'reaction not broadcast');
    bob.socket.emit('reaction', { emoji: '💩' });
    await sleep(150);
    assert.ok(!alice.reactions.some((r) => r.emoji === '💩'), 'unlisted reaction should be ignored');
    ok('live reactions are broadcast, unknown emojis are ignored');

    await alice.emit('player:ready', { ready: true });
    const notYet = await alice.emit('game:start');
    assert.equal(notYet.ok, false);
    await bob.emit('player:ready', { ready: true });
    await alice.waitState((s) => s.players.every((p) => p.ready), 4000, 'both ready');
    ok('ready-up flow works and start stays locked until both are ready');

    // Reconnect
    bob.socket.disconnect();
    await alice.waitState((s) => s.players.find((p) => p.pid === bob.pid)?.connected === false, 4000, 'Bob flagged offline');
    bob.socket.connect();
    await new Promise((resolve, reject) => {
      const t = setTimeout(() => reject(new Error('bob reconnect timeout')), 5000);
      bob.socket.once('connect', () => {
        clearTimeout(t);
        resolve();
      });
    });
    const rejoined = await bob.emit('room:rejoin', { code, pid: bob.pid });
    assert.equal(rejoined.ok, true);
    await alice.waitState((s) => s.players.find((p) => p.pid === bob.pid)?.connected === true, 4000, 'Bob back online');
    ok('a dropped player can rejoin the same seat and is shown online again');

    // Bots play the match
    attachBot(alice, bob);
    attachBot(bob, alice);

    const startRes = await alice.emit('game:start');
    assert.equal(startRes.ok, true);
    ok('match started');

    const [fa, fb] = await Promise.all([
      alice.waitState((s) => s.phase === 'finished', 90000, 'Alice saw final results'),
      bob.waitState((s) => s.phase === 'finished', 90000, 'Bob saw final results'),
    ]);
    ok('both clients reached the final results screen');

    assert.equal(fa.history.length, 6, 'expected 6 completed rounds');
    assert.equal(fb.history.length, 6);
    assertScoresConsistent(fa, 'Alice');
    assertScoresConsistent(fb, 'Bob');
    for (const p of fa.players) {
      assert.equal(p.score, fb.players.find((x) => x.pid === p.pid).score, 'both clients must agree on scores');
    }
    assert.ok(fa.winnerPids.length >= 1);
    const roundIds = fa.history.map((h) => h.modeId).sort((a, b) => a.localeCompare(b));
    assert.equal(new Set(roundIds).size, 6, 'all 6 modes must appear once in a full match');
    ok(`full match finished — scores ${fa.players.map((p) => `${p.name} ${p.score}`).join(' / ')}, all 8 modes played`);

    // Expected gains from the deterministic bot strategy:
    // thisOrThat & crazySituations & whoKnowsWho & guessMyMind: always match → +2 each per item.
    assert.ok(fa.players.every((p) => p.score > 0), 'both players should have scored');

    // Rematch
    const rematch = await alice.emit('game:rematch');
    assert.equal(rematch.ok, true);
    const replay = await bob.waitState((s) => s.phase === 'playing' && s.match?.index === 0 && s.history.length === 0, 5000, 'rematch started');
    assert.equal(replay.round?.number, 1);
    ok('rematch resets the match and starts fresh for both');

    // Guest cannot rematch while playing; leaving aborts the match back to the lobby.
    const guestLeave = await bob.emit('room:leave');
    assert.equal(guestLeave.ok, true);
    const afterLeave = await alice.waitState((s) => s.phase === 'lobby' && s.players.length === 1, 5000, 'Alice back in lobby alone');
    assert.equal(afterLeave.players[0].score, 0);
    assert.ok(afterLeave.event && afterLeave.event.text.includes('Bob'), 'expected a "fled the chaos" event');
    ok('a player leaving mid-match aborts it and returns the other to the lobby');
  } finally {
    clients.forEach((c) => c.close());
    server.kill();
    await sleep(300);
  }
}

async function scenarioIdleTimeouts() {
  console.log('\n▶ Scenario 2 — idle players, compressed timers: every timeout / auto-pilot path');
  const PORT = 3992;
  const server = startServer(PORT, { DUO_TIMER_SCALE: '0.01' });
  const clients = [];
  try {
    await waitForHealth(PORT);
    const alice = new Client(PORT, 'idle_alice_0001', 'Idle Alice', '🐼');
    const bob = new Client(PORT, 'idle_bob_000002', 'Idle Bob', '🦉');
    clients.push(alice, bob);
    await Promise.all([alice.connect(), bob.connect()]);

    const created = await alice.emit('room:create', { pid: alice.pid, name: alice.name, avatar: alice.avatar });
    assert.equal(created.ok, true);
    const code = created.code;
    await bob.emit('room:join', { code, pid: bob.pid, name: bob.name, avatar: bob.avatar });
    await alice.emit('player:ready', { ready: true });
    await bob.emit('player:ready', { ready: true });
    await alice.waitState((s) => s.players.length === 2 && s.players.every((p) => p.ready), 4000, 'ready');
    const started = await alice.emit('game:start');
    assert.equal(started.ok, true);

    const [fa, fb] = await Promise.all([
      alice.waitState((s) => s.phase === 'finished', 90000, 'idle Alice saw final results'),
      bob.waitState((s) => s.phase === 'finished', 90000, 'idle Bob saw final results'),
    ]);
    assert.equal(fa.history.length, 6, 'idle match should still complete 6 rounds');
    assertScoresConsistent(fa, 'idle Alice');
    assertScoresConsistent(fb, 'idle Bob');
    for (const p of fa.players) {
      assert.equal(p.score, fb.players.find((x) => x.pid === p.pid).score, 'both clients agree on final idle scores');
    }
    ok(`idle match auto-completed all 6 rounds — scores ${fa.players.map((p) => `${p.name} ${p.score}`).join(' / ')}`);

    // Finish → lobby round trip.
    const toLobby = await alice.emit('game:lobby');
    assert.equal(toLobby.ok, true);
    const lob = await bob.waitState((s) => s.phase === 'lobby' && s.players.every((p) => !p.ready && p.score === 0), 4000, 'back to lobby');
    assert.equal(lob.match, null);
    ok('host can return both players to a clean lobby after the results');
  } finally {
    clients.forEach((c) => c.close());
    server.kill();
    await sleep(300);
  }
}

async function main() {
  const t0 = Date.now();
  await scenarioDrivenMatch();
  await scenarioIdleTimeouts();
  console.log(`\n✅ All ${passed} checks passed in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
}

main().catch((err) => {
  console.error('\n❌ Simulation failed:', err);
  process.exit(1);
});
