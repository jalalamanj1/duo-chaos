import { AutoBar, OptionCard, ResultBanner, WaitingDots } from '../components/ui';
import { MiniAvatar, Dots, type ModeProps } from './shared';
import { cn } from '../lib/utils';

export function CrazySituations({ state, round, view, them, act }: ModeProps) {
  const choosing = view.step === 'choose';
  const myPick = view.myPick as number | null;
  const theySubmitted = !!view.submitted?.[them.pid];

  if (choosing) {
    return (
      <div className="space-y-4">
        <Dots total={view.totalItems} current={view.itemIndex} />
        <div className="text-center">
          <p className="text-[0.68rem] font-bold uppercase tracking-[0.18em] text-stone-800/40">الموقف {view.itemIndex + 1} من {view.totalItems}</p>
          <h2 className="mt-2 font-display text-[1.45rem] font-extrabold leading-snug text-balance">{view.situation}</h2>
        </div>
        <div className="space-y-2.5">
          {((view.options || []) as string[]).map((opt, i) => {
            const isMine = myPick === i;
            return (
              <OptionCard
                key={i}
                letter={String.fromCharCode(65 + i)}
                label={opt}
                state={myPick !== null ? (isMine ? 'selected' : 'muted') : 'idle'}
                disabled={myPick !== null}
                onClick={() => act({ type: 'choose', pick: i })}
              />
            );
          })}
        </div>
        {myPick !== null ? (
          <WaitingDots text={theySubmitted ? 'لحظة الكشف...' : `${them.name} ما زال يختار`} />
        ) : (
          <p className="text-center text-xs text-stone-800/40">ردّك يبقى سرياً حتى يختار كلاكما 🤫</p>
        )}
      </div>
    );
  }

  const picks = view.picks as Record<string, number>;
  const agreed = !!view.agreed;
  return (
    <div className="space-y-4">
      <Dots total={view.totalItems} current={view.itemIndex} />
      <div className="text-center">
        <p className="text-[0.68rem] font-bold uppercase tracking-[0.18em] text-stone-800/40">الموقف {view.itemIndex + 1} من {view.totalItems}</p>
        <h2 className="mt-2 font-display text-[1.35rem] font-extrabold leading-snug text-balance">{view.situation}</h2>
      </div>
      <div className="space-y-2.5">
        {((view.options || []) as string[]).map((opt, i) => {
          const pickers = state.players.filter((p) => picks[p.pid] === i);
          const picked = pickers.length > 0;
          return (
            <div key={i} className={cn('rounded-2xl border p-3.5', picked ? 'border-black/[0.14] bg-white/90' : 'border-black/[0.05] bg-white/60 opacity-45')}>
              <div className="flex items-start gap-3">
                <span className={cn('mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold', picked ? 'bg-black/[0.06] text-stone-900' : 'bg-white/85 text-stone-800/40')}>
                  {String.fromCharCode(65 + i)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-display text-[0.98rem] font-semibold leading-snug">{opt}</p>
                  {pickers.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {pickers.map((p) => (
                        <span key={p.pid} className="inline-flex items-center gap-1 rounded-full bg-black/[0.04] px-2 py-0.5 text-[0.7rem] font-semibold">
                          <MiniAvatar avatar={p.avatar} className="h-4 w-4" />{p.name}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <ResultBanner
        tone={agreed ? 'good' : 'neutral'}
        emoji={agreed ? '🌀🤝' : '🌀💥'}
        title={agreed ? 'توأم فوضى! +2 لكل واحد' : 'فوضى مختلفة تماماً'}
        subtitle={agreed ? 'اخترتما الرد نفسه. هذا مقلق ومريح في آن واحد.' : 'لا نقاط هذه المرة — لكن هذا يستحق النقاش.'}
      />
      <AutoBar endsAt={round.endsAt} startedAt={round.stepStartedAt} label={view.itemIndex + 1 >= view.totalItems ? 'ملخص الجولة' : 'الموقف التالي'} />
    </div>
  );
}

