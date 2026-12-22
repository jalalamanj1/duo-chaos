// Tiny JSON snapshot store so active rooms survive a server restart / crash.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DATA_DIR = process.env.DUO_DATA_DIR || path.join(path.dirname(fileURLToPath(import.meta.url)), 'data');
const FILE = path.join(DATA_DIR, 'rooms.json');

export function loadRooms() {
  try {
    if (!fs.existsSync(FILE)) return [];
    const raw = fs.readFileSync(FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed?.rooms) ? parsed.rooms : [];
  } catch (err) {
    console.error('[store] could not read snapshot:', err.message);
    return [];
  }
}

export function saveRooms(rooms) {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const payload = JSON.stringify({ savedAt: Date.now(), rooms: [...rooms.values()] });
    const tmp = `${FILE}.tmp`;
    fs.writeFileSync(tmp, payload, 'utf8');
    fs.renameSync(tmp, FILE);
  } catch (err) {
    console.error('[store] could not write snapshot:', err.message);
  }
}
