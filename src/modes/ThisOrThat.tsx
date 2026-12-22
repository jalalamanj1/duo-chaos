import { AutoBar, OptionCard, ResultBanner, WaitingDots } from '../components/ui';
import { MiniAvatar, Dots, type ModeProps } from './shared';

export function ThisOrThat({ state, round, view, them, act }: ModeProps) {
  const choosing = view.step === 'choose';
  const myChoice = view.myChoice as 'a' | 'b' | null;
  const theySubmitted = !!view.submitted?.[them.pid];

  if (choosing) {
    return (
      <div className="space-y-4">
        <Dots total={view.totalItems} current={view.itemIndex} />
        <div className="text-center">
          <h2 className="font-display text-2xl font-extrabold">تفضّل أيهما؟</h2>
          <p className="mt-1 text-sm text-stone-800/55">اختر بسرعة. لا تفكّر كثيراً.</p>
        </div>
        <div className="space-y-3">
          {(['a', 'b'] as const).map((k) => {
            const isMine = myChoice === k;
            return (
              <OptionCard
                key={k}
                letter={k === 'a' ? 'أ' : 'ب'}
                label={<span className="text-[1.05rem]">{view.item[k]}</span>}
                state={myChoice ? (isMine ? 'selected' : 'muted') : 'idle'}
                disabled={!!myChoice}
                onClick={() => act({ type: 'choose', choice: k })}
                className="min-h-[86px]"
              />
            );
          })}
        </div>
        {myChoice ? (
          <WaitingDots text={theySubmitted ? 'سيُكشف الخياران معاً...' : `${them.name} ما زال يختار`} />
        ) : (
          <p className="text-center text-xs text-stone-800/40">سيظهر اختياركما في اللحظة نفسها 👀</p>
        )}
      </div>
    );
  }

  const choices = view.choices as Record<string, 'a' | 'b'>;
  const agreed = !!view.agreed;
  const pickers = (k: 'a' | 'b') => state.players.filter((p) => choices[p.pid] === k);

  return (
    <div className="space-y-4">
      <Dots total={view.totalItems} current={view.itemIndex} />
      <div className="space-y-3">
        {(['a', 'b'] as const).map((k) => {
          const ps = pickers(k);
          const picked = ps.length > 0;
          return (
            <div
              key={k}
              className={`rounded-2xl border p-4 transition-all ${picked ? 'border-black/[0.14] bg-white/90' : 'border-black/[0.05] bg-white/60 opacity-45'}`}
            >
              <div className="flex items-start gap-3">
                <span className={`mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold ${picked ? 'bg-black/[0.06] text-stone-900' : 'bg-white/85 text-stone-800/40'}`}>
                  {k === 'a' ? 'أ' : 'ب'}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-display text-[1.05rem] font-semibold leading-snug">{view.item[k]}</p>
                  {ps.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {ps.map((p) => (
                        <span key={p.pid} className="inline-flex items-center gap-1 rounded-full bg-black/[0.04] px-2 py-0.5 text-[0.7rem] font-semibold">
                          <MiniAvatar avatar={p.avatar} className="h-4 w-4" />
                          {p.name}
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
        emoji={agreed ? '🧠✨' : '⚡😅'}
        title={agreed ? 'نفس العقل! +2 لكل واحد' : 'آراء متضاربة!'}
        subtitle={agreed ? 'اخترتما الشيء نفسه. مقلق نوعاً ما.' : 'لا نقاط هنا... لكن النقاش مستحق.'}
      />

      <AutoBar endsAt={round.endsAt} startedAt={round.stepStartedAt} label={view.itemIndex + 1 >= view.totalItems ? 'ملخص الجولة' : 'السؤال التالي'} />
    </div>
  );
}
