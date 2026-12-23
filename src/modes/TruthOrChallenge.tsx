import { useEffect, useState } from 'react';
import { AutoBar, Btn, ResultBanner, WaitingDots } from '../components/ui';
import { EntryCard, KindChip, PromptCard, byPid, type ModeProps } from './shared';

const MAX_LEN = 500;

function ChoiceCard({ kind, onClick, faded }: { kind: 'truth' | 'challenge'; onClick?: () => void; faded?: boolean }) {
  const truth = kind === 'truth';
  const Comp: any = onClick ? 'button' : 'div';
  return (
    <Comp
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`flex min-h-[158px] flex-col items-center justify-center gap-1.5 rounded-3xl border border-black/[0.10] p-4 text-center transition-all duration-150 ${faded ? 'opacity-40' : 'active:scale-[0.98] hover:border-white/28'} ${onClick ? 'cursor-pointer' : ''}`}
      style={{
        backgroundImage: truth
          ? 'linear-gradient(160deg, rgba(214,154,58,0.25), rgba(124,108,255,0.08))'
          : 'linear-gradient(160deg, rgba(243,201,105,0.35), rgba(255,122,144,0.12))',
      }}
    >
      <span className="text-[2.5rem] leading-none">{truth ? '🫣' : '🔥'}</span>
      <span className="font-display text-xl font-extrabold">{truth ? 'حقيقة' : 'تحدٍ'}</span>
      <span className="text-[0.74rem] leading-snug text-stone-800/60">{truth ? 'جاوب بصدق' : 'نفّذ التحدي'}</span>
    </Comp>
  );
}

function VerdictButton({ emoji, label, pts, tone, onClick }: { emoji: string; label: string; pts: string; tone: 'fire' | 'funny' | 'meh'; onClick: () => void }) {
  const tones = {
    fire: 'border-amber-300/40 bg-amber-300/10',
    funny: 'border-black/[0.10] bg-white/85',
    meh: 'border-black/[0.08] bg-white/70 opacity-80',
  };
  return (
    <button type="button" onClick={onClick} className={`flex touch-manipulation flex-col items-center gap-0.5 rounded-2xl border px-2 py-3 transition-all duration-150 active:scale-95 ${tones[tone]}`}>
      <span className="text-[1.7rem] leading-none">{emoji}</span>
      <span className="font-display text-sm font-extrabold leading-tight">{label}</span>
      <span className="text-[0.68rem] font-bold text-stone-800/55">{pts}</span>
    </button>
  );
}

