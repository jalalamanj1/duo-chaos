import { useCallback, useEffect, useRef, useState } from 'react';
import type { CSSProperties, ComponentType } from 'react';
import type { FloatingReaction, Player, RoomState } from '../types';
import { MODE_META, REACTIONS, accentOf } from '../lib/modes';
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
import { StoryGoneWrong } from '../modes/StoryGoneWrong';
import { ChaosWheel } from '../modes/ChaosWheel';
import { ThisOrThat } from '../modes/ThisOrThat';

const MODE_VIEWS: Record<string, ComponentType<ModeProps>> = {
  makeMeLaugh: MakeMeLaugh,
  whoKnowsWho: WhoKnowsWho,
  crazySituations: CrazySituations,
  truthOrChallenge: TruthOrChallenge,
  guessMyMind: GuessMyMind,
  storyGoneWrong: StoryGoneWrong,
  chaosWheel: ChaosWheel,
  thisOrThat: ThisOrThat,
};

interface GameProps {
  state: RoomState;
  connected: boolean;
  reactions: FloatingReaction[];
  onLeave: () => void;
}

function ScorePill({ player, isMe, gain, online }: { player: Player; isMe: boolean; gain: number; online: boolean }) {
  return (
    <div className={cn('flex min-w-0 flex-1 items-center gap-2.5 rounded-2xl border px-2.5 py-2.5 transition-colors', isMe ? 'border-white/18 bg-white/90' : 'border-black/[0.08] bg-white/75')}>
      <div className="relative">
        <Avatar emoji={player.avatar} size="sm" dim={!online} />
        <span className={cn('absolute -bottom-0.5 -left-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#161a22]', online ? 'bg-emerald-400' : 'bg-amber-400')} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[0.7rem] font-semibold leading-tight text-stone-800/55">{player.name}{isMe && <span className="me-1 text-stone-800/35"> · أنت</span>}</p>
        <p className="font-display text-[1.4rem] font-extrabold leading-none tabular-nums">{player.score}</p>
      </div>
      {gain > 0 && <span key={`${player.pid}-${player.score}-${gain}`} className="animate-pop shrink-0 rounded-lg bg-emerald-400/15 px-1.5 py-0.5 font-display text-sm font-extrabold text-emerald-200">+{gain}</span>}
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

  const act = useCallback((action: Record<string, unknown>) => { sendAction(action); }, []);
  const leave = useCallback(() => {
    const msg = state.phase === 'finished' ? 'مغادرة الغرفة؟' : 'مغادرة المباراة؟ سينتهي اللعب للطرفين.';
    if (window.confirm(msg)) onLeave();
  }, [state.phase, onLeave]);

  if (state.phase === 'finished') return <Results state={state} connected={connected} onLeave={onLeave} />;
  if (!round || !me || !them) {
    return (
      <div className="min-h-dvh bg-[#f6f3ee] text-stone-800 flex items-center justify-center p-6 text-center">
        <div>
          <div className="text-3xl mb-3">🎪</div>
          <p className="font-display text-lg font-bold">جارٍ تحميل الجولة...</p>
          <p className="mt-2 text-sm text-stone-800/50">إذا استمر هذا، حدّث الصفحة.</p>
        </div>
      </div>
    );
  }

  const meta = MODE_META[round.modeId];
  const accent = accentOf(round.modeId);
  const accentStyle = { '--accent-1': accent[0], '--accent-2': accent[1], '--accent-glow': meta?.glow || 'rgba(124,108,255,0.35)' } as CSSProperties;
  const view = round.view || {};
  const ModeView = MODE_VIEWS[round.modeId];
  const offlineText = !connected ? 'انقطع اتصالك — جارٍ إعادة الاتصال...' : them && !them.connected ? `${them.name} فقد الاتصال — بانتظار عودته...` : null;

  return (
    <div style={accentStyle} className="relative flex h-dvh flex-col overflow-hidden bg-[#f6f3ee] text-stone-800">
      <Backdrop colors={accent} />

      <div aria-hidden className="pointer-events-none fixed inset-0 z-40 overflow-hidden">
        {reactions.map((r) => (
          <span key={r.key} className="animate-float-up absolute bottom-24 text-4xl drop-shadow-[0_6px_12px_rgba(0,0,0,0.45)] will-change-transform" style={{ left: `${r.left}%`, ['--drift' as string]: `${r.drift}px`, ['--spin' as string]: `${r.spin}deg` }}>
            {r.emoji}
          </span>
        ))}
      </div>

      <div className="relative z-10 mx-auto flex h-full w-full max-w-md flex-col">
        <header className="px-4 pt-safe">
          {offlineText && (
            <div className="animate-slide-in mt-2 flex items-center justify-center gap-2 rounded-xl border border-amber-400/25 bg-amber-400/10 px-3 py-2 text-center text-xs font-semibold text-amber-200">
              <span className="h-1.5 w-1.5 animate-blink rounded-full bg-amber-300" />
              {offlineText}
            </div>
          )}

          <div className="flex items-center gap-2 pt-3">
            <button type="button" onClick={leave} aria-label="مغادرة المباراة" className="flex h-9 w-9 shrink-0 touch-manipulation items-center justify-center rounded-xl border border-black/[0.08] bg-white/80 text-sm text-stone-800/55 transition active:scale-90">✕</button>
            <div className="flex min-w-0 flex-1 items-center justify-center gap-2">
              <span className="text-xl leading-none">{round.mode.emoji}</span>
              <span className="truncate font-display text-base font-extrabold tracking-[0.01em]">{round.mode.name}</span>
            </div>
            <span className="shrink-0 rounded-lg border border-black/[0.08] bg-white/80 px-2 py-1 text-[0.68rem] font-bold tabular-nums text-stone-800/60" dir="ltr">{round.number}/{round.total}</span>
          </div>

          <div className="mt-2.5 flex items-stretch gap-2">
            <ScorePill player={me} isMe gain={round.gains[me.pid] || 0} online={connected} />
            <ScorePill player={them} isMe={false} gain={round.gains[them.pid] || 0} online={connected && them.connected} />
          </div>

          <TimerBar className="mt-3" endsAt={round.endsAt} startedAt={round.stepStartedAt} />
        </header>

        <main className="no-scrollbar flex-1 overflow-y-auto px-5 pb-32 pt-4">
          {view.kind === 'summary' ? (
            <RoundSummary state={state} round={round} view={view} />
          ) : ModeView ? (
            <ModeView state={state} round={round} view={view} me={me} them={them} act={act} />
          ) : (
            <p className="pt-10 text-center text-sm text-stone-800/50">جارٍ تحميل الجولة التالية...</p>
          )}
        </main>

        {toast && (
          <div className="pointer-events-none fixed inset-x-0 top-24 z-50 flex justify-center px-6">
            <div className="animate-slide-in max-w-xs rounded-2xl border border-black/[0.10] bg-[#1d212c]/95 px-4 py-2.5 text-center text-sm font-semibold text-stone-800 shadow-2xl backdrop-blur">
              {toast}
            </div>
          </div>
        )}

        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 mx-auto w-full max-w-md px-4 pb-safe">
          <div className="pointer-events-auto flex items-center justify-between gap-1 rounded-full border border-black/[0.08] bg-[#181c25]/92 px-2 py-1.5 shadow-2xl backdrop-blur-xl">
            {REACTIONS.map((e) => (
              <button key={e} type="button" onClick={() => sendReaction(e)} aria-label={`تفاعل ${e}`} className="flex h-11 w-11 touch-manipulation items-center justify-center rounded-full text-2xl leading-none transition-transform duration-100 active:scale-125 active:bg-black/[0.04]">
                {e}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
