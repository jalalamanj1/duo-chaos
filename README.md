# 🎪 DUO CHAOS

A private, live, two-player online party game for two friends on two phones. One room code (or invite link), eight chaotic mini-games, real-time reveals, emoji reactions, and a scoreboard to settle who is funnier, more predictable, and more unhinged.

> Two friends. Two phones. Zero chill.

---

## Quick start

Requirements: **Node.js 20+** (tested on Node 24).

```bash
npm install
npm run build
npm start
```

Then open the printed URL. The server listens on `http://localhost:3000` and prints your Wi-Fi address too (e.g. `http://192.168.1.20:3000`) so both phones can open the game on the same network.

### Development (hot reload)

```bash
npm run dev
```

- Client (Vite + React + Tailwind) on `http://localhost:5173` — exposed on your LAN.
- Game server (Express + Socket.IO) on `http://localhost:3000`, proxied by Vite for `/socket.io` and `/api`.
- Open the Vite URL on both phones (or two browser tabs), create a room, and share the code/link/QR.

### Deploying for a public URL (play from anywhere)

The repo is a single Node service: `npm run build` produces `dist/`, and `npm start` serves `dist/` plus Socket.IO on one port. Deploy to any Node host (Render, Railway, Fly.io, a VPS...):

- **Build command:** `npm install && npm run build`
- **Start command:** `npm start`
- **Port:** respected from `process.env.PORT` (default `3000`)
- WebSockets are required — do not put the app behind a proxy that strips `Upgrade` on `/socket.io`.
- No secrets or external accounts are needed. Rooms are persisted to `server/data/rooms.json` (override the folder with `DUO_DATA_DIR`).

### Tests

```bash
npm test
```

`server/test/simulate.mjs` boots the real server and drives Socket.IO clients through:

1. Lobby rules, error cases, host-only controls, live reactions, reconnect, and a full 8-game match played by two simulated players (with assertions that private answers never leak before reveals and that both clients agree on all scores). It also checks rematch and mid-match leave.
2. An idle match with compressed timers (`DUO_TIMER_SCALE`) that exercises every timeout / auto-pilot path and the finish → lobby round trip.

---

## How to play

1. Player 1 opens the app, enters a nickname + avatar and taps **Create private room**.
2. Player 2 opens the invite link (or enters the 4-letter code) and joins.
3. Both tap **I'm ready 🔥**. The host taps **Start the chaos 🚀**.
4. A match is either **Quick chaos** (4 random games) or **Full chaos** (all 8 games). Every round is explained on screen.
5. Use the emoji bar at the bottom to react live — reactions float across both screens.
6. After the final round: confetti, funny awards, a round-by-round recap, and a **Rematch** button for the host.

Both players are always live in the same room. Steps are server-timed; if someone freezes, the round auto-completes so the other player is never stuck.

---

## The eight mini-games

| Mode | What happens | Scoring |
| --- | --- | --- |
| 🤣 **Make Me Laugh** | Same absurd prompt (voice imitation, act it out, song, infomercial…). 75s to perform/write it. Both entries reveal together, then each secretly votes whose made them laugh harder (or a tie). | Winner +3 · Tie +1 each |
| 🔮 **Who Knows Who?** | 2 questions. One player answers honestly about themselves, the other secretly predicts; roles swap. Both reveal at once. | Predictor +2 for a mind-meld · Subject +1 for being unpredictable |
| 🌀 **Crazy Situations** | 2 absurd scenarios. Both pick a reaction in secret, reveal simultaneously, then defend their choices. | Agree +2 each |
| 😈 **Truth or Challenge** | Alternating turns. Pick Truth or Challenge, answer/perform, then your friend rates it 🔥/😂/🙄. Skipping is always available and free. | 🔥 +2 · 😂 +1 · 🙄 +0 |
| 🧠 **Guess My Mind** | 2 rounds, roles swap. The Dreamer secretly picks what *they* would do; the Mind Reader predicts. Reveal together. | Reader +2 for a hit · Dreamer +1 for being unpredictable |
| 📖 **Story Gone Wrong** | A collaborative story written live, one line at a time (6 lines). Each turn has a mandatory word; lines 3 and 5 add a mandatory twist. Then vote for the best line. | +1 per line written · +2 to the best-line author(s) |
| 🎡 **The Chaos Wheel** | Alternating spins of an animated 8-category wheel, synchronized on both screens. Land on a challenge, do it (or chicken out), and get rated by your friend. | 🔥 +2 · 😂 +1 · 🙄 +0 |
| ⚡ **This or That** | 5 rapid-fire either/or choices, both picking at the same time. Instant agree/disagree reveal after each. | Agree +2 each |

Every round ends with a summary card that auto-advances. Ties are shared. Round and total scores update live in the header.

---

## Design decisions

### Stack

The workspace was empty, so the project uses **React 19 + TypeScript + Tailwind CSS v4 + Vite** for the client and **Node.js + Express 5 + Socket.IO 4** for the realtime server, in a single npm package.

Socket.IO was chosen over Supabase because it needs zero external accounts/keys, gives server-authoritative timers and state (essential for synchronized reveals and timers), and deploys as one service.

### Server-authoritative realtime

