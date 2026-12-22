// Keeps the client clock aligned to the server clock so every countdown and reveal is in sync.
let offset = 0;

export function syncClock(serverNow: number) {
  if (Number.isFinite(serverNow)) offset = serverNow - Date.now();
}

export function serverNow() {
  return Date.now() + offset;
}

export function secondsLeft(endsAt: number | null | undefined) {
  if (!endsAt) return 0;
  return Math.max(0, Math.ceil((endsAt - serverNow()) / 1000));
}
