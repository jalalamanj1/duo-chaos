// Small shared helpers used by the game engine and all mode modules.

export function pick(arr, rng = Math.random) {
  return arr[Math.floor(rng() * arr.length)];
}

export function pickIndex(n, rng = Math.random) {
  return Math.floor(rng() * n);
}

export function shuffle(arr, rng = Math.random) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Pick `count` items without replacement, avoiding anything in `used` when possible. */
export function sampleUnused(arr, count, used, rng = Math.random) {
  const usedSet = used instanceof Set ? used : new Set(used || []);
  let pool = arr.filter((x) => !usedSet.has(x));
  if (pool.length < count) pool = arr.slice();
  const out = shuffle(pool, rng).slice(0, count);
  out.forEach((x) => usedSet.add(x));
  return out;
}

/**
 * Draw `count` items from the content pool, remembering what a room has already seen so
 * a long session keeps feeling fresh. Resets the memory for that pool when exhausted.
 */
export function pickFresh(room, key, arr, count = 1) {
  room.used = room.used || {};
  const used = new Set(room.used[key] || []);
  const chosen = sampleUnused(arr, count, used);
  room.used[key] = [...used];
  return count === 1 ? chosen[0] : chosen;
}

export function otherPid(room, pid) {
  const o = room.players.find((p) => p.pid !== pid);
  return o ? o.pid : null;
}

export function playerByPid(room, pid) {
  return room.players.find((p) => p.pid === pid) || null;
}

export function playerName(room, pid) {
  return playerByPid(room, pid)?.name || 'Someone';
}

export function fillName(str, name) {
  return String(str).replaceAll('{name}', name);
}

/** Trim + cap user-supplied text. */
export function cleanText(input, max = 400) {
  return String(input ?? '')
    .replace(/\r\n/g, '\n')
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
    .trim()
    .slice(0, max);
}

export function sanitizeName(input) {
  const s = String(input ?? '')
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .trim()
    .slice(0, 16);
  return s || 'Player';
}