- All room state, scoring, secret answers, and timers live on the server (`server/game/engine.js`).
- Every change broadcasts a **per-player snapshot** (`state` event) built by `serialize(room, pid)`. Each mode's `view()` only includes private data for the player allowed to see it — the opponent's pick/performance never leaves the server before a reveal.
- **Simultaneous reveals** happen when both players have submitted (or when a deadline expires and missing answers are auto-filled).
- **Synchronized countdowns** use server `endsAt` timestamps plus a clock offset computed from `serverNow` on every snapshot.
- **The Chaos Wheel** broadcasts a spin ticket (`segmentIndex`, `startedAt`, `durationMs`); both clients animate from the same server timestamp so the wheel lands on the same segment together.
- **Waiting states** use per-step `submitted`/`vote`/`rating` flags so each player sees exactly what they are waiting for.
- **Timeout / auto-pilot**: every step has a server deadline. On expiry the mode's `timeout()` handler fills in random picks, silence lines, auto-generated story lines, default verdicts, or advances the phase. A player who walks away can never stall the match.

### Reconnection & persistence

- Player identity is a per-tab `pid` stored in `sessionStorage`; the room code is stored for the tab session and profile (name/avatar) in `localStorage`.
- On socket reconnect, the client emits `room:rejoin` and the server re-attaches the seat, returning the full snapshot — including the exact remaining timer.
- A dropped player is flagged offline (both screens show a reconnect banner) and can rejoin mid-round.
- Room snapshots are saved to `server/data/rooms.json` (debounced, atomic write) and restored on server restart, with timers rescheduled. Idle rooms are cleaned up automatically.
- `room:leave` during a match aborts it cleanly and returns the other player to the lobby.

### Content

All prompts are original and live in `server/content/`:

| File | Contents |
| --- | --- |
| `makeMeLaugh.js` | 42 prompts across 7 performance tags |
| `whoKnowsWho.js` | 58 personal questions with 4 options |
| `crazySituations.js` | 44 absurd scenarios × 4 reactions |
| `truthOrChallenge.js` | 48 truths + 48 challenges |
| `guessMyMind.js` | 48 scenarios × 4 options |
| `thisOrThat.js` | 96 either/or pairs |
| `storyGoneWrong.js` | 24 starters · 267 mandatory words · 48 twists · 24 auto-pilot lines · 30 titles |
| `chaosWheel.js` | 8 wheel categories × 12 challenges each |

The engine tracks what each room has already seen and avoids repeats until a pool is exhausted. Content is friendly, PG-13, and friendship-focused — no forced romance, no intrusive questions, no unsafe or costly dares. Truth or Challenge always offers a free skip.

### Visual design

- Mobile-first, dark "game-show" theme with per-mode accent gradients applied through CSS variables.
- Bricolage Grotesque (display) + Outfit (body) from Google Fonts.
- Animated reveals, pop-in banners, floating emoji reactions, a live SVG Chaos Wheel, confetti results screen, and a sticky reaction bar that respects mobile safe areas.
- `16px` form inputs to prevent iOS zoom, `100dvh` layouts, touch-friendly targets, `touch-manipulation`, and reduced-width `max-w-md` layout centered on desktop.

---

## Project structure

```
duo-chaos/
├── index.html                 # Vite entry, fonts, mobile meta
├── package.json
├── vite.config.ts             # React + Tailwind v4 + dev proxy
├── tsconfig.json
├── server/
│   ├── index.js               # Express + Socket.IO transport, static serving, hooks
│   ├── store.js               # JSON snapshot persistence
│   ├── game/
│   │   ├── engine.js          # Rooms, match flow, timers, snapshots, scoring hooks
│   │   ├── helpers.js         # shuffle / pickFresh / sanitizers
│   │   └── modes/             # One self-contained module per mini-game + index
│   ├── content/               # Original prompt database
│   └── test/simulate.mjs      # End-to-end multiplayer simulation
└── src/
    ├── App.tsx                # Session, socket lifecycle, reconnect, reactions
    ├── main.tsx
    ├── index.css              # Tailwind v4 theme, keyframes, utilities
    ├── types.ts               # Shared client types
    ├── lib/                   # socket, clock sync, mode metadata, utils
    ├── components/            # ui.tsx (buttons, cards, timer, banners...), RoundSummary
    ├── screens/               # Home, Lobby, Game, Results
    └── modes/                 # One React view per mini-game + shared bits
```

### Adding a mini-game

1. Create `server/game/modes/myMode.js` exporting `{ id, name, emoji, tagline, description, create, action, timeout, view }`.
2. Register it in `server/game/modes/index.js` (`MODES` and `MODE_IDS`).
3. Add an entry to `MODE_META` and `MODE_ORDER` in `src/lib/modes.ts`.
4. Create `src/modes/MyMode.tsx` receiving `ModeProps` and register it in `MODE_VIEWS` in `src/screens/Game.tsx`.
5. Add content under `server/content/` and cover the new mode in `server/test/simulate.mjs`.

The engine handles round order, scores, timers, summary screens, history, and rematches automatically.

---

## Socket protocol (reference)

Client → server: `room:create`, `room:join`, `room:rejoin`, `room:leave`, `room:status`, `player:update`, `player:ready`, `room:settings`, `game:start`, `game:rematch`, `game:lobby`, `game:action`, `reaction`.

Server → client: `state` (full per-player snapshot), `reaction` (broadcast emoji). All request events use acknowledgements shaped `{ ok: true, ... } | { ok: false, error }`.

HTTP: `GET /api/health`, `GET /api/rooms/:code` (public room preview for join screens).
