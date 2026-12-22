import { AutoBar, OptionCard, ResultBanner, WaitingDots } from '../components/ui';
import { MiniAvatar, Dots, PickerChips, type ModeProps } from './shared';

export function WhoKnowsWho({ state, round, view, me, them, act }: ModeProps) {
  const subject = state.players.find((p) => p.pid === view.subjectPid)!;
  const predictor = state.players.find((p) => p.pid === view.predictorPid)!;
  const meSubject = me.pid === subject.pid;
  const myPick = view.myPick as number | null;
  const theySubmitted = !!view.submitted?.[them.pid];

  if (view.step === 'answer') {
    return (
      <div className="space-y-4">
        <Dots total={view.totalItems} current={view.itemIndex} />
        <div className="text-center">
          <div className="mb-2 flex justify-center"><PickerChips players={state.players} targetPid={subject.pid} label="عن:" /></div>
          <h2 className="font-display text-[1.45rem] font-extrabold leading-snug text-balance">{view.question}</h2>
          <p className="mt-2 text-sm text-stone-800/55">
            {meSubject ? `أجب بصدق. ${predictor.name} يحاول أن يخمّنك الآن.` : `ماذا سيقول ${subject.name}؟ اختر توقّعك.`}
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
                onClick={() => act({ type: 'answer', pick: i })}
              />
            );
          })}
        </div>
        {myPick !== null ? (
          <WaitingDots text={theySubmitted ? 'لحظة الكشف...' : meSubject ? `${predictor.name} ما زال يخمّن` : `${subject.name} ما زال يجيب`} />
        ) : (
          <p className="text-center text-xs text-stone-800/40">🔒 يظل اختيارك سرياً حتى يثبت كلاكما إجابته.</p>
        )}
      </div>
    );
  }

  // reveal
  const answers = view.answers as Record<string, number>;
  const subjectPick = answers[subject.pid];
  const predictorPick = answers[predictor.pid];
  const matched = !!view.matched;
  return (
    <div className="space-y-4">
      <Dots total={view.totalItems} current={view.itemIndex} />
      <div className="text-center">
        <div className="mb-2 flex justify-center"><PickerChips players={state.players} targetPid={subject.pid} label="عن:" /></div>
        <h2 className="font-display text-[1.35rem] font-extrabold leading-snug text-balance">{view.question}</h2>
      </div>
      <div className="space-y-2.5">
        {((view.options || []) as string[]).map((opt, i) => {
          const isSubject = subjectPick === i;
          const isPredictor = predictorPick === i;
          const stateStyle = isSubject && isPredictor ? 'correct' : isSubject ? 'selected' : isPredictor ? 'wrong' : 'dim';
          return (
            <OptionCard
              key={i}
              letter={String.fromCharCode(65 + i)}
              label={opt}
              state={stateStyle as any}
              disabled
              footer={
                <div className="flex items-center gap-1">
                  {isSubject && <span className="inline-flex items-center gap-1 rounded-md bg-black/[0.05] px-1.5 py-0.5 text-[0.6rem] font-bold"><MiniAvatar avatar={subject.avatar} className="h-4 w-4" /> الحقيقة</span>}
                  {isPredictor && <span className="inline-flex items-center gap-1 rounded-md bg-black/[0.05] px-1.5 py-0.5 text-[0.6rem] font-bold"><MiniAvatar avatar={predictor.avatar} className="h-4 w-4" /> التوقع</span>}
                </div>
              }
            />
          );
        })}
      </div>
      <ResultBanner
        tone={matched ? 'good' : 'neutral'}
        emoji={matched ? '🔮✨' : '🌫️'}
        title={matched ? `${predictor.name} قرأ عقل ${subject.name}!` : `${subject.name} لغز جميل`}
        subtitle={matched ? `${predictor.name} يحصل على +2` : `${predictor.name} خمن "${((view.options || []) as string[])[predictorPick]}" — ${subject.name} يحصل على +1 لأنه غير متوقع`}
      />
      <AutoBar endsAt={round.endsAt} startedAt={round.stepStartedAt} label={view.itemIndex + 1 >= view.totalItems ? 'ملخص الجولة' : 'السؤال التالي'} />
    </div>
  );
}
