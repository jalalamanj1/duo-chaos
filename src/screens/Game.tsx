import { useCallback, useEffect, useRef, useState } from 'react';
import type { CSSProperties, ComponentType } from 'react';
import type { FloatingReaction, Player, RoomState } from '../types';
import { MODE_META, REACTIONS, accentOf } from '../lib/modes';
import { sfxReaction, sfxTick, sfxTickUrgent, sfxRound } from '../lib/sounds';
import { sendAction, sendReaction } from '../lib/socket';
import { Avatar, Backdrop, TimerBar } from '../components/ui';
import { RoundSummary } from '../components/RoundSummary';
import { Results } from './Results';
import { cn } from '../lib/utils';
import type { ModeProps } from '../modes/shared';
import { MakeMeLaugh } from '../modes/MakeMeLaugh';
import { WhoKnowsWho } from '../modes/WhoKnowsWho';
import { CrazySituations } from '../modes/CrazySituations';
import { TruthOrChallenge } from '../modes/TruthOrChallenge';
import { GuessMyMind } from '../modes/GuessMyMind';
import { ThisOrThat } from '../modes/ThisOrThat';

const MODE_VIEWS: Record<string, ComponentType<ModeProps>> = {
  makeMeLaugh: MakeMeLaugh,
  whoKnowsWho: WhoKnowsWho,
  crazySituations: CrazySituations,
  truthOrChallenge: TruthOrChallenge,
  guessMyMind: GuessMyMind,
  thisOrThat: ThisOrThat,
};

interface GameProps {
  state: RoomState;
  connected: boolean;
  reactions: FloatingReaction[];
  onLeave: () => void;
}

function ReactionIcon({ kind }: { kind: string }) {
  const common = "h-6 w-6";
  switch (kind) {
    case 'laugh':
      return (<svg viewBox="0 0 24 24" className={common} fill="none"><circle cx="12" cy="12" r="8.5" fill="#FFD166" stroke="#2A2233" strokeWidth="1.5"/><path d="M8 9h.01M16 9h.01" stroke="#2A2233" strokeWidth="2.2" strokeLinecap="round"/><path d="M7.5 13c1.2 2.2 2.8 3.3 4.5 3.3s3.3-1.1 4.5-3.3H7.5Z" fill="#2A2233"/></svg>);
    case 'cry':
      return (<svg viewBox="0 0 24 24" className={common} fill="none"><circle cx="12" cy="12" r="8.5" fill="#93C5FD" stroke="#2A2233" strokeWidth="1.5"/><path d="M8.2 9.2c.8-.8 1.8-.8 2.6 0M13.2 9.2c.8-.8 1.8-.8 2.6 0" stroke="#2A2233" strokeWidth="1.5" strokeLinecap="round"/><path d="M9 15.5c.9-1 1.9-1.5 3-1.5s2.1.5 3 1.5" stroke="#2A2233" strokeWidth="1.5" strokeLinecap="round"/><path d="M16.5 10.5v3.2c0 .8-.5 1.3-1.1 1.3s-1.1-.5-1.1-1.3v-3.2l1.1-1.4 1.1 1.4Z" fill="#60A5FA"/></svg>);
    case 'wow':
      return (<svg viewBox="0 0 24 24" className={common} fill="none"><circle cx="12" cy="12" r="8.5" fill="#FDBA74" stroke="#2A2233" strokeWidth="1.5"/><circle cx="9" cy="10" r="1" fill="#2A2233"/><circle cx="15" cy="10" r="1" fill="#2A2233"/><ellipse cx="12" cy="15" rx="2" ry="2.6" fill="#2A2233"/><path d="M4 6l1.2.3L4.8 7.5 4 6ZM19.5 5l.4 1.3 1.3.2-1.1.8.4 1.3-1-.8-1.1.8.4-1.3-1.1-.8 1.3-.2.5-1.3Z" fill="#FF7A59"/></svg>);
    case 'love':
      return (<svg viewBox="0 0 24 24" className={common} fill="none"><path d="M12 19s-6.5-3.7-8.6-7.6C1.8 8.5 3 5.8 5.7 4.9c1.8-.6 3.9-.1 5.1 1.4 1.2-1.5 3.3-2 5.1-1.4 2.7.9 3.9 3.6 2.3 6.5C16.5 15.3 12 19 12 19Z" fill="#FF7AA8" stroke="#2A2233" strokeWidth="1.5"/></svg>);
    case 'confused':
      return (<svg viewBox="0 0 24 24" className={common} fill="none"><circle cx="12" cy="12" r="8.5" fill="#C4B5FD" stroke="#2A2233" strokeWidth="1.5"/><circle cx="9" cy="10" r="1" fill="#2A2233"/><circle cx="15" cy="10" r="1" fill="#2A2233"/><path d="M8.5 15.5c1-.8 2.2-1 3.5-.5 1.3.5 2.5.4 3.5-.5" stroke="#2A2233" strokeWidth="1.5" strokeLinecap="round"/></svg>);
    case 'fire':
      return (<svg viewBox="0 0 24 24" className={common} fill="none"><path d="M12 3c.4 2.4-.3 3.9-1.8 5.4-1.2 1.2-1.8 2.2-1.8 3.4 0 2.1 1.6 3.7 3.6 3.7s3.6-1.6 3.6-3.7c0-.8-.2-1.5-.6-2.2 1.8.9 3 2.8 3 5 0 3.3-2.7 6-6 6s-6-2.7-6-6c0-2.8 1.4-4.8 3.2-6.7C10.8 6.3 11.7 5 12 3Z" fill="#FF8A4C" stroke="#2A2233" strokeWidth="1.4"/></svg>);
    default:
      return <span className="text-xl">✨</span>;
  }
}