export function TruthOrChallenge({ state, round, view, me, act }: ModeProps) {
  const performer = byPid(state, view.performerPid);
  const judge = byPid(state, view.judgePid);
  const isPerformer = view.myRole === 'performer';
  const [draft, setDraft] = useState('');
  useEffect(() => { setDraft(''); }, [view.prompt]);
  const turnLabel = `الدور ${view.turnIndex + 1} من ${view.totalTurns}`;

  if (view.step === 'choose') {
    return (
      <div className="space-y-4">
        <div className="text-center">
          <p className="text-[0.66rem] font-bold uppercase tracking-[0.18em] text-stone-800/40">{turnLabel}</p>
          <h2 className="mt-1 font-display text-2xl font-extrabold">{isPerformer ? `دورك يا ${me.name}` : `دور ${performer.name}`}</h2>
          <p className="mt-1 text-sm text-stone-800/55">{isPerformer ? `اختر مسارك. ${judge.name} سيقيّم النتيجة.` : `${performer.name} يختار الآن...`}</p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {isPerformer ? (
            <>
              <ChoiceCard kind="truth" onClick={() => act({ type: 'choose', kind: 'truth' })} />
              <ChoiceCard kind="challenge" onClick={() => act({ type: 'choose', kind: 'challenge' })} />
            </>
          ) : (
            <>
              <ChoiceCard kind="truth" faded />
              <ChoiceCard kind="challenge" faded />
            </>
          )}
        </div>
        {isPerformer ? (
          <>
            <Btn variant="ghost" size="sm" className="w-full" onClick={() => act({ type: 'skip' })}>تخطي هذا الدور 🙈</Btn>
            <p className="text-center text-xs text-stone-800/40">التخطي متاح دائماً وبدون أي حرج.</p>
          </>
        ) : (
          <WaitingDots text={`${performer.name} يقرر...`} />
        )}
      </div>
    );
  }

  if (view.step === 'respond') {
    const kind = view.kindOfTask as 'truth' | 'challenge';
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between"><KindChip kind={kind} /><span className="text-[0.66rem] font-bold tracking-[0.14em] text-stone-800/40">{turnLabel}</span></div>
        <PromptCard label={kind === 'truth' ? 'حقيقة' : 'تحدٍ'}>{view.prompt}</PromptCard>
        {isPerformer ? (
          <>
            {kind === 'truth' ? (
              <div className="rounded-3xl border border-black/[0.08] bg-white/75 p-3">
                <input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value.slice(0, MAX_LEN))}
                  maxLength={MAX_LEN}
                  placeholder="كلمة أو كلمتين..."
                  className="w-full rounded-2xl border border-black/[0.08] bg-black/[0.04] px-3.5 py-3 text-[1rem] text-stone-800 placeholder:text-stone-400 focus:border-black/[0.18] focus:outline-none"
                />
                <div className="mt-1 px-1 text-left text-[0.7rem] tabular-nums text-stone-800/40" dir="ltr">{draft.length}/{MAX_LEN}</div>
              </div>
            ) : (
              <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-center text-sm font-semibold text-amber-800">
                نفّذ التحدي بسرعة، ثم اضغط &quot;تم&quot;. لا يحتاج كتابة.
              </div>
            )}
            <Btn
              variant="primary"
              size="lg"
              className="w-full"
              disabled={kind === 'truth' && !draft.trim()}
              onClick={() => act({ type: 'submit', text: kind === 'truth' ? draft.trim() : 'تم ✅' })}
            >
              {kind === 'truth' ? 'إرسال الإجابة' : 'تم ✅'}
            </Btn>
            <Btn variant="ghost" size="sm" className="w-full" onClick={() => act({ type: 'skip' })}>تخطي ↩️</Btn>
          </>
        ) : (
          <div className="space-y-3">
            <div className="rounded-3xl border border-black/[0.08] bg-white/70 p-5 text-center">
              <p className="text-sm font-medium text-stone-600">{performer.name} يجهّز الرد...</p>
            </div>
            <WaitingDots text={`بانتظار ${performer.name}...`} />
          </div>
        )}
      </div>
    );
  }

  if (view.step === 'judge') {
    const responseText = view.response?.text ?? '';
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between"><KindChip kind={view.kindOfTask} /><span className="text-[0.66rem] font-bold tracking-[0.14em] text-stone-800/40">{turnLabel}</span></div>
        <PromptCard label="المهمة">{view.prompt}</PromptCard>
        <EntryCard player={performer} text={responseText} label={view.kindOfTask === 'truth' ? 'إجابته' : 'تنفيذه'} />
        {!isPerformer ? (
          <div className="animate-rise space-y-3 rounded-3xl border border-black/[0.08] bg-black/[0.03] p-4">
            <p className="text-center font-display text-lg font-extrabold">قيّم الأداء يا {me.name}</p>
            <div className="grid grid-cols-3 gap-2">
              <VerdictButton emoji="🔥" label="أسطوري" pts="+2" tone="fire" onClick={() => act({ type: 'rate', rating: 2 })} />
              <VerdictButton emoji="😂" label="مضحك" pts="+1" tone="funny" onClick={() => act({ type: 'rate', rating: 1 })} />
              <VerdictButton emoji="😐" label="عادي" pts="+0" tone="meh" onClick={() => act({ type: 'rate', rating: 0 })} />
            </div>
          </div>
        ) : (
          <WaitingDots text={`بانتظار حكم ${judge.name}...`} />
        )}
      </div>
    );
  }

  const rating = Number(view.rating);
  const cfg = rating >= 2
    ? { emoji: '🔥', tone: 'good' as const, title: 'أسطوري فعلاً.', sub: 'نقطتان مستحقتان.' }
    : rating === 1
      ? { emoji: '😂', tone: 'neutral' as const, title: 'مضحك ويحسب له.', sub: 'نقطة جميلة.' }
      : { emoji: '😐', tone: 'bad' as const, title: 'جمهور قاسٍ اليوم.', sub: 'لا نقاط هذه المرة.' };
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between"><KindChip kind={view.kindOfTask} /><span className="text-[0.66rem] font-bold tracking-[0.14em] text-stone-800/40">{turnLabel}</span></div>
      <ResultBanner tone={cfg.tone} emoji={cfg.emoji} title={cfg.title} subtitle={`${performer.name} +${rating} · الحكم من ${judge.name}`} />
      <PromptCard label="المهمة">{view.prompt}</PromptCard>
      <EntryCard player={performer} text={view.response?.text ?? ''} label={view.kindOfTask === 'truth' ? 'الإجابة' : 'التنفيذ'} />
      <AutoBar endsAt={round.endsAt} startedAt={round.stepStartedAt} label={view.turnIndex + 1 < view.totalTurns ? 'الدور التالي' : 'ملخص الجولة'} />
    </div>
  );
}
