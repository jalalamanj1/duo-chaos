import { io } from 'socket.io-client';
import type { Ack } from '../types';

// Same-origin connection: Vite proxies /socket.io to the game server in dev, and the Node server
// serves both the built client and Socket.IO in production.
export const socket = io({
  autoConnect: true,
  reconnection: true,
  reconnectionAttempts: Infinity,
  reconnectionDelay: 500,
  reconnectionDelayMax: 3000,
  timeout: 10000,
  transports: ['websocket', 'polling'],
});

export function emitAck<T = unknown>(event: string, payload: unknown = {}): Promise<Ack<T>> {
  return new Promise((resolve) => {
    if (!socket.connected) {
      resolve({ ok: false, error: 'أنت غير متصل حالياً. جارٍ إعادة الاتصال...' });
      return;
    }
    socket.timeout(8000).emit(event, payload, (err: Error | null, res: Ack<T>) => {
      if (err) {
        resolve({ ok: false, error: 'الخادم استغرق وقتاً طويلاً. حاول مرة أخرى.' });
        return;
      }
      resolve(res ?? { ok: false, error: 'استجابة غير متوقعة من الخادم.' });
    });
  });
}

export function sendAction(action: Record<string, unknown>) {
  socket.emit('game:action', { action });
}

export function sendReaction(emoji: string) {
  if (socket.connected) socket.emit('reaction', { emoji });
}