function ScorePill({ player, isMe, gain, online }: { player: Player; isMe: boolean; gain: number; online: boolean }) {
  return (
    <div className={cn('flex min-w-0 flex-1 items-center gap-3 rounded-2xl border px-3 py-3 transition-colors', isMe ? 'border-[#2f6fed]/20 bg-blue-50/40' : 'border-black/[0.08] bg-white/80')}>
      <div className="relative shrink-0">
        <Avatar emoji={player.avatar} size="sm" dim={!online} />
        <span className={cn('absolute -bottom-0.5 -left-0.5 h-2.5 w-2.5 rounded-full border-2 border-white', online ? 'bg-emerald-500' : 'bg-amber-400')} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <p className="truncate text-[0.78rem] font-semibold text-stone-600">{player.name}</p>
          {isMe && <span className="shrink-0 rounded-md bg-amber-100 px-1.5 py-0.5 text-[0.58rem] font-bold text-amber-800">أنت</span>}
        </div>
        <p className="mt-0.5 font-display text-[1.6rem] font-extrabold leading-none tabular-nums text-stone-800">{player.score}</p>
      </div>
      {gain > 0 && <span key={`${player.pid}-${player.score}-${gain}`} className="animate-pop shrink-0 rounded-xl bg-emerald-50 px-2 py-1 font-display text-sm font-extrabold text-emerald-700">+{gain}</span>}
    </div>
  );
}

