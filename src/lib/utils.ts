import { useEffect, useState } from 'react';
import { serverNow } from './clock';

export function cn(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(' ');
}

export function otherPlayer<T extends { pid: string }>(players: T[], me: string): T | undefined {
  return players.find((p) => p.pid !== me);
}

/** Returns milliseconds remaining until `endsAt` (re-renders every `interval` ms). */
export function useRemaining(endsAt: number | null | undefined, interval = 100) {
  const [remaining, setRemaining] = useState(() => (endsAt ? Math.max(0, endsAt - serverNow()) : 0));
  useEffect(() => {
    if (!endsAt) {
      setRemaining(0);
      return;
    }
    const tick = () => setRemaining(Math.max(0, endsAt - serverNow()));
    tick();
    const t = window.setInterval(tick, interval);
    return () => window.clearInterval(t);
  }, [endsAt, interval]);
  return remaining;
}

/** Generic re-render ticker for animations that depend on server time. */
export function useTick(interval = 250) {
  const [, setN] = useState(0);
  useEffect(() => {
    const t = window.setInterval(() => setN((n) => n + 1), interval);
    return () => window.clearInterval(t);
  }, [interval]);
}

export function progressOf(startedAt: number, endsAt: number | null | undefined) {
  if (!endsAt) return 0;
  const total = Math.max(1, endsAt - startedAt);
  const left = Math.max(0, endsAt - serverNow());
  return Math.min(1, Math.max(0, 1 - left / total));
}

export function makePid() {
  const bytes = new Uint8Array(12);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) crypto.getRandomValues(bytes);
  else for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  return 'p_' + Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function copyText(text: string): Promise<boolean> {
  if (navigator.clipboard?.writeText) {
    return navigator.clipboard
      .writeText(text)
      .then(() => true)
      .catch(() => fallbackCopy(text));
  }
  return Promise.resolve(fallbackCopy(text));
}

function fallbackCopy(text: string) {
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}
