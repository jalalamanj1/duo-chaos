import { useCallback, useEffect, useRef, useState } from 'react';
import type { FloatingReaction, Profile, RoomState } from './types';
import { socket, emitAck } from './lib/socket';
import { syncClock } from './lib/clock';
import { makePid } from './lib/utils';
import { AVATARS } from './lib/modes';
import { Home } from './screens/Home';
import { Lobby } from './screens/Lobby';
import { Game } from './screens/Game';

const PID_KEY = 'duo_chaos_pid';
const SESSION_KEY = 'duo_chaos_session';
const PROFILE_KEY = 'duo_chaos_profile';

function safeGet(store: Storage, key: string): string | null {
  try {
    return store.getItem(key);
  } catch {
    return null;
  }
}
function safeSet(store: Storage, key: string, value: string) {
  try {
    store.setItem(key, value);
  } catch {
    /* private mode / storage disabled — session just won't survive a refresh */
  }
}
function safeRemove(store: Storage, key: string) {
  try {
    store.removeItem(key);
  } catch {
    /* ignore */
  }
}

function getPid(): string {
  let p = safeGet(sessionStorage, PID_KEY);
  if (!p || !/^[A-Za-z0-9_-]{6,64}$/.test(p)) {
    p = makePid();
    safeSet(sessionStorage, PID_KEY, p);
  }
  return p;
}

function readRoomFromUrl(): string | null {
  try {
    const raw = new URLSearchParams(window.location.search).get('room');
    const code = String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
    return code.length === 4 ? code : null;
  } catch {
    return null;
  }
}

function loadProfile(): Profile {
  try {
    const raw = safeGet(localStorage, PROFILE_KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<Profile>;
      return {
        name: typeof p.name === 'string' ? p.name.slice(0, 16) : '',
        avatar: typeof p.avatar === 'string' && AVATARS.includes(p.avatar) ? p.avatar : AVATARS[Math.floor(Math.random() * AVATARS.length)],
      };
    }
  } catch {
    /* ignore corrupt profile */
  }
  return { name: '', avatar: AVATARS[Math.floor(Math.random() * AVATARS.length)] };
}

function loadSession(): { code: string } | null {
  try {
    const raw = safeGet(sessionStorage, SESSION_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as { code?: string };
    return s.code && /^[A-Z0-9]{4}$/.test(s.code) ? { code: s.code } : null;
  } catch {
    return null;
  }
}

export default function App() {
  const [pid] = useState(getPid);
  const [profile, setProfile] = useState<Profile>(loadProfile);
  const [inviteCode, setInviteCode] = useState<string | null>(() => readRoomFromUrl());
  const [state, setState] = useState<RoomState | null>(null);
  const [connected, setConnected] = useState(socket.connected);
  const [reactions, setReactions] = useState<FloatingReaction[]>([]);
  const [notice, setNotice] = useState<string | null>(() => {
    const hadRoom = !!readRoomFromUrl();
    return hadRoom ? null : loadSession() ? null : null;
  });

  const sessionRef = useRef<{ code: string } | null>(null);
  useEffect(() => { try { sessionStorage.removeItem(SESSION_KEY); } catch {} }, []);
  const stateRef = useRef<RoomState | null>(null);
  stateRef.current = state;
  const profileRef = useRef(profile);
  profileRef.current = profile;

  const applyState = useCallback((next: RoomState) => {
    syncClock(next.serverNow);
    setState(next);
    if (next.phase !== 'finished') {
      sessionRef.current = { code: next.code };
      safeSet(sessionStorage, SESSION_KEY, JSON.stringify({ code: next.code }));
    }
  }, []);

  useEffect(() => {
    const onConnect = async () => {
      setConnected(true);
      const sess = sessionRef.current;
      if (!sess) return;
      const p = profileRef.current;
      const res = await emitAck<{ code: string; state: RoomState }>('room:rejoin', { code: sess.code, pid, name: p.name, avatar: p.avatar });
      if (res.ok) {
        applyState(res.state);
      } else {
        sessionRef.current = null;
        safeRemove(sessionStorage, SESSION_KEY);
        setState(null);
        setNotice(res.error || 'هذه الغرفة لم تعد متاحة.');
      }
    };
    const onDisconnect = () => setConnected(false);
    const onState = (next: RoomState) => applyState(next);
    const onReaction = (r: { id: number; pid: string; name: string; emoji: string }) => {
      const key = `r${r.id}`;
      const item: FloatingReaction = {
        key,
        pid: r.pid,
        name: r.name,
        emoji: r.emoji,
        left: 8 + Math.random() * 76,
        drift: Math.round(Math.random() * 120 - 60),
        spin: Math.round(Math.random() * 50 - 25),
      };
      setReactions((prev) => [...prev.slice(-23), item]);
      window.setTimeout(() => setReactions((prev) => prev.filter((x) => x.key !== key)), 3000);
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('state', onState);
    socket.on('reaction', onReaction);
    if (socket.connected) void onConnect();

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('state', onState);
      socket.off('reaction', onReaction);
    };
  }, [pid, applyState]);

  const handleProfileChange = useCallback((p: Profile) => {
    setProfile(p);
    safeSet(localStorage, PROFILE_KEY, JSON.stringify(p));
  }, []);

  const handleCreate = useCallback(
    async (name: string, avatar: string): Promise<string | null> => {
      const safeAvatar = /^[A-Za-z0-9_-]+$/.test(avatar) ? avatar : 'Felix';
      const res = await emitAck<{ code: string; state: RoomState }>('room:create', { pid, name, avatar: safeAvatar });
      if (!res.ok) return res.error;
      sessionRef.current = { code: res.code };
      setNotice(null);
      applyState(res.state);
      return null;
    },
    [pid, applyState],
  );

  const handleJoin = useCallback(
    async (code: string, name: string, avatar: string): Promise<string | null> => {
      const safeAvatar = /^[A-Za-z0-9_-]+$/.test(avatar) ? avatar : 'Felix';
      const res = await emitAck<{ code: string; state: RoomState }>('room:join', { code, pid, name, avatar: safeAvatar });
      if (!res.ok) return res.error;
      sessionRef.current = { code: res.code };
      setNotice(null);
      setInviteCode(null);
      try {
        window.history.replaceState(null, '', window.location.pathname);
      } catch {
        /* ignore */
      }
      applyState(res.state);
      return null;
    },
    [pid, applyState],
  );

  const handleLeave = useCallback(async () => {
    await emitAck('room:leave');
    sessionRef.current = null;
    safeRemove(sessionStorage, SESSION_KEY);
    setState(null);
    setReactions([]);
    setNotice(null);
    setInviteCode(null);
    try {
      window.history.replaceState(null, '', window.location.pathname);
    } catch {
      /* ignore */
    }
  }, []);

  const dismissInvite = useCallback(() => {
    setInviteCode(null);
    try {
      window.history.replaceState(null, '', window.location.pathname);
    } catch {
      /* ignore */
    }
  }, []);

  if (!state) {
    return (
      <Home
        connected={connected}
        inviteCode={inviteCode}
        notice={notice}
        profile={profile}
        onProfileChange={handleProfileChange}
        onCreate={handleCreate}
        onJoin={handleJoin}
        onDismissInvite={dismissInvite}
      />
    );
  }

  if (state.phase === 'lobby') {
    return <Lobby state={state} connected={connected} onLeave={handleLeave} />;
  }

  return <Game state={state} connected={connected} reactions={reactions} onLeave={handleLeave} />;
}