export function Game({ state, connected, reactions, onLeave }: GameProps) {
  const round = state.round;
  const me = state.players.find((p) => p.pid === state.you) || null;
  const them = state.players.find((p) => p.pid !== state.you) || null;
  const [toast, setToast] = useState<string | null>(null);
  const lastEventRef = useRef<number>(state.event?.id ?? 0);

  useEffect(() => {
    if (state.event && state.event.id !== lastEventRef.current) {
      lastEventRef.current = state.event.id;
      setToast(state.event.text);
      const t = window.setTimeout(() => setToast(null), 3000);
      return () => window.clearTimeout(t);
    }
    return undefined;
  }, [state.event]);

  const lastRoundRef = useRef<string | null>(null);
  useEffect(() => {
    const key = round ? `${round.number}-${round.step}` : null;
    if (key && key !== lastRoundRef.current) {
      lastRoundRef.current = key;
      sfxRound();
    }
  }, [round?.number, round?.step]);

  useEffect(() => {
    if (!round?.endsAt) return;
    const id = window.setInterval(() => {
      const rem = round.endsAt! - Date.now();
      if (rem > 0 && rem <= 5000) {
        if (rem <= 2000) sfxTickUrgent(); else sfxTick();
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [round?.endsAt, round?.step]);

  const act = useCallback((action: Record<string, unknown>) => { sendAction(action); }, []);
  const leave = useCallback(() => {
    const msg = state.phase === 'finished' ? 'مغادرة النتائج؟' : 'مغادرة المباراة؟ سيتم إيقاف الجولة.';
    if (window.confirm(msg)) onLeave();
  }, [state.phase, onLeave]);

  if (state.phase === 'finished') return <Results state={state} connected={connected} onLeave={onLeave} />;
  if (!round || !me || !them) {
    return (
      <div className="min-h-dvh bg-[#f7f7f8] text-stone-800 flex items-center justify-center p-6 text-center">
        <div>
          <div className="text-3xl mb-3">🎪</div>
          <p className="font-display text-lg font-bold">جارٍ تحميل الجولة...</p>
          <p className="mt-2 text-sm text-stone-500">إذا استمر هذا، حدّث الصفحة.</p>
        </div>
      </div>
    );
  }

  const meta = MODE_META[round.modeId];
  const accent = accentOf(round.modeId);
  const accentStyle = { '--accent-1': accent[0], '--accent-2': accent[1], '--accent-glow': meta?.glow || 'rgba(214,154,58,0.25)' } as CSSProperties;
  const view = round.view || {};
  const ModeView = MODE_VIEWS[round.modeId];
  const offlineText = !connected ? 'انقطع الاتصال — جارٍ إعادة الاتصال...' : them && !them.connected ? `${them.name} غير متصل — بانتظار العودة...` : null;
  const progress = Math.round((round.number / Math.max(1, round.total)) * 100);

  return (
    <div style={accentStyle} className="relative flex h-dvh flex-col overflow-hidden bg-[#f7f7f8] text-stone-800">
      <Backdrop colors={accent} />

      <div aria-hidden className="pointer-events-none fixed inset-0 z-40 overflow-hidden">
        {reactions.map((r) => {
          const kind = REACTIONS.find(x => x.id === r.emoji)?.kind || 'laugh';
          return (
            <span key={r.key} className="animate-float-up absolute bottom-24 drop-shadow-[0_6px_12px_rgba(0,0,0,0.2)] will-change-transform" style={{ left: `${r.left}%`, ['--drift' as string]: `${r.drift}px`, ['--spin' as string]: `${r.spin}deg` }}>
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-white/90 shadow-lg"><ReactionIcon kind={kind} /></span>
            </span>
          );
        })}
      </div>

      <div className="relative z-10 mx-auto flex h-full w-full max-w-[440px] flex-col">
        <header className="px-4 pt-safe">
          {offlineText && (
            <div className="animate-slide-in mt-2 flex items-center justify-center gap-2 rounded-xl border border-amber-300/60 bg-amber-50 px-3 py-2 text-center text-xs font-semibold text-amber-800">
              <span className="h-1.5 w-1.5 animate-blink rounded-full bg-amber-500" />
              {offlineText}
            </div>
          )}

          <div className="flex items-center gap-3 pt-3">
            <button type="button" onClick={leave} aria-label="مغادرة المباراة" className="flex h-10 w-10 shrink-0 touch-manipulation items-center justify-center rounded-xl border border-black/[0.08] bg-white/85 text-stone-500 transition active:scale-95">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6"/></svg>
            </button>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="text-xl leading-none">{round.mode.emoji}</span>
                <span className="truncate font-display text-[1.05rem] font-extrabold text-stone-800">{round.mode.name}</span>
              </div>
              <div className="mt-1.5 flex items-center gap-2">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-black/[0.06]">
                  <div className="h-full rounded-full bg-gradient-to-l from-[#2f6fed] to-[#7aa7e8] transition-all duration-500" style={{ width: `${progress}%` }} />
                </div>
                <span className="shrink-0 text-[0.68rem] font-bold tabular-nums text-stone-500" dir="ltr">{round.number}/{round.total}</span>
              </div>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2.5">
            <ScorePill player={me} isMe gain={round.gains[me.pid] || 0} online={connected} />
            <ScorePill player={them} isMe={false} gain={round.gains[them.pid] || 0} online={connected && them.connected} />
          </div>

          {view.kind !== 'summary' && <TimerBar className="mt-3" endsAt={round.endsAt} startedAt={round.stepStartedAt} />}
        </header>

        <main className="no-scrollbar flex-1 overflow-y-auto px-4 pb-28 pt-4">
          <div className="rounded-[28px] border border-black/[0.07] bg-white/72 p-4 shadow-[0_10px_30px_rgba(31,41,55,0.05)] backdrop-blur-sm">
            {view.kind === 'summary' ? (
              <RoundSummary state={state} round={round} view={view} />
            ) : ModeView ? (
              <ModeView state={state} round={round} view={view} me={me} them={them} act={act} />
            ) : (
              <p className="pt-10 pb-10 text-center text-sm text-stone-500">هذه الجولة غير متاحة حالياً.</p>
            )}
          </div>
        </main>

        {toast && (
          <div className="pointer-events-none fixed inset-x-0 top-24 z-50 flex justify-center px-6">
            <div className="animate-slide-in max-w-xs rounded-2xl border border-black/[0.08] bg-white/95 px-4 py-2.5 text-center text-sm font-semibold text-stone-800 shadow-xl backdrop-blur">
              {toast}
            </div>
          </div>
        )}

        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 mx-auto w-full max-w-[440px] px-4 pb-safe">
          <div className="pointer-events-auto mb-2 flex items-center justify-between gap-1 rounded-[22px] border border-black/[0.08] bg-white/92 px-2 py-1.5 shadow-[0_10px_30px_rgba(0,0,0,0.08)] backdrop-blur-xl">
            {REACTIONS.map((r) => (
              <button key={r.id} type="button" onClick={() => { sfxReaction(r.kind); sendReaction(r.id); }} aria-label={r.label} title={r.label} className="flex h-11 w-11 touch-manipulation items-center justify-center rounded-full transition-transform duration-100 active:scale-125 hover:bg-black/[0.03]">
                <ReactionIcon kind={r.kind} />
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
