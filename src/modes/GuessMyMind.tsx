import { AutoBar, OptionCard, ResultBanner, WaitingDots } from '../components/ui';
import { MiniAvatar, Dots, PickerChips, type ModeProps } from './shared';

export function GuessMyMind({ state, round, view, them, act }: ModeProps) {
  const dreamer = state.players.find((p) => p.pid === view.dreamerPid)!;
  const reader = state.players.find((p) => p.pid === view.readerPid)!;
  const isDreamer = state.you === dreamer.pid;
  const myPick = view.myPick as number | null;
  const theySubmitted = !!view.submitted?.[them.pid];

  if (view.step === 'choose') {
    return (
      <div className="space-y-4">
        <Dots total={view.totalItems} current={view.itemIndex} />
        <div className="text-center">
          <div className="mb-2 flex justify-center"><PickerChips players={state.players} targetPid={dreamer.pid} label="صاحب الاختيار:" /></div>
          <h2 className="font-display text-[1.45rem] font-extrabold leading-snug text-balance">{view.question}</h2>
          <p className="mt-2 text-sm text-stone-800/55">
            {isDreamer ? `اختر ما كنت ستفعله أنت فعلاً. ${reader.name} سيحاول تخمينك.` : `${dreamer.name} اختار سراً. ماذا تتوقع؟`}
          </p>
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
          <WaitingDots text={theySubmitted ? 'لحظة الكشف...' : isDreamer ? `${reader.name} يحاول قراءة أفكارك` : `${dreamer.name} ما زال يختار`} />
        ) : (
          <p className="text-center text-xs text-stone-800/40">🔒 يظل اختيارك سرياً حتى يثبت كلاكما.</p>
        )}
      </div>
    );
  }

  // reveal
  const picks = view.picks as Record<string, number>;
  const dreamerPick = picks[dreamer.pid];
  const readerPick = picks[reader.pid];
  const matched = !!view.matched;
  return (
    <div className="space-y-4">
      <Dots total={view.totalItems} current={view.itemIndex} />
      <div className="text-center">
        <h2 className="font-display text-[1.35rem] font-extrabold leading-snug text-balance">{view.question}</h2>
      </div>
      <div className="space-y-2.5">
        {((view.options || []) as string[]).map((opt, i) => {
          const isDreamerPick = dreamerPick === i;
          const isReaderPick = readerPick === i;
          const stateStyle = isDreamerPick && isReaderPick ? 'correct' : isDreamerPick ? 'selected' : isReaderPick ? 'wrong' : 'dim';
          return (
            <OptionCard
              key={i}
              letter={String.fromCharCode(65 + i)}
              label={opt}
              state={stateStyle as any}
              disabled
              footer={
                <div className="flex items-center gap-1">
                  {isDreamerPick && <span className="inline-flex items-center gap-1 rounded-md bg-black/[0.05] px-1.5 py-0.5 text-[0.6rem] font-bold"><MiniAvatar avatar={dreamer.avatar} className="h-4 w-4" /> اختياره</span>}
                  {isReaderPick && <span className="inline-flex items-center gap-1 rounded-md bg-black/[0.05] px-1.5 py-0.5 text-[0.6rem] font-bold"><MiniAvatar avatar={reader.avatar} className="h-4 w-4" /> توقعه</span>}
                </div>
              }
            />
          );
        })}
      </div>
      <ResultBanner
        tone={matched ? 'good' : 'neutral'}
        emoji={matched ? '🔮🧠' : '🌪️'}
        title={matched ? `${reader.name} قرأ عقل ${dreamer.name}!` : 'لم تُقرأ الأفكار هذه المرة'}
        subtitle={matched ? `${reader.name} يحصل على +2` : `${reader.name} توقع "${((view.options || []) as string[])[readerPick]}" — ${dreamer.name} يحصل على +1`}
      />
      <AutoBar endsAt={round.endsAt} startedAt={round.stepStartedAt} label={view.itemIndex + 1 >= view.totalItems ? 'ملخص الجولة' : 'الجولة التالية'} />
    </div>
  );
}
