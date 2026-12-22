import type { RoomState, RoundState } from '../types';
import { MODE_META } from '../lib/modes';
import { useRemaining, cn } from '../lib/utils';
import { Avatar } from './ui';

export function RoundSummary({ state, round, view }: { state: RoomState; round: RoundState; view: any }) {
  const meta = MODE_META[round.modeId];
  const gains = (view.gains || {}) as Record<string, number>;
  const winners = (view.winnerPids || []) as string[];
  const note = (view.note || null) as string | null;
  const remaining = useRemaining(round.endsAt, 100);
  const tie = winners.length !== 1;
  const winner = !tie ? state.players.find((p) => p.pid === winners[0]) : null;
  const maxGain = Math.max(0, ...Object.values(gains));
  const finalRound = round.number >= round.total;
  const secs = Math.ceil(remaining / 1000);

  return (
    <div className="flex min-h-full flex-col items-center justify-center py-4 text-center">
      <div className="animate-pop relative">
        <div className="absolute inset-0 -z-10 rounded-full opacity-45 blur-3xl" style={{ background: meta?.accent[0] || '#7c6cff' }} />
        <div className="text-[4.4rem] leading-none">{meta?.emoji || '🎉'}</div>
      </div>
      <p className="mt-4 text-[0.66rem] font-bold uppercase tracking-[0.18em] text-stone-800/45">انتهت الجولة {round.number} من {round.total}</p>
      <h2 className="mt-1 font-display text-3xl font-extrabold leading-tight">{meta?.name || round.modeId}</h2>

      <div className="mt-6 w-full space-y-2.5">
        {state.players.map((p) => {
          const g = gains[p.pid] || 0;
          const isWinner = !tie && winners.includes(p.pid);
          return (
            <div key={p.pid} className={cn('flex items-center gap-3 rounded-2xl border px-3.5 py-3 text-right', isWinner ? 'border-amber-300/40 bg-amber-300/[0.08]' : 'border-black/[0.08] bg-white/75')}>
              <Avatar emoji={p.avatar} size="md" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-display text-base font-extrabold leading-tight">
                  {isWinner && '👑 '}
                  {p.name}
                  {p.pid === state.you && <span className="me-1.5 text-[0.62rem] font-bold text-stone-800/40">أنت</span>}
                </p>
                <p className="text-xs text-stone-800/45">المجموع: {p.score} نقطة</p>
              </div>
              <span className={cn('animate-pop shrink-0 rounded-xl px-3 py-1.5 font-display text-xl font-extrabold tabular-nums', g > 0 ? 'bg-emerald-400/15 text-emerald-700' : 'bg-white/5 text-stone-800/35')}>+{g}</span>
            </div>
          );
        })}
      </div>

      <div className="mt-5">
        {tie ? (
          maxGain > 0 ? <p className="font-display text-lg font-extrabold text-stone-800">تعادل في هذه الجولة 🤝</p> : <p className="font-display text-lg font-extrabold text-stone-800/70">لا نقاط هذه الجولة.</p>
        ) : (
          <p className="font-display text-lg font-extrabold text-stone-800">{winner?.name} يأخذ هذه الجولة 🏆</p>
        )}
        {note && <p className="mx-auto mt-1.5 max-w-xs text-sm leading-snug text-stone-800/55">{note}</p>}
      </div>

      <div className="mt-7 w-full max-w-[240px]">
        <p className="mb-2 text-[0.66rem] font-bold uppercase tracking-[0.16em] text-stone-800/40">{finalRound ? 'النتيجة النهائية بعد قليل' : 'اللعبة التالية بعد قليل'} · {secs}ث</p>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/[0.04]">
          <div className="h-full rounded-full transition-[width] duration-100 ease-linear" style={{ width: `${Math.min(100, (remaining / 8000) * 100)}%`, backgroundImage: 'linear-gradient(90deg, var(--accent-1, #7c6cff), var(--accent-2, #5cc8ff))' }} />
        </div>
      </div>
    </div>
  );
}
