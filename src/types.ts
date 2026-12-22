// Shared client-side types. The server is the source of truth; these mirror `serialize()` in engine.js.

export interface Player {
  pid: string;
  name: string;
  avatar: string;
  ready: boolean;
  connected: boolean;
  score: number;
  isHost: boolean;
}

export interface ModeInfo {
  id: string;
  name: string;
  emoji: string;
  tagline: string;
  description: string;
}

export interface RoundState {
  number: number;
  total: number;
  modeId: string;
  mode: ModeInfo;
  step: string;
  stepStartedAt: number;
  endsAt: number | null;
  gains: Record<string, number>;
  // The per-mode view is intentionally loosely typed: each mode/step has its own shape.
  view: any;
}

export interface RoundSummary {
  roundNumber: number;
  total: number;
  modeId: string;
  modeName: string;
  modeEmoji: string;
  gains: Record<string, number>;
  scores: Record<string, number>;
  note?: string | null;
}

export interface HistoryEntry {
  roundNumber: number;
  modeId: string;
  modeName: string;
  modeEmoji: string;
  gains: Record<string, number>;
}

export interface GameEvent {
  id: number;
  text: string;
  kind?: string;
}

export interface RoomState {
  code: string;
  phase: 'lobby' | 'playing' | 'finished';
  hostPid: string;
  you: string;
  serverNow: number;
  settings: { length: number };
  players: Player[];
  match: { index: number; total: number; order: ModeInfo[] } | null;
  round: RoundState | null;
  lastSummary: RoundSummary | null;
  history: HistoryEntry[];
  event: GameEvent | null;
  winnerPids: string[];
}

export type Ack<T = unknown> = ({ ok: true } & T) | { ok: false; error: string };

export interface Profile {
  name: string;
  avatar: string;
}

export interface FloatingReaction {
  key: string;
  pid: string;
  name: string;
  emoji: string;
  left: number;
  drift: number;
  spin: number;
}
